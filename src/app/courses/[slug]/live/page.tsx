import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  ArrowLeft,
  Radio,
  Calendar,
  Clock,
  ExternalLink,
  PlayCircle,
} from "lucide-react";
import { createClient, getCurrentProfile } from "@/lib/supabase/server";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { extractYouTubeId, getYouTubeEmbedUrl } from "@/lib/media/youtube";
import { LearnLabGateCard } from "@/components/courses/LearnLabGateCard";
import { hasCourseWorkspaceAccess } from "@/lib/courses/access";
import type { Course, LiveProvider, LiveSession } from "@/types/database";

export const dynamic = "force-dynamic";

function providerLabel(provider: LiveProvider): string {
  switch (provider) {
    case "youtube_live":
      return "YouTube Live";
    case "google_meet":
      return "Google Meet";
    case "jitsi":
      return "Jitsi Meet";
  }
}

export default async function CourseLivePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [profile, supabase] = await Promise.all([
    getCurrentProfile(),
    createClient(),
  ]);

  if (!profile) {
    redirect(`/login?next=${encodeURIComponent(`/courses/${slug}/live`)}`);
  }

  const { data: courseData } = await supabase
    .from("courses")
    .select("*")
    .eq("slug", slug)
    .single();

  if (!courseData) notFound();
  const course = courseData as Course;

  const canAccess = await hasCourseWorkspaceAccess(supabase, course, profile);
  if (!canAccess) {
    return (
      <div className="flex min-h-screen flex-col bg-brand-white text-brand-charcoal">
        <Navbar profile={profile} />
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-12 sm:px-6">
          <LearnLabGateCard course={course} />
        </main>
        <Footer />
      </div>
    );
  }

  const { data: sessionsData } = await supabase
    .from("live_sessions")
    .select("*")
    .eq("course_id", course.id)
    .order("scheduled_at", { ascending: true });

  const sessions = (sessionsData ?? []) as LiveSession[];
  const liveNow = sessions.filter((s) => s.status === "live");
  const upcoming = sessions.filter((s) => s.status === "upcoming");
  const ended = sessions
    .filter((s) => s.status === "ended")
    .sort(
      (a, b) =>
        new Date(b.scheduled_at).getTime() - new Date(a.scheduled_at).getTime()
    );

  return (
    <div className="flex min-h-screen flex-col bg-brand-white text-brand-charcoal">
      <Navbar profile={profile} />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <Link
          href={`/courses/${course.slug}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-navy/75 hover:text-brand-navy"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to {course.title}
        </Link>

        <div className="mt-4 mb-8">
          <h1 className="font-heading text-2xl font-extrabold text-brand-navy sm:text-3xl">
            Live Sessions &amp; Replays
          </h1>
          <p className="mt-1.5 text-sm text-brand-charcoal/70">
            Join scheduled live classes and catch up with recorded replays.
          </p>
        </div>

        {sessions.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border-subtle bg-surface-subtle/50 p-10 text-center">
            <Radio className="mx-auto h-8 w-8 text-brand-navy/40" />
            <p className="mt-3 font-heading text-base font-bold text-brand-navy">
              No live sessions scheduled yet
            </p>
            <p className="mt-1 text-sm text-brand-charcoal/65">
              Upcoming live classes and replays will appear here once added in
              the Studio.
            </p>
          </div>
        ) : (
          <div className="space-y-10">
            {/* Live Now */}
            {liveNow.length > 0 && (
              <section className="space-y-4">
                <h2 className="flex items-center gap-2 font-heading text-lg font-bold text-brand-navy">
                  <span className="inline-block h-2.5 w-2.5 rounded-full bg-brand-blue" />
                  Live now
                </h2>
                <div className="space-y-5">
                  {liveNow.map((session) => {
                    const ytId =
                      session.provider === "youtube_live"
                        ? extractYouTubeId(session.meeting_url)
                        : null;
                    return (
                      <div
                        key={session.id}
                        className="overflow-hidden rounded-2xl border border-brand-blue/30 bg-brand-charcoal text-brand-white"
                      >
                        {ytId && (
                          <div className="aspect-video w-full bg-black">
                            <iframe
                              src={getYouTubeEmbedUrl(ytId)}
                              title={session.title}
                              className="h-full w-full"
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                              allowFullScreen
                            />
                          </div>
                        )}
                        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                          <div>
                            <span className="rounded bg-brand-blue px-2.5 py-0.5 font-mono text-xs font-semibold text-brand-white">
                              {providerLabel(session.provider)}
                            </span>
                            <h3 className="mt-2 font-heading text-xl font-bold">
                              {session.title}
                            </h3>
                            {session.description && (
                              <p className="mt-1 text-sm text-white/75">
                                {session.description}
                              </p>
                            )}
                          </div>
                          <a
                            href={session.meeting_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-lg bg-brand-blue px-5 py-2.5 text-sm font-semibold text-brand-white transition hover:bg-brand-blue-hover"
                          >
                            Join live session
                            <ExternalLink className="h-4 w-4" />
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Upcoming */}
            {upcoming.length > 0 && (
              <section className="space-y-4">
                <h2 className="font-heading text-lg font-bold text-brand-navy">
                  Upcoming schedule
                </h2>
                <div className="grid gap-4 md:grid-cols-2">
                  {upcoming.map((session) => (
                    <div
                      key={session.id}
                      className="flex flex-col justify-between rounded-2xl border border-border-subtle bg-brand-white p-5 sm:p-6"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                          <span className="rounded-md bg-brand-navy/10 px-2.5 py-1 font-semibold text-brand-navy">
                            {providerLabel(session.provider)}
                          </span>
                          <span className="inline-flex items-center gap-1 text-brand-charcoal/65">
                            <Clock className="h-3.5 w-3.5" />
                            {session.duration_minutes} mins
                          </span>
                        </div>
                        <h3 className="mt-3 font-heading text-lg font-bold text-brand-navy">
                          {session.title}
                        </h3>
                        {session.description && (
                          <p className="mt-1.5 text-sm text-brand-charcoal/70">
                            {session.description}
                          </p>
                        )}
                        <p className="mt-3 inline-flex items-center gap-1.5 font-mono text-xs text-brand-navy">
                          <Calendar className="h-3.5 w-3.5 text-brand-blue" />
                          {new Date(session.scheduled_at).toLocaleString()}
                        </p>
                      </div>

                      <div className="mt-5">
                        <a
                          href={session.meeting_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-brand-navy/20 bg-surface-subtle px-4 py-2 text-sm font-semibold text-brand-navy transition hover:bg-brand-navy hover:text-brand-white"
                        >
                          Open session link
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Replays */}
            {ended.length > 0 && (
              <section className="space-y-4">
                <h2 className="font-heading text-lg font-bold text-brand-navy">
                  Recorded replays
                </h2>
                <div className="grid gap-5 md:grid-cols-2">
                  {ended.map((session) => {
                    const replayId = session.replay_youtube_id
                      ? extractYouTubeId(session.replay_youtube_id)
                      : null;
                    return (
                      <div
                        key={session.id}
                        className="overflow-hidden rounded-2xl border border-border-subtle bg-brand-white"
                      >
                        {replayId ? (
                          <div className="aspect-video w-full bg-black">
                            <iframe
                              src={getYouTubeEmbedUrl(replayId)}
                              title={`${session.title} Replay`}
                              className="h-full w-full"
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                              allowFullScreen
                            />
                          </div>
                        ) : (
                          <div className="flex aspect-video items-center justify-center bg-surface-subtle text-xs text-brand-charcoal/60">
                            <span className="inline-flex items-center gap-1.5">
                              <PlayCircle className="h-4 w-4" />
                              Replay link not added yet
                            </span>
                          </div>
                        )}
                        <div className="p-5">
                          <p className="font-mono text-xs text-brand-charcoal/60">
                            {new Date(
                              session.scheduled_at
                            ).toLocaleDateString()}
                          </p>
                          <h3 className="mt-1 font-heading text-base font-bold text-brand-navy">
                            {session.title}
                          </h3>
                          {session.description && (
                            <p className="mt-1 text-xs text-brand-charcoal/70">
                              {session.description}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
