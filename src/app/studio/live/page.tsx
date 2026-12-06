import {
  createClient,
  getCurrentProfile,
  getStudioCourses,
} from "@/lib/supabase/server";
import { LiveStudioClient } from "@/components/studio/LiveStudioClient";
import type { LiveSession } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function StudioLivePage() {
  const [profile, supabase] = await Promise.all([
    getCurrentProfile(),
    createClient(),
  ]);

  const courses = await getStudioCourses(profile);
  const courseIds = courses.map((c) => c.id);

  let sessions: LiveSession[] = [];

  if (courseIds.length > 0) {
    const { data: sessionsData } = await supabase
      .from("live_sessions")
      .select("*")
      .in("course_id", courseIds)
      .order("scheduled_at", { ascending: false });

    sessions = (sessionsData ?? []) as LiveSession[];
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-extrabold tracking-tight text-brand-navy sm:text-3xl">
          Live Sessions &amp; Replays
        </h1>
        <p className="mt-1 text-sm text-brand-charcoal/70">
          Schedule YouTube Live, Google Meet, or Jitsi sessions and attach
          replay videos when finished.
        </p>
      </div>

      <LiveStudioClient
        courses={courses}
        initialSessions={sessions}
      />
    </div>
  );
}
