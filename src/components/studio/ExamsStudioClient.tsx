"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Trash2,
  Eye,
  EyeOff,
  Upload,
  CheckCircle2,
  AlertCircle,
  Timer,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatCourseLabel, sortCoursesByCode } from "@/lib/courses/sort";
import { compressImageToWebP } from "@/lib/media/image-compress";
import type { Course, MockExam, MockQuestion } from "@/types/database";

interface ExamsStudioClientProps {
  courses: Course[];
  initialExams: MockExam[];
  initialQuestions: MockQuestion[];
}

export function ExamsStudioClient({
  courses,
  initialExams,
  initialQuestions,
}: ExamsStudioClientProps) {
  const router = useRouter();
  const [exams, setExams] = useState<MockExam[]>(initialExams);
  const [questions, setQuestions] = useState<MockQuestion[]>(initialQuestions);

  // Exam form
  const [courseId, setCourseId] = useState(courses[0]?.id ?? "");
  const [examTitle, setExamTitle] = useState("");
  const [examDesc, setExamDesc] = useState("");
  const [durationMins, setDurationMins] = useState("30");
  const [passPct, setPassPct] = useState("50");
  const [isPublished, setIsPublished] = useState(true);

  // Question form
  const [qExamId, setQExamId] = useState(initialExams[0]?.id ?? "");
  const [qTopic, setQTopic] = useState("General");
  const [qYear, setQYear] = useState("");
  const [qText, setQText] = useState("");
  const [diagramUrl, setDiagramUrl] = useState("");
  const [optA, setOptA] = useState("");
  const [optB, setOptB] = useState("");
  const [optC, setOptC] = useState("");
  const [optD, setOptD] = useState("");
  const [correctOpt, setCorrectOpt] = useState<"A" | "B" | "C" | "D">("A");
  const [explanation, setExplanation] = useState("");

  const [uploadingDiagram, setUploadingDiagram] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  async function handleDiagramUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingDiagram(true);
    setFeedback(null);

    try {
      const compressed = await compressImageToWebP(file, {
        maxWidth: 1400,
        maxHeight: 1400,
        quality: 0.84,
      });
      const supabase = createClient();
      const path = `diagrams/${Date.now()}-${compressed.name}`;
      const { error } = await supabase.storage
        .from("course-media")
        .upload(path, compressed, { upsert: true });

      if (error) {
        setFeedback({ ok: false, message: error.message });
        setUploadingDiagram(false);
        return;
      }

      const { data } = supabase.storage.from("course-media").getPublicUrl(path);
      setDiagramUrl(data.publicUrl);
      setFeedback({ ok: true, message: "Diagram compressed and uploaded." });
    } catch {
      setFeedback({ ok: false, message: "Diagram upload failed." });
    } finally {
      setUploadingDiagram(false);
    }
  }

  async function handleCreateExam(e: React.FormEvent) {
    e.preventDefault();
    if (!courseId || !examTitle.trim()) return;

    setBusy(true);
    setFeedback(null);

    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("mock_exams")
        .insert({
          course_id: courseId,
          title: examTitle.trim(),
          description: examDesc.trim(),
          duration_minutes: Math.max(1, Number(durationMins) || 30),
          pass_percentage: Math.min(100, Math.max(0, Number(passPct) || 50)),
          is_published: isPublished,
        })
        .select("*")
        .single();

      if (error) {
        setFeedback({ ok: false, message: error.message });
        setBusy(false);
        return;
      }

      const created = data as MockExam;
      setExams((prev) => [created, ...prev]);
      setQExamId(created.id);
      setExamTitle("");
      setExamDesc("");
      setFeedback({ ok: true, message: `Mock exam "${created.title}" created.` });
      router.refresh();
    } catch {
      setFeedback({ ok: false, message: "Unable to create mock exam." });
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleExamPublish(exam: MockExam) {
    const supabase = createClient();
    const { error } = await supabase
      .from("mock_exams")
      .update({ is_published: !exam.is_published })
      .eq("id", exam.id);

    if (error) {
      setFeedback({ ok: false, message: error.message });
      return;
    }

    setExams((prev) =>
      prev.map((ex) =>
        ex.id === exam.id ? { ...ex, is_published: !ex.is_published } : ex
      )
    );
  }

  async function handleDeleteExam(examId: string) {
    const supabase = createClient();
    const { error } = await supabase.from("mock_exams").delete().eq("id", examId);
    if (error) {
      setFeedback({ ok: false, message: error.message });
      return;
    }
    setExams((prev) => prev.filter((ex) => ex.id !== examId));
    setQuestions((prev) => prev.filter((q) => q.exam_id !== examId));
  }

  async function handleCreateQuestion(e: React.FormEvent) {
    e.preventDefault();
    const targetExam = exams.find((ex) => ex.id === qExamId);
    const targetCourseId = targetExam?.course_id ?? courseId;

    if (!targetCourseId || !qText.trim() || !optA.trim() || !optB.trim()) {
      setFeedback({
        ok: false,
        message: "Enter the question text and at least options A and B.",
      });
      return;
    }

    setBusy(true);
    setFeedback(null);

    try {
      const options = [
        { key: "A", text: optA.trim() },
        { key: "B", text: optB.trim() },
        ...(optC.trim() ? [{ key: "C", text: optC.trim() }] : []),
        ...(optD.trim() ? [{ key: "D", text: optD.trim() }] : []),
      ];

      const parsedYear = qYear.trim() ? Number(qYear.trim()) : null;
      const supabase = createClient();
      const { data, error } = await supabase
        .from("mock_questions")
        .insert({
          course_id: targetCourseId,
          exam_id: qExamId || null,
          topic: qTopic.trim() || "General",
          year: parsedYear && !Number.isNaN(parsedYear) ? parsedYear : null,
          question_text: qText.trim(),
          diagram_url: diagramUrl.trim() || null,
          options,
          correct_option: correctOpt,
          explanation: explanation.trim(),
          sort_order: questions.filter((q) => q.exam_id === qExamId).length,
        })
        .select("*")
        .single();

      if (error) {
        setFeedback({ ok: false, message: error.message });
        setBusy(false);
        return;
      }

      const created = data as MockQuestion;
      setQuestions((prev) => [created, ...prev]);
      setQText("");
      setDiagramUrl("");
      setOptA("");
      setOptB("");
      setOptC("");
      setOptD("");
      setExplanation("");
      setFeedback({ ok: true, message: "Question added." });
    } catch {
      setFeedback({ ok: false, message: "Unable to add question." });
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteQuestion(qId: string) {
    const supabase = createClient();
    const { error } = await supabase
      .from("mock_questions")
      .delete()
      .eq("id", qId);
    if (error) {
      setFeedback({ ok: false, message: error.message });
      return;
    }
    setQuestions((prev) => prev.filter((q) => q.id !== qId));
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

      {/* Create Mock Exam */}
      <section className="rounded-2xl border border-border-subtle bg-brand-white p-5 sm:p-6">
        <h2 className="font-heading text-lg font-bold text-brand-navy">
          Create mock exam
        </h2>

        {courses.length === 0 ? (
          <p className="mt-2 text-sm text-brand-charcoal/70">
            No accessible courses yet. Ask an owner to create or assign a course to you.
          </p>
        ) : (
          <form onSubmit={handleCreateExam} className="mt-4 grid gap-4 sm:grid-cols-2">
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
                Exam title *
              </label>
              <input
                type="text"
                required
                value={examTitle}
                onChange={(e) => setExamTitle(e.target.value)}
                placeholder="e.g., Midterm Past Questions Mock"
                className="mt-1.5 w-full min-h-[44px] rounded-lg border border-border-subtle px-3.5 py-2 text-sm outline-none focus:border-brand-navy"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-brand-charcoal">
                Duration (minutes)
              </label>
              <input
                type="number"
                min="1"
                value={durationMins}
                onChange={(e) => setDurationMins(e.target.value)}
                className="mt-1.5 w-full min-h-[44px] rounded-lg border border-border-subtle px-3.5 py-2 text-sm outline-none focus:border-brand-navy"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-brand-charcoal">
                Pass percentage (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={passPct}
                onChange={(e) => setPassPct(e.target.value)}
                className="mt-1.5 w-full min-h-[44px] rounded-lg border border-border-subtle px-3.5 py-2 text-sm outline-none focus:border-brand-navy"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-brand-charcoal">
                Description
              </label>
              <input
                type="text"
                value={examDesc}
                onChange={(e) => setExamDesc(e.target.value)}
                placeholder="Instructions or topics covered..."
                className="mt-1.5 w-full min-h-[44px] rounded-lg border border-border-subtle px-3.5 py-2 text-sm outline-none focus:border-brand-navy"
              />
            </div>

            <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-sm font-medium text-brand-charcoal">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                  className="h-4 w-4 rounded border-border-subtle accent-brand-blue"
                />
                Publish exam immediately
              </label>

              <button
                type="submit"
                disabled={busy}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-brand-blue px-5 py-2.5 text-sm font-semibold text-brand-white hover:bg-brand-blue-hover disabled:opacity-60"
              >
                <Plus className="h-4 w-4" />
                Create exam
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Add Question */}
      {exams.length > 0 && (
        <section className="rounded-2xl border border-border-subtle bg-brand-white p-5 sm:p-6">
          <h2 className="font-heading text-lg font-bold text-brand-navy">
            Add question to mock exam
          </h2>

          <form onSubmit={handleCreateQuestion} className="mt-4 space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-brand-charcoal">
                  Mock exam
                </label>
                <select
                  value={qExamId}
                  onChange={(e) => setQExamId(e.target.value)}
                  className="mt-1 w-full min-h-[44px] rounded-lg border border-border-subtle bg-brand-white px-3 py-2 text-sm outline-none focus:border-brand-navy"
                >
                  {exams.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {ex.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-brand-charcoal">
                  Topic
                </label>
                <input
                  type="text"
                  value={qTopic}
                  onChange={(e) => setQTopic(e.target.value)}
                  className="mt-1 w-full min-h-[44px] rounded-lg border border-border-subtle px-3.5 py-2 text-sm outline-none focus:border-brand-navy"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-brand-charcoal">
                  Year (optional)
                </label>
                <input
                  type="number"
                  value={qYear}
                  onChange={(e) => setQYear(e.target.value)}
                  placeholder="2023"
                  className="mt-1 w-full min-h-[44px] rounded-lg border border-border-subtle px-3.5 py-2 text-sm outline-none focus:border-brand-navy"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-brand-charcoal">
                Question text *
              </label>
              <textarea
                rows={2}
                required
                value={qText}
                onChange={(e) => setQText(e.target.value)}
                placeholder="Enter the question..."
                className="mt-1 w-full rounded-lg border border-border-subtle px-3.5 py-2 text-sm outline-none focus:border-brand-navy"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-border-subtle bg-surface-subtle px-3.5 py-2 text-xs font-semibold text-brand-navy hover:bg-brand-white">
                <Upload className="h-3.5 w-3.5 text-brand-blue" />
                {uploadingDiagram ? "Uploading..." : "Upload diagram (optional)"}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleDiagramUpload}
                  className="hidden"
                />
              </label>
              {diagramUrl && (
                <span className="font-mono text-xs text-brand-blue">
                  Diagram attached
                </span>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                required
                value={optA}
                onChange={(e) => setOptA(e.target.value)}
                placeholder="Option A *"
                className="min-h-[44px] rounded-lg border border-border-subtle px-3.5 py-2 text-sm outline-none focus:border-brand-navy"
              />
              <input
                type="text"
                required
                value={optB}
                onChange={(e) => setOptB(e.target.value)}
                placeholder="Option B *"
                className="min-h-[44px] rounded-lg border border-border-subtle px-3.5 py-2 text-sm outline-none focus:border-brand-navy"
              />
              <input
                type="text"
                value={optC}
                onChange={(e) => setOptC(e.target.value)}
                placeholder="Option C (optional)"
                className="min-h-[44px] rounded-lg border border-border-subtle px-3.5 py-2 text-sm outline-none focus:border-brand-navy"
              />
              <input
                type="text"
                value={optD}
                onChange={(e) => setOptD(e.target.value)}
                placeholder="Option D (optional)"
                className="min-h-[44px] rounded-lg border border-border-subtle px-3.5 py-2 text-sm outline-none focus:border-brand-navy"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-brand-charcoal">
                  Correct option
                </label>
                <select
                  value={correctOpt}
                  onChange={(e) =>
                    setCorrectOpt(e.target.value as "A" | "B" | "C" | "D")
                  }
                  className="mt-1 w-full min-h-[44px] rounded-lg border border-border-subtle bg-brand-white px-3 py-2 text-sm outline-none focus:border-brand-navy"
                >
                  <option value="A">A</option>
                  <option value="B">B</option>
                  <option value="C">C</option>
                  <option value="D">D</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-brand-charcoal">
                  Explanation (shown after submission)
                </label>
                <input
                  type="text"
                  value={explanation}
                  onChange={(e) => setExplanation(e.target.value)}
                  placeholder="Explain why this answer is correct..."
                  className="mt-1 w-full min-h-[44px] rounded-lg border border-border-subtle px-3.5 py-2 text-sm outline-none focus:border-brand-navy"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={busy || uploadingDiagram}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-brand-navy px-5 py-2 text-sm font-semibold text-brand-white hover:bg-brand-navy/90 disabled:opacity-60"
              >
                <Plus className="h-4 w-4" />
                Add question
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Existing Exams & Questions Summary */}
      <section className="overflow-hidden rounded-2xl border border-border-subtle bg-brand-white">
        <div className="border-b border-border-subtle px-5 py-4">
          <h2 className="flex items-center gap-2 font-heading text-base font-bold text-brand-navy">
            <Timer className="h-4 w-4 text-brand-blue" />
            Mock exams ({exams.length}) · Questions ({questions.length})
          </h2>
        </div>

        {exams.length === 0 ? (
          <div className="p-8 text-center text-sm text-brand-charcoal/65">
            No mock exams created yet.
          </div>
        ) : (
          <div className="divide-y divide-border-subtle">
            {exams.map((ex) => {
              const exQuestions = questions.filter((q) => q.exam_id === ex.id);
              return (
                <div key={ex.id} className="p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-heading text-sm font-bold text-brand-navy">
                        {ex.title}
                      </p>
                      <p className="font-mono text-xs text-brand-charcoal/60">
                        {ex.duration_minutes} mins · {exQuestions.length}{" "}
                        questions · {ex.is_published ? "Published" : "Draft"}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleExamPublish(ex)}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-border-subtle px-2.5 py-1 text-xs font-semibold text-brand-navy hover:bg-surface-subtle"
                      >
                        {ex.is_published ? (
                          <>
                            <EyeOff className="h-3.5 w-3.5" />
                            Unpublish
                          </>
                        ) : (
                          <>
                            <Eye className="h-3.5 w-3.5" />
                            Publish
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteExam(ex.id)}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-brand-charcoal/50 hover:bg-surface-subtle hover:text-brand-charcoal"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {exQuestions.length > 0 && (
                    <ul className="space-y-1.5 border-t border-border-subtle pt-3">
                      {exQuestions.map((q, idx) => (
                        <li
                          key={q.id}
                          className="flex items-center justify-between gap-3 text-xs text-brand-charcoal/80"
                        >
                          <span className="truncate">
                            {idx + 1}. {q.question_text} ({q.correct_option})
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDeleteQuestion(q.id)}
                            className="shrink-0 text-brand-charcoal/45 hover:text-brand-charcoal"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
