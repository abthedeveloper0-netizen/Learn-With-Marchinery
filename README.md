# Learn With Marchinery

An engineering-focused Learning Management System (LMS) and Creator Studio built with Next.js, TypeScript, Tailwind CSS, and Supabase.

## Features

- **Course Catalog & Learning Player:** Browse published courses, watch YouTube-integrated lessons, track lesson progress, and participate in lesson comments.
- **Materials & Mock Exams:** Access study materials/PDFs and take timed mock exams with automatic scoring.
- **Course Chat & Live Sessions:** Real-time course Q&A chat and scheduled live sessions.
- **Role-Based Studio (`/studio`):**
  - **Developer:** Full platform access across all courses, content, and team management; protected from role modifications by owners.
  - **Owner:** Full access to create/manage courses, content, and assign instructors or owners via Team & Role Management.
  - **Instructor:** Scoped studio access to manage lessons, materials, mock exams, live sessions, and chat for assigned courses.
  - **Student:** Access to courses, lessons, materials, mock exams, live sessions, and course chat.

## Tech Stack

- **Framework:** Next.js 15 (App Router), React 19, TypeScript
- **Styling:** Tailwind CSS v4, Lucide Icons
- **Backend & Auth:** Supabase (`@supabase/ssr`, `@supabase/supabase-js`) with PostgreSQL Row-Level Security (RLS)

## Getting Started

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and fill in your Supabase credentials:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-public-key
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
   ```

3. **Initialize the Supabase database:**
   Run the SQL files in the Supabase Dashboard → **SQL Editor** in order:
   1. `supabase/schema.sql`
   2. `supabase/rls.sql`
   3. Any incremental migrations in `supabase/migrations/`

4. **Run the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

## Scripts

- `npm run dev` — Start the Next.js development server
- `npm run build` — Build for production
- `npm run start` — Start the production server
- `npm run lint` — Run ESLint
- `npm run typecheck` — Run TypeScript type checking (`tsc --noEmit`)
