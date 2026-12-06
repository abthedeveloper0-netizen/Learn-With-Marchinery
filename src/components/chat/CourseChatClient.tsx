"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Send,
  Pin,
  PinOff,
  Trash2,
  MessageSquare,
  ChevronUp,
  AtSign,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { CourseMessage, Profile } from "@/types/database";

interface CourseChatClientProps {
  courseId: string;
  profile: Profile;
  initialMessages: CourseMessage[];
  hasMoreInitial: boolean;
}

export function CourseChatClient({
  courseId,
  profile,
  initialMessages,
  hasMoreInitial,
}: CourseChatClientProps) {
  const [messages, setMessages] = useState<CourseMessage[]>(initialMessages);
  const [hasMore, setHasMore] = useState(hasMoreInitial);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [body, setBody] = useState("");
  const [askInstructor, setAskInstructor] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const isStaff =
    profile.role === "owner" ||
    profile.role === "instructor" ||
    profile.role === "developer";

  const pinnedMessages = useMemo(
    () => messages.filter((m) => m.is_pinned),
    [messages]
  );

  // Realtime subscription scoped to course_id with clean unmount
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`course-chat-${courseId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "course_messages",
          filter: `course_id=eq.${courseId}`,
        },
        async (payload) => {
          const inserted = payload.new as CourseMessage;
          const { data: sender } = await supabase
            .from("profiles")
            .select("full_name, avatar_url, role")
            .eq("id", inserted.user_id)
            .single();

          const enriched: CourseMessage = {
            ...inserted,
            profiles: (sender as CourseMessage["profiles"]) ?? undefined,
          };

          setMessages((prev) => {
            if (prev.some((m) => m.id === enriched.id)) return prev;
            return [...prev, enriched];
          });
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "course_messages",
          filter: `course_id=eq.${courseId}`,
        },
        (payload) => {
          const updated = payload.new as CourseMessage;
          setMessages((prev) =>
            prev.map((m) =>
              m.id === updated.id
                ? { ...m, is_pinned: updated.is_pinned, body: updated.body }
                : m
            )
          );
        }
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "course_messages",
          filter: `course_id=eq.${courseId}`,
        },
        (payload) => {
          const deleted = payload.old as { id?: string };
          if (!deleted?.id) return;
          setMessages((prev) => prev.filter((m) => m.id !== deleted.id));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [courseId]);

  async function handleLoadOlder() {
    if (!hasMore || loadingOlder || messages.length === 0) return;
    setLoadingOlder(true);
    setError(null);

    try {
      const oldest = messages[0].created_at;
      const supabase = createClient();
      const { data, error: fetchError } = await supabase
        .from("course_messages")
        .select(
          "id, course_id, user_id, body, is_pinned, mentions_teacher, created_at, profiles(full_name, avatar_url, role)"
        )
        .eq("course_id", courseId)
        .lt("created_at", oldest)
        .order("created_at", { ascending: false })
        .limit(50);

      if (fetchError) {
        setError(fetchError.message);
        setLoadingOlder(false);
        return;
      }

      const batch = ((data ?? []) as unknown as CourseMessage[]).reverse();
      setHasMore(batch.length === 50);
      setMessages((prev) => {
        const existingIds = new Set(prev.map((m) => m.id));
        const uniqueBatch = batch.filter((m) => !existingIds.has(m.id));
        return [...uniqueBatch, ...prev];
      });
    } catch {
      setError("Failed to load older messages.");
    } finally {
      setLoadingOlder(false);
    }
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = body.trim();
    if (!trimmed || sending) return;

    setSending(true);
    setError(null);

    const mentionsTeacher =
      askInstructor ||
      /@teacher|@instructor/i.test(trimmed);

    try {
      const supabase = createClient();
      const { data, error: insertError } = await supabase
        .from("course_messages")
        .insert({
          course_id: courseId,
          user_id: profile.id,
          body: trimmed,
          mentions_teacher: mentionsTeacher,
        })
        .select(
          "id, course_id, user_id, body, is_pinned, mentions_teacher, created_at, profiles(full_name, avatar_url, role)"
        )
        .single();

      if (insertError) {
        setError(insertError.message);
        setSending(false);
        return;
      }

      const created = data as unknown as CourseMessage;
      setMessages((prev) =>
        prev.some((m) => m.id === created.id) ? prev : [...prev, created]
      );
      setBody("");
      setAskInstructor(false);
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
    } catch {
      setError("Unable to send message.");
    } finally {
      setSending(false);
    }
  }

  async function handleTogglePin(msg: CourseMessage) {
    if (!isStaff) return;
    const supabase = createClient();
    const { error: updateError } = await supabase
      .from("course_messages")
      .update({ is_pinned: !msg.is_pinned })
      .eq("id", msg.id);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    setMessages((prev) =>
      prev.map((m) =>
        m.id === msg.id ? { ...m, is_pinned: !msg.is_pinned } : m
      )
    );
  }

  async function handleDelete(msgId: string) {
    const supabase = createClient();
    const { error: deleteError } = await supabase
      .from("course_messages")
      .delete()
      .eq("id", msgId);

    if (deleteError) {
      setError(deleteError.message);
      return;
    }

    setMessages((prev) => prev.filter((m) => m.id !== msgId));
  }

  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-border-subtle bg-brand-white">
      {/* Pinned Messages */}
      {pinnedMessages.length > 0 && (
        <div className="border-b border-border-subtle bg-brand-navy/5 px-4 py-3 sm:px-5">
          <p className="flex items-center gap-1.5 text-xs font-bold text-brand-navy">
            <Pin className="h-3.5 w-3.5 text-brand-blue" />
            Pinned by instructor
          </p>
          <div className="mt-2 space-y-1.5">
            {pinnedMessages.map((pm) => (
              <div
                key={`pin-${pm.id}`}
                className="flex items-start justify-between gap-3 rounded-lg bg-brand-white px-3 py-2 text-xs text-brand-charcoal border border-border-subtle"
              >
                <p className="leading-relaxed">{pm.body}</p>
                {isStaff && (
                  <button
                    type="button"
                    onClick={() => handleTogglePin(pm)}
                    aria-label="Unpin message"
                    className="shrink-0 text-brand-navy/60 hover:text-brand-navy"
                  >
                    <PinOff className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Messages Feed */}
      <div className="flex max-h-[540px] min-h-[360px] flex-col gap-3 overflow-y-auto p-4 sm:p-6">
        {hasMore && (
          <div className="flex justify-center pb-2">
            <button
              type="button"
              disabled={loadingOlder}
              onClick={handleLoadOlder}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-border-subtle bg-surface-subtle px-3.5 py-1.5 text-xs font-semibold text-brand-navy transition hover:bg-brand-white disabled:opacity-50"
            >
              <ChevronUp className="h-3.5 w-3.5" />
              {loadingOlder ? "Loading..." : "Load older messages"}
            </button>
          </div>
        )}

        {messages.length === 0 ? (
          <div className="my-auto py-12 text-center">
            <MessageSquare className="mx-auto h-8 w-8 text-brand-navy/30" />
            <p className="mt-2 text-sm font-semibold text-brand-navy">
              No messages yet
            </p>
            <p className="mt-1 text-xs text-brand-charcoal/65">
              Start a discussion or ask your instructor a question below.
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const senderRole = msg.profiles?.role ?? "student";
            const isSenderStaff =
              senderRole === "owner" || senderRole === "instructor";
            const canDelete = msg.user_id === profile.id || isStaff;

            return (
              <div
                key={msg.id}
                className={`rounded-xl border p-3.5 sm:p-4 ${
                  msg.mentions_teacher
                    ? "border-brand-blue/35 bg-brand-blue/5"
                    : isSenderStaff
                      ? "border-brand-navy/20 bg-surface-subtle/70"
                      : "border-border-subtle bg-brand-white"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-brand-navy">
                      {msg.profiles?.full_name || "Student"}
                    </span>
                    {isSenderStaff && (
                      <span className="rounded bg-brand-navy px-2 py-0.5 font-mono text-[10px] font-semibold text-brand-white">
                        {senderRole}
                      </span>
                    )}
                    {msg.mentions_teacher && (
                      <span className="rounded bg-brand-blue/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-brand-blue">
                        Instructor question
                      </span>
                    )}
                    <span className="font-mono text-[11px] text-brand-charcoal/50">
                      {new Date(msg.created_at).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {isStaff && (
                      <button
                        type="button"
                        onClick={() => handleTogglePin(msg)}
                        title={msg.is_pinned ? "Unpin" : "Pin message"}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-brand-charcoal/50 transition hover:bg-surface-subtle hover:text-brand-blue"
                      >
                        {msg.is_pinned ? (
                          <PinOff className="h-3.5 w-3.5" />
                        ) : (
                          <Pin className="h-3.5 w-3.5" />
                        )}
                      </button>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDelete(msg.id)}
                        title="Delete message"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-brand-charcoal/50 transition hover:bg-surface-subtle hover:text-brand-charcoal"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-brand-charcoal">
                  {msg.body}
                </p>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Composer */}
      <form
        onSubmit={handleSend}
        className="border-t border-border-subtle bg-surface-subtle/60 p-4 sm:p-5"
      >
        {error && (
          <p className="mb-2 text-xs font-medium text-brand-navy">{error}</p>
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label htmlFor="chat-input" className="sr-only">
              Message
            </label>
            <textarea
              id="chat-input"
              rows={2}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write a message to your class..."
              className="w-full rounded-xl border border-border-subtle bg-brand-white px-3.5 py-2.5 text-sm text-brand-charcoal outline-none transition focus:border-brand-navy focus:ring-2 focus:ring-brand-navy/15"
            />
          </div>

          <div className="flex items-center justify-between gap-2 sm:flex-col sm:items-end">
            <button
              type="button"
              onClick={() => setAskInstructor((v) => !v)}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                askInstructor
                  ? "border-brand-blue bg-brand-blue/10 text-brand-blue"
                  : "border-border-subtle bg-brand-white text-brand-charcoal/75 hover:bg-surface-subtle"
              }`}
            >
              <AtSign className="h-3.5 w-3.5" />
              Tag instructor
            </button>

            <button
              type="submit"
              disabled={sending || !body.trim()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-brand-blue px-5 py-2 text-sm font-semibold text-brand-white transition hover:bg-brand-blue-hover disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              {sending ? "Sending..." : "Send"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
