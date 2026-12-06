-- ============================================================================
-- Learn With Marchinery — Complete PostgreSQL Schema, Indexes, Storage & RPCs
-- Run this file FIRST in Supabase Dashboard -> SQL Editor
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Profiles & Role Management
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  avatar_url text,
  role text not null default 'student' check (role in ('student', 'instructor', 'owner', 'developer')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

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

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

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

-- ----------------------------------------------------------------------------
-- 2. Courses, Modules, Lessons & Progress
-- ----------------------------------------------------------------------------
create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  course_code text not null default '',
  title text not null,
  subtitle text not null default '',
  description text not null default '',
  cover_image_url text,
  intro_youtube_id text,
  category text not null default 'General',
  level text not null default '100 Level',
  is_published boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.course_instructors (
  course_id uuid not null references public.courses(id) on delete cascade,
  instructor_id uuid not null references public.profiles(id) on delete cascade,
  assigned_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (course_id, instructor_id)
);

create table if not exists public.modules (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  description text not null default '',
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.modules(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  youtube_id text not null,
  duration_seconds int not null default 0,
  summary text not null default '',
  is_free_preview boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.lesson_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  completed boolean not null default true,
  updated_at timestamptz not null default now(),
  unique (user_id, lesson_id)
);

create table if not exists public.lesson_comments (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  parent_id uuid references public.lesson_comments(id) on delete cascade,
  body text not null check (char_length(trim(body)) > 0),
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 3. Study Materials & Past Questions Hub
-- ----------------------------------------------------------------------------
create table if not exists public.materials (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  module_id uuid references public.modules(id) on delete set null,
  title text not null,
  category text not null default 'study_material' check (category in ('study_material', 'past_question')),
  year int,
  topic text not null default 'General',
  file_url text not null,
  file_size_bytes bigint not null default 0,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 4. Mock Exams, Questions & Refresh-Safe Attempts
-- ----------------------------------------------------------------------------
create table if not exists public.mock_exams (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  description text not null default '',
  duration_minutes int not null default 30 check (duration_minutes > 0),
  pass_percentage int not null default 50 check (pass_percentage between 0 and 100),
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.mock_questions (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  exam_id uuid references public.mock_exams(id) on delete set null,
  topic text not null default 'General',
  year int,
  question_text text not null,
  diagram_url text,
  options jsonb not null, -- e.g. [{"key":"A","text":"..."},{"key":"B","text":"..."}]
  correct_option text not null,
  explanation text not null default '',
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.mock_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  exam_id uuid references public.mock_exams(id) on delete set null,
  course_id uuid not null references public.courses(id) on delete cascade,
  question_ids uuid[] not null,
  answers jsonb not null default '{}'::jsonb,
  status text not null default 'in_progress' check (status in ('in_progress', 'submitted')),
  started_at timestamptz not null default now(),
  expires_at timestamptz not null,
  submitted_at timestamptz,
  score int,
  total_questions int not null default 0,
  percentage numeric(5,2),
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 5. Shared Course-Scoped Chat & Live Sessions
-- ----------------------------------------------------------------------------
create table if not exists public.course_messages (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(trim(body)) > 0),
  is_pinned boolean not null default false,
  mentions_teacher boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.live_sessions (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  description text not null default '',
  scheduled_at timestamptz not null,
  duration_minutes int not null default 60,
  provider text not null default 'youtube_live' check (provider in ('youtube_live', 'google_meet', 'jitsi')),
  meeting_url text not null,
  replay_youtube_id text,
  status text not null default 'upcoming' check (status in ('upcoming', 'live', 'ended')),
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 6. Indexes
-- ----------------------------------------------------------------------------
create index if not exists idx_courses_published_order on public.courses (is_published, sort_order);
create index if not exists idx_course_instructors_instructor on public.course_instructors (instructor_id, course_id);
create index if not exists idx_modules_course_order on public.modules (course_id, sort_order);
create index if not exists idx_lessons_module_order on public.lessons (module_id, sort_order);
create index if not exists idx_lessons_course on public.lessons (course_id);
create index if not exists idx_lesson_progress_user_course on public.lesson_progress (user_id, course_id);
create index if not exists idx_lesson_comments_lesson_created on public.lesson_comments (lesson_id, created_at desc);
create index if not exists idx_materials_course_filters on public.materials (course_id, category, year, topic);
create index if not exists idx_mock_questions_course_filters on public.mock_questions (course_id, exam_id, topic, year);
create index if not exists idx_mock_attempts_user_course on public.mock_attempts (user_id, course_id, created_at desc);
create index if not exists idx_course_messages_course_created_desc on public.course_messages (course_id, created_at desc);
create index if not exists idx_live_sessions_course_scheduled on public.live_sessions (course_id, scheduled_at asc);

-- ----------------------------------------------------------------------------
-- 7. Realtime Publication
-- ----------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'course_messages'
  ) then
    alter publication supabase_realtime add table public.course_messages;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'lesson_comments'
  ) then
    alter publication supabase_realtime add table public.lesson_comments;
  end if;
end $$;

-- ----------------------------------------------------------------------------
-- 8. Storage Buckets
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('course-media', 'course-media', true)
on conflict (id) do update set public = true;

insert into storage.buckets (id, name, public)
values ('learning-materials', 'learning-materials', false)
on conflict (id) do update set public = false;

-- ----------------------------------------------------------------------------
-- 9. Server-Side Mock Exam RPC Functions (Refresh-Safe Timer & Grading)
-- ----------------------------------------------------------------------------
create or replace function public.start_mock_attempt(
  p_course_id uuid,
  p_exam_id uuid default null,
  p_topic text default null,
  p_year int default null,
  p_limit int default 20,
  p_duration_minutes int default 30
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_attempt public.mock_attempts%rowtype;
  v_duration int := coalesce(p_duration_minutes, 30);
  v_question_ids uuid[];
  v_questions jsonb;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  -- Resume existing active attempt for fixed mock_exam if not expired
  if p_exam_id is not null then
    select duration_minutes into v_duration
    from public.mock_exams
    where id = p_exam_id and course_id = p_course_id;

    select * into v_attempt
    from public.mock_attempts
    where user_id = v_user_id
      and exam_id = p_exam_id
      and status = 'in_progress'
      and expires_at > now()
    order by created_at desc
    limit 1;
  end if;

  if v_attempt.id is null then
    if p_exam_id is not null then
      select array_agg(q.id order by q.sort_order, q.created_at)
      into v_question_ids
      from public.mock_questions q
      where q.exam_id = p_exam_id and q.course_id = p_course_id;
    else
      select array_agg(sub.id)
      into v_question_ids
      from (
        select q.id
        from public.mock_questions q
        where q.course_id = p_course_id
          and (p_topic is null or q.topic = p_topic)
          and (p_year is null or q.year = p_year)
        order by random()
        limit greatest(1, least(coalesce(p_limit, 20), 100))
      ) sub;
    end if;

    if v_question_ids is null or array_length(v_question_ids, 1) = 0 then
      raise exception 'No mock questions available for the selected filters';
    end if;

    insert into public.mock_attempts (
      user_id, exam_id, course_id, question_ids, answers, status,
      started_at, expires_at, total_questions
    )
    values (
      v_user_id, p_exam_id, p_course_id, v_question_ids, '{}'::jsonb, 'in_progress',
      now(), now() + make_interval(mins => greatest(1, v_duration)),
      array_length(v_question_ids, 1)
    )
    returning * into v_attempt;
  end if;

  -- Return questions WITHOUT correct_option or explanation
  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id', q.id,
      'topic', q.topic,
      'year', q.year,
      'question_text', q.question_text,
      'diagram_url', q.diagram_url,
      'options', q.options
    )
    order by array_position(v_attempt.question_ids, q.id)
  ), '[]'::jsonb)
  into v_questions
  from public.mock_questions q
  where q.id = any(v_attempt.question_ids);

  return jsonb_build_object(
    'attempt', jsonb_build_object(
      'id', v_attempt.id,
      'exam_id', v_attempt.exam_id,
      'course_id', v_attempt.course_id,
      'answers', v_attempt.answers,
      'status', v_attempt.status,
      'started_at', v_attempt.started_at,
      'expires_at', v_attempt.expires_at,
      'total_questions', v_attempt.total_questions
    ),
    'questions', v_questions
  );
end;
$$;

create or replace function public.save_mock_answer(
  p_attempt_id uuid,
  p_question_id uuid,
  p_selected_option text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_attempt public.mock_attempts%rowtype;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  select * into v_attempt
  from public.mock_attempts
  where id = p_attempt_id and user_id = v_user_id;

  if v_attempt.id is null then
    raise exception 'Attempt not found';
  end if;

  if v_attempt.status <> 'in_progress' then
    raise exception 'Attempt has already been submitted';
  end if;

  if now() > v_attempt.expires_at + interval '15 seconds' then
    raise exception 'Exam time has expired';
  end if;

  update public.mock_attempts
  set answers = jsonb_set(coalesce(answers, '{}'::jsonb), array[p_question_id::text], to_jsonb(p_selected_option), true)
  where id = p_attempt_id
  returning * into v_attempt;

  return jsonb_build_object('ok', true, 'answers', v_attempt.answers);
end;
$$;

create or replace function public.submit_mock_attempt(
  p_attempt_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_attempt public.mock_attempts%rowtype;
  v_score int := 0;
  v_total int := 0;
  v_percentage numeric(5,2) := 0;
  v_review jsonb;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  select * into v_attempt
  from public.mock_attempts
  where id = p_attempt_id and user_id = v_user_id;

  if v_attempt.id is null then
    raise exception 'Attempt not found';
  end if;

  if v_attempt.status = 'in_progress' then
    select
      count(*) filter (where (v_attempt.answers ->> q.id::text) = q.correct_option),
      count(*)
    into v_score, v_total
    from public.mock_questions q
    where q.id = any(v_attempt.question_ids);

    v_percentage := case when v_total > 0 then round((v_score::numeric / v_total::numeric) * 100, 2) else 0 end;

    update public.mock_attempts
    set
      status = 'submitted',
      submitted_at = now(),
      score = v_score,
      total_questions = v_total,
      percentage = v_percentage
    where id = p_attempt_id
    returning * into v_attempt;
  end if;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id', q.id,
      'topic', q.topic,
      'year', q.year,
      'question_text', q.question_text,
      'diagram_url', q.diagram_url,
      'options', q.options,
      'selected_option', v_attempt.answers ->> q.id::text,
      'correct_option', q.correct_option,
      'is_correct', (v_attempt.answers ->> q.id::text) = q.correct_option,
      'explanation', q.explanation
    )
    order by array_position(v_attempt.question_ids, q.id)
  ), '[]'::jsonb)
  into v_review
  from public.mock_questions q
  where q.id = any(v_attempt.question_ids);

  return jsonb_build_object(
    'attempt', jsonb_build_object(
      'id', v_attempt.id,
      'exam_id', v_attempt.exam_id,
      'course_id', v_attempt.course_id,
      'status', v_attempt.status,
      'started_at', v_attempt.started_at,
      'expires_at', v_attempt.expires_at,
      'submitted_at', v_attempt.submitted_at,
      'score', v_attempt.score,
      'total_questions', v_attempt.total_questions,
      'percentage', v_attempt.percentage
    ),
    'review', v_review
  );
end;
$$;

create or replace function public.get_mock_attempt_review(
  p_attempt_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_attempt public.mock_attempts%rowtype;
  v_review jsonb;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  select * into v_attempt
  from public.mock_attempts
  where id = p_attempt_id
    and (user_id = v_user_id or public.is_instructor());

  if v_attempt.id is null then
    raise exception 'Attempt not found';
  end if;

  if v_attempt.status <> 'submitted' then
    raise exception 'Attempt is still in progress';
  end if;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id', q.id,
      'topic', q.topic,
      'year', q.year,
      'question_text', q.question_text,
      'diagram_url', q.diagram_url,
      'options', q.options,
      'selected_option', v_attempt.answers ->> q.id::text,
      'correct_option', q.correct_option,
      'is_correct', (v_attempt.answers ->> q.id::text) = q.correct_option,
      'explanation', q.explanation
    )
    order by array_position(v_attempt.question_ids, q.id)
  ), '[]'::jsonb)
  into v_review
  from public.mock_questions q
  where q.id = any(v_attempt.question_ids);

  return jsonb_build_object(
    'attempt', jsonb_build_object(
      'id', v_attempt.id,
      'exam_id', v_attempt.exam_id,
      'course_id', v_attempt.course_id,
      'status', v_attempt.status,
      'started_at', v_attempt.started_at,
      'expires_at', v_attempt.expires_at,
      'submitted_at', v_attempt.submitted_at,
      'score', v_attempt.score,
      'total_questions', v_attempt.total_questions,
      'percentage', v_attempt.percentage
    ),
    'review', v_review
  );
end;
$$;
