import Link from "next/link";
import { PlayCircle, FileText, Timer, MessageSquare } from "lucide-react";
import { createClient, getCurrentProfile } from "@/lib/supabase/server";
import { sortCoursesByCode } from "@/lib/courses/sort";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import {
  CourseCatalogClient,
  type CatalogCourse,
} from "@/components/courses/CourseCatalogClient";

export const dynamic = "force-dynamic";

export default async function CoursesPage() {
  const [profile, supabase] = await Promise.all([
    getCurrentProfile(),
    createClient(),
  ]);

  const { data: coursesData } = await supabase
    .from("courses")
    .select("*")
    .eq("is_published", true)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  const { data: modulesData } = await supabase
    .from("modules")
    .select("id, course_id");

  const { data: lessonsData } = await supabase
    .from("lessons")
    .select("id, course_id");

  const moduleCounts = new Map<string, number>();
  (modulesData ?? []).forEach((m: { course_id: string }) => {
    moduleCounts.set(m.course_id, (moduleCounts.get(m.course_id) ?? 0) + 1);
  });

  const lessonCounts = new Map<string, number>();
  (lessonsData ?? []).forEach((l: { course_id: string }) => {
    lessonCounts.set(l.course_id, (lessonCounts.get(l.course_id) ?? 0) + 1);
  });

  const courses: CatalogCourse[] = sortCoursesByCode(
    (coursesData ?? []).map((c) => ({
      ...c,
      module_count: moduleCounts.get(c.id) ?? 0,
      lesson_count: lessonCounts.get(c.id) ?? 0,
    }))
  );

  return (
    <div className="flex min-h-screen flex-col bg-brand-white text-brand-charcoal">
      <Navbar profile={profile} />

      <main className="flex-1">
        {/* Catalog Hero */}
        <section className="border-b border-border-subtle bg-brand-white">
          <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-10">
            <div className="max-w-3xl">
              <h1 className="font-heading text-2xl font-extrabold tracking-tight text-brand-navy sm:text-4xl lg:text-5xl">
                Courses &amp; past questions
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-brand-charcoal/75 sm:mt-3 sm:text-base">
                Open any course to access video lessons, downloadable notes,
                timed mock exams, live sessions, and instructor Q&amp;A.
              </p>
            </div>

            {/* Value Strip (desktop/tablet only so courses appear above the fold on mobile) */}
            <div className="mt-6 hidden grid-cols-4 gap-3 sm:grid">
              <div className="flex items-center gap-2.5 rounded-xl border border-border-subtle bg-surface-subtle/60 px-3.5 py-3">
                <PlayCircle className="h-5 w-5 shrink-0 text-brand-blue" />
                <span className="text-xs font-semibold text-brand-navy sm:text-sm">
                  Guided video lessons
                </span>
              </div>
              <div className="flex items-center gap-2.5 rounded-xl border border-border-subtle bg-surface-subtle/60 px-3.5 py-3">
                <FileText className="h-5 w-5 shrink-0 text-brand-blue" />
                <span className="text-xs font-semibold text-brand-navy sm:text-sm">
                  Past questions hub
                </span>
              </div>
              <div className="flex items-center gap-2.5 rounded-xl border border-border-subtle bg-surface-subtle/60 px-3.5 py-3">
                <Timer className="h-5 w-5 shrink-0 text-brand-blue" />
                <span className="text-xs font-semibold text-brand-navy sm:text-sm">
                  Timed mock exams
                </span>
              </div>
              <div className="flex items-center gap-2.5 rounded-xl border border-border-subtle bg-surface-subtle/60 px-3.5 py-3">
                <MessageSquare className="h-5 w-5 shrink-0 text-brand-blue" />
                <span className="text-xs font-semibold text-brand-navy sm:text-sm">
                  Live &amp; teacher chat
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Filterable Catalog */}
        <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <CourseCatalogClient courses={courses} />
        </section>

        {/* High-contrast CTA Band */}
        {!profile && (
          <section className="bg-brand-navy text-brand-white">
            <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 py-12 sm:px-6 md:flex-row md:items-center">
              <div>
                <h2 className="font-heading text-2xl font-bold sm:text-3xl">
                  The secret to getting ahead is getting started.
                </h2>
                <p className="mt-2 text-sm text-white/75 sm:text-base">
                  Create a free student account to track lesson progress,
                  download materials, and take timed mock exams.
                </p>
              </div>
              <Link
                href="/signup"
                className="inline-flex min-h-[44px] shrink-0 items-center rounded-lg bg-brand-blue px-6 py-3 text-sm font-semibold text-brand-white transition hover:bg-brand-blue-hover"
              >
                Create free account
              </Link>
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}
