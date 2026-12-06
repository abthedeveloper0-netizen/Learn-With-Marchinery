-- ============================================================================
-- Incremental Migration: Course-Scoped Instructor Access & Owner-Only Creation
-- Run this in Supabase Dashboard -> SQL Editor on an already-initialized DB
-- ============================================================================

create table if not exists public.course_instructors (
  course_id uuid not null references public.courses(id) on delete cascade,
  instructor_id uuid not null references public.profiles(id) on delete cascade,
  assigned_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (course_id, instructor_id)
);

create index if not exists idx_course_instructors_instructor
  on public.course_instructors (instructor_id, course_id);

create or replace function public.can_instruct_course(target_course_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_owner()
  or exists (
    select 1
    from public.profiles p
    join public.course_instructors ci on ci.instructor_id = p.id
    where p.id = auth.uid()
      and p.role = 'instructor'
      and ci.course_id = target_course_id
  );
$$;

grant select, insert, update, delete on public.course_instructors to authenticated;
grant all on public.course_instructors to service_role;
grant execute on function public.can_instruct_course(uuid) to anon, authenticated, service_role;

alter table public.course_instructors enable row level security;

drop policy if exists "Owners manage course_instructors" on public.course_instructors;
create policy "Owners manage course_instructors"
  on public.course_instructors for all
  to authenticated
  using (public.is_owner())
  with check (public.is_owner());

drop policy if exists "Instructors read own course assignments" on public.course_instructors;
create policy "Instructors read own course assignments"
  on public.course_instructors for select
  to authenticated
  using (instructor_id = auth.uid() or public.is_owner());

-- Courses: owners create/delete; owners + assigned instructors update; published or assigned visible
drop policy if exists "Public can view published courses" on public.courses;
create policy "Public can view published courses"
  on public.courses for select
  to anon, authenticated
  using (is_published = true or public.can_instruct_course(id));

drop policy if exists "Instructors manage courses" on public.courses;
drop policy if exists "Owners create courses" on public.courses;
create policy "Owners create courses"
  on public.courses for insert
  to authenticated
  with check (public.is_owner());

drop policy if exists "Owners and assigned instructors update courses" on public.courses;
create policy "Owners and assigned instructors update courses"
  on public.courses for update
  to authenticated
  using (public.can_instruct_course(id))
  with check (public.can_instruct_course(id));

drop policy if exists "Owners delete courses" on public.courses;
create policy "Owners delete courses"
  on public.courses for delete
  to authenticated
  using (public.is_owner());

-- Modules & Lessons
drop policy if exists "Public can view modules of published courses" on public.modules;
create policy "Public can view modules of published courses"
  on public.modules for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.courses c
      where c.id = modules.course_id and (c.is_published = true or public.can_instruct_course(c.id))
    )
  );

drop policy if exists "Instructors manage modules" on public.modules;
create policy "Instructors manage modules"
  on public.modules for all
  to authenticated
  using (public.can_instruct_course(course_id))
  with check (public.can_instruct_course(course_id));

drop policy if exists "Public sees free preview lessons; authenticated sees all published lessons" on public.lessons;
create policy "Public sees free preview lessons; authenticated sees all published lessons"
  on public.lessons for select
  to anon, authenticated
  using (
    public.can_instruct_course(course_id)
    or (
      exists (select 1 from public.courses c where c.id = lessons.course_id and c.is_published = true)
      and (is_free_preview = true or auth.uid() is not null)
    )
  );

drop policy if exists "Instructors manage lessons" on public.lessons;
create policy "Instructors manage lessons"
  on public.lessons for all
  to authenticated
  using (public.can_instruct_course(course_id))
  with check (public.can_instruct_course(course_id));

-- Progress & Comments
drop policy if exists "Users manage own lesson progress" on public.lesson_progress;
create policy "Users manage own lesson progress"
  on public.lesson_progress for all
  to authenticated
  using (auth.uid() = user_id or public.can_instruct_course(course_id))
  with check (auth.uid() = user_id or public.can_instruct_course(course_id));

drop policy if exists "Users delete own comments or instructor moderates" on public.lesson_comments;
create policy "Users delete own comments or instructor moderates"
  on public.lesson_comments for delete
  to authenticated
  using (
    auth.uid() = user_id
    or exists (
      select 1 from public.lessons l
      where l.id = lesson_comments.lesson_id and public.can_instruct_course(l.course_id)
    )
  );

-- Materials
drop policy if exists "Authenticated users read materials" on public.materials;
create policy "Authenticated users read materials"
  on public.materials for select
  to authenticated
  using (
    public.can_instruct_course(course_id)
    or exists (select 1 from public.courses c where c.id = materials.course_id and c.is_published = true)
  );

drop policy if exists "Instructors manage materials" on public.materials;
create policy "Instructors manage materials"
  on public.materials for all
  to authenticated
  using (public.can_instruct_course(course_id))
  with check (public.can_instruct_course(course_id));

-- Mock Exams, Questions & Attempts
drop policy if exists "Authenticated users read published mock exams" on public.mock_exams;
create policy "Authenticated users read published mock exams"
  on public.mock_exams for select
  to authenticated
  using (is_published = true or public.can_instruct_course(course_id));

drop policy if exists "Instructors manage mock exams" on public.mock_exams;
create policy "Instructors manage mock exams"
  on public.mock_exams for all
  to authenticated
  using (public.can_instruct_course(course_id))
  with check (public.can_instruct_course(course_id));

drop policy if exists "Only instructors read/write mock questions directly" on public.mock_questions;
create policy "Only instructors read/write mock questions directly"
  on public.mock_questions for all
  to authenticated
  using (public.can_instruct_course(course_id))
  with check (public.can_instruct_course(course_id));

drop policy if exists "Users read own mock attempts; instructors read all" on public.mock_attempts;
create policy "Users read own mock attempts; instructors read all"
  on public.mock_attempts for select
  to authenticated
  using (auth.uid() = user_id or public.can_instruct_course(course_id));

-- Shared Course Chat
drop policy if exists "Instructors pin/update course messages" on public.course_messages;
create policy "Instructors pin/update course messages"
  on public.course_messages for update
  to authenticated
  using (public.can_instruct_course(course_id))
  with check (public.can_instruct_course(course_id));

drop policy if exists "Users delete own messages or instructor moderates" on public.course_messages;
create policy "Users delete own messages or instructor moderates"
  on public.course_messages for delete
  to authenticated
  using (auth.uid() = user_id or public.can_instruct_course(course_id));

-- Live Sessions
drop policy if exists "Instructors manage live sessions" on public.live_sessions;
create policy "Instructors manage live sessions"
  on public.live_sessions for all
  to authenticated
  using (public.can_instruct_course(course_id))
  with check (public.can_instruct_course(course_id));
