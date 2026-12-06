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
          <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:items-center lg:py-20">
            <div className="lg:col-span-7">
              <h1 className="font-heading text-4xl font-extrabold tracking-tight text-brand-navy sm:text-5xl lg:text-6xl">
                The secret to getting ahead is getting started.
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-brand-charcoal/75 sm:text-lg">
                Master your coursework with structured video lessons,
                filterable past questions, timed mock exams, live classes, and
                direct instructor feedback—all in one place.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/courses"
                  className="inline-flex min-h-[46px] items-center rounded-lg bg-brand-blue px-6 py-3 text-sm font-semibold text-brand-white transition hover:bg-brand-blue-hover"
                >
                  Explore courses
                </Link>
                {!profile ? (
                  <Link
                    href="/signup"
                    className="inline-flex min-h-[46px] items-center rounded-lg border border-brand-navy/20 bg-brand-white px-6 py-3 text-sm font-semibold text-brand-navy transition hover:bg-surface-subtle"
                  >
                    Create free account
                  </Link>
                ) : (
                  <Link
                    href="/courses"
                    className="inline-flex min-h-[46px] items-center rounded-lg border border-brand-navy/20 bg-brand-white px-6 py-3 text-sm font-semibold text-brand-navy transition hover:bg-surface-subtle"
                  >
                    Go to my courses
                  </Link>
                )}
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="grid grid-cols-2 gap-3 rounded-2xl border border-border-subtle bg-surface-subtle p-4 sm:p-5">
                <div className="rounded-xl border border-border-subtle bg-brand-white p-4">
                  <PlayCircle className="h-6 w-6 text-brand-blue" />
                  <h2 className="mt-3 font-heading text-sm font-bold text-brand-navy">
                    Video lessons
                  </h2>
                  <p className="mt-1 text-xs text-brand-charcoal/70">
                    Module-by-module lessons with progress tracking.
                  </p>
                </div>
                <div className="rounded-xl border border-border-subtle bg-brand-white p-4">
                  <FileText className="h-6 w-6 text-brand-blue" />
                  <h2 className="mt-3 font-heading text-sm font-bold text-brand-navy">
                    Past questions
                  </h2>
                  <p className="mt-1 text-xs text-brand-charcoal/70">
                    Filter PDFs by year, topic, and module.
                  </p>
                </div>
                <div className="rounded-xl border border-border-subtle bg-brand-white p-4">
                  <Timer className="h-6 w-6 text-brand-blue" />
                  <h2 className="mt-3 font-heading text-sm font-bold text-brand-navy">
                    Mock exams
                  </h2>
                  <p className="mt-1 text-xs text-brand-charcoal/70">
                    Refresh-safe timer with instant explanations.
                  </p>
                </div>
                <div className="rounded-xl border border-border-subtle bg-brand-white p-4">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="h-5 w-5 text-brand-blue" />
                    <Radio className="h-5 w-5 text-brand-navy" />
                  </div>
                  <h2 className="mt-3 font-heading text-sm font-bold text-brand-navy">
                    Chat &amp; live
                  </h2>
                  <p className="mt-1 text-xs text-brand-charcoal/70">
                    Course chat, live sessions, and replays.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Featured Courses */}
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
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
