-- Each assertion raises on failure; run with ON_ERROR_STOP=1.
\set ON_ERROR_STOP on

create function public.expect(ok boolean, label text) returns void language plpgsql as
$$ begin if ok is not true then raise exception 'FAILED: %', label; end if; end $$;

-- Runs a statement that must be rejected.
create function public.expect_denied(stmt text, label text) returns void language plpgsql as
$$
begin
  execute stmt;
  raise exception 'FAILED (was allowed): %', label;
exception
  when insufficient_privilege or foreign_key_violation or check_violation then null;
end $$;

insert into auth.users values
  ('00000000-0000-0000-0000-00000000000a'), -- admin of org A
  ('00000000-0000-0000-0000-00000000000b'), -- admin of org B
  ('00000000-0000-0000-0000-00000000000c'), -- HR in org A
  ('00000000-0000-0000-0000-00000000000d'); -- finance in org A

set role authenticated;

set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
select public.create_organization('Org A', 'أ') as org_a \gset
insert into organization_members (organization_id, user_id, role) values
  (:'org_a', '00000000-0000-0000-0000-00000000000c', 'hr_director'),
  (:'org_a', '00000000-0000-0000-0000-00000000000d', 'finance_manager');
insert into entities (organization_id, name_en, name_ar, cr_number, activity_code)
  values (:'org_a', 'A Co', 'أ', '1010000001', 'construction') returning id as ent_a \gset

set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
select public.create_organization('Org B', 'ب') as org_b \gset
insert into entities (organization_id, name_en, name_ar, cr_number, activity_code)
  values (:'org_b', 'B Co', 'ب', '1010000002', 'retail') returning id as ent_b \gset

-- HR can manage employees in their own organization.
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000c';
insert into employees (organization_id, entity_id, national_id, full_name_en, nationality_code, basic_salary, hire_date)
  values (:'org_a', :'ent_a', '1000000001', 'Saudi One', 'SA', 8000, '2025-01-01');
select public.expect((select count(*) = 1 from employees), 'HR sees own employee');
select public.expect((select count(*) = 1 from organizations), 'HR sees only own org');

select public.expect_denied(format(
  $q$insert into employees (organization_id, entity_id, national_id, full_name_en, nationality_code, basic_salary, hire_date)
     values (%L, %L, '1000000002', 'X', 'SA', 1, '2025-01-01')$q$, :'org_b', :'ent_b'),
  'HR cannot write into another org');
select public.expect_denied(format(
  $q$insert into employees (organization_id, entity_id, national_id, full_name_en, nationality_code, basic_salary, hire_date)
     values (%L, %L, '1000000003', 'X', 'SA', 1, '2025-01-01')$q$, :'org_a', :'ent_b'),
  'employee cannot point at another org''s entity');
select public.expect_denied(format(
  $q$insert into organization_members values (%L, '00000000-0000-0000-0000-00000000000b', 'company_admin')$q$, :'org_a'),
  'HR cannot manage members');

-- Finance is read-only.
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000d';
select public.expect((select count(*) = 1 from employees), 'finance can read employees');
update employees set basic_salary = 1;
select public.expect((select basic_salary = 8000 from employees), 'finance cannot update employees');

-- Another tenant sees nothing.
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
select public.expect((select count(*) = 0 from employees), 'org B cannot read org A employees');
select public.expect((select count(*) = 0 from audit_logs where organization_id = :'org_a'), 'org B cannot read org A audit log');

-- Rosters: one per organization, written by admin or HR, read by all members.
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000c';
insert into rosters (organization_id, file_name, employees) values (:'org_a', 'a.csv', '[{"id":"E1"}]');
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000d';
select public.expect((select count(*) = 1 from rosters), 'finance can read the roster');
update rosters set file_name = 'x.csv';
delete from rosters;
select public.expect((select file_name = 'a.csv' from rosters), 'finance cannot change or delete the roster');
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
select public.expect((select count(*) = 0 from rosters), 'org B cannot read org A roster');
select public.expect_denied(format(
  $q$insert into rosters (organization_id, file_name, employees) values (%L, 'b.csv', '[]')$q$, :'org_a'),
  'org B cannot write org A roster');
select public.expect_denied(format(
  $q$insert into rosters (organization_id, file_name, employees) values (%L, 'b.csv', '{}')$q$, :'org_b'),
  'a roster must be a list');
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
select public.expect(
  (select count(*) = 1 from audit_logs where table_name = 'rosters' and action = 'INSERT' and new_data is null),
  'roster save is audited without copying employee data');

-- Audit log: written automatically, admin-readable, not forgeable.
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
select public.expect(
  (select count(*) = 1 from audit_logs where table_name = 'employees' and action = 'INSERT'
     and actor_id = '00000000-0000-0000-0000-00000000000c'),
  'employee insert is audited with the actor');
select public.expect_denied('delete from audit_logs', 'audit log cannot be deleted');
select public.expect_denied(
  $q$insert into audit_logs (organization_id, action, table_name) values (gen_random_uuid(), 'X', 'Y')$q$,
  'audit log cannot be forged');
select public.expect_denied(
  $q$insert into nitaqat_sector_rules values ('x','x','x','low_green',0,0,'2026-01-01')$q$,
  'reference tables are read-only');

-- Deleting an organization cascades cleanly (service role).
reset role;
delete from organizations where id = :'org_a';
select public.expect((select count(*) = 0 from employees), 'cascade delete');

set role anon;
select public.expect_denied('select * from employees', 'anon has no access');
select public.expect_denied('select * from rosters', 'anon cannot read rosters');

reset role;
\echo 'ALL RLS TESTS PASSED'
