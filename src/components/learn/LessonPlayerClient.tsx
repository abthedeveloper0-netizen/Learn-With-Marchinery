"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ListVideo,
  MessageSquare,
  PlayCircle,
  Lock,
  Trash2,
  CornerDownRight,
  X,
  Clock,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { getYouTubeEmbedUrl } from "@/lib/media/youtube";
import type {
  Course,
  Lesson,
  LessonComment,
  Module,
  Profile,
} from "@/types/database";

interface LessonPlayerClientProps {
  course: Course;
  modules: Module[];
  lessons: Lesson[];
  currentLesson: Lesson;
  initialCompletedIds: string[];
  initialComments: LessonComment[];
  profile: Profile | null;
}

function formatDuration(seconds: number): string {
  if (!seconds || seconds <= 0) return "—";
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}m ${secs.toString().padStart(2, "0")}s`;
}

export function LessonPlayerClient({
  course,
  modules,
  lessons,
  currentLesson,
  initialCompletedIds,
  initialComments,
  profile,
}: LessonPlayerClientProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [completedIds, setCompletedIds] = useState<Set<string>>(
    () => new Set(initialCompletedIds)
  );
  const [togglingProgress, setTogglingProgress] = useState(false);
  const [activeTab, setActiveTab] = useState<"summary" | "comments">(
    "summary"
  );

  // Comments state
  const [comments, setComments] = useState<LessonComment[]>(initialComments);
  const [commentBody, setCommentBody] = useState("");
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyBody, setReplyBody] = useState("");
  const [postingComment, setPostingComment] = useState(false);

  const isInstructor =
    profile?.role === "instructor" ||
    profile?.role === "owner" ||
    profile?.role === "developer";

  const currentIndex = lessons.findIndex((l) => l.id === currentLesson.id);
  const prevLesson = currentIndex > 0 ? lessons[currentIndex - 1] : null;
  const nextLesson =
    currentIndex >= 0 && currentIndex < lessons.length - 1
      ? lessons[currentIndex + 1]
      : null;

  const isCompleted = completedIds.has(currentLesson.id);
  const progressPercent = useMemo(() => {
    if (lessons.length === 0) return 0;
    return Math.round((completedIds.size / lessons.length) * 100);
  }, [completedIds, lessons.length]);

  const currentModule = modules.find((m) => m.id === currentLesson.module_id);

  async function toggleComplete() {
    if (!profile) return;
    setTogglingProgress(true);
    const supabase = createClient();
    const nextVal = !isCompleted;

    const { error } = await supabase.from("lesson_progress").upsert(
      {
        user_id: profile.id,
        lesson_id: currentLesson.id,
        course_id: course.id,
        completed: nextVal,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,lesson_id" }
    );

    if (!error) {
      setCompletedIds((prev) => {
        const next = new Set(prev);
        if (nextVal) next.add(currentLesson.id);
        else next.delete(currentLesson.id);
        return next;
      });
    }
    setTogglingProgress(false);
  }

  async function submitComment(parentId: string | null) {
    if (!profile) return;
    const text = (parentId ? replyBody : commentBody).trim();
    if (!text) return;

    setPostingComment(true);
    const supabase = createClient();
    const { data, error } = await supabase
      .from("lesson_comments")
      .insert({
        lesson_id: currentLesson.id,
        user_id: profile.id,
        parent_id: parentId,
        body: text,
      })
      .select(
        "id, lesson_id, user_id, parent_id, body, created_at, profiles(full_name, avatar_url, role)"
      )
      .single();

    if (!error && data) {
      setComments((prev) => [...prev, data as unknown as LessonComment]);
      if (parentId) {
        setReplyBody("");
        setReplyingTo(null);
      } else {
        setCommentBody("");
      }
    }
    setPostingComment(false);
  }

  async function deleteComment(commentId: string) {
    const supabase = createClient();
    const { error } = await supabase
      .from("lesson_comments")
      .delete()
      .eq("id", commentId);

    if (!error) {
      setComments((prev) =>
        prev.filter((c) => c.id !== commentId && c.parent_id !== commentId)
      );
    }
  }

  const rootComments = comments.filter((c) => !c.parent_id);
  const repliesByParent = useMemo(() => {
    const map = new Map<string, LessonComment[]>();
    comments
      .filter((c) => c.parent_id)
      .forEach((c) => {
        const list = map.get(c.parent_id!) ?? [];
        list.push(c);
        map.set(c.parent_id!, list);
      });
    return map;
  }, [comments]);

  const SidebarContent = (
    <div className="flex h-full flex-col bg-brand-charcoal text-brand-white">
      <div className="border-b border-white/10 p-4">
        <Link
          href={`/courses/${course.slug}`}
          className="text-xs font-medium text-white/60 hover:text-white"
        >
          Back to course overview
        </Link>
        <h2 className="mt-1 font-heading text-base font-bold text-white line-clamp-2">
          {course.title}
        </h2>

        <div className="mt-3">
          <div className="flex items-center justify-between text-xs text-white/70">
            <span>Course progress</span>
            <span className="font-mono font-semibold text-blue-400">
              {progressPercent}%
            </span>
          </div>
          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-brand-blue transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {modules.map((mod, mIdx) => {
          const modLessons = lessons.filter((l) => l.module_id === mod.id);
          return (
            <div key={mod.id} className="space-y-1">
              <div className="flex items-center justify-between px-2 py-1 text-xs font-semibold text-white/60">
                <span>
                  {mIdx + 1}. {mod.title}
                </span>
                <ChevronDown className="h-3.5 w-3.5" />
              </div>

              <ul className="space-y-1">
                {modLessons.map((lesson) => {
                  const active = lesson.id === currentLesson.id;
                  const done = completedIds.has(lesson.id);
                  const locked = !profile && !lesson.is_free_preview;
                  return (
                    <li key={lesson.id}>
                      <Link
                        href={`/courses/${course.slug}/learn/${lesson.id}`}
                        onClick={() => setSidebarOpen(false)}
                        className={`flex min-h-[42px] items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs transition ${
                          active
                            ? "bg-brand-navy text-white font-semibold ring-1 ring-white/15"
                            : "text-white/75 hover:bg-white/5 hover:text-white"
                        }`}
                      >
                        {done ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                        ) : locked ? (
                          <Lock className="h-3.5 w-3.5 shrink-0 text-white/35" />
                        ) : (
                          <PlayCircle
                            className={`h-4 w-4 shrink-0 ${
                              active ? "text-blue-400" : "text-white/45"
                            }`}
                          />
                        )}
                        <span className="flex-1 line-clamp-2">
                          {lesson.title}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-[calc(100vh-61px)] bg-brand-charcoal text-brand-white">
      {/* Desktop Sticky Sidebar */}
      <aside className="hidden w-80 shrink-0 border-r border-white/10 lg:block">
        <div className="sticky top-[61px] h-[calc(100vh-61px)]">
          {SidebarContent}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="relative w-80 max-w-[85vw] h-full shadow-2xl">
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close syllabus"
              className="absolute right-3 top-3 z-10 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-white"
            >
              <X className="h-4 w-4" />
            </button>
            {SidebarContent}
          </div>
          <div
            className="flex-1 bg-black/60"
            onClick={() => setSidebarOpen(false)}
          />
        </div>
      )}

      {/* Main Cinema Stage */}
      <div className="flex-1 min-w-0 bg-brand-charcoal">
        <div className="mx-auto max-w-5xl px-4 py-5 sm:px-6 lg:py-8">
          {/* Mobile Syllabus Trigger + Course Quick Nav */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-white lg:hidden"
            >
              <ListVideo className="h-4 w-4 text-blue-400" />
              Course syllabus ({progressPercent}%)
            </button>

            <div className="flex items-center gap-2 text-xs">
              <Link
                href={`/courses/${course.slug}/materials`}
                className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-white/80 hover:bg-white/10"
              >
                Materials
              </Link>
              <Link
                href={`/courses/${course.slug}/exams`}
                className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-white/80 hover:bg-white/10"
              >
                Mock Exams
              </Link>
              <Link
                href={`/courses/${course.slug}/chat`}
                className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-white/80 hover:bg-white/10"
              >
                Chat
              </Link>
            </div>
          </div>

          {/* 16:9 YouTube Embed */}
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-black shadow-2xl">
            <div className="aspect-video w-full">
              <iframe
                src={getYouTubeEmbedUrl(currentLesson.youtube_id)}
                title={currentLesson.title}
                className="h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>

          {/* Controls Bar (Laracasts-inspired) */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 sm:px-4">
            <div className="flex items-center gap-2">
              {prevLesson ? (
                <Link
                  href={`/courses/${course.slug}/learn/${prevLesson.id}`}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-white/85 hover:bg-white/10"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Link>
              ) : (
                <span className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/5 px-3 py-1.5 text-xs text-white/30">
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {profile ? (
                <button
                  type="button"
                  onClick={toggleComplete}
                  disabled={togglingProgress}
                  className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
                    isCompleted
                      ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40"
                      : "bg-brand-blue text-brand-white hover:bg-brand-blue-hover"
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {isCompleted ? "Completed" : "Mark as complete"}
                </button>
              ) : (
                <Link
                  href={`/login?next=${encodeURIComponent(`/courses/${course.slug}/learn/${currentLesson.id}`)}`}
                  className="inline-flex min-h-[40px] items-center rounded-lg bg-brand-blue px-4 py-1.5 text-xs font-semibold text-brand-white"
                >
                  Sign in to track progress
                </Link>
              )}

              <button
                type="button"
                onClick={() => setActiveTab("comments")}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-white/85 hover:bg-white/10"
              >
                <MessageSquare className="h-4 w-4 text-blue-400" />
                <span className="font-mono">{comments.length}</span>
              </button>
            </div>

            <div>
              {nextLesson ? (
                <Link
                  href={`/courses/${course.slug}/learn/${nextLesson.id}`}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-white/85 hover:bg-white/10"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Link>
              ) : (
                <span className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/5 px-3 py-1.5 text-xs text-white/30">
                  Next
                  <ChevronRight className="h-4 w-4" />
                </span>
              )}
            </div>
          </div>

          {/* Lesson Title & Metadata */}
          <div className="mt-7">
            <h1 className="font-heading text-2xl font-bold text-white sm:text-3xl">
              {currentLesson.title}
            </h1>

            <div className="mt-4 grid grid-cols-2 gap-3 border-y border-white/10 py-3 text-xs sm:grid-cols-3">
              <div>
                <span className="text-white/50">Module</span>
                <p className="mt-0.5 font-medium text-white">
                  {currentModule?.title ?? "Course Lesson"}
                </p>
              </div>
              <div>
                <span className="text-white/50">Run time</span>
                <p className="mt-0.5 inline-flex items-center gap-1 font-mono text-white">
                  <Clock className="h-3.5 w-3.5 text-blue-400" />
                  {formatDuration(currentLesson.duration_seconds)}
                </p>
              </div>
              <div>
                <span className="text-white/50">Lesson</span>
                <p className="mt-0.5 font-mono text-white">
                  {currentIndex + 1} of {lessons.length}
                </p>
              </div>
            </div>
          </div>

          {/* Summary & Threaded Comments Tabs */}
          <div className="mt-6">
            <div className="flex gap-6 border-b border-white/10">
              <button
                type="button"
                onClick={() => setActiveTab("summary")}
                className={`pb-3 text-sm font-semibold transition border-b-2 ${
                  activeTab === "summary"
                    ? "border-blue-400 text-white"
                    : "border-transparent text-white/55 hover:text-white"
                }`}
              >
                Lesson summary
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("comments")}
                className={`pb-3 text-sm font-semibold transition border-b-2 ${
                  activeTab === "comments"
                    ? "border-blue-400 text-white"
                    : "border-transparent text-white/55 hover:text-white"
                }`}
              >
                Comments ({comments.length})
              </button>
            </div>

            {activeTab === "summary" ? (
              <div className="py-6 text-sm leading-relaxed text-white/80 whitespace-pre-line">
                {currentLesson.summary ||
                  "No written summary has been added for this lesson yet."}
              </div>
            ) : (
              <div className="py-6 space-y-6">
                {profile ? (
                  <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                    <textarea
                      rows={3}
                      value={commentBody}
                      onChange={(e) => setCommentBody(e.target.value)}
                      placeholder="Ask a question about this lesson or share a note..."
                      className="w-full rounded-lg border border-white/15 bg-brand-charcoal px-3.5 py-2.5 text-sm text-white placeholder:text-white/40 outline-none focus:border-blue-400"
                    />
                    <div className="mt-3 flex justify-end">
                      <button
                        type="button"
                        disabled={postingComment || !commentBody.trim()}
                        onClick={() => submitComment(null)}
                        className="inline-flex min-h-[40px] items-center rounded-lg bg-brand-blue px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-blue-hover disabled:opacity-50"
                      >
                        {postingComment ? "Posting..." : "Post comment"}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-sm text-white/75">
                    <Link
                      href={`/login?next=${encodeURIComponent(`/courses/${course.slug}/learn/${currentLesson.id}`)}`}
                      className="font-semibold text-blue-400 hover:underline"
                    >
                      Sign in
                    </Link>{" "}
                    to join the lesson discussion.
                  </div>
                )}

                {rootComments.length === 0 ? (
                  <p className="text-sm text-white/55">
                    No comments yet. Be the first to ask a question.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {rootComments.map((comment) => {
                      const authorName =
                        comment.profiles?.full_name || "Student";
                      const authorRole = comment.profiles?.role;
                      const authorIsTeacher =
                        authorRole === "instructor" || authorRole === "owner";
                      const canDelete =
                        profile?.id === comment.user_id || isInstructor;
                      const replies = repliesByParent.get(comment.id) ?? [];

                      return (
                        <div
                          key={comment.id}
                          className="rounded-xl border border-white/10 bg-white/[0.03] p-4"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-semibold text-white">
                                {authorName}
                              </span>
                              {authorIsTeacher && (
                                <span className="rounded bg-brand-blue px-2 py-0.5 font-mono text-[10px] font-semibold text-white">
                                  Instructor
                                </span>
                              )}
                              <span className="font-mono text-[11px] text-white/45">
                                {new Date(comment.created_at).toLocaleDateString()}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              {profile && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setReplyingTo(
                                      replyingTo === comment.id
                                        ? null
                                        : comment.id
                                    )
                                  }
                                  className="text-xs text-white/60 hover:text-white"
                                >
                                  Reply
                                </button>
                              )}
                              {canDelete && (
                                <button
                                  type="button"
                                  onClick={() => deleteComment(comment.id)}
                                  aria-label="Delete comment"
                                  className="text-white/40 hover:text-blue-400"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </div>

                          <p className="mt-2 text-sm leading-relaxed text-white/85 whitespace-pre-line">
                            {comment.body}
                          </p>

                          {/* Reply Input */}
                          {replyingTo === comment.id && (
                            <div className="mt-3 pl-4 border-l-2 border-blue-400/40">
                              <textarea
                                rows={2}
                                value={replyBody}
                                onChange={(e) => setReplyBody(e.target.value)}
                                placeholder={`Reply to ${authorName}...`}
                                className="w-full rounded-lg border border-white/15 bg-brand-charcoal px-3 py-2 text-xs text-white placeholder:text-white/40 outline-none focus:border-blue-400"
                              />
                              <div className="mt-2 flex justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => setReplyingTo(null)}
                                  className="px-3 py-1 text-xs text-white/60 hover:text-white"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="button"
                                  disabled={postingComment || !replyBody.trim()}
                                  onClick={() => submitComment(comment.id)}
                                  className="rounded-lg bg-brand-blue px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                                >
                                  Send reply
                                </button>
                              </div>
                            </div>
                          )}

                          {/* Nested Replies */}
                          {replies.length > 0 && (
                            <div className="mt-3 space-y-2.5 border-l border-white/15 pl-4">
                              {replies.map((reply) => {
                                const rName =
                                  reply.profiles?.full_name || "Student";
                                const rTeacher =
                                  reply.profiles?.role === "instructor" ||
                                  reply.profiles?.role === "owner";
                                const canDelReply =
                                  profile?.id === reply.user_id || isInstructor;
                                return (
                                  <div key={reply.id} className="pt-1">
                                    <div className="flex items-center justify-between gap-2">
                                      <div className="flex items-center gap-2">
                                        <CornerDownRight className="h-3.5 w-3.5 text-white/40" />
                                        <span className="text-xs font-semibold text-white">
                                          {rName}
                                        </span>
                                        {rTeacher && (
                                          <span className="rounded bg-brand-blue px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                                            Instructor
                                          </span>
                                        )}
                                      </div>
                                      {canDelReply && (
                                        <button
                                          type="button"
                                          onClick={() => deleteComment(reply.id)}
                                          aria-label="Delete reply"
                                          className="text-white/40 hover:text-blue-400"
                                        >
                                          <Trash2 className="h-3 w-3" />
                                        </button>
                                      )}
                                    </div>
                                    <p className="mt-1 pl-5 text-xs leading-relaxed text-white/80 whitespace-pre-line">
                                      {reply.body}
                                    </p>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
