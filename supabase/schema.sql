-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- 1. Organizations (Workspaces)
create table public.organizations (
  id uuid default uuid_generate_v4() primary key,
  name text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 2. Profiles (Users)
create table public.profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  full_name text,
  avatar_url text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 3. Workspace Members
create type public.member_role as enum ('owner', 'admin', 'manager', 'sales', 'marketing', 'viewer');

create table public.workspace_members (
  id uuid default uuid_generate_v4() primary key,
  organization_id uuid references public.organizations(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  role public.member_role default 'viewer'::public.member_role not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique(organization_id, user_id)
);

-- 4. Leads
create type public.lead_status as enum ('new', 'contacted', 'qualified', 'proposal', 'negotiation', 'won', 'lost');

create table public.leads (
  id uuid default uuid_generate_v4() primary key,
  organization_id uuid references public.organizations(id) on delete cascade not null,
  name text not null,
  email text,
  phone text,
  source text,
  service text,
  status public.lead_status default 'new'::public.lead_status not null,
  score integer default 0,
  owner_id uuid references public.profiles(id) on delete set null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Row Level Security (RLS) Configuration

-- Helper function to check if a user is a member of an organization
create or replace function public.is_org_member(org_id uuid)
returns boolean
language sql security definer set search_path = public
as $$
  select exists (
    select 1 from workspace_members
    where organization_id = org_id
    and user_id = auth.uid()
  );
$$;

-- Enable RLS
alter table public.organizations enable row level security;
alter table public.profiles enable row level security;
alter table public.workspace_members enable row level security;
alter table public.leads enable row level security;

-- Organizations Policies
create policy "Users can view their own organizations"
  on public.organizations for select
  to authenticated
  using (public.is_org_member(id));

create policy "Users can create organizations"
  on public.organizations for insert
  to authenticated
  with check (true);

-- Profiles Policies
create policy "Users can view profiles in their organization"
  on public.profiles for select
  to authenticated
  using (
    exists (
      select 1 from workspace_members wm1
      join workspace_members wm2 on wm1.organization_id = wm2.organization_id
      where wm1.user_id = auth.uid() and wm2.user_id = profiles.id
    )
    or id = auth.uid()
  );

create policy "Users can update their own profile"
  on public.profiles for update
  to authenticated
  using (id = auth.uid());

-- Workspace Members Policies
create policy "Members can view other members in their organization"
  on public.workspace_members for select
  to authenticated
  using (public.is_org_member(organization_id));

create policy "Only owners/admins can insert members"
  on public.workspace_members for insert
  to authenticated
  with check (
    exists (
      select 1 from workspace_members
      where organization_id = workspace_members.organization_id
      and user_id = auth.uid()
      and role in ('owner', 'admin')
    )
  );

-- Leads Policies
create policy "Members can view organization leads"
  on public.leads for select
  to authenticated
  using (public.is_org_member(organization_id));

create policy "Members can insert organization leads"
  on public.leads for insert
  to authenticated
  with check (public.is_org_member(organization_id));

create policy "Members can update organization leads"
  on public.leads for update
  to authenticated
  using (public.is_org_member(organization_id))
  with check (public.is_org_member(organization_id));

-- Trigger to create a profile when a new auth user is created
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'avatar_url')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
