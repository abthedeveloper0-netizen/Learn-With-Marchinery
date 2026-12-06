-- ============================================================================
-- Learn With Marchinery — Row-Level Security (RLS) & Storage Policies
-- Run this file SECOND in Supabase Dashboard -> SQL Editor (after schema.sql)
-- ============================================================================

-- Ensure Supabase API roles have schema, table, sequence & function privileges
-- (RLS policies below still enforce row-level access for anon & authenticated)
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant select on all tables in schema public to anon;
grant usage, select on all sequences in schema public to anon, authenticated, service_role;
grant execute on all functions in schema public to anon, authenticated, service_role;

-- Enable RLS on all tables
alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.course_instructors enable row level security;
alter table public.modules enable row level security;
alter table public.lessons enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.lesson_comments enable row level security;
alter table public.materials enable row level security;
alter table public.mock_exams enable row level security;
alter table public.mock_questions enable row level security;
alter table public.mock_attempts enable row level security;
alter table public.course_messages enable row level security;
alter table public.live_sessions enable row level security;

-- ----------------------------------------------------------------------------
-- Profiles
-- ----------------------------------------------------------------------------
drop policy if exists "Profiles readable by authenticated users" on public.profiles;
create policy "Profiles readable by authenticated users"
  on public.profiles for select
  to authenticated
  using (true);

drop policy if exists "Users can update own profile name/avatar" on public.profiles;
create policy "Users can update own profile name/avatar"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select p.role from public.profiles p where p.id = auth.uid())
  );

drop policy if exists "Instructors can manage all profiles" on public.profiles;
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

-- ----------------------------------------------------------------------------
-- Course Instructors (Owner assigns; Instructors read own assignments)
-- ----------------------------------------------------------------------------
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

-- ----------------------------------------------------------------------------
-- Courses, Modules, Lessons (Hybrid Public Preview + Course-Scoped Studio)
-- ----------------------------------------------------------------------------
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

-- ----------------------------------------------------------------------------
-- Lesson Progress & Comments
-- ----------------------------------------------------------------------------
drop policy if exists "Users manage own lesson progress" on public.lesson_progress;
create policy "Users manage own lesson progress"
  on public.lesson_progress for all
  to authenticated
  using (auth.uid() = user_id or public.can_instruct_course(course_id))
  with check (auth.uid() = user_id or public.can_instruct_course(course_id));

drop policy if exists "Authenticated users view lesson comments" on public.lesson_comments;
create policy "Authenticated users view lesson comments"
  on public.lesson_comments for select
  to authenticated
  using (true);

drop policy if exists "Authenticated users post own lesson comments" on public.lesson_comments;
create policy "Authenticated users post own lesson comments"
  on public.lesson_comments for insert
  to authenticated
  with check (auth.uid() = user_id);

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

-- ----------------------------------------------------------------------------
-- Study Materials & Past Questions
-- ----------------------------------------------------------------------------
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

-- ----------------------------------------------------------------------------
-- Mock Exams, Questions & Attempts
-- ----------------------------------------------------------------------------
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

-- IMPORTANT: Only owners/assigned instructors can SELECT mock_questions directly (protects answer keys!)
-- Students fetch questions via start_mock_attempt() and review via submit_mock_attempt().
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

-- ----------------------------------------------------------------------------
-- Shared Course Chat
-- ----------------------------------------------------------------------------
drop policy if exists "Authenticated users read course messages" on public.course_messages;
create policy "Authenticated users read course messages"
  on public.course_messages for select
  to authenticated
  using (true);

drop policy if exists "Authenticated users send course messages" on public.course_messages;
create policy "Authenticated users send course messages"
  on public.course_messages for insert
  to authenticated
  with check (auth.uid() = user_id and is_pinned = false);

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

-- ----------------------------------------------------------------------------
-- Live Sessions
-- ----------------------------------------------------------------------------
drop policy if exists "Authenticated users read live sessions" on public.live_sessions;
create policy "Authenticated users read live sessions"
  on public.live_sessions for select
  to authenticated
  using (true);

drop policy if exists "Instructors manage live sessions" on public.live_sessions;
create policy "Instructors manage live sessions"
  on public.live_sessions for all
  to authenticated
  using (public.can_instruct_course(course_id))
  with check (public.can_instruct_course(course_id));

-- ----------------------------------------------------------------------------
-- Storage Policies (course-media & learning-materials)
-- ----------------------------------------------------------------------------
drop policy if exists "Public read course-media" on storage.objects;
create policy "Public read course-media"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'course-media');

drop policy if exists "Instructors write course-media" on storage.objects;
create policy "Instructors write course-media"
  on storage.objects for all
  to authenticated
  using (bucket_id = 'course-media' and public.is_instructor())
  with check (bucket_id = 'course-media' and public.is_instructor());

drop policy if exists "Authenticated read learning-materials" on storage.objects;
create policy "Authenticated read learning-materials"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'learning-materials');

drop policy if exists "Instructors write learning-materials" on storage.objects;
create policy "Instructors write learning-materials"
  on storage.objects for all
  to authenticated
  using (bucket_id = 'learning-materials' and public.is_instructor())
  with check (bucket_id = 'learning-materials' and public.is_instructor());
