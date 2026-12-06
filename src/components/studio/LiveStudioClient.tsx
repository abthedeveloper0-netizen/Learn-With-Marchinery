"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Trash2,
  Radio,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatCourseLabel, sortCoursesByCode } from "@/lib/courses/sort";
import { extractYouTubeId } from "@/lib/media/youtube";
import type { Course, LiveProvider, LiveSession, LiveStatus } from "@/types/database";

interface LiveStudioClientProps {
  courses: Course[];
  initialSessions: LiveSession[];
}

export function LiveStudioClient({
  courses,
  initialSessions,
}: LiveStudioClientProps) {
  const router = useRouter();
  const [sessions, setSessions] = useState<LiveSession[]>(initialSessions);

  const [courseId, setCourseId] = useState(courses[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");
  const [durationMins, setDurationMins] = useState("60");
  const [provider, setProvider] = useState<LiveProvider>("youtube_live");
  const [meetingUrl, setMeetingUrl] = useState("");
  const [replayUrl, setReplayUrl] = useState("");
  const [status, setStatus] = useState<LiveStatus>("upcoming");

  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!courseId || !title.trim() || !scheduledAt || !meetingUrl.trim()) {
      setFeedback({
        ok: false,
        message: "Fill in course, title, date/time, and session link.",
      });
      return;
    }

    const parsedReplayId = replayUrl.trim()
      ? extractYouTubeId(replayUrl.trim())
      : null;

    if (replayUrl.trim() && !parsedReplayId) {
      setFeedback({
        ok: false,
        message: "Replay link must be a valid YouTube URL or 11-character ID.",
      });
      return;
    }

    setBusy(true);
    setFeedback(null);

    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("live_sessions")
        .insert({
          course_id: courseId,
          title: title.trim(),
          description: description.trim(),
          scheduled_at: new Date(scheduledAt).toISOString(),
          duration_minutes: Math.max(15, Number(durationMins) || 60),
          provider,
          meeting_url: meetingUrl.trim(),
          replay_youtube_id: parsedReplayId,
          status,
        })
        .select("*")
        .single();

      if (error) {
        setFeedback({ ok: false, message: error.message });
        setBusy(false);
        return;
      }

      const created = data as LiveSession;
      setSessions((prev) => [created, ...prev]);
      setTitle("");
      setDescription("");
      setMeetingUrl("");
      setReplayUrl("");
      setFeedback({ ok: true, message: `Live session "${created.title}" saved.` });
      router.refresh();
    } catch {
      setFeedback({ ok: false, message: "Unable to schedule live session." });
    } finally {
      setBusy(false);
    }
  }

  async function handleStatusChange(sessionId: string, nextStatus: LiveStatus) {
    const supabase = createClient();
    const { error } = await supabase
      .from("live_sessions")
      .update({ status: nextStatus })
      .eq("id", sessionId);

    if (error) {
      setFeedback({ ok: false, message: error.message });
      return;
    }

    setSessions((prev) =>
      prev.map((s) => (s.id === sessionId ? { ...s, status: nextStatus } : s))
    );
  }

  async function handleSaveReplay(sessionId: string, rawInput: string) {
    const trimmed = rawInput.trim();
    const ytId = trimmed ? extractYouTubeId(trimmed) : null;
    if (trimmed && !ytId) {
      setFeedback({
        ok: false,
        message: "Enter a valid YouTube URL or 11-char ID for the replay.",
      });
      return;
    }

    const supabase = createClient();
    const { error } = await supabase
      .from("live_sessions")
      .update({ replay_youtube_id: ytId })
      .eq("id", sessionId);

    if (error) {
      setFeedback({ ok: false, message: error.message });
      return;
    }

    setSessions((prev) =>
      prev.map((s) =>
        s.id === sessionId ? { ...s, replay_youtube_id: ytId } : s
      )
    );
    setFeedback({ ok: true, message: "Replay video updated." });
  }

  async function handleDelete(sessionId: string) {
    const supabase = createClient();
    const { error } = await supabase
      .from("live_sessions")
      .delete()
      .eq("id", sessionId);

    if (error) {
      setFeedback({ ok: false, message: error.message });
      return;
    }
    setSessions((prev) => prev.filter((s) => s.id !== sessionId));
  }

  return (
    <div className="space-y-8">
      {feedback && (
        <div
          role="status"
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm ${
            feedback.ok
              ? "border-brand-blue/30 bg-brand-blue/10 text-brand-navy"
              : "border-brand-navy/30 bg-brand-navy/5 text-brand-navy"
          }`}
        >
          {feedback.ok ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-blue" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 text-brand-navy" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Schedule Form */}
      <section className="rounded-2xl border border-border-subtle bg-brand-white p-5 sm:p-6">
        <h2 className="font-heading text-lg font-bold text-brand-navy">
          Schedule a live session
        </h2>

        {courses.length === 0 ? (
          <p className="mt-2 text-sm text-brand-charcoal/70">
            No accessible courses yet. Ask an owner to create or assign a course to you.
          </p>
        ) : (
          <form onSubmit={handleCreate} className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-brand-charcoal">
                Course *
              </label>
              <select
                value={courseId}
                onChange={(e) => setCourseId(e.target.value)}
                className="mt-1.5 w-full min-h-[44px] rounded-lg border border-border-subtle bg-brand-white px-3 py-2 text-sm outline-none focus:border-brand-navy"
              >
                {sortCoursesByCode(courses).map((c) => (
                  <option key={c.id} value={c.id}>
                    {formatCourseLabel(c)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-brand-charcoal">
                Session title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Live Exam Revision Q&A"
                className="mt-1.5 w-full min-h-[44px] rounded-lg border border-border-subtle px-3.5 py-2 text-sm outline-none focus:border-brand-navy"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-brand-charcoal">
                Date &amp; time *
              </label>
              <input
                type="datetime-local"
                required
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                className="mt-1.5 w-full min-h-[44px] rounded-lg border border-border-subtle px-3.5 py-2 text-sm outline-none focus:border-brand-navy"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-brand-charcoal">
                  Provider
                </label>
                <select
                  value={provider}
                  onChange={(e) => setProvider(e.target.value as LiveProvider)}
                  className="mt-1.5 w-full min-h-[44px] rounded-lg border border-border-subtle bg-brand-white px-3 py-2 text-sm outline-none focus:border-brand-navy"
                >
                  <option value="youtube_live">YouTube Live</option>
                  <option value="google_meet">Google Meet</option>
                  <option value="jitsi">Jitsi Meet</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-brand-charcoal">
                  Duration (min)
                </label>
                <input
                  type="number"
                  min="15"
                  value={durationMins}
                  onChange={(e) => setDurationMins(e.target.value)}
                  className="mt-1.5 w-full min-h-[44px] rounded-lg border border-border-subtle px-3.5 py-2 text-sm outline-none focus:border-brand-navy"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-brand-charcoal">
                Meeting / Stream URL *
              </label>
              <input
                type="url"
                required
                value={meetingUrl}
                onChange={(e) => setMeetingUrl(e.target.value)}
                placeholder="https://youtube.com/live/... or https://meet.google.com/..."
                className="mt-1.5 w-full min-h-[44px] rounded-lg border border-border-subtle px-3.5 py-2 text-sm outline-none focus:border-brand-navy"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-brand-charcoal">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as LiveStatus)}
                className="mt-1.5 w-full min-h-[44px] rounded-lg border border-border-subtle bg-brand-white px-3 py-2 text-sm outline-none focus:border-brand-navy"
              >
                <option value="upcoming">Upcoming</option>
                <option value="live">Live now</option>
                <option value="ended">Ended (replay)</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-brand-charcoal">
                Description (optional)
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Topics covered in this session..."
                className="mt-1.5 w-full min-h-[44px] rounded-lg border border-border-subtle px-3.5 py-2 text-sm outline-none focus:border-brand-navy"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-brand-charcoal">
                Replay YouTube link (optional, can add after session)
              </label>
              <input
                type="text"
                value={replayUrl}
                onChange={(e) => setReplayUrl(e.target.value)}
                placeholder="https://youtu.be/..."
                className="mt-1.5 w-full min-h-[44px] rounded-lg border border-border-subtle px-3.5 py-2 text-sm outline-none focus:border-brand-navy"
              />
            </div>

            <div className="sm:col-span-2 flex justify-end">
              <button
                type="submit"
                disabled={busy}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-brand-blue px-5 py-2.5 text-sm font-semibold text-brand-white hover:bg-brand-blue-hover disabled:opacity-60"
              >
                <Plus className="h-4 w-4" />
                Save live session
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Sessions List */}
      <section className="overflow-hidden rounded-2xl border border-border-subtle bg-brand-white">
        <div className="border-b border-border-subtle px-5 py-4">
          <h2 className="flex items-center gap-2 font-heading text-base font-bold text-brand-navy">
            <Radio className="h-4 w-4 text-brand-blue" />
            Scheduled &amp; past sessions ({sessions.length})
          </h2>
        </div>

        {sessions.length === 0 ? (
          <div className="p-8 text-center text-sm text-brand-charcoal/65">
            No live sessions scheduled yet.
          </div>
        ) : (
          <div className="divide-y divide-border-subtle">
            {sessions.map((session) => {
              const courseTitle =
                courses.find((c) => c.id === session.course_id)?.title ??
                "Course";
              return (
                <div key={session.id} className="p-5 space-y-3">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-heading text-sm font-bold text-brand-navy">
                        {session.title}
                      </p>
                      <p className="font-mono text-xs text-brand-charcoal/60">
                        {courseTitle} ·{" "}
                        {new Date(session.scheduled_at).toLocaleString()}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        value={session.status}
                        onChange={(e) =>
                          handleStatusChange(
                            session.id,
                            e.target.value as LiveStatus
                          )
                        }
                        className="min-h-[40px] rounded-lg border border-border-subtle bg-brand-white px-3 py-1.5 text-xs font-semibold text-brand-navy"
                      >
                        <option value="upcoming">Upcoming</option>
                        <option value="live">Live now</option>
                        <option value="ended">Ended</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => handleDelete(session.id)}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-brand-charcoal/50 hover:bg-surface-subtle hover:text-brand-charcoal"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <input
                      type="text"
                      defaultValue={session.replay_youtube_id ?? ""}
                      placeholder="Paste replay YouTube URL or ID..."
                      onBlur={(e) => {
                        if (
                          e.target.value.trim() !==
                          (session.replay_youtube_id ?? "")
                        ) {
                          handleSaveReplay(session.id, e.target.value);
                        }
                      }}
                      className="flex-1 min-h-[38px] rounded-lg border border-border-subtle px-3 py-1.5 text-xs outline-none focus:border-brand-navy"
                    />
                    <span className="font-mono text-[11px] text-brand-charcoal/55">
                      Saves on blur
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
