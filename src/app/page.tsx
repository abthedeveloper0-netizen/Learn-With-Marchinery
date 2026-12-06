import Link from "next/link";
import { PlayCircle, FileText, Timer, MessageSquare, Radio } from "lucide-react";
import { createClient, getCurrentProfile } from "@/lib/supabase/server";
import { sortCoursesByCode } from "@/lib/courses/sort";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import {
  CourseCatalogClient,
  type CatalogCourse,
} from "@/components/courses/CourseCatalogClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [profile, supabase] = await Promise.all([
    getCurrentProfile(),
    createClient(),
  ]);

  const { data: coursesData } = await supabase
    .from("courses")
    .select("*")
    .eq("is_published", true)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false })
    .limit(8);

  const courses: CatalogCourse[] = sortCoursesByCode(
    (coursesData ?? []).map((c) => ({
      ...c,
      module_count: 0,
      lesson_count: 0,
    }))
  );

  return (
    <div className="flex min-h-screen flex-col bg-brand-white text-brand-charcoal">
      <Navbar profile={profile} />

      <main className="flex-1">
        {/* Hero */}
        <section className="border-b border-border-subtle bg-brand-white">
          <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 sm:py-12 lg:grid-cols-12 lg:items-center lg:gap-10 lg:py-16">
            <div className="lg:col-span-7">
              <h1 className="font-heading text-2xl font-extrabold leading-tight tracking-tight text-brand-navy sm:text-4xl lg:text-5xl">
                The secret to getting ahead is getting started.
              </h1>
              <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-brand-charcoal/75 sm:mt-4 sm:text-base lg:text-lg">
                Structured video lessons, past questions, timed mock exams, and
                live instructor support—all in one place.
              </p>

              <div className="mt-5 grid grid-cols-2 gap-2.5 sm:mt-7 sm:flex sm:flex-wrap sm:gap-3">
                <Link
                  href="/courses"
                  className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-brand-blue px-4 py-2.5 text-center text-sm font-semibold text-brand-white transition hover:bg-brand-blue-hover sm:px-6"
                >
                  Explore courses
                </Link>
                {!profile ? (
                  <Link
                    href="/signup"
                    className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-brand-navy/20 bg-brand-white px-4 py-2.5 text-center text-sm font-semibold text-brand-navy transition hover:bg-surface-subtle sm:px-6"
                  >
                    Create account
                  </Link>
                ) : (
                  <Link
                    href="/courses"
                    className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-brand-navy/20 bg-brand-white px-4 py-2.5 text-center text-sm font-semibold text-brand-navy transition hover:bg-surface-subtle sm:px-6"
                  >
                    My courses
                  </Link>
                )}
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="grid grid-cols-2 gap-2.5 rounded-2xl border border-border-subtle bg-surface-subtle p-3 sm:gap-3 sm:p-5">
                <div className="flex items-center gap-2.5 rounded-xl border border-border-subtle bg-brand-white p-3 sm:block sm:p-4">
                  <PlayCircle className="h-5 w-5 shrink-0 text-brand-blue sm:h-6 sm:w-6" />
                  <h2 className="font-heading text-xs font-bold text-brand-navy sm:mt-3 sm:text-sm">
                    Video lessons
                  </h2>
                  <p className="mt-1 hidden text-xs text-brand-charcoal/70 sm:block">
                    Module-by-module lessons with progress tracking.
                  </p>
                </div>
                <div className="flex items-center gap-2.5 rounded-xl border border-border-subtle bg-brand-white p-3 sm:block sm:p-4">
                  <FileText className="h-5 w-5 shrink-0 text-brand-blue sm:h-6 sm:w-6" />
                  <h2 className="font-heading text-xs font-bold text-brand-navy sm:mt-3 sm:text-sm">
                    Past questions
                  </h2>
                  <p className="mt-1 hidden text-xs text-brand-charcoal/70 sm:block">
                    Filter PDFs by year, topic, and module.
                  </p>
                </div>
                <div className="flex items-center gap-2.5 rounded-xl border border-border-subtle bg-brand-white p-3 sm:block sm:p-4">
                  <Timer className="h-5 w-5 shrink-0 text-brand-blue sm:h-6 sm:w-6" />
                  <h2 className="font-heading text-xs font-bold text-brand-navy sm:mt-3 sm:text-sm">
                    Mock exams
                  </h2>
                  <p className="mt-1 hidden text-xs text-brand-charcoal/70 sm:block">
                    Refresh-safe timer with instant explanations.
                  </p>
                </div>
                <div className="flex items-center gap-2.5 rounded-xl border border-border-subtle bg-brand-white p-3 sm:block sm:p-4">
                  <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                    <MessageSquare className="h-4 w-4 text-brand-blue sm:h-5 sm:w-5" />
                    <Radio className="h-4 w-4 text-brand-navy sm:h-5 sm:w-5" />
                  </div>
                  <h2 className="font-heading text-xs font-bold text-brand-navy sm:mt-3 sm:text-sm">
                    Chat &amp; live
                  </h2>
                  <p className="mt-1 hidden text-xs text-brand-charcoal/70 sm:block">
                    Course chat, live sessions, and replays.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Featured Courses */}
        <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-14">
          <div className="mb-6 flex items-baseline justify-between">
            <h2 className="font-heading text-2xl font-bold text-brand-navy sm:text-3xl">
              Featured courses
            </h2>
            <Link
              href="/courses"
              className="text-sm font-semibold text-brand-blue hover:underline"
            >
              View all courses
            </Link>
          </div>
          <CourseCatalogClient courses={courses} />
        </section>
      </main>

      <Footer />
    </div>
  );
}
