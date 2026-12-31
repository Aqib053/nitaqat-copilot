-- Initial schema: tenants, rosters, reference rules, alerts, audit log, RLS.

create type public.member_role as enum ('company_admin', 'hr_director', 'finance_manager');
create type public.nitaqat_band as enum ('low_green', 'medium_green', 'high_green', 'platinum');
create type public.alert_type as enum ('iqama_expiry', 'work_permit_expiry', 'passport_expiry', 'contract_renewal');
create type public.alert_status as enum ('open', 'acknowledged', 'resolved');

-- Tenancy -------------------------------------------------------------------

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name_en text not null,
  name_ar text not null,
  created_at timestamptz not null default now()
);

create table public.organization_members (
  organization_id uuid not null references public.organizations on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  role public.member_role not null,
  created_at timestamptz not null default now(),
  primary key (organization_id, user_id)
);
create index on public.organization_members (user_id);

-- One Commercial Registration.
create table public.entities (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations on delete cascade,
  name_en text not null,
  name_ar text not null,
  cr_number text not null check (cr_number ~ '^\d{10}$'),
  unified_number text check (unified_number ~ '^7\d{9}$'),
  activity_code text not null,
  created_at timestamptz not null default now(),
  unique (organization_id, cr_number),
  unique (id, organization_id)
);

create table public.employees (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  entity_id uuid not null,
  employee_number text,
  national_id text not null check (national_id ~ '^[12]\d{9}$'),
  full_name_en text,
  full_name_ar text,
  nationality_code char(2) not null,
  job_title text,
  occupation_code text,
  basic_salary numeric(12, 2) not null check (basic_salary >= 0),
  housing_allowance numeric(12, 2) not null default 0 check (housing_allowance >= 0),
  gosi_wage numeric(12, 2) check (gosi_wage >= 0),
  gosi_registration_date date,
  contract_start date,
  contract_end date,
  iqama_expiry date,
  work_permit_expiry date,
  passport_expiry date,
  is_disabled boolean not null default false,
  is_part_time boolean not null default false,
  qiwa_documented boolean not null default true,
  hire_date date not null,
  end_date date check (end_date >= hire_date),
  created_at timestamptz not null default now(),
  -- Composite key stops a row pointing at another tenant's entity.
  foreign key (entity_id, organization_id)
    references public.entities (id, organization_id) on delete cascade,
  unique (entity_id, national_id),
  unique (id, organization_id)
);
create index on public.employees (organization_id);

-- Reference data (shared by all tenants, written only by migrations) --------

-- Band minimum % = m * ln(workforce) + c. A flat threshold has m = 0.
create table public.nitaqat_sector_rules (
  activity_code text not null,
  name_en text not null,
  name_ar text not null,
  band public.nitaqat_band not null,
  m numeric(8, 4) not null,
  c numeric(8, 4) not null,
  effective_from date not null,
  is_verified boolean not null default false,
  source text,
  primary key (activity_code, band, effective_from)
);

create table public.profession_quotas (
  profession_key text not null,
  name_en text not null,
  name_ar text not null,
  min_percentage numeric(5, 2) not null check (min_percentage between 0 and 100),
  min_wage numeric(10, 2),
  min_headcount int not null default 1,
  effective_from date not null,
  is_verified boolean not null default false,
  source text,
  primary key (profession_key, effective_from)
);

-- Alerts and audit -----------------------------------------------------------

create table public.compliance_alerts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  employee_id uuid not null,
  type public.alert_type not null,
  due_date date not null,
  lead_days int not null check (lead_days in (90, 60, 30)),
  status public.alert_status not null default 'open',
  created_at timestamptz not null default now(),
  foreign key (employee_id, organization_id)
    references public.employees (id, organization_id) on delete cascade,
  unique (employee_id, type, due_date, lead_days)
);
create index on public.compliance_alerts (organization_id, status, due_date);

-- No foreign key to organizations: history must outlive deleted rows.
create table public.audit_logs (
  id bigint generated always as identity primary key,
  organization_id uuid not null,
  actor_id uuid,
  action text not null,
  table_name text not null,
  record_id text,
  old_data jsonb,
  new_data jsonb,
  created_at timestamptz not null default now()
);
create index on public.audit_logs (organization_id, created_at desc);

-- Functions ------------------------------------------------------------------

-- Not exposed through the API. Security definer avoids recursive RLS on members.
create schema private;
grant usage on schema private to authenticated;

create function private.has_role(org uuid, roles public.member_role[] default null)
returns boolean language sql stable security definer set search_path = '' as
$$
  select exists (
    select 1 from public.organization_members m
    where m.organization_id = org
      and m.user_id = auth.uid()
      and (roles is null or m.role = any (roles))
  )
$$;

-- The only way to create an organization: the caller becomes its admin.
create function public.create_organization(name_en text, name_ar text)
returns uuid language plpgsql security definer set search_path = '' as
$$
declare
  org uuid;
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = 'insufficient_privilege';
  end if;
  insert into public.organizations (name_en, name_ar) values (name_en, name_ar) returning id into org;
  insert into public.organization_members (organization_id, user_id, role)
  values (org, auth.uid(), 'company_admin');
  return org;
end
$$;
revoke execute on function public.create_organization(text, text) from public, anon;
grant execute on function public.create_organization(text, text) to authenticated;

create function private.audit()
returns trigger language plpgsql security definer set search_path = '' as
$$
declare
  before jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end;
  after jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end;
  current jsonb := coalesce(after, before);
begin
  insert into public.audit_logs (organization_id, actor_id, action, table_name, record_id, old_data, new_data)
  values (
    coalesce(current ->> 'organization_id', current ->> 'id')::uuid,
    auth.uid(),
    tg_op,
    tg_table_name,
    coalesce(current ->> 'id', current ->> 'user_id'),
    before,
    after
  );
  return null;
end
$$;

create trigger audit after insert or update or delete on public.organizations
  for each row execute function private.audit();
create trigger audit after insert or update or delete on public.organization_members
  for each row execute function private.audit();
create trigger audit after insert or update or delete on public.entities
  for each row execute function private.audit();
create trigger audit after insert or update or delete on public.employees
  for each row execute function private.audit();

-- Privileges -----------------------------------------------------------------
-- Supabase may grant everything on new tables by default, so revoke first.

revoke all on all tables in schema public from anon, authenticated;

grant select on all tables in schema public to authenticated;
grant update (name_en, name_ar) on public.organizations to authenticated;
grant insert, update, delete on public.organization_members, public.entities, public.employees to authenticated;
grant update (status) on public.compliance_alerts to authenticated;

-- Row-Level Security ---------------------------------------------------------

alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
alter table public.entities enable row level security;
alter table public.employees enable row level security;
alter table public.nitaqat_sector_rules enable row level security;
alter table public.profession_quotas enable row level security;
alter table public.compliance_alerts enable row level security;
alter table public.audit_logs enable row level security;

create policy read on public.organizations for select to authenticated
  using (private.has_role(id));
create policy admin_update on public.organizations for update to authenticated
  using (private.has_role(id, '{company_admin}'));

create policy read on public.organization_members for select to authenticated
  using (private.has_role(organization_id));
create policy admin_write on public.organization_members for all to authenticated
  using (private.has_role(organization_id, '{company_admin}'))
  with check (private.has_role(organization_id, '{company_admin}'));

create policy read on public.entities for select to authenticated
  using (private.has_role(organization_id));
create policy admin_write on public.entities for all to authenticated
  using (private.has_role(organization_id, '{company_admin}'))
  with check (private.has_role(organization_id, '{company_admin}'));

create policy read on public.employees for select to authenticated
  using (private.has_role(organization_id));
create policy hr_write on public.employees for all to authenticated
  using (private.has_role(organization_id, '{company_admin,hr_director}'))
  with check (private.has_role(organization_id, '{company_admin,hr_director}'));

create policy read on public.nitaqat_sector_rules for select to authenticated using (true);
create policy read on public.profession_quotas for select to authenticated using (true);

-- Alerts are created by the daily job with the service role, which bypasses RLS.
create policy read on public.compliance_alerts for select to authenticated
  using (private.has_role(organization_id));
create policy hr_update on public.compliance_alerts for update to authenticated
  using (private.has_role(organization_id, '{company_admin,hr_director}'));

create policy admin_read on public.audit_logs for select to authenticated
  using (private.has_role(organization_id, '{company_admin}'));
