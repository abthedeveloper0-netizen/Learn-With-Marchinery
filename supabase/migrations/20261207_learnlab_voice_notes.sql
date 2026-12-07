-- ============================================================================
-- LearnLab (Paid Courses / Campaigns) + Voice Notes in Course Chat
-- ============================================================================

-- 1. Free vs LearnLab metadata on courses
alter table public.courses
  add column if not exists access_type text not null default 'free'
    check (access_type in ('free', 'learnlab')),
  add column if not exists price_label text not null default '',
  add column if not exists whatsapp_url text;

-- 2. Course enrollments for LearnLab paid cohorts
create table if not exists public.course_enrollments (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'active' check (status in ('active', 'pending')),
  granted_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (course_id, user_id)
);

create index if not exists idx_course_enrollments_course_user
  on public.course_enrollments (course_id, user_id);

alter table public.course_enrollments enable row level security;

drop policy if exists "Students read own enrollments" on public.course_enrollments;
create policy "Students read own enrollments"
  on public.course_enrollments for select
  to authenticated
  using (user_id = auth.uid() or public.can_instruct_course(course_id));

drop policy if exists "Instructors manage course enrollments" on public.course_enrollments;
create policy "Instructors manage course enrollments"
  on public.course_enrollments for all
  to authenticated
  using (public.can_instruct_course(course_id))
  with check (public.can_instruct_course(course_id));

-- 3. Voice notes support in course_messages
alter table public.course_messages
  add column if not exists message_type text not null default 'text'
    check (message_type in ('text', 'voice')),
  add column if not exists audio_url text,
  add column if not exists audio_duration_seconds int not null default 0;

-- 4. Voice notes storage bucket
insert into storage.buckets (id, name, public)
values ('voice-notes', 'voice-notes', true)
on conflict (id) do nothing;

drop policy if exists "Authenticated read voice-notes" on storage.objects;
create policy "Authenticated read voice-notes"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'voice-notes');

drop policy if exists "Authenticated upload voice-notes" on storage.objects;
create policy "Authenticated upload voice-notes"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'voice-notes');

drop policy if exists "Instructors or owners delete voice-notes" on storage.objects;
create policy "Instructors or owners delete voice-notes"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'voice-notes'
    and (owner = auth.uid() or public.is_instructor())
  );
