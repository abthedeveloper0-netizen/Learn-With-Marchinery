"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Timer,
  Play,
  CheckCircle2,
  XCircle,
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  AlertCircle,
  History,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type {
  MockAttempt,
  MockExam,
  SanitizedMockQuestion,
} from "@/types/database";

interface ReviewQuestion extends SanitizedMockQuestion {
  selected_option: string | null;
  correct_option: string;
  is_correct: boolean;
  explanation: string;
}

interface AttemptSummary {
  id: string;
  exam_id: string | null;
  course_id: string;
  status: "in_progress" | "submitted";
  started_at: string;
  expires_at: string;
  submitted_at?: string | null;
  score?: number | null;
  total_questions: number;
  percentage?: number | null;
  answers?: Record<string, string>;
}

interface MockExamsClientProps {
  courseId: string;
  exams: MockExam[];
  initialAttempts: MockAttempt[];
}

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}:${mins.toString().padStart(2, "0")}:${secs
      .toString()
      .padStart(2, "0")}`;
  }
  return `${mins.toString().padStart(2, "0")}:${secs
    .toString()
    .padStart(2, "0")}`;
}

export function MockExamsClient({
  courseId,
  exams,
  initialAttempts,
}: MockExamsClientProps) {
  const [attempts, setAttempts] = useState<MockAttempt[]>(initialAttempts);
  const [activeAttempt, setActiveAttempt] = useState<AttemptSummary | null>(
    null
  );
  const [questions, setQuestions] = useState<SanitizedMockQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [currentIdx, setCurrentIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);

  const [reviewAttempt, setReviewAttempt] = useState<AttemptSummary | null>(
    null
  );
  const [reviewItems, setReviewItems] = useState<ReviewQuestion[]>([]);

  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const inProgressByExamId = useMemo(() => {
    const now = Date.now();
    const map = new Map<string, MockAttempt>();
    for (const a of attempts) {
      if (
        a.exam_id &&
        a.status === "in_progress" &&
        new Date(a.expires_at).getTime() > now
      ) {
        map.set(a.exam_id, a);
      }
    }
    return map;
  }, [attempts]);

  const handleSubmitExam = useCallback(async () => {
    if (!activeAttempt || submitting) return;
    setSubmitting(true);
    setError(null);

    try {
      const supabase = createClient();
      const { data, error: rpcError } = await supabase.rpc(
        "submit_mock_attempt",
        {
          p_attempt_id: activeAttempt.id,
        }
      );

      if (rpcError) {
        setError(rpcError.message);
        setSubmitting(false);
        return;
      }

      const payload = data as {
        attempt: AttemptSummary;
        review: ReviewQuestion[];
      };

      setActiveAttempt(null);
      setQuestions([]);
      setReviewAttempt(payload.attempt);
      setReviewItems(payload.review ?? []);

      setAttempts((prev) =>
        prev.map((a) =>
          a.id === payload.attempt.id
            ? {
                ...a,
                status: "submitted",
                score: payload.attempt.score ?? 0,
                total_questions: payload.attempt.total_questions,
                percentage: payload.attempt.percentage ?? 0,
                submitted_at: payload.attempt.submitted_at ?? null,
              }
            : a
        )
      );
    } catch {
      setError("Could not submit exam. Please check your connection.");
    } finally {
      setSubmitting(false);
    }
  }, [activeAttempt, submitting]);

  // Refresh-safe countdown timer derived from server expires_at
  useEffect(() => {
    if (!activeAttempt) return;

    const updateRemaining = () => {
      const diff = Math.floor(
        (new Date(activeAttempt.expires_at).getTime() - Date.now()) / 1000
      );
      setSecondsLeft(Math.max(0, diff));
      if (diff <= 0) {
        handleSubmitExam();
      }
    };

    updateRemaining();
    const timer = setInterval(updateRemaining, 1000);
    return () => clearInterval(timer);
  }, [activeAttempt, handleSubmitExam]);

  async function handleStartExam(exam: MockExam) {
    setLoading(true);
    setError(null);
    setReviewAttempt(null);
    setReviewItems([]);

    try {
      const supabase = createClient();
      const { data, error: rpcError } = await supabase.rpc(
        "start_mock_attempt",
        {
          p_course_id: courseId,
          p_exam_id: exam.id,
          p_duration_minutes: exam.duration_minutes,
        }
      );

      if (rpcError) {
        setError(rpcError.message);
        setLoading(false);
        return;
      }

      const payload = data as {
        attempt: AttemptSummary;
        questions: SanitizedMockQuestion[];
      };

      setActiveAttempt(payload.attempt);
      setQuestions(payload.questions ?? []);
      setAnswers(payload.attempt.answers ?? {});
      setCurrentIdx(0);
    } catch {
      setError("Unable to start mock exam.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSelectOption(questionId: string, optionKey: string) {
    if (!activeAttempt) return;
    setAnswers((prev) => ({ ...prev, [questionId]: optionKey }));
    setSavingId(questionId);

    try {
      const supabase = createClient();
      const { error: rpcError } = await supabase.rpc("save_mock_answer", {
        p_attempt_id: activeAttempt.id,
        p_question_id: questionId,
        p_selected_option: optionKey,
      });
      if (rpcError) {
        setError(rpcError.message);
      }
    } catch {
      setError("Failed to save answer.");
    } finally {
      setSavingId(null);
    }
  }

  async function handleOpenReview(attemptId: string) {
    setLoading(true);
    setError(null);

    try {
      const supabase = createClient();
      const { data, error: rpcError } = await supabase.rpc(
        "get_mock_attempt_review",
        {
          p_attempt_id: attemptId,
        }
      );

      if (rpcError) {
        setError(rpcError.message);
        setLoading(false);
        return;
      }

      const payload = data as {
        attempt: AttemptSummary;
        review: ReviewQuestion[];
      };
      setReviewAttempt(payload.attempt);
      setReviewItems(payload.review ?? []);
    } catch {
      setError("Unable to load attempt review.");
    } finally {
      setLoading(false);
    }
  }

  // 1. Active Exam Runner View
  if (activeAttempt && questions.length > 0) {
    const q = questions[currentIdx];
    const answeredCount = Object.keys(answers).length;
    const isLowTime = secondsLeft <= 60;

    return (
      <div className="space-y-6">
        {/* Sticky Timer & Progress Bar */}
        <div className="sticky top-[69px] z-30 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border-subtle bg-brand-white p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div
              className={`inline-flex items-center gap-2 rounded-xl px-3 py-2 font-mono text-sm font-bold ${
                isLowTime
                  ? "bg-brand-charcoal text-brand-white"
                  : "bg-brand-navy text-brand-white"
              }`}
            >
              <Timer className="h-4 w-4" />
              {formatCountdown(secondsLeft)}
            </div>
            <span className="font-mono text-xs font-medium text-brand-charcoal/70 sm:text-sm">
              Answered {answeredCount} / {questions.length}
            </span>
            {savingId && (
              <span className="text-xs text-brand-blue">Saving...</span>
            )}
          </div>

          <button
            type="button"
            onClick={handleSubmitExam}
            disabled={submitting}
            className="inline-flex min-h-[44px] items-center rounded-lg bg-brand-blue px-4 py-2 text-sm font-semibold text-brand-white transition hover:bg-brand-blue-hover disabled:opacity-60"
          >
            {submitting ? "Grading..." : "Submit exam"}
          </button>
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-brand-navy/30 bg-brand-navy/5 px-4 py-3 text-sm text-brand-navy">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        {/* Question Card */}
        <div className="rounded-2xl border border-border-subtle bg-brand-white p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-mono font-semibold text-brand-blue">
              Question {currentIdx + 1} of {questions.length}
            </span>
            <div className="flex items-center gap-2 font-mono text-brand-charcoal/60">
              <span>{q.topic}</span>
              {q.year && <span>· {q.year}</span>}
            </div>
          </div>

          <h2 className="mt-4 font-heading text-lg font-bold leading-relaxed text-brand-navy sm:text-xl">
            {q.question_text}
          </h2>

          {q.diagram_url && (
            <div className="mt-4 overflow-hidden rounded-xl border border-border-subtle bg-surface-subtle p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={q.diagram_url}
                alt="Question diagram"
                className="max-h-72 w-auto rounded-lg object-contain"
              />
            </div>
          )}

          <div className="mt-6 space-y-3">
            {q.options.map((opt) => {
              const selected = answers[q.id] === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => handleSelectOption(q.id, opt.key)}
                  className={`flex min-h-[48px] w-full items-start gap-3 rounded-xl border px-4 py-3 text-left text-sm transition ${
                    selected
                      ? "border-brand-blue bg-brand-blue/10 font-semibold text-brand-navy"
                      : "border-border-subtle bg-brand-white text-brand-charcoal hover:border-brand-navy/35 hover:bg-surface-subtle/50"
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-xs font-bold ${
                      selected
                        ? "bg-brand-blue text-brand-white"
                        : "bg-surface-subtle text-brand-navy"
                    }`}
                  >
                    {opt.key}
                  </span>
                  <span className="leading-relaxed">{opt.text}</span>
                </button>
              );
            })}
          </div>

          {/* Prev / Next */}
          <div className="mt-8 flex items-center justify-between gap-3 border-t border-border-subtle pt-5">
            <button
              type="button"
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-border-subtle px-4 py-2 text-sm font-semibold text-brand-navy transition hover:bg-surface-subtle disabled:opacity-40"
            >
              <ArrowLeft className="h-4 w-4" />
              Previous
            </button>

            <button
              type="button"
              disabled={currentIdx === questions.length - 1}
              onClick={() =>
                setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))
              }
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-brand-navy px-4 py-2 text-sm font-semibold text-brand-white transition hover:bg-brand-navy/90 disabled:opacity-40"
            >
              Next
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Question Navigator */}
        <div className="rounded-2xl border border-border-subtle bg-brand-white p-4 sm:p-5">
          <p className="mb-3 text-xs font-semibold text-brand-charcoal/65">
            Jump to question
          </p>
          <div className="flex flex-wrap gap-2">
            {questions.map((item, idx) => {
              const isCurrent = idx === currentIdx;
              const isAnswered = Boolean(answers[item.id]);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCurrentIdx(idx)}
                  className={`flex h-10 w-10 items-center justify-center rounded-lg font-mono text-xs font-bold transition ${
                    isCurrent
                      ? "bg-brand-blue text-brand-white"
                      : isAnswered
                        ? "bg-brand-navy/10 text-brand-navy"
                        : "border border-border-subtle bg-brand-white text-brand-charcoal/70 hover:bg-surface-subtle"
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // 2. Graded Review View
  if (reviewAttempt) {
    const score = reviewAttempt.score ?? 0;
    const total = reviewAttempt.total_questions ?? reviewItems.length;
    const pct = Number(reviewAttempt.percentage ?? 0);

    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-4 rounded-2xl border border-border-subtle bg-brand-navy p-6 text-brand-white sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-mono text-xs text-white/75">Exam result</p>
            <h2 className="mt-1 font-heading text-3xl font-extrabold">
              {score} / {total} ({pct}%)
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setReviewAttempt(null);
              setReviewItems([]);
            }}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-brand-blue px-4 py-2.5 text-sm font-semibold text-brand-white transition hover:bg-brand-blue-hover"
          >
            <RotateCcw className="h-4 w-4" />
            Back to mock exams
          </button>
        </div>

        <div className="space-y-4">
          {reviewItems.map((item, idx) => (
            <div
              key={item.id}
              className="rounded-2xl border border-border-subtle bg-brand-white p-5 sm:p-6"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="font-mono text-xs font-semibold text-brand-navy/70">
                  Question {idx + 1} · {item.topic}
                </span>
                {item.is_correct ? (
                  <span className="inline-flex items-center gap-1 rounded-md bg-brand-blue/10 px-2.5 py-1 text-xs font-semibold text-brand-blue">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Correct
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-md bg-brand-charcoal/10 px-2.5 py-1 text-xs font-semibold text-brand-charcoal">
                    <XCircle className="h-3.5 w-3.5" />
                    Incorrect
                  </span>
                )}
              </div>

              <p className="mt-3 font-heading text-base font-bold text-brand-navy">
                {item.question_text}
              </p>

              <div className="mt-4 space-y-2 text-sm">
                {item.options.map((opt) => {
                  const isCorrectOpt = opt.key === item.correct_option;
                  const isSelected = opt.key === item.selected_option;
                  return (
                    <div
                      key={opt.key}
                      className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 ${
                        isCorrectOpt
                          ? "border-brand-blue bg-brand-blue/10 font-semibold text-brand-navy"
                          : isSelected
                            ? "border-brand-charcoal/30 bg-surface-subtle text-brand-charcoal"
                            : "border-border-subtle text-brand-charcoal/75"
                      }`}
                    >
                      <span className="font-mono text-xs font-bold">
                        {opt.key}.
                      </span>
                      <span>{opt.text}</span>
                    </div>
                  );
                })}
              </div>

              {item.explanation && (
                <div className="mt-4 rounded-xl bg-surface-subtle p-3.5 text-xs leading-relaxed text-brand-charcoal/85 sm:text-sm">
                  <strong className="font-semibold text-brand-navy">
                    Explanation:{" "}
                  </strong>
                  {item.explanation}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 3. Exam Catalog & Attempt History
  return (
    <div className="space-y-8">
      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-brand-navy/30 bg-brand-navy/5 px-4 py-3 text-sm text-brand-navy">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {exams.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border-subtle bg-surface-subtle/50 p-10 text-center">
          <Timer className="mx-auto h-8 w-8 text-brand-navy/40" />
          <p className="mt-3 font-heading text-base font-bold text-brand-navy">
            No mock exams published yet
          </p>
          <p className="mt-1 text-sm text-brand-charcoal/65">
            Timed mock exams created in the Studio will appear here.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {exams.map((exam) => {
            const resumable = inProgressByExamId.get(exam.id);
            return (
              <div
                key={exam.id}
                className="flex flex-col justify-between rounded-2xl border border-border-subtle bg-brand-white p-6"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                    <span className="rounded-md bg-brand-blue/10 px-2.5 py-1 font-semibold text-brand-blue">
                      {exam.duration_minutes} mins
                    </span>
                    <span className="rounded-md bg-surface-subtle px-2.5 py-1 text-brand-charcoal/70">
                      Pass: {exam.pass_percentage}%
                    </span>
                  </div>
                  <h2 className="mt-3 font-heading text-lg font-bold text-brand-navy">
                    {exam.title}
                  </h2>
                  {exam.description && (
                    <p className="mt-1.5 text-sm leading-relaxed text-brand-charcoal/70">
                      {exam.description}
                    </p>
                  )}
                </div>

                <div className="mt-6">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => handleStartExam(exam)}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-brand-blue px-4 py-2.5 text-sm font-semibold text-brand-white transition hover:bg-brand-blue-hover disabled:opacity-60"
                  >
                    <Play className="h-4 w-4" />
                    {resumable ? "Resume exam" : "Start timed exam"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Past Attempts */}
      {attempts.filter((a) => a.status === "submitted").length > 0 && (
        <section className="rounded-2xl border border-border-subtle bg-brand-white overflow-hidden">
          <div className="flex items-center gap-2 border-b border-border-subtle px-5 py-4">
            <History className="h-4 w-4 text-brand-blue" />
            <h2 className="font-heading text-base font-bold text-brand-navy">
              Recent attempts
            </h2>
          </div>
          <div className="divide-y divide-border-subtle">
            {attempts
              .filter((a) => a.status === "submitted")
              .map((attempt) => {
                const examTitle =
                  exams.find((e) => e.id === attempt.exam_id)?.title ??
                  "Practice mock";
                return (
                  <div
                    key={attempt.id}
                    className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="text-sm font-semibold text-brand-navy">
                        {examTitle}
                      </p>
                      <p className="mt-0.5 font-mono text-xs text-brand-charcoal/65">
                        Score: {attempt.score ?? 0}/{attempt.total_questions} (
                        {attempt.percentage ?? 0}%) ·{" "}
                        {new Date(attempt.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => handleOpenReview(attempt.id)}
                      className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-lg border border-border-subtle px-4 py-2 text-xs font-semibold text-brand-navy transition hover:bg-surface-subtle"
                    >
                      Review answers
                    </button>
                  </div>
                );
              })}
          </div>
        </section>
      )}
    </div>
  );
}
