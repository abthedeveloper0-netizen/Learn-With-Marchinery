-- ============================================================================
-- Incremental Migration: Transparent Developer Role (Protected from Owner Edits)
-- Run this in Supabase Dashboard -> SQL Editor on an already-initialized DB
-- ============================================================================

-- 1. Allow 'developer' in profiles.role
alter table public.profiles
  drop constraint if exists profiles_role_check;

alter table public.profiles
  add constraint profiles_role_check
  check (role in ('student', 'instructor', 'owner', 'developer'));

-- 2. Role helper functions
create or replace function public.is_developer()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'developer'
  );
$$;

create or replace function public.is_instructor()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role in ('instructor', 'owner', 'developer')
  );
$$;

create or replace function public.is_owner()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role in ('owner', 'developer')
  );
$$;

grant execute on function public.is_developer() to anon, authenticated, service_role;

-- 3. Protect developer profiles from being modified or assigned by owners
drop policy if exists "Owners can manage all profiles" on public.profiles;
drop policy if exists "Developers and owners manage profiles" on public.profiles;
create policy "Developers and owners manage profiles"
  on public.profiles for all
  to authenticated
  using (
    public.is_developer()
    or (public.is_owner() and role <> 'developer')
  )
  with check (
    public.is_developer()
    or (public.is_owner() and role <> 'developer')
  );

-- 4. Ensure abthedeveloper0@gmail.com receives the developer role on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, avatar_url, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(coalesce(new.email, ''), '@', 1)),
    new.raw_user_meta_data ->> 'avatar_url',
    case
      when lower(coalesce(new.email, '')) = 'abthedeveloper0@gmail.com' then 'developer'
      else 'student'
    end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- 5. Promote abthedeveloper0@gmail.com immediately if already registered
insert into public.profiles (id, full_name, avatar_url, role)
select
  u.id,
  coalesce(u.raw_user_meta_data ->> 'full_name', split_part(coalesce(u.email, ''), '@', 1)),
  u.raw_user_meta_data ->> 'avatar_url',
  'developer'
from auth.users u
where lower(coalesce(u.email, '')) = 'abthedeveloper0@gmail.com'
on conflict (id) do update
set
  role = 'developer',
  updated_at = now();
