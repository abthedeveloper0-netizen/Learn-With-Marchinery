import Link from "next/link";
import { notFound } from "next/navigation";
import {
  PlayCircle,
  Lock,
  FileText,
  Timer,
  MessageSquare,
  Radio,
  Clock,
} from "lucide-react";
import { createClient, getCurrentProfile } from "@/lib/supabase/server";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { getYouTubeEmbedUrl } from "@/lib/media/youtube";
import type { Course, Lesson, Module } from "@/types/database";

export const dynamic = "force-dynamic";

function formatDuration(seconds: number): string {
  if (!seconds || seconds <= 0) return "";
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [profile, supabase] = await Promise.all([
    getCurrentProfile(),
    createClient(),
  ]);

  const { data: courseData } = await supabase
    .from("courses")
    .select("*")
    .eq("slug", slug)
    .single();

  if (!courseData) {
    notFound();
  }

  const course = courseData as Course;

  const [{ data: modulesData }, { data: lessonsData }] = await Promise.all([
    supabase
      .from("modules")
      .select("*")
      .eq("course_id", course.id)
      .order("sort_order", { ascending: true }),
    supabase
      .from("lessons")
      .select("*")
      .eq("course_id", course.id)
      .order("sort_order", { ascending: true }),
  ]);

  const modules = (modulesData ?? []) as Module[];
  const lessons = (lessonsData ?? []) as Lesson[];

  const firstLesson = lessons[0];

  return (
    <div className="flex min-h-screen flex-col bg-brand-white text-brand-charcoal">
      <Navbar profile={profile} />

      <main className="flex-1">
        {/* Course Hero + Intro Video Preview */}
        <section className="bg-brand-charcoal text-brand-white">
          <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:items-center lg:py-14">
            <div className="lg:col-span-6">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {course.course_code && (
                  <span className="rounded-md bg-brand-blue px-2.5 py-1 font-mono font-semibold text-white">
                    {course.course_code}
                  </span>
                )}
                <span className="rounded-md bg-brand-blue/25 px-2.5 py-1 font-semibold text-white">
                  {course.category}
                </span>
                <span className="rounded-md bg-white/10 px-2.5 py-1 font-mono text-white/80">
                  {course.level}
                </span>
                <span className="rounded-md bg-white/15 px-2.5 py-1 font-mono font-semibold text-white">
                  {course.access_type === "learnlab"
                    ? course.price_label
                      ? `LearnLab · ${course.price_label}`
                      : "LearnLab"
                    : "Free with account"}
                </span>
                <span className="font-mono text-white/60">
                  {modules.length} modules · {lessons.length} lessons
                </span>
              </div>

              <h1 className="mt-4 font-heading text-3xl font-extrabold tracking-tight text-brand-white sm:text-4xl">
                {course.title}
              </h1>
              {course.subtitle && (
                <p className="mt-3 text-base leading-relaxed text-white/80">
                  {course.subtitle}
                </p>
              )}
              {course.description && (
                <p className="mt-3 text-sm leading-relaxed text-white/65">
                  {course.description}
                </p>
              )}

              <div className="mt-7 flex flex-wrap gap-3">
                {profile ? (
                  firstLesson ? (
                    <Link
                      href={`/courses/${course.slug}/learn/${firstLesson.id}`}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-brand-blue px-5 py-2.5 text-sm font-semibold text-brand-white transition hover:bg-brand-blue-hover"
                    >
                      <PlayCircle className="h-4 w-4" />
                      Continue learning
                    </Link>
                  ) : null
                ) : (
                  <>
                    <Link
                      href={`/login?next=/courses/${course.slug}`}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-brand-blue px-5 py-2.5 text-sm font-semibold text-brand-white transition hover:bg-brand-blue-hover"
                    >
                      <Lock className="h-4 w-4" />
                      Sign in to access course
                    </Link>
                    <Link
                      href="/signup"
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-white/20 px-4 py-2.5 text-sm font-semibold text-brand-white transition hover:bg-white/10"
                    >
                      Create free account
                    </Link>
                  </>
                )}
              </div>
            </div>

            {/* Intro Video Player */}
            <div className="lg:col-span-6">
              {course.intro_youtube_id ? (
                <div className="overflow-hidden rounded-2xl border border-white/15 bg-black shadow-xl">
                  <div className="aspect-video w-full">
                    <iframe
                      src={getYouTubeEmbedUrl(course.intro_youtube_id)}
                      title={`${course.title} Intro`}
                      className="h-full w-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                </div>
              ) : (
                <div className="flex aspect-video w-full items-center justify-center rounded-2xl border border-white/10 bg-brand-navy/40 p-6 text-center text-sm text-white/70">
                  Course intro video will appear here once added in Owner
                  Studio.
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Course Workspace Navigation Bar */}
        <section className="border-b border-border-subtle bg-surface-subtle">
          <div className="mx-auto flex max-w-7xl items-center gap-2 overflow-x-auto px-4 py-3 sm:px-6">
            <Link
              href={`/courses/${course.slug}/materials`}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-lg border border-border-subtle bg-brand-white px-4 py-2 text-xs font-semibold text-brand-navy transition hover:border-brand-navy/40 sm:text-sm"
            >
              <FileText className="h-4 w-4 text-brand-blue" />
              Materials &amp; Past Questions
            </Link>
            <Link
              href={`/courses/${course.slug}/exams`}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-lg border border-border-subtle bg-brand-white px-4 py-2 text-xs font-semibold text-brand-navy transition hover:border-brand-navy/40 sm:text-sm"
            >
              <Timer className="h-4 w-4 text-brand-blue" />
              Mock Exams
            </Link>
            <Link
              href={`/courses/${course.slug}/chat`}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-lg border border-border-subtle bg-brand-white px-4 py-2 text-xs font-semibold text-brand-navy transition hover:border-brand-navy/40 sm:text-sm"
            >
              <MessageSquare className="h-4 w-4 text-brand-blue" />
              Course Chat
            </Link>
            <Link
              href={`/courses/${course.slug}/live`}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-lg border border-border-subtle bg-brand-white px-4 py-2 text-xs font-semibold text-brand-navy transition hover:border-brand-navy/40 sm:text-sm"
            >
              <Radio className="h-4 w-4 text-brand-blue" />
              Live Sessions
            </Link>
          </div>
        </section>

        {/* Course Syllabus */}
        <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
          <div className="mb-6 flex items-baseline justify-between">
            <h2 className="font-heading text-2xl font-bold text-brand-navy">
              Course syllabus
            </h2>
            <span className="font-mono text-xs text-brand-charcoal/60">
              {lessons.length} total lessons
            </span>
          </div>

          {modules.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border-subtle bg-surface-subtle/50 p-8 text-center text-sm text-brand-charcoal/70">
              Modules and lessons are being prepared in the Owner Studio.
            </div>
          ) : (
            <div className="space-y-4">
              {modules.map((mod, modIndex) => {
                const modLessons = lessons.filter(
                  (l) => l.module_id === mod.id
                );
                return (
                  <div
                    key={mod.id}
                    className="overflow-hidden rounded-2xl border border-border-subtle bg-brand-white"
                  >
                    <div className="border-b border-border-subtle bg-surface-subtle/60 px-5 py-4">
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <span className="font-mono text-xs font-semibold text-brand-blue">
                            Module {modIndex + 1}
                          </span>
                          <h3 className="font-heading text-lg font-bold text-brand-navy">
                            {mod.title}
                          </h3>
                        </div>
                        <span className="font-mono text-xs text-brand-charcoal/60">
                          {modLessons.length}{" "}
                          {modLessons.length === 1 ? "lesson" : "lessons"}
                        </span>
                      </div>
                      {mod.description && (
                        <p className="mt-1 text-sm text-brand-charcoal/70">
                          {mod.description}
                        </p>
                      )}
                    </div>

                    <ul className="divide-y divide-border-subtle">
                      {modLessons.map((lesson, lIdx) => {
                        const canAccess = Boolean(profile);
                        return (
                          <li key={lesson.id}>
                            <Link
                              href={
                                canAccess
                                  ? `/courses/${course.slug}/learn/${lesson.id}`
                                  : `/login?next=/courses/${course.slug}`
                              }
                              className="flex min-h-[52px] items-center justify-between gap-4 px-5 py-3.5 transition hover:bg-surface-subtle/50"
                            >
                              <div className="flex items-center gap-3">
                                {canAccess ? (
                                  <PlayCircle className="h-5 w-5 shrink-0 text-brand-blue" />
                                ) : (
                                  <Lock className="h-4 w-4 shrink-0 text-brand-charcoal/40" />
                                )}
                                <div>
                                  <p className="text-sm font-medium text-brand-charcoal">
                                    {lIdx + 1}. {lesson.title}
                                  </p>
                                  {!canAccess && (
                                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-brand-charcoal/55">
                                      Sign in to watch
                                    </span>
                                  )}
                                </div>
                              </div>

                              {lesson.duration_seconds > 0 && (
                                <span className="inline-flex shrink-0 items-center gap-1 font-mono text-xs text-brand-charcoal/55">
                                  <Clock className="h-3.5 w-3.5" />
                                  {formatDuration(lesson.duration_seconds)}
                                </span>
                              )}
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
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
