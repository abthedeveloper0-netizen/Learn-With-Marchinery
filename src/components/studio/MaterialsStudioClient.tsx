"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  FileText,
  Upload,
  Trash2,
  Plus,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatCourseLabel, sortCoursesByCode } from "@/lib/courses/sort";
import type { Course, Material, MaterialCategory, Module } from "@/types/database";

interface MaterialsStudioClientProps {
  courses: Course[];
  modules: Module[];
  initialMaterials: Material[];
}

export function MaterialsStudioClient({
  courses,
  modules,
  initialMaterials,
}: MaterialsStudioClientProps) {
  const router = useRouter();
  const sortedCourses = sortCoursesByCode(courses);
  const [materials, setMaterials] = useState<Material[]>(initialMaterials);

  const [courseId, setCourseId] = useState(sortedCourses[0]?.id ?? "");
  const [moduleId, setModuleId] = useState("");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<MaterialCategory>("study_material");
  const [year, setYear] = useState("");
  const [topic, setTopic] = useState("General");
  const [fileUrl, setFileUrl] = useState("");
  const [fileSize, setFileSize] = useState(0);

  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const courseModules = modules.filter((m) => m.course_id === courseId);

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !courseId) return;

    setUploading(true);
    setFeedback(null);

    try {
      const supabase = createClient();
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const path = `${courseId}/${Date.now()}-${safeName}`;

      const { error: uploadError } = await supabase.storage
        .from("learning-materials")
        .upload(path, file, { upsert: true });

      if (uploadError) {
        setFeedback({ ok: false, message: uploadError.message });
        setUploading(false);
        return;
      }

      setFileUrl(path);
      setFileSize(file.size);
      if (!title.trim()) {
        setTitle(file.name.replace(/\.[^.]+$/, ""));
      }
      setFeedback({ ok: true, message: `File "${file.name}" uploaded.` });
    } catch {
      setFeedback({ ok: false, message: "File upload failed." });
    } finally {
      setUploading(false);
    }
  }

  async function handleCreateMaterial(e: React.FormEvent) {
    e.preventDefault();
    if (!courseId || !title.trim() || !fileUrl.trim()) {
      setFeedback({
        ok: false,
        message: "Select a course, enter a title, and upload a file or paste a URL.",
      });
      return;
    }

    setBusy(true);
    setFeedback(null);

    try {
      const supabase = createClient();
      const parsedYear = year.trim() ? Number(year.trim()) : null;

      const { data, error } = await supabase
        .from("materials")
        .insert({
          course_id: courseId,
          module_id: moduleId || null,
          title: title.trim(),
          category,
          year: parsedYear && !Number.isNaN(parsedYear) ? parsedYear : null,
          topic: topic.trim() || "General",
          file_url: fileUrl.trim(),
          file_size_bytes: fileSize,
        })
        .select("*")
        .single();

      if (error) {
        setFeedback({ ok: false, message: error.message });
        setBusy(false);
        return;
      }

      const created = data as Material;
      setMaterials((prev) => [created, ...prev]);
      setTitle("");
      setYear("");
      setFileUrl("");
      setFileSize(0);
      setFeedback({ ok: true, message: `Material "${created.title}" added.` });
      router.refresh();
    } catch {
      setFeedback({ ok: false, message: "Unable to save material." });
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id: string) {
    const supabase = createClient();
    const { error } = await supabase.from("materials").delete().eq("id", id);
    if (error) {
      setFeedback({ ok: false, message: error.message });
      return;
    }
    setMaterials((prev) => prev.filter((m) => m.id !== id));
    router.refresh();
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

      {/* Upload / Add Material Form */}
      <section className="rounded-2xl border border-border-subtle bg-brand-white p-5 sm:p-6">
        <h2 className="font-heading text-lg font-bold text-brand-navy">
          Add study material or past question
        </h2>

        {sortedCourses.length === 0 ? (
          <p className="mt-2 text-sm text-brand-charcoal/70">
            No accessible courses yet. Ask an owner to create or assign a course to you.
          </p>
        ) : (
          <form onSubmit={handleCreateMaterial} className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-brand-charcoal">
                Course *
              </label>
              <select
                value={courseId}
                onChange={(e) => {
                  setCourseId(e.target.value);
                  setModuleId("");
                }}
                className="mt-1.5 w-full min-h-[44px] rounded-lg border border-border-subtle bg-brand-white px-3 py-2 text-sm outline-none focus:border-brand-navy"
              >
                {sortedCourses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {formatCourseLabel(c)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-brand-charcoal">
                Module (optional)
              </label>
              <select
                value={moduleId}
                onChange={(e) => setModuleId(e.target.value)}
                className="mt-1.5 w-full min-h-[44px] rounded-lg border border-border-subtle bg-brand-white px-3 py-2 text-sm outline-none focus:border-brand-navy"
              >
                <option value="">All modules</option>
                {courseModules.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-brand-charcoal">
                Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., 2023 Past Paper + Solutions"
                className="mt-1.5 w-full min-h-[44px] rounded-lg border border-border-subtle px-3.5 py-2 text-sm outline-none focus:border-brand-navy"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-brand-charcoal">
                Category
              </label>
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as MaterialCategory)
                }
                className="mt-1.5 w-full min-h-[44px] rounded-lg border border-border-subtle bg-brand-white px-3 py-2 text-sm outline-none focus:border-brand-navy"
              >
                <option value="study_material">Study material</option>
                <option value="past_question">Past question</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-brand-charcoal">
                Topic
              </label>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="General, Thermodynamics, Algebra..."
                className="mt-1.5 w-full min-h-[44px] rounded-lg border border-border-subtle px-3.5 py-2 text-sm outline-none focus:border-brand-navy"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-brand-charcoal">
                Year (optional, for past questions)
              </label>
              <input
                type="number"
                min="1980"
                max="2100"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                placeholder="2024"
                className="mt-1.5 w-full min-h-[44px] rounded-lg border border-border-subtle px-3.5 py-2 text-sm outline-none focus:border-brand-navy"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-brand-charcoal">
                Upload PDF / file or paste external link *
              </label>
              <div className="mt-1.5 flex flex-col gap-2.5 sm:flex-row">
                <label className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg border border-border-subtle bg-surface-subtle px-4 py-2 text-xs font-semibold text-brand-navy hover:bg-brand-white">
                  <Upload className="h-4 w-4 text-brand-blue" />
                  {uploading ? "Uploading..." : "Upload PDF / File"}
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.png,.jpg,.webp"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
                <input
                  type="text"
                  required
                  value={fileUrl}
                  onChange={(e) => setFileUrl(e.target.value)}
                  placeholder="Storage path (auto-filled) or https://..."
                  className="flex-1 min-h-[44px] rounded-lg border border-border-subtle px-3.5 py-2 text-sm outline-none focus:border-brand-navy"
                />
              </div>
            </div>

            <div className="sm:col-span-2 flex justify-end pt-1">
              <button
                type="submit"
                disabled={busy || uploading}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-brand-blue px-5 py-2.5 text-sm font-semibold text-brand-white transition hover:bg-brand-blue-hover disabled:opacity-60"
              >
                <Plus className="h-4 w-4" />
                Save material
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Materials List */}
      <section className="overflow-hidden rounded-2xl border border-border-subtle bg-brand-white">
        <div className="flex items-center justify-between border-b border-border-subtle px-5 py-4">
          <h2 className="flex items-center gap-2 font-heading text-base font-bold text-brand-navy">
            <FileText className="h-4 w-4 text-brand-blue" />
            Uploaded materials ({materials.length})
          </h2>
        </div>

        {materials.length === 0 ? (
          <div className="p-8 text-center text-sm text-brand-charcoal/65">
            No materials uploaded yet.
          </div>
        ) : (
          <div className="divide-y divide-border-subtle">
            {materials.map((item) => {
              const matchedCourse = sortedCourses.find(
                (c) => c.id === item.course_id
              );
              const courseTitle = matchedCourse
                ? formatCourseLabel(matchedCourse)
                : "Course";
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-4 px-5 py-4"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-semibold text-brand-navy">
                        {item.title}
                      </p>
                      <span className="rounded bg-brand-blue/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-brand-blue">
                        {item.category === "past_question"
                          ? "Past question"
                          : "Study material"}
                      </span>
                    </div>
                    <p className="mt-0.5 font-mono text-xs text-brand-charcoal/60">
                      {courseTitle} · {item.topic}
                      {item.year ? ` · ${item.year}` : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-brand-charcoal/50 hover:bg-surface-subtle hover:text-brand-charcoal"
                    title="Delete material"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
