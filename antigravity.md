# Project Governance, Architecture & Design Rules (`ANTIGRAVITY.md`)

## 1. Core Execution Rules (Read Every Session)
- **Apply the `frontend-design` skill rules** before writing any front-end code, in every session, with no exceptions (no generic AI templates—use intentional typography, cohesive brand tokens, clear visual hierarchy, and crisp micro-interactions).
- **Use All Available Skills & Auto-Discover Missing Skills:** Whenever these build rules do not explicitly cover an aspect of the task, leverage all relevant available skills (such as `frontend-design`, `astryx`, `motionsites-web-builder`, etc.). If a needed capability or workflow is not covered by currently installed skills, use `find-skills` to discover and install any skill the build may need.
- **Treat `ANTIGRAVITY.md` as a living file:** Update this file whenever new project conventions, browser preview rules, component choices, or deployment workflows are established.
- **Own Supabase End-to-End:** Handle all Supabase database schemas, SQL migrations, Row-Level Security (RLS) policies, RPC functions, client setup, and clear step-by-step run instructions (or CLI execution if available) so neither the builder nor the final client/owner has to touch raw SQL or database tables manually.
- **Effortless Client Handoff & Owner Content Studio:** This project is built for client delivery to a non-technical owner. Every content operation—adding/editing courses, pasting YouTube links, uploading/compressing pictures, uploading learning materials & past questions, creating mock exam questions, and scheduling/updating live sessions—MUST be doable through a clean, intuitive **Owner/Instructor Studio UI** with automatic URL parsing, file uploads, and clear form validation.
- **Localhost First, Explicit Push Only:** Always build and preview changes on `localhost` first. **Do NOT commit or push to GitHub** unless explicitly instructed by the user.
- **Secret Hygiene:** Never commit API keys, `.env` values, credentials, or sensitive webhook URLs to GitHub.

---

## 2. Brand Assets & Visual Design System
- Store brand identity files in `/brand_assets/` (logo files, brand guidelines—colors, typography, icons—and custom visuals/images).
- Reference `/brand_assets/` files directly (e.g., `@brand_assets/...`) when styling or branding pages so the site feels cohesive and intentionally branded.
- Maintain **mobile-first and desktop-optimized responsiveness** across every screen: adaptive multi-column desktop grids that collapse cleanly into single-column mobile layouts, collapsible mobile drawers for module/chat sidebars, touch-friendly tap targets (≥ 44px), sticky mobile action/timer bars, zero horizontal overflow, accessible contrast, and keyboard-friendly controls.

---

## 3. Browser Preview Loop & UI Reference Workflow (`/references/` & `21st.dev`)
- **Built-In Browser Verification Loop (Mobile & Desktop):** For static layouts and UI builds, launch `localhost` in Antigravity's integrated browser preview, inspect rendered views/screenshots at **both desktop (`1280px+`) and mobile (`375px–430px`) viewports** for spacing, overflow, or alignment issues, and run up to two polish passes. Clean up any temporary screenshot artifacts between major builds.
- **Skip Screenshot Loops for Animations:** When integrating animated backgrounds, shaders, or motion effects (including from `21st.dev`), **do NOT run iterative screenshot comparison loops**—apply the code cleanly and let the user inspect motion directly on `localhost`.
- **Full-Page Clones & Component Polish:**
  - Use full-page screenshots in `/references/` (paired with copied style/element snippets when provided) to recreate layout structure and hierarchy first, then apply `/brand_assets/` (logo, colors, fonts, copy, custom imagery) in a dedicated branding pass.
  - Use targeted components (buttons, backgrounds, cards, highlights) from `21st.dev` for selective UI upgrades once core structure is in place.

---

## 4. Product Scope & $0 Infrastructure Architecture
Build a full-featured Educational Platform & Learning Management System (LMS) keeping core infrastructure on free tiers:
- **Modules:** Public Course Catalog & Intro Video Landing Pages, Authenticated Lesson Player (progress tracking + per-video threaded comments), LMS Resource & Filterable Past Questions Hub, Timed Mock Exam Engine (from past questions, refresh-safe timer, server-side grading, explanations), Shared Course-Scoped Chat (students + teacher visibility, teacher badges/pins), Live Sessions Hub (schedule, live embed/link, replays), and a **No-Code Owner/Instructor Studio** for effortless day-to-day content updates.
- **Frontend & Deployment:** Astro or Next.js (TypeScript + Tailwind CSS), versioned via GitHub and deployed on Cloudflare Pages (commercial-friendly free tier, unlimited static bandwidth) or Vercel.
- **Database, Auth & Realtime:** Supabase (PostgreSQL, Auth, Row-Level Security, Realtime—scoped by `course_id`, clean unmounts, cursor pagination).
- **Heavy Media & Live Sessions:** Embed Unlisted YouTube videos (`youtube-nocookie.com`) from pasted URLs/IDs rather than storing `.mp4` files in Supabase; handle picture uploads (with automatic client-side compression to WebP where possible) and PDFs/past questions cleanly via free storage (Cloudflare R2 / Google Drive / Supabase Storage within safe limits); use YouTube Live / Google Meet / Jitsi + replay links rather than custom WebRTC servers.
