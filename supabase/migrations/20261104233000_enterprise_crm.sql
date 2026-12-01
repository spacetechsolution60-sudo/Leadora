begin;

create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  website text,
  industry text,
  phone text,
  email text,
  address text,
  owner_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, organization_id)
);

create table if not exists public.contacts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  company_id uuid,
  first_name text not null,
  last_name text not null default '',
  email text,
  phone text,
  title text,
  owner_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, organization_id),
  constraint contacts_company_org_fk
    foreign key (company_id, organization_id)
    references public.companies(id, organization_id) on delete set null (company_id)
);

alter table public.leads
  add column if not exists company_id uuid,
  add column if not exists contact_id uuid,
  add column if not exists value numeric(14, 2) not null default 0,
  add column if not exists notes text;

alter table public.leads
  add constraint leads_id_organization_unique unique (id, organization_id);

alter table public.leads
  add constraint leads_company_org_fk
    foreign key (company_id, organization_id)
    references public.companies(id, organization_id) on delete set null (company_id),
  add constraint leads_contact_org_fk
    foreign key (contact_id, organization_id)
    references public.contacts(id, organization_id) on delete set null (contact_id),
  add constraint leads_value_nonnegative check (value >= 0),
  add constraint leads_score_range check (score between 0 and 100);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  title text not null,
  description text,
  status text not null default 'open' check (status in ('open', 'in_progress', 'completed', 'cancelled')),
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high', 'urgent')),
  due_at timestamptz,
  assignee_id uuid references public.profiles(id) on delete set null,
  created_by uuid references public.profiles(id) on delete set null,
  lead_id uuid,
  contact_id uuid,
  company_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tasks_lead_org_fk
    foreign key (lead_id, organization_id)
    references public.leads(id, organization_id) on delete cascade,
  constraint tasks_contact_org_fk
    foreign key (contact_id, organization_id)
    references public.contacts(id, organization_id) on delete cascade,
  constraint tasks_company_org_fk
    foreign key (company_id, organization_id)
    references public.companies(id, organization_id) on delete cascade
);

create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  lead_id uuid,
  contact_id uuid,
  company_id uuid,
  activity_type text not null check (activity_type in ('note', 'call', 'email', 'meeting', 'status_change')),
  body text not null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint activities_lead_org_fk
    foreign key (lead_id, organization_id)
    references public.leads(id, organization_id) on delete cascade,
  constraint activities_contact_org_fk
    foreign key (contact_id, organization_id)
    references public.contacts(id, organization_id) on delete cascade,
  constraint activities_company_org_fk
    foreign key (company_id, organization_id)
    references public.companies(id, organization_id) on delete cascade,
  constraint activities_one_parent check (
    (lead_id is not null)::integer +
    (contact_id is not null)::integer +
    (company_id is not null)::integer = 1
  )
);

create table if not exists public.audit_logs (
  id bigint generated always as identity primary key,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  table_name text not null,
  record_id uuid,
  changes jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.workspace_invitations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  email text not null,
  role public.member_role not null check (role <> 'owner'),
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  invited_by uuid references public.profiles(id) on delete set null,
  expires_at timestamptz not null default now() + interval '7 days',
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists companies_org_name_idx on public.companies (organization_id, name);
create index if not exists contacts_org_name_idx on public.contacts (organization_id, last_name, first_name);
create index if not exists leads_org_status_created_idx on public.leads (organization_id, status, created_at desc);
create index if not exists leads_org_owner_idx on public.leads (organization_id, owner_id);
create index if not exists tasks_org_due_status_idx on public.tasks (organization_id, status, due_at);
create index if not exists activities_org_created_idx on public.activities (organization_id, created_at desc);
create index if not exists audit_logs_org_created_idx on public.audit_logs (organization_id, created_at desc);
create index if not exists workspace_invitations_org_created_idx
  on public.workspace_invitations (organization_id, created_at desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create or replace function public.record_crm_audit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  row_data jsonb;
  old_data jsonb;
  org_id uuid;
  entity_id uuid;
begin
  if tg_op = 'DELETE' then
    row_data := to_jsonb(old);
    org_id := (row_data ->> 'organization_id')::uuid;
    entity_id := (row_data ->> 'id')::uuid;
    insert into public.audit_logs (organization_id, actor_id, action, table_name, record_id, changes)
    values (org_id, auth.uid(), 'delete', tg_table_name, entity_id, jsonb_build_object('old', row_data));
    return old;
  end if;

  row_data := to_jsonb(new);
  org_id := (row_data ->> 'organization_id')::uuid;
  entity_id := (row_data ->> 'id')::uuid;
  if tg_op = 'UPDATE' then
    old_data := to_jsonb(old);
    insert into public.audit_logs (organization_id, actor_id, action, table_name, record_id, changes)
    values (org_id, auth.uid(), 'update', tg_table_name, entity_id,
      jsonb_build_object('old', old_data, 'new', row_data));
  else
    insert into public.audit_logs (organization_id, actor_id, action, table_name, record_id, changes)
    values (org_id, auth.uid(), 'insert', tg_table_name, entity_id,
      jsonb_build_object('new', row_data));
  end if;
  return new;
end;
$$;

create or replace function public.create_workspace(workspace_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_org_id uuid;
  current_user_id uuid := auth.uid();
begin
  if current_user_id is null then
    raise exception 'Authentication required';
  end if;
  if length(trim(workspace_name)) < 2 or length(trim(workspace_name)) > 120 then
    raise exception 'Workspace name must be between 2 and 120 characters';
  end if;

  insert into public.organizations (name)
  values (trim(workspace_name))
  returning id into new_org_id;

  insert into public.workspace_members (organization_id, user_id, role)
  values (new_org_id, current_user_id, 'owner');

  return new_org_id;
end;
$$;

create or replace function public.update_member_role(target_member_id uuid, new_role public.member_role)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_org_id uuid;
  target_user_id uuid;
  actor_role public.member_role;
begin
  select organization_id, user_id into target_org_id, target_user_id
  from public.workspace_members where id = target_member_id;

  if target_org_id is null or auth.uid() is null then
    raise exception 'Member not found or authentication required';
  end if;

  select role into actor_role from public.workspace_members
  where organization_id = target_org_id and user_id = auth.uid();

  if actor_role is null or actor_role not in ('owner', 'admin') then
    raise exception 'Only workspace owners and admins can change member roles';
  end if;
  if new_role = 'owner' or actor_role = 'admin' and new_role = 'admin' then
    raise exception 'Only the workspace owner can assign the owner role';
  end if;
  if target_user_id = auth.uid() then
    raise exception 'You cannot change your own role';
  end if;
  if exists (
    select 1 from public.workspace_members
    where organization_id = target_org_id and user_id = target_user_id and role = 'owner'
  ) then
    raise exception 'The workspace owner role cannot be changed here';
  end if;

  update public.workspace_members set role = new_role where id = target_member_id;
end;
$$;

create or replace function public.create_workspace_invitation(
  invite_email text,
  invite_role public.member_role,
  invite_token_hash text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_role public.member_role;
  actor_org_id uuid;
  invitation_id uuid;
begin
  select organization_id, role into actor_org_id, actor_role
  from public.workspace_members where user_id = auth.uid()
  order by created_at limit 1;

  if actor_org_id is null or actor_role not in ('owner', 'admin') then
    raise exception 'Only workspace owners and admins can invite team members';
  end if;
  if invite_role = 'owner' or (actor_role = 'admin' and invite_role = 'admin') then
    raise exception 'You cannot invite a member with that role';
  end if;
  if invite_email !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\\.[A-Z]{2,}$' then
    raise exception 'Enter a valid email address';
  end if;
  if invite_token_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'Invalid invitation token';
  end if;

  insert into public.workspace_invitations (organization_id, email, role, token_hash, invited_by)
  values (actor_org_id, lower(trim(invite_email)), invite_role, invite_token_hash, auth.uid())
  returning id into invitation_id;
  return invitation_id;
end;
$$;

create or replace function public.accept_workspace_invitation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  invitation public.workspace_invitations%rowtype;
  token text := new.raw_user_meta_data ->> 'workspace_invitation_token';
begin
  if token is null or token = '' then
    return new;
  end if;

  select * into invitation
  from public.workspace_invitations
  where token_hash = encode(sha256(convert_to(token, 'UTF8')), 'hex')
    and lower(email) = lower(new.email)
    and accepted_at is null
    and expires_at > now()
  for update;

  if invitation.id is null then
    raise exception 'This workspace invitation is invalid, expired, or does not match your email';
  end if;

  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;

  insert into public.workspace_members (organization_id, user_id, role)
  values (invitation.organization_id, new.id, invitation.role)
  on conflict (organization_id, user_id) do nothing;

  update public.workspace_invitations set accepted_at = now() where id = invitation.id;
  return new;
end;
$$;

create or replace function public.crm_dashboard_metrics()
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'total_leads', (select count(*) from public.leads),
    'won_leads', (select count(*) from public.leads where status = 'won'),
    'open_pipeline', (
      select coalesce(sum(value), 0)
      from public.leads
      where status not in ('won', 'lost')
    ),
    'overdue_tasks', (
      select count(*) from public.tasks
      where status not in ('completed', 'cancelled')
        and due_at < now()
    ),
    'total_contacts', (select count(*) from public.contacts),
    'total_companies', (select count(*) from public.companies),
    'open_tasks', (
      select count(*) from public.tasks where status in ('open', 'in_progress')
    ),
    'stages', coalesce((
      select jsonb_object_agg(stage_status, stage_count)
      from (
        select status::text as stage_status, count(*) as stage_count
        from public.leads
        group by status
      ) stage_totals
    ), '{}'::jsonb)
  );
$$;

revoke all on function public.create_workspace(text) from public, anon;
revoke all on function public.update_member_role(uuid, public.member_role) from public, anon;
revoke all on function public.create_workspace_invitation(text, public.member_role, text) from public, anon;
revoke all on function public.crm_dashboard_metrics() from public, anon;
grant execute on function public.create_workspace(text) to authenticated;
grant execute on function public.update_member_role(uuid, public.member_role) to authenticated;
grant execute on function public.create_workspace_invitation(text, public.member_role, text) to authenticated;
grant execute on function public.crm_dashboard_metrics() to authenticated;

drop policy if exists "Users can create organizations" on public.organizations;
drop policy if exists "Only owners/admins can insert members" on public.workspace_members;
drop policy if exists "Members can insert organization leads" on public.leads;
drop policy if exists "Members can update organization leads" on public.leads;

create policy "Workspace editors can insert leads"
  on public.leads for insert to authenticated
  with check (exists (
    select 1 from public.workspace_members wm
    where wm.organization_id = leads.organization_id
      and wm.user_id = auth.uid()
      and wm.role in ('owner', 'admin', 'manager', 'sales', 'marketing')
  ));
create policy "Workspace editors can update leads"
  on public.leads for update to authenticated
  using (exists (
    select 1 from public.workspace_members wm
    where wm.organization_id = leads.organization_id
      and wm.user_id = auth.uid()
      and wm.role in ('owner', 'admin', 'manager', 'sales', 'marketing')
  ))
  with check (exists (
    select 1 from public.workspace_members wm
    where wm.organization_id = leads.organization_id
      and wm.user_id = auth.uid()
      and wm.role in ('owner', 'admin', 'manager', 'sales', 'marketing')
  ));

create policy "Workspace members can view companies"
  on public.companies for select to authenticated
  using (public.is_org_member(organization_id));
create policy "Workspace editors can manage companies"
  on public.companies for all to authenticated
  using (exists (
    select 1 from public.workspace_members wm
    where wm.organization_id = companies.organization_id
      and wm.user_id = auth.uid()
      and wm.role in ('owner', 'admin', 'manager', 'sales', 'marketing')
  ))
  with check (exists (
    select 1 from public.workspace_members wm
    where wm.organization_id = companies.organization_id
      and wm.user_id = auth.uid()
      and wm.role in ('owner', 'admin', 'manager', 'sales', 'marketing')
  ));

create policy "Workspace members can view contacts"
  on public.contacts for select to authenticated
  using (public.is_org_member(organization_id));
create policy "Workspace editors can manage contacts"
  on public.contacts for all to authenticated
  using (exists (
    select 1 from public.workspace_members wm
    where wm.organization_id = contacts.organization_id
      and wm.user_id = auth.uid()
      and wm.role in ('owner', 'admin', 'manager', 'sales', 'marketing')
  ))
  with check (exists (
    select 1 from public.workspace_members wm
    where wm.organization_id = contacts.organization_id
      and wm.user_id = auth.uid()
      and wm.role in ('owner', 'admin', 'manager', 'sales', 'marketing')
  ));

create policy "Workspace members can view tasks"
  on public.tasks for select to authenticated
  using (public.is_org_member(organization_id));
create policy "Workspace editors can manage tasks"
  on public.tasks for all to authenticated
  using (exists (
    select 1 from public.workspace_members wm
    where wm.organization_id = tasks.organization_id
      and wm.user_id = auth.uid()
      and wm.role in ('owner', 'admin', 'manager', 'sales', 'marketing')
  ))
  with check (exists (
    select 1 from public.workspace_members wm
    where wm.organization_id = tasks.organization_id
      and wm.user_id = auth.uid()
      and wm.role in ('owner', 'admin', 'manager', 'sales', 'marketing')
  ));

create policy "Workspace members can view activities"
  on public.activities for select to authenticated
  using (public.is_org_member(organization_id));
create policy "Workspace editors can add activities"
  on public.activities for insert to authenticated
  with check (public.is_org_member(organization_id) and created_by = auth.uid());

create policy "Workspace admins can view audit history"
  on public.audit_logs for select to authenticated
  using (exists (
    select 1 from public.workspace_members wm
    where wm.organization_id = audit_logs.organization_id
      and wm.user_id = auth.uid()
      and wm.role in ('owner', 'admin', 'manager')
  ));

create policy "Workspace admins can view invitations"
  on public.workspace_invitations for select to authenticated
  using (exists (
    select 1 from public.workspace_members wm
    where wm.organization_id = workspace_invitations.organization_id
      and wm.user_id = auth.uid()
      and wm.role in ('owner', 'admin')
  ));

alter table public.companies enable row level security;
alter table public.contacts enable row level security;
alter table public.tasks enable row level security;
alter table public.activities enable row level security;
alter table public.audit_logs enable row level security;
alter table public.workspace_invitations enable row level security;

drop trigger if exists on_auth_user_accept_workspace_invitation on auth.users;
create trigger on_auth_user_accept_workspace_invitation
  after insert on auth.users
  for each row execute function public.accept_workspace_invitation();

drop trigger if exists companies_set_updated_at on public.companies;
create trigger companies_set_updated_at before update on public.companies
  for each row execute function public.set_updated_at();
drop trigger if exists contacts_set_updated_at on public.contacts;
create trigger contacts_set_updated_at before update on public.contacts
  for each row execute function public.set_updated_at();
drop trigger if exists leads_set_updated_at on public.leads;
create trigger leads_set_updated_at before update on public.leads
  for each row execute function public.set_updated_at();
drop trigger if exists tasks_set_updated_at on public.tasks;
create trigger tasks_set_updated_at before update on public.tasks
  for each row execute function public.set_updated_at();

drop trigger if exists companies_audit on public.companies;
create trigger companies_audit after insert or update or delete on public.companies
  for each row execute function public.record_crm_audit();
drop trigger if exists contacts_audit on public.contacts;
create trigger contacts_audit after insert or update or delete on public.contacts
  for each row execute function public.record_crm_audit();
drop trigger if exists leads_audit on public.leads;
create trigger leads_audit after insert or update or delete on public.leads
  for each row execute function public.record_crm_audit();
drop trigger if exists tasks_audit on public.tasks;
create trigger tasks_audit after insert or update or delete on public.tasks
  for each row execute function public.record_crm_audit();

commit;
