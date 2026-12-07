# Learn With Marchinery — Project Handoff & Context (`HANDOFF.md`)

> **How to use this file in a new `agy` session:**
> Start your new session with:
> *"Read `antigravity.md` and `HANDOFF.md`, then summarize where we are and let's continue with [your next task]."*

---

## 1. Project Overview & Tech Stack
- **Product:** Engineering-focused Learning Management System (LMS) and Owner/Instructor Creator Studio (**Learn With Marchinery**).
- **Framework:** Next.js 15 (App Router), React 19, TypeScript
- **Styling:** Tailwind CSS v4, Lucide Icons (`lucide-react`)
- **Backend & Auth:** Supabase (`@supabase/ssr`, `@supabase/supabase-js`) with PostgreSQL Row-Level Security (RLS)
- **Governance & Design Rules:** Always follow [`antigravity.md`](./antigravity.md) (apply `frontend-design`, localhost-first, no git push without explicit user instruction, never commit secrets).
- **GitHub Remote:** `https://github.com/abthedeveloper0-netizen/Learn-With-Marchinery`

---

## 2. Key Architecture & Routes

### Public & Auth
- `/` (`src/app/page.tsx`) — Landing page (Hero, About Us, Courses, Impact Stats, Team, Gallery, Student Stories, Platform Capabilities, Footer)
- `/courses` (`src/app/courses/page.tsx`) — Full course catalog
- `/login` (`src/app/login/page.tsx`) & `/signup` (`src/app/signup/page.tsx`) — Supabase Auth pages

### LearnLab (Course-Scoped Student/Instructor Experience)
- `/courses/[slug]` (`src/app/courses/[slug]/page.tsx`) — Course overview
- `/courses/[slug]/learn/[lessonId]` — Video lesson player, progress tracking, lesson comments
- `/courses/[slug]/materials` — Study materials & filterable past questions
- `/courses/[slug]/exams` — Timed mock exam engine
- `/courses/[slug]/chat` — Course-scoped Q&A chat (with LearnLab voice notes support)
- `/courses/[slug]/live` — Live sessions schedule & replays
- **Access Gating:** `src/lib/courses/access.ts`, `src/components/courses/LearnLabGateCard.tsx`, `src/lib/supabase/middleware.ts`

### Role-Based Creator Studio (`/studio`)
- `/studio` — Studio dashboard
- `/studio/courses` — Course & lesson management (`CourseForm.tsx`, `CoursesStudioClient.tsx`)
- `/studio/materials` — Upload/manage materials & past questions
- `/studio/exams` — Mock exam question builder
- `/studio/live` — Live session scheduler
- `/studio/team` — Team & role management (`developer`, `owner`, `instructor`, `student`)

### Shared Navigation & Home Components
- `src/components/Navbar.tsx` — Sticky navbar with section quick-jump links (`About`, `Team`, `Gallery`, `Courses`, `Impact`, `Resources`, `Contact`)
- `src/components/NavigationLoader.tsx` — Global centered-logo page transition overlay + top progress bar (listens to internal link clicks, `popstate`, and `lwm:navigate-start`)
- `src/components/home/ImpactStats.tsx` — Scroll-triggered animated impact counters (`15+`, `76+`, `19+`, `15+`, `7+`)
- `src/components/Footer.tsx` — Site footer (`#contact`)

---

## 3. Supabase Database & Migrations
Run SQL in order in the Supabase Dashboard → **SQL Editor** when setting up or updating:
1. `supabase/schema.sql`
2. `supabase/rls.sql`
3. `supabase/migrations/20261206_course_instructors.sql`
4. `supabase/migrations/20261206_developer_role.sql`
5. `supabase/migrations/20261207_learnlab_voice_notes.sql` *(uncommitted — verify applied in Supabase)*
6. `supabase/migrations/20261207_seed_reference_courses.sql` *(uncommitted — seeds the 27 reference courses; verify applied in Supabase)*

---

## 4. Current State (As of 2026-12-07)

### Completed / Uncommitted in Working Tree
- **LearnLab Access Gating & Voice Notes:** Added `access.ts`, `LearnLabGateCard.tsx`, voice notes support in `CourseChatClient.tsx`, and `20261207_learnlab_voice_notes.sql`.
- **27 Reference Courses Seed & Catalog:** Added `20261207_seed_reference_courses.sql` and updated `/` and `/courses` ordering.
- **Global Navigation Loader & Auth Redirect Polish:** Added `NavigationLoader.tsx` in `src/app/layout.tsx` and updated `/login` + `/signup` redirects.
- **Animated Impact Stats & Section Quick-Jump Nav:** Added `ImpactStats.tsx`, updated `Navbar.tsx`, `Footer.tsx`, and `src/app/page.tsx` section IDs.
- **Reference Assets:** Screenshots saved under `references/` and images under `public/images/`.
- **Typecheck Status:** `npx tsc --noEmit` passes with 0 errors.

### Pending Verification / Next Steps
1. **Run & Verify Production Build:** Run `npm run build` and test `npm run dev` on `http://localhost:3000` (verify loader, 27 courses, impact stats, and section jump links).
2. **Apply New Supabase Migrations:** Ensure `20261207_learnlab_voice_notes.sql` and `20261207_seed_reference_courses.sql` are executed in Supabase.
3. **Remaining Reference Sections (Not Built Yet):**
   - *"Our Story in 4 Minutes"* video section
   - *"What Students Say"* 5-star review cards & updated student testimonial names/quotes
   - *"Free Resources"* section (*FUTA E-Library*, *Study Tips Guide*, *Mathematics Formula Sheet*)
   - *"Latest Articles"* section (3 cards)
   - *"Join Our Newsletter"* banner
   - *"Get In Touch"* section (contact form + FUTA location map)
   - Tutorial Registration Form (`/register`) matching `references/learnwithmarchinery.netlify.app_register.png`
   - Floating WhatsApp / Chat Support button

---

## 5. Useful Commands & Deep History
- `npm run dev` — Start local dev server (`http://localhost:3000`)
- `npm run typecheck` — Run `tsc --noEmit`
- `npm run build` — Production build check
- `npm run lint` — ESLint check

If a future session ever needs full historical transcripts beyond this handoff:
- Latest build & reference alignment session: `1953a74f-390d-4b83-b9c3-721813cd9d4c`
- Earlier build & GitHub push session: `e1303f64-2b57-4375-b36b-2910fdd33377`
