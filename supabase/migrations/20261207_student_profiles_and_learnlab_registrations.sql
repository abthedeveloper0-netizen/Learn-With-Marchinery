-- ============================================================================
-- Student Profile Details + LearnLab Registration Form Storage
-- ============================================================================

-- 1. Extend profiles with student academic & contact fields
alter table public.profiles
  add column if not exists gender text not null default '',
  add column if not exists institution text not null default '',
  add column if not exists department text not null default '',
  add column if not exists level text not null default '',
  add column if not exists whatsapp_number text not null default '',
  add column if not exists phone_number text not null default '';

-- 2. Update handle_new_user trigger to persist signup metadata into profiles
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (
    id,
    full_name,
    avatar_url,
    role,
    gender,
    institution,
    department,
    level,
    whatsapp_number,
    phone_number
  )
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(coalesce(new.email, ''), '@', 1)),
    new.raw_user_meta_data ->> 'avatar_url',
    case
      when lower(coalesce(new.email, '')) = 'abthedeveloper0@gmail.com' then 'developer'
      else 'student'
    end,
    coalesce(new.raw_user_meta_data ->> 'gender', ''),
    coalesce(new.raw_user_meta_data ->> 'institution', ''),
    coalesce(new.raw_user_meta_data ->> 'department', ''),
    coalesce(new.raw_user_meta_data ->> 'level', ''),
    coalesce(new.raw_user_meta_data ->> 'whatsapp_number', ''),
    coalesce(new.raw_user_meta_data ->> 'phone_number', '')
  )
  on conflict (id) do update set
    full_name = coalesce(nullif(excluded.full_name, ''), public.profiles.full_name),
    gender = coalesce(nullif(excluded.gender, ''), public.profiles.gender),
    institution = coalesce(nullif(excluded.institution, ''), public.profiles.institution),
    department = coalesce(nullif(excluded.department, ''), public.profiles.department),
    level = coalesce(nullif(excluded.level, ''), public.profiles.level),
    whatsapp_number = coalesce(nullif(excluded.whatsapp_number, ''), public.profiles.whatsapp_number),
    phone_number = coalesce(nullif(excluded.phone_number, ''), public.profiles.phone_number);
  return new;
end;
$$;

-- 3. LearnLab Student Registrations table
create table if not exists public.learnlab_registrations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  full_name text not null,
  gender text not null,
  institution text not null,
  department text not null,
  level text not null,
  whatsapp_number text not null,
  email text not null,
  phone_number text not null default '',
  lesson_mode text not null check (lesson_mode in ('Physical', 'Online', 'Both')),
  tutorial_format text not null check (tutorial_format in ('Physical', 'Online')),
  attended_before boolean not null default false,
  referral_source text not null default '',
  selected_courses text[] not null default '{}',
  other_courses text not null default '',
  expectation text not null default '',
  payment_status text not null check (payment_status in ('Paid', 'Yet to Pay')),
  payment_receipt_url text,
  payment_reference text not null default '',
  additional_info text not null default '',
  agreed_terms boolean not null default false,
  confirmed_accuracy boolean not null default false,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

create index if not exists idx_learnlab_registrations_user
  on public.learnlab_registrations (user_id, created_at desc);

alter table public.learnlab_registrations enable row level security;

drop policy if exists "Anyone can submit learnlab registration" on public.learnlab_registrations;
create policy "Anyone can submit learnlab registration"
  on public.learnlab_registrations for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Students read own learnlab registrations" on public.learnlab_registrations;
create policy "Students read own learnlab registrations"
  on public.learnlab_registrations for select
  to authenticated
  using (user_id = auth.uid() or public.is_instructor());

drop policy if exists "Instructors manage learnlab registrations" on public.learnlab_registrations;
create policy "Instructors manage learnlab registrations"
  on public.learnlab_registrations for update
  to authenticated
  using (public.is_instructor())
  with check (public.is_instructor());

-- 4. Payment receipts storage bucket
insert into storage.buckets (id, name, public)
values ('payment-receipts', 'payment-receipts', false)
on conflict (id) do nothing;

drop policy if exists "Upload payment receipts" on storage.objects;
create policy "Upload payment receipts"
  on storage.objects for insert
  to anon, authenticated
  with check (bucket_id = 'payment-receipts');

drop policy if exists "Instructors read payment receipts" on storage.objects;
create policy "Instructors read payment receipts"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'payment-receipts' and public.is_instructor());
