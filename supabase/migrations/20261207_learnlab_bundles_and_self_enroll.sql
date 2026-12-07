-- ============================================================================
-- LearnLab Bundles, Open Paid Self-Enrollment & Agreement-Violation Removal
-- ============================================================================

-- 1. LearnLab Bundles (one bundle contains multiple courses)
create table if not exists public.learnlab_bundles (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  description text not null default '',
  price_label text not null default '₦3,000',
  whatsapp_url text,
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Courses included in each LearnLab Bundle
create table if not exists public.learnlab_bundle_courses (
  bundle_id uuid not null references public.learnlab_bundles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (bundle_id, course_id)
);

-- 3. Bundle enrollments (open to any paying user; owner may remove for terms violation)
create table if not exists public.learnlab_bundle_enrollments (
  id uuid primary key default gen_random_uuid(),
  bundle_id uuid not null references public.learnlab_bundles(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'active' check (status in ('active', 'removed')),
  registration_id uuid references public.learnlab_registrations(id) on delete set null,
  removal_reason text not null default '',
  removed_by uuid references public.profiles(id) on delete set null,
  removed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (bundle_id, user_id)
);

create index if not exists idx_learnlab_bundle_enrollments_user
  on public.learnlab_bundle_enrollments (user_id, status);

-- 4. Link registrations to a bundle & require authenticated accounts
alter table public.learnlab_registrations
  add column if not exists bundle_id uuid references public.learnlab_bundles(id) on delete set null;

-- 5. RLS
alter table public.learnlab_bundles enable row level security;
alter table public.learnlab_bundle_courses enable row level security;
alter table public.learnlab_bundle_enrollments enable row level security;

drop policy if exists "Authenticated read learnlab bundles" on public.learnlab_bundles;
create policy "Authenticated read learnlab bundles"
  on public.learnlab_bundles for select
  to authenticated
  using (true);

drop policy if exists "Instructors manage learnlab bundles" on public.learnlab_bundles;
create policy "Instructors manage learnlab bundles"
  on public.learnlab_bundles for all
  to authenticated
  using (public.is_instructor())
  with check (public.is_instructor());

drop policy if exists "Authenticated read learnlab bundle courses" on public.learnlab_bundle_courses;
create policy "Authenticated read learnlab bundle courses"
  on public.learnlab_bundle_courses for select
  to authenticated
  using (true);

drop policy if exists "Instructors manage learnlab bundle courses" on public.learnlab_bundle_courses;
create policy "Instructors manage learnlab bundle courses"
  on public.learnlab_bundle_courses for all
  to authenticated
  using (public.is_instructor())
  with check (public.is_instructor());

drop policy if exists "Students read own bundle enrollments" on public.learnlab_bundle_enrollments;
create policy "Students read own bundle enrollments"
  on public.learnlab_bundle_enrollments for select
  to authenticated
  using (user_id = auth.uid() or public.is_instructor());

drop policy if exists "Instructors manage bundle enrollments" on public.learnlab_bundle_enrollments;
create policy "Instructors manage bundle enrollments"
  on public.learnlab_bundle_enrollments for all
  to authenticated
  using (public.is_instructor())
  with check (public.is_instructor());

-- Restrict LearnLab registration inserts to authenticated users with accounts
drop policy if exists "Anyone can submit learnlab registration" on public.learnlab_registrations;
create policy "Authenticated users submit learnlab registration"
  on public.learnlab_registrations for insert
  to authenticated
  with check (user_id = auth.uid());

-- Restrict payment receipts upload to authenticated users
drop policy if exists "Upload payment receipts" on storage.objects;
create policy "Upload payment receipts"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'payment-receipts');

-- 6. Seed default LearnLab Bundle containing all current LearnLab courses
insert into public.learnlab_bundles (title, slug, description, price_label, is_active, sort_order)
values (
  'LearnLab Semester Bundle',
  'learnlab-semester-bundle',
  'All-in-one LearnLab cohort bundle with interactive course chat, voice notes, live revision classes, and past question walkthroughs across multiple engineering courses.',
  '₦3,000',
  true,
  1
)
on conflict (slug) do nothing;

insert into public.learnlab_bundle_courses (bundle_id, course_id)
select b.id, c.id
from public.learnlab_bundles b
cross join public.courses c
where b.slug = 'learnlab-semester-bundle'
  and c.access_type = 'learnlab'
on conflict do nothing;
