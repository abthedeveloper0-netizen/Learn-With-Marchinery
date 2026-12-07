import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Sparkles,
  MessageSquare,
  Mic,
  Radio,
  Lock,
  CheckCircle2,
  ExternalLink,
  ArrowRight,
  Package,
  AlertTriangle,
} from "lucide-react";
import { createClient, getCurrentProfile } from "@/lib/supabase/server";
import { sortCoursesByCode } from "@/lib/courses/sort";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import type {
  Course,
  LearnLabBundle,
  LearnLabBundleCourse,
  LearnLabBundleEnrollment,
} from "@/types/database";

export const dynamic = "force-dynamic";

export default async function LearnLabPage() {
  const [profile, supabase] = await Promise.all([
    getCurrentProfile(),
    createClient(),
  ]);

  if (!profile) {
    redirect("/login?next=/learnlab");
  }

  const isStaff =
    profile.role === "owner" ||
    profile.role === "developer" ||
    profile.role === "instructor";

  const [
    { data: coursesData },
    { data: bundlesData },
    { data: bundleCoursesData },
    { data: bundleEnrollmentsData },
    { data: directEnrollmentsData },
  ] = await Promise.all([
    supabase
      .from("courses")
      .select("*")
      .eq("is_published", true)
      .eq("access_type", "learnlab")
      .order("sort_order", { ascending: true }),
    supabase
      .from("learnlab_bundles")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),
    supabase.from("learnlab_bundle_courses").select("bundle_id, course_id"),
    supabase
      .from("learnlab_bundle_enrollments")
      .select("*")
      .eq("user_id", profile.id),
    supabase
      .from("course_enrollments")
      .select("course_id")
      .eq("user_id", profile.id)
      .eq("status", "active"),
  ]);

  const learnLabCourses = sortCoursesByCode((coursesData ?? []) as Course[]);
  const courseById = new Map(learnLabCourses.map((c) => [c.id, c]));
  const bundles = (bundlesData ?? []) as LearnLabBundle[];
  const bundleCourseLinks = (bundleCoursesData ?? []) as LearnLabBundleCourse[];
  const myBundleEnrollments = (bundleEnrollmentsData ??
    []) as LearnLabBundleEnrollment[];

  const bundleEnrollmentMap = new Map(
    myBundleEnrollments.map((e) => [e.bundle_id, e])
  );

  const enrolledCourseIds = new Set<string>();
  if (isStaff) {
    learnLabCourses.forEach((c) => enrolledCourseIds.add(c.id));
  } else {
    (directEnrollmentsData ?? []).forEach((e: { course_id: string }) => {
      enrolledCourseIds.add(e.course_id);
    });
    myBundleEnrollments
      .filter((e) => e.status === "active")
      .forEach((e) => {
        bundleCourseLinks
          .filter((bc) => bc.bundle_id === e.bundle_id)
          .forEach((bc) => enrolledCourseIds.add(bc.course_id));
      });
  }

  return (
    <div className="flex min-h-screen flex-col bg-brand-white text-brand-charcoal">
      <Navbar profile={profile} />

      <main className="flex-1">
        {/* LearnLab Hero */}
        <section className="border-b border-white/10 bg-brand-navy text-brand-white">
          <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:py-16">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 font-mono text-xs font-semibold text-brand-white">
                <Sparkles className="h-3.5 w-3.5 text-brand-blue" />
                LearnLab Guided Bundles
              </div>
              <h1 className="mt-4 font-heading text-3xl font-extrabold tracking-tight text-brand-white sm:text-4xl lg:text-5xl">
                Interactive tutorials, voice notes, and live instructor support.
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-white/80 sm:text-base">
                LearnLab bundles combine multiple engineering &amp; science
                courses into one guided workspace. Enrollment is open to any
                account holder &mdash; register, complete payment, and agree to
                the LearnLab terms to unlock all courses in your bundle
                immediately.
              </p>

              <div className="mt-6 flex flex-wrap gap-3">
                <div className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-4 py-2 text-sm font-medium text-brand-white">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  Signed in as {profile.full_name || "Student"}
                </div>
                <Link
                  href="/learnlab/register"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-brand-blue px-5 py-2.5 text-sm font-semibold text-brand-white transition hover:bg-brand-blue-hover"
                >
                  Register &amp; Pay for Bundle
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            {/* Feature Strip */}
            <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-white/15 bg-white/5 p-4">
                <MessageSquare className="h-5 w-5 text-brand-blue" />
                <h2 className="mt-2 font-heading text-sm font-bold text-brand-white">
                  Cohort Course Chat
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-white/75">
                  Ask questions anytime with live instructor pins and typing
                  support.
                </p>
              </div>
              <div className="rounded-xl border border-white/15 bg-white/5 p-4">
                <Mic className="h-5 w-5 text-brand-blue" />
                <h2 className="mt-2 font-heading text-sm font-bold text-brand-white">
                  In-App Voice Notes
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-white/75">
                  Send and listen to step-by-step audio explanations right inside
                  your course.
                </p>
              </div>
              <div className="rounded-xl border border-white/15 bg-white/5 p-4">
                <Radio className="h-5 w-5 text-brand-blue" />
                <h2 className="mt-2 font-heading text-sm font-bold text-brand-white">
                  Live Revision Sessions
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-white/75">
                  Scheduled live classes, exam drills, and recorded replays.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* LearnLab Bundles */}
        {bundles.length > 0 && (
          <section className="border-b border-border-subtle bg-surface-subtle/60">
            <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12">
              <div className="mb-6">
                <h2 className="font-heading text-2xl font-extrabold text-brand-navy sm:text-3xl">
                  LearnLab Bundles
                </h2>
                <p className="mt-1 text-sm text-brand-charcoal/70">
                  Each bundle includes multiple LearnLab courses in one
                  registration.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                {bundles.map((bundle) => {
                  const includedCourses = sortCoursesByCode(
                    bundleCourseLinks
                      .filter((bc) => bc.bundle_id === bundle.id)
                      .map((bc) => courseById.get(bc.course_id))
                      .filter((c): c is Course => Boolean(c))
                  );
                  const enrollment = bundleEnrollmentMap.get(bundle.id);
                  const isRemoved = enrollment?.status === "removed";
                  const isEnrolled = isStaff || enrollment?.status === "active";

                  return (
                    <article
                      key={bundle.id}
                      className="flex flex-col rounded-2xl border border-border-subtle bg-brand-white p-6 shadow-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-blue/10 px-3 py-1 font-mono text-xs font-semibold text-brand-blue">
                          <Package className="h-3.5 w-3.5" />
                          {bundle.price_label || "LearnLab Bundle"}
                        </span>

                        {isRemoved ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700">
                            <AlertTriangle className="h-3.5 w-3.5" />
                            Removed (Terms Violation)
                          </span>
                        ) : isEnrolled ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Bundle Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-surface-subtle px-2.5 py-0.5 text-xs font-medium text-brand-charcoal/70">
                            <Lock className="h-3 w-3" />
                            Open Enrollment
                          </span>
                        )}
                      </div>

                      <h3 className="mt-3 font-heading text-xl font-bold text-brand-navy">
                        {bundle.title}
                      </h3>
                      {bundle.description && (
                        <p className="mt-1.5 text-sm leading-relaxed text-brand-charcoal/75">
                          {bundle.description}
                        </p>
                      )}

                      <div className="mt-4">
                        <p className="text-xs font-semibold uppercase tracking-wide text-brand-charcoal/60">
                          Courses in this bundle ({includedCourses.length})
                        </p>
                        {includedCourses.length === 0 ? (
                          <p className="mt-1.5 text-xs text-brand-charcoal/60">
                            No courses assigned to this bundle yet.
                          </p>
                        ) : (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {includedCourses.map((c) => (
                              <span
                                key={c.id}
                                className="rounded-md border border-border-subtle bg-surface-subtle px-2.5 py-1 font-mono text-xs font-semibold text-brand-navy"
                              >
                                {c.course_code || c.title}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {isRemoved && (
                        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
                          Your access to this LearnLab bundle was removed by the
                          owner for violating the LearnLab agreement.
                          {enrollment?.removal_reason
                            ? ` Reason: ${enrollment.removal_reason}`
                            : ""}
                        </div>
                      )}

                      <div className="mt-auto flex flex-wrap gap-2.5 pt-5">
                        {!isEnrolled && !isRemoved && (
                          <Link
                            href={`/learnlab/register?bundle=${encodeURIComponent(bundle.id)}`}
                            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-brand-blue px-4 py-2 text-xs font-semibold text-brand-white transition hover:bg-brand-blue-hover"
                          >
                            Register &amp; Pay for Bundle
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        )}
                        {bundle.whatsapp_url && (
                          <a
                            href={bundle.whatsapp_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-border-subtle bg-surface-subtle px-4 py-2 text-xs font-semibold text-brand-navy transition hover:bg-brand-white"
                          >
                            Join Bundle WhatsApp
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* LearnLab Courses */}
        <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
          <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3">
            <div>
              <h2 className="font-heading text-2xl font-extrabold text-brand-navy sm:text-3xl">
                LearnLab Courses
              </h2>
              <p className="mt-1 text-sm text-brand-charcoal/70">
                All courses included in your active LearnLab bundle unlock
                automatically.
              </p>
            </div>
            <Link
              href="/courses"
              className="inline-flex min-h-[44px] items-center text-sm font-semibold text-brand-blue hover:underline"
            >
              Browse all courses
            </Link>
          </div>

          {learnLabCourses.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border-subtle bg-surface-subtle/60 p-8 text-center">
              <p className="font-heading text-base font-bold text-brand-navy">
                No LearnLab courses published yet
              </p>
              <p className="mt-1.5 text-sm text-brand-charcoal/70">
                Instructors can add courses to LearnLab bundles in{" "}
                <Link
                  href="/studio/learnlab"
                  className="font-semibold text-brand-blue hover:underline"
                >
                  Studio &rarr; LearnLab Bundles
                </Link>
                .
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {learnLabCourses.map((course) => {
                const isEnrolled = enrolledCourseIds.has(course.id);
                return (
                  <article
                    key={course.id}
                    className="flex flex-col rounded-2xl border border-border-subtle bg-brand-white p-5 shadow-xs transition hover:border-brand-navy/30"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {course.course_code && (
                          <span className="rounded bg-brand-navy px-2 py-0.5 font-mono text-xs font-semibold text-brand-white">
                            {course.course_code}
                          </span>
                        )}
                        <span className="rounded bg-brand-blue/10 px-2 py-0.5 font-mono text-xs font-semibold text-brand-blue">
                          {course.price_label || "LearnLab"}
                        </span>
                      </div>

                      {isEnrolled ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Unlocked
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-surface-subtle px-2.5 py-0.5 text-xs font-medium text-brand-charcoal/70">
                          <Lock className="h-3 w-3" />
                          Bundle Required
                        </span>
                      )}
                    </div>

                    <h3 className="mt-3 font-heading text-lg font-bold text-brand-navy">
                      {course.title}
                    </h3>
                    {(course.subtitle || course.description) && (
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-brand-charcoal/70">
                        {course.subtitle || course.description}
                      </p>
                    )}

                    <div className="mt-auto flex flex-col gap-2 pt-5">
                      {isEnrolled ? (
                        <div className="grid grid-cols-2 gap-2">
                          <Link
                            href={`/courses/${course.slug}/chat`}
                            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-brand-blue px-3 py-2 text-xs font-semibold text-brand-white transition hover:bg-brand-blue-hover"
                          >
                            <MessageSquare className="h-4 w-4" />
                            Open Chat
                          </Link>
                          <Link
                            href={`/courses/${course.slug}/live`}
                            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-border-subtle bg-surface-subtle px-3 py-2 text-xs font-semibold text-brand-navy transition hover:bg-brand-white"
                          >
                            <Radio className="h-4 w-4 text-brand-blue" />
                            Live
                          </Link>
                        </div>
                      ) : (
                        <>
                          <Link
                            href={`/learnlab/register${course.course_code ? `?course=${encodeURIComponent(course.course_code)}` : ""}`}
                            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-brand-blue px-4 py-2 text-xs font-semibold text-brand-white transition hover:bg-brand-blue-hover"
                          >
                            Register &amp; Pay for Bundle
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                          <Link
                            href={`/courses/${course.slug}`}
                            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-border-subtle bg-surface-subtle px-4 py-2 text-xs font-semibold text-brand-navy transition hover:bg-brand-white"
                          >
                            View Course Overview
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
}
