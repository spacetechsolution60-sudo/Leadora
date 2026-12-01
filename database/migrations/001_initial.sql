create table if not exists public."user" (
  id text primary key,
  name text not null,
  email text not null unique,
  "emailVerified" boolean not null default false,
  image text,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);

create table if not exists public."session" (
  id text primary key,
  "expiresAt" timestamptz not null,
  token text not null unique,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null,
  "ipAddress" text,
  "userAgent" text,
  "userId" text not null references public."user"(id) on delete cascade
);

create table if not exists public.account (
  id text primary key,
  "accountId" text not null,
  "providerId" text not null,
  "userId" text not null references public."user"(id) on delete cascade,
  "accessToken" text,
  "refreshToken" text,
  "idToken" text,
  "accessTokenExpiresAt" timestamptz,
  "refreshTokenExpiresAt" timestamptz,
  scope text,
  password text,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null
);

create table if not exists public.verification (
  id text primary key,
  identifier text not null,
  value text not null,
  "expiresAt" timestamptz not null,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);

create index if not exists session_user_id_idx on public."session"("userId");
create index if not exists account_user_id_idx on public.account("userId");
create index if not exists verification_identifier_idx on public.verification(identifier);

create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 2 and 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.workspace_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id text not null references public."user"(id) on delete cascade,
  role text not null default 'viewer' check (role in ('owner', 'admin', 'manager', 'sales', 'marketing', 'viewer')),
  created_at timestamptz not null default now(),
  unique (organization_id, user_id)
);

create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  website text,
  industry text,
  phone text,
  email text,
  address text,
  owner_id text references public."user"(id) on delete set null,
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
  owner_id text references public."user"(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, organization_id),
  foreign key (company_id, organization_id) references public.companies(id, organization_id) on delete set null (company_id)
);

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  company_id uuid,
  contact_id uuid,
  name text not null,
  email text,
  phone text,
  source text,
  service text,
  status text not null default 'new' check (status in ('new', 'contacted', 'qualified', 'proposal', 'negotiation', 'won', 'lost')),
  score integer not null default 0 check (score between 0 and 100),
  value numeric(14, 2) not null default 0 check (value >= 0),
  notes text,
  owner_id text references public."user"(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, organization_id),
  foreign key (company_id, organization_id) references public.companies(id, organization_id) on delete set null (company_id),
  foreign key (contact_id, organization_id) references public.contacts(id, organization_id) on delete set null (contact_id)
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  title text not null,
  description text,
  status text not null default 'open' check (status in ('open', 'in_progress', 'completed', 'cancelled')),
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high', 'urgent')),
  due_at timestamptz,
  assignee_id text references public."user"(id) on delete set null,
  created_by text references public."user"(id) on delete set null,
  lead_id uuid,
  contact_id uuid,
  company_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (lead_id, organization_id) references public.leads(id, organization_id) on delete cascade,
  foreign key (contact_id, organization_id) references public.contacts(id, organization_id) on delete cascade,
  foreign key (company_id, organization_id) references public.companies(id, organization_id) on delete cascade
);

create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  lead_id uuid,
  contact_id uuid,
  company_id uuid,
  activity_type text not null check (activity_type in ('note', 'call', 'email', 'meeting', 'status_change')),
  body text not null,
  created_by text references public."user"(id) on delete set null,
  created_at timestamptz not null default now(),
  foreign key (lead_id, organization_id) references public.leads(id, organization_id) on delete cascade,
  foreign key (contact_id, organization_id) references public.contacts(id, organization_id) on delete cascade,
  foreign key (company_id, organization_id) references public.companies(id, organization_id) on delete cascade,
  check (((lead_id is not null)::integer + (contact_id is not null)::integer + (company_id is not null)::integer) = 1)
);

create table if not exists public.audit_logs (
  id bigint generated always as identity primary key,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  actor_id text references public."user"(id) on delete set null,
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
  role text not null check (role in ('admin', 'manager', 'sales', 'marketing', 'viewer')),
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  invited_by text references public."user"(id) on delete set null,
  expires_at timestamptz not null default now() + interval '7 days',
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.platform_payments (
  id uuid primary key default gen_random_uuid(),
  user_id text references public."user"(id) on delete set null,
  organization_id uuid references public.organizations(id) on delete set null,
  razorpay_order_id text unique,
  razorpay_payment_id text unique,
  amount_paise bigint not null check (amount_paise > 0),
  currency text not null default 'INR' check (currency = 'INR'),
  status text not null default 'created' check (status in ('created', 'authorized', 'captured', 'failed', 'refunded')),
  description text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  captured_at timestamptz
);

create table if not exists public.payment_webhook_events (
  id text primary key,
  event_type text not null,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  processing_error text
);

create index if not exists workspace_members_user_idx on public.workspace_members(user_id);
create index if not exists companies_org_name_idx on public.companies(organization_id, name);
create index if not exists contacts_org_name_idx on public.contacts(organization_id, last_name, first_name);
create index if not exists leads_org_status_created_idx on public.leads(organization_id, status, created_at desc);
create index if not exists leads_org_owner_idx on public.leads(organization_id, owner_id);
create index if not exists tasks_org_due_status_idx on public.tasks(organization_id, status, due_at);
create index if not exists activities_org_created_idx on public.activities(organization_id, created_at desc);
create index if not exists audit_logs_org_created_idx on public.audit_logs(organization_id, created_at desc);
create index if not exists invitations_org_created_idx on public.workspace_invitations(organization_id, created_at desc);
create index if not exists platform_payments_status_created_idx on public.platform_payments(status, created_at desc);
create index if not exists platform_payments_org_created_idx on public.platform_payments(organization_id, created_at desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger organizations_set_updated_at before update on public.organizations for each row execute function public.set_updated_at();
create trigger companies_set_updated_at before update on public.companies for each row execute function public.set_updated_at();
create trigger contacts_set_updated_at before update on public.contacts for each row execute function public.set_updated_at();
create trigger leads_set_updated_at before update on public.leads for each row execute function public.set_updated_at();
create trigger tasks_set_updated_at before update on public.tasks for each row execute function public.set_updated_at();
create trigger platform_payments_set_updated_at before update on public.platform_payments for each row execute function public.set_updated_at();