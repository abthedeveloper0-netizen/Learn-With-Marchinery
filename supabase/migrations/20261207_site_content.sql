-- ============================================================================
-- Site Settings, Team Members, Newsletter & Contact Messages
-- Enables editing all landing page copy, team writeups/contacts, and social
-- media links directly from Owner/Developer Studio (/studio/site).
-- ============================================================================

create table if not exists public.site_settings (
  id text primary key default 'default',
  hero_badge text not null default 'AIPES 25/26 Brand of the Year',
  hero_title text not null default 'Learn with Marchinery: Making Learning Simpler, One Concept at a Time.',
  hero_subtitle text not null default 'We are an edubrand that helps students understand, apply, and excel through clear explanations, interactive tutorials, and exam-oriented learning experiences.',
  story_video_youtube_id text not null default '',
  about_story text not null default 'Learn with Marchinery is a student learning brand committed to transforming the way students learn. Founded on the belief that every student can excel with the right guidance, we simplify complex engineering, mathematics, and science concepts into practical, engaging, and easy-to-understand lessons.',
  about_founded text not null default 'Learn with Marchinery was established to bridge the gap between classroom teaching and student understanding. We recognized that many students struggle not because they lack ability, but because they need concepts explained in a simpler, more practical way.',
  about_mission text not null default 'To empower students through simplified, practical, and innovative learning experiences that foster deep understanding, academic excellence, and lifelong confidence in engineering, mathematics, and science.',
  about_vision text not null default 'To become Africa''s leading student-focused educational brand, recognized for transforming learning through excellence, innovation, and impactful academic support.',
  impact_stats jsonb not null default '[
    {"target": 15, "suffix": "+", "label": "Physical Tutorials Conducted"},
    {"target": 76, "suffix": "+", "label": "Students Reached"},
    {"target": 19, "suffix": "+", "label": "Online Tutorials Conducted"},
    {"target": 15, "suffix": "+", "label": "Courses Handled"},
    {"target": 7, "suffix": "+", "label": "Live Tutorial Sessions Organized"}
  ]'::jsonb,
  contact_phone text not null default '07012310010',
  contact_whatsapp text not null default 'https://wa.me/2347012310010',
  contact_email text not null default 'learnwithmarchinery@gmail.com',
  contact_location text not null default 'Federal University of Technology, Akure (FUTA) — Physical Classes',
  payment_details text not null default '7012310010 - Abdulquadri Ademokun - Palmpay',
  social_links jsonb not null default '{
    "instagram": "https://instagram.com/learnwithmarchinery",
    "tiktok": "https://tiktok.com/@learnwithmarchinery",
    "facebook": "https://facebook.com/learnwithmarchinery",
    "linkedin": "https://linkedin.com/company/learnwithmarchinery",
    "telegram": "https://t.me/learnwithmarchinery",
    "x": "https://x.com/learnmarchinery",
    "youtube": ""
  }'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.team_members (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  role text not null,
  section text not null default 'founder' check (section in ('founder', 'ambassador', 'technical')),
  institution text not null default '',
  department text not null default '',
  level text not null default '',
  bio text not null default '',
  achievements text[] not null default '{}',
  image_url text not null default '',
  image_position text not null default 'object-center',
  social_links jsonb not null default '{}'::jsonb,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  course_of_interest text not null default '',
  message text not null,
  created_at timestamptz not null default now()
);

-- RLS
alter table public.site_settings enable row level security;
alter table public.team_members enable row level security;
alter table public.newsletter_subscribers enable row level security;
alter table public.contact_messages enable row level security;

drop policy if exists "site_settings_public_read" on public.site_settings;
create policy "site_settings_public_read"
  on public.site_settings for select
  using (true);

drop policy if exists "site_settings_owner_write" on public.site_settings;
create policy "site_settings_owner_write"
  on public.site_settings for all
  using (public.is_owner())
  with check (public.is_owner());

drop policy if exists "team_members_public_read" on public.team_members;
create policy "team_members_public_read"
  on public.team_members for select
  using (true);

drop policy if exists "team_members_owner_write" on public.team_members;
create policy "team_members_owner_write"
  on public.team_members for all
  using (public.is_owner())
  with check (public.is_owner());

drop policy if exists "newsletter_public_insert" on public.newsletter_subscribers;
create policy "newsletter_public_insert"
  on public.newsletter_subscribers for insert
  with check (char_length(trim(email)) > 3);

drop policy if exists "newsletter_owner_read" on public.newsletter_subscribers;
create policy "newsletter_owner_read"
  on public.newsletter_subscribers for select
  using (public.is_owner());

drop policy if exists "contact_messages_public_insert" on public.contact_messages;
create policy "contact_messages_public_insert"
  on public.contact_messages for insert
  with check (char_length(trim(message)) > 0);

drop policy if exists "contact_messages_owner_read" on public.contact_messages;
create policy "contact_messages_owner_read"
  on public.contact_messages for select
  using (public.is_owner());

-- Seed default site_settings row
insert into public.site_settings (id)
values ('default')
on conflict (id) do nothing;

-- Seed initial team members (idempotent by name if table is empty)
insert into public.team_members (
  name, role, section, institution, department, level, bio, achievements, image_url, image_position, social_links, sort_order
)
select * from (
  values
    (
      'Ademokun K. Abdulquadri',
      'Founder — Learn with Marchinery',
      'founder',
      'Federal University of Technology Akure (FUTA)',
      'Industrial and Production Engineering',
      '',
      'Ademokun K. Abdulquadri is an educator, tutor, and learning specialist with extensive experience in classroom and online tutoring. Over the years, he has worked with students across different academic levels, helping them understand challenging concepts through simplified explanations, interactive sessions, and practical problem-solving.',
      array[
        '2x Idea Day Award Winner',
        'Dean''s List Awardee',
        '8x 12-Hour Marathon Tutorial Host',
        '500+ Brainstorm Sessions Hosted',
        '1,750+ Students Tutored Offline',
        '1,200+ Students Coached',
        '800+ Hours of Screen-Time Tutoring'
      ],
      '/images/team/ademokun.webp',
      'object-center',
      '{"phone": "07012310010"}'::jsonb,
      1
    ),
    (
      'Ayodele Abdullateef Ayinde',
      'Co-Founder — Learn with Marchinery',
      'founder',
      'Federal University of Technology Akure (FUTA)',
      'Mechatronics Engineering',
      '',
      'Ayodele Abdullateef Ayinde is an engineer and tutor with a passion for imparting knowledge to bring about academic success. As a Mechatronics Engineering student, he brings technical expertise and a strong commitment to helping students excel in their studies.',
      '{}'::text[],
      '/images/team/ayodele.webp',
      'object-center',
      '{"facebook": "#", "x": "#", "phone": "08181562896"}'::jsonb,
      2
    ),
    (
      'Bichi Ayomide Temitope (CHARLIE)',
      'Brand Ambassador — Learn with Marchinery',
      'ambassador',
      'Federal University of Technology Akure (FUTA)',
      'Civil and Environmental Engineering',
      '300L',
      'Bichi Ayomide Temitope is a dedicated and passionate individual serving as the Brand Ambassador for Learn With Marchinery. As a 300-level student of Civil and Environmental Engineering at FUTA, she brings energy, creativity, and a strong commitment to academic excellence.',
      '{}'::text[],
      '/images/team/bichi.webp',
      'object-center',
      '{"instagram": "#", "facebook": "#", "tiktok": "#", "x": "#", "linkedin": "#", "telegram": "#"}'::jsonb,
      3
    ),
    (
      'Muhammed Lucky Abubakar',
      'Brand Ambassador — Learn with Marchinery',
      'ambassador',
      'Federal University of Technology Akure (FUTA)',
      'Electrical and Electronics Engineering',
      '300L',
      'Muhammed Lucky Abubakar is a passionate Electrical and Electronics Engineering student at FUTA. He is committed to student advocacy, leadership, and promoting quality education as a dedicated brand ambassador for Learn With Marchinery.',
      '{}'::text[],
      '/images/team/muhammed.webp',
      'object-center',
      '{"x": "#", "phone": "09060578192"}'::jsonb,
      4
    ),
    (
      'Akinbode Uthman',
      'Brand Ambassador — Learn with Marchinery',
      'ambassador',
      'Federal University of Technology Akure (FUTA)',
      'Electrical and Electronics Engineering',
      '300L',
      'Akinbode Uthman is a 300-level Electrical and Electronics Engineering student at FUTA. As a dedicated brand ambassador for Learn With Marchinery, he is committed to promoting academic excellence and helping students succeed.',
      '{}'::text[],
      '/images/team/akinbode.webp',
      'object-center',
      '{"linkedin": "#", "phone": "08083124568"}'::jsonb,
      5
    ),
    (
      'Amodu Ahmed Bamidele',
      'Technical Team — Learn with Marchinery',
      'technical',
      'Federal University of Technology Akure (FUTA)',
      'Logistics and Transport Technology',
      '',
      'A Logistics and Transport Technology student, graphic designer, and platform builder supporting Learn With Marchinery''s technical operations, digital presence, and student communications.',
      '{}'::text[],
      '/images/team/amodu.webp',
      'object-center',
      '{"instagram": "#", "linkedin": "#", "phone": "08125543289"}'::jsonb,
      6
    )
) as v(name, role, section, institution, department, level, bio, achievements, image_url, image_position, social_links, sort_order)
where not exists (select 1 from public.team_members limit 1);
