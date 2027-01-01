-- The uploaded roster, one per organization. It holds what the calculator needs,
-- which is less than `public.employees` requires (no national ID or CR number).

create table public.rosters (
  organization_id uuid primary key references public.organizations on delete cascade,
  file_name text not null check (length(file_name) <= 255),
  employees jsonb not null
    check (jsonb_typeof(employees) = 'array')
    check (jsonb_array_length(case when jsonb_typeof(employees) = 'array' then employees else '[]' end) <= 5000),
  updated_at timestamptz not null default now()
);

revoke all on public.rosters from anon, authenticated;
grant select, insert, update, delete on public.rosters to authenticated;

alter table public.rosters enable row level security;
create policy read on public.rosters for select to authenticated
  using (private.has_role(organization_id));
create policy hr_write on public.rosters for all to authenticated
  using (private.has_role(organization_id, '{company_admin,hr_director}'))
  with check (private.has_role(organization_id, '{company_admin,hr_director}'));

-- Records who did what, without copying employee data into the audit log,
-- so removing a roster really removes it.
create function private.audit_roster()
returns trigger language plpgsql security definer set search_path = '' as
$$
begin
  insert into public.audit_logs (organization_id, actor_id, action, table_name, record_id)
  values (
    coalesce(new.organization_id, old.organization_id),
    auth.uid(),
    tg_op,
    tg_table_name,
    coalesce(new.organization_id, old.organization_id)::text
  );
  return null;
end
$$;

create trigger audit after insert or update or delete on public.rosters
  for each row execute function private.audit_roster();
