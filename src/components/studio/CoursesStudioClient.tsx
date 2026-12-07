"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus,
  Trash2,
  Eye,
  EyeOff,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  FolderPlus,
  Video,
  Pencil,
  Save,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { sortCoursesByCode } from "@/lib/courses/sort";
import { extractYouTubeId } from "@/lib/media/youtube";
import {
  CourseForm,
  EMPTY_COURSE_FORM,
  courseToFormValues,
  slugify,
  type CourseFormValues,
} from "@/components/studio/CourseForm";
import type { Course, Lesson, Module } from "@/types/database";

interface CoursesStudioClientProps {
  isOwner: boolean;
  initialCourses: Course[];
  initialModules: Module[];
  initialLessons: Lesson[];
}

export function CoursesStudioClient({
  isOwner,
  initialCourses,
  initialModules,
  initialLessons,
}: CoursesStudioClientProps) {
  const router = useRouter();
  const [courses, setCourses] = useState<Course[]>(() =>
    sortCoursesByCode(initialCourses)
  );
  const [modules, setModules] = useState<Module[]>(initialModules);
  const [lessons, setLessons] = useState<Lesson[]>(initialLessons);

  const [selectedCourseId, setSelectedCourseId] = useState<string>(
    initialCourses[0]?.id ?? ""
  );

  // Create Course Form
  const [createForm, setCreateForm] =
    useState<CourseFormValues>(EMPTY_COURSE_FORM);

  // Edit Course Form
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<CourseFormValues>(EMPTY_COURSE_FORM);

  // New Module Form
  const [modTitle, setModTitle] = useState("");
  const [modDesc, setModDesc] = useState("");

  // Edit Module State
  const [editingModuleId, setEditingModuleId] = useState<string | null>(null);
  const [editModTitle, setEditModTitle] = useState("");

  // New Lesson Form
  const [lessonModuleId, setLessonModuleId] = useState("");
  const [lessonTitle, setLessonTitle] = useState("");
  const [lessonYtUrl, setLessonYtUrl] = useState("");
  const [lessonMins, setLessonMins] = useState("10");
  const [lessonSummary, setLessonSummary] = useState("");
  const [lessonFreePreview, setLessonFreePreview] = useState(false);

  // Edit Lesson State
  const [editingLessonId, setEditingLessonId] = useState<string | null>(null);
  const [editLessonModuleId, setEditLessonModuleId] = useState("");
  const [editLessonTitle, setEditLessonTitle] = useState("");
  const [editLessonYtUrl, setEditLessonYtUrl] = useState("");
  const [editLessonMins, setEditLessonMins] = useState("10");
  const [editLessonSummary, setEditLessonSummary] = useState("");
  const [editLessonFreePreview, setEditLessonFreePreview] = useState(false);

  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const parsedLessonYtId = lessonYtUrl ? extractYouTubeId(lessonYtUrl) : null;
  const parsedEditLessonYtId = editLessonYtUrl
    ? extractYouTubeId(editLessonYtUrl)
    : null;

  const selectedCourse = courses.find((c) => c.id === selectedCourseId) ?? null;
  const courseModules = modules
    .filter((m) => m.course_id === selectedCourseId)
    .sort((a, b) => a.sort_order - b.sort_order);

  function startEditingCourse(course: Course) {
    setSelectedCourseId(course.id);
    setLessonModuleId("");
    setEditingCourseId(course.id);
    setEditForm(courseToFormValues(course));
    setFeedback(null);
  }

  async function handleCreateCourse(
    _e: React.FormEvent,
    parsedIntroId: string | null
  ) {
    setBusy(true);
    setFeedback(null);

    try {
      const supabase = createClient();
      const finalSlug =
        slugify(
          createForm.slug || `${createForm.courseCode} ${createForm.title}`
        ) || `course-${Date.now()}`;

      const { data, error } = await supabase
        .from("courses")
        .insert({
          course_code: createForm.courseCode.trim().toUpperCase(),
          title: createForm.title.trim(),
          slug: finalSlug,
          subtitle: createForm.subtitle.trim(),
          description: createForm.description.trim(),
          category: createForm.category.trim() || "General",
          level: createForm.level,
          access_type: createForm.accessType,
          price_label: createForm.priceLabel.trim(),
          whatsapp_url: createForm.whatsappUrl.trim() || null,
          intro_youtube_id: parsedIntroId,
          cover_image_url: createForm.coverUrl.trim() || null,
          is_published: createForm.isPublished,
          sort_order: courses.length,
        })
        .select("*")
        .single();

      if (error) {
        setFeedback({ ok: false, message: error.message });
        return;
      }

      const created = data as Course;
      setCourses((prev) => [created, ...prev]);
      setSelectedCourseId(created.id);
      setCreateForm(EMPTY_COURSE_FORM);
      setFeedback({ ok: true, message: `Course "${created.title}" created.` });
      router.refresh();
    } catch {
      setFeedback({ ok: false, message: "Unable to create course." });
    } finally {
      setBusy(false);
    }
  }

  async function handleUpdateCourse(
    _e: React.FormEvent,
    parsedIntroId: string | null
  ) {
    if (!editingCourseId) return;
    setBusy(true);
    setFeedback(null);

    try {
      const supabase = createClient();
      const finalSlug =
        slugify(editForm.slug || `${editForm.courseCode} ${editForm.title}`) ||
        `course-${Date.now()}`;

      const { data, error } = await supabase
        .from("courses")
        .update({
          course_code: editForm.courseCode.trim().toUpperCase(),
          title: editForm.title.trim(),
          slug: finalSlug,
          subtitle: editForm.subtitle.trim(),
          description: editForm.description.trim(),
          category: editForm.category.trim() || "General",
          level: editForm.level,
          access_type: editForm.accessType,
          price_label: editForm.priceLabel.trim(),
          whatsapp_url: editForm.whatsappUrl.trim() || null,
          intro_youtube_id: parsedIntroId,
          cover_image_url: editForm.coverUrl.trim() || null,
          is_published: editForm.isPublished,
        })
        .eq("id", editingCourseId)
        .select("*")
        .single();

      if (error) {
        setFeedback({ ok: false, message: error.message });
        return;
      }

      const updated = data as Course;
      setCourses((prev) =>
        prev.map((c) => (c.id === updated.id ? updated : c))
      );
      setEditingCourseId(null);
      setFeedback({
        ok: true,
        message: `Saved changes to "${updated.title}".`,
      });
      router.refresh();
    } catch {
      setFeedback({ ok: false, message: "Unable to save course changes." });
    } finally {
      setBusy(false);
    }
  }

  async function handleTogglePublish(course: Course) {
    const supabase = createClient();
    const nextPublished = !course.is_published;
    const { error } = await supabase
      .from("courses")
      .update({ is_published: nextPublished })
      .eq("id", course.id);

    if (error) {
      setFeedback({ ok: false, message: error.message });
      return;
    }

    setCourses((prev) =>
      prev.map((c) =>
        c.id === course.id ? { ...c, is_published: nextPublished } : c
      )
    );
    if (editingCourseId === course.id) {
      setEditForm((prev) => ({ ...prev, isPublished: nextPublished }));
    }
    router.refresh();
  }

  async function handleDeleteCourse(courseId: string) {
    const supabase = createClient();
    const { error } = await supabase.from("courses").delete().eq("id", courseId);
    if (error) {
      setFeedback({ ok: false, message: error.message });
      return;
    }
    const remaining = courses.filter((c) => c.id !== courseId);
    setCourses(remaining);
    setModules((prev) => prev.filter((m) => m.course_id !== courseId));
    setLessons((prev) => prev.filter((l) => l.course_id !== courseId));
    if (editingCourseId === courseId) {
      setEditingCourseId(null);
    }
    if (selectedCourseId === courseId) {
      setSelectedCourseId(remaining[0]?.id ?? "");
    }
    setFeedback({ ok: true, message: "Course deleted." });
    router.refresh();
  }

  async function handleCreateModule(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCourseId || !modTitle.trim()) return;
    setBusy(true);
    setFeedback(null);

    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("modules")
        .insert({
          course_id: selectedCourseId,
          title: modTitle.trim(),
          description: modDesc.trim(),
          sort_order: courseModules.length,
        })
        .select("*")
        .single();

      if (error) {
        setFeedback({ ok: false, message: error.message });
        return;
      }

      const created = data as Module;
      setModules((prev) => [...prev, created]);
      if (!lessonModuleId) setLessonModuleId(created.id);
      setModTitle("");
      setModDesc("");
      setFeedback({ ok: true, message: `Module "${created.title}" added.` });
    } catch {
      setFeedback({ ok: false, message: "Unable to add module." });
    } finally {
      setBusy(false);
    }
  }

  async function handleUpdateModule(e: React.FormEvent, modId: string) {
    e.preventDefault();
    if (!editModTitle.trim()) return;
    setBusy(true);
    setFeedback(null);

    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("modules")
        .update({ title: editModTitle.trim() })
        .eq("id", modId)
        .select("*")
        .single();

      if (error) {
        setFeedback({ ok: false, message: error.message });
        return;
      }

      const updated = data as Module;
      setModules((prev) =>
        prev.map((m) => (m.id === updated.id ? updated : m))
      );
      setEditingModuleId(null);
      setFeedback({ ok: true, message: `Module "${updated.title}" updated.` });
      router.refresh();
    } catch {
      setFeedback({ ok: false, message: "Unable to update module." });
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteModule(modId: string) {
    const supabase = createClient();
    const { error } = await supabase.from("modules").delete().eq("id", modId);
    if (error) {
      setFeedback({ ok: false, message: error.message });
      return;
    }
    setModules((prev) => prev.filter((m) => m.id !== modId));
    setLessons((prev) => prev.filter((l) => l.module_id !== modId));
  }

  async function handleCreateLesson(e: React.FormEvent) {
    e.preventDefault();
    const targetModId = lessonModuleId || courseModules[0]?.id;
    if (!selectedCourseId || !targetModId || !lessonTitle.trim()) return;

    if (!parsedLessonYtId) {
      setFeedback({
        ok: false,
        message: "Paste a valid Unlisted YouTube link or 11-character video ID.",
      });
      return;
    }

    setBusy(true);
    setFeedback(null);

    try {
      const supabase = createClient();
      const modLessonsCount = lessons.filter(
        (l) => l.module_id === targetModId
      ).length;
      const mins = Math.max(0, Number(lessonMins) || 0);

      const { data, error } = await supabase
        .from("lessons")
        .insert({
          course_id: selectedCourseId,
          module_id: targetModId,
          title: lessonTitle.trim(),
          youtube_id: parsedLessonYtId,
          duration_seconds: Math.round(mins * 60),
          summary: lessonSummary.trim(),
          is_free_preview: lessonFreePreview,
          sort_order: modLessonsCount,
        })
        .select("*")
        .single();

      if (error) {
        setFeedback({ ok: false, message: error.message });
        return;
      }

      const created = data as Lesson;
      setLessons((prev) => [...prev, created]);
      setLessonTitle("");
      setLessonYtUrl("");
      setLessonSummary("");
      setLessonFreePreview(false);
      setFeedback({ ok: true, message: `Lesson "${created.title}" added.` });
    } catch {
      setFeedback({ ok: false, message: "Unable to add lesson." });
    } finally {
      setBusy(false);
    }
  }

  function startEditingLesson(lesson: Lesson) {
    setEditingLessonId(lesson.id);
    setEditLessonModuleId(lesson.module_id);
    setEditLessonTitle(lesson.title);
    setEditLessonYtUrl(lesson.youtube_id);
    setEditLessonMins(String(Math.round((lesson.duration_seconds || 0) / 60)));
    setEditLessonSummary(lesson.summary ?? "");
    setEditLessonFreePreview(lesson.is_free_preview);
    setFeedback(null);
  }

  async function handleUpdateLesson(e: React.FormEvent, lessonId: string) {
    e.preventDefault();
    if (!editLessonTitle.trim()) return;

    if (!parsedEditLessonYtId) {
      setFeedback({
        ok: false,
        message: "Paste a valid Unlisted YouTube link or 11-character video ID.",
      });
      return;
    }

    setBusy(true);
    setFeedback(null);

    try {
      const supabase = createClient();
      const mins = Math.max(0, Number(editLessonMins) || 0);

      const { data, error } = await supabase
        .from("lessons")
        .update({
          module_id: editLessonModuleId,
          title: editLessonTitle.trim(),
          youtube_id: parsedEditLessonYtId,
          duration_seconds: Math.round(mins * 60),
          summary: editLessonSummary.trim(),
          is_free_preview: editLessonFreePreview,
        })
        .eq("id", lessonId)
        .select("*")
        .single();

      if (error) {
        setFeedback({ ok: false, message: error.message });
        return;
      }

      const updated = data as Lesson;
      setLessons((prev) =>
        prev.map((l) => (l.id === updated.id ? updated : l))
      );
      setEditingLessonId(null);
      setFeedback({
        ok: true,
        message: `Saved changes to "${updated.title}".`,
      });
      router.refresh();
    } catch {
      setFeedback({ ok: false, message: "Unable to update lesson." });
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteLesson(lessonId: string) {
    const supabase = createClient();
    const { error } = await supabase.from("lessons").delete().eq("id", lessonId);
    if (error) {
      setFeedback({ ok: false, message: error.message });
      return;
    }
    setLessons((prev) => prev.filter((l) => l.id !== lessonId));
    if (editingLessonId === lessonId) {
      setEditingLessonId(null);
    }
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

      {/* Create New Course (Owner-only) */}
      {isOwner ? (
        <section className="rounded-2xl border border-border-subtle bg-brand-white p-5 sm:p-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-heading text-lg font-bold text-brand-navy">
                Create a new course
              </h2>
              <p className="mt-1 text-sm text-brand-charcoal/70">
                Add course details, an Unlisted YouTube intro preview, and a
                compressed cover image.
              </p>
            </div>
            <Link
              href="/studio/team"
              className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg border border-border-subtle bg-surface-subtle/60 px-3.5 py-2 text-xs font-semibold text-brand-navy transition hover:bg-surface-subtle"
            >
              Assign courses to instructors
            </Link>
          </div>

          <CourseForm
            mode="create"
            values={createForm}
            onChange={setCreateForm}
            onSubmit={handleCreateCourse}
            onFeedback={setFeedback}
            busy={busy}
            submitLabel="Create course"
            submitIcon={<Plus className="h-4 w-4" />}
          />
        </section>
      ) : (
        <section className="rounded-2xl border border-border-subtle bg-brand-white px-5 py-4">
          <p className="text-sm text-brand-charcoal/75">
            Showing courses assigned to you. Only owners can create or delete
            courses and assign instructors.
          </p>
        </section>
      )}

      {/* Course Selector + Curriculum Manager */}
      <section className="grid gap-6 lg:grid-cols-12">
        {/* Course List */}
        <div className="lg:col-span-5 space-y-3">
          <h2 className="font-heading text-base font-bold text-brand-navy">
            {isOwner ? `All courses (${courses.length})` : `Assigned courses (${courses.length})`}
          </h2>

          {courses.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border-subtle bg-brand-white p-6 text-center text-sm text-brand-charcoal/65">
              {isOwner
                ? "Create your first course above to start adding modules and lessons."
                : "No courses have been assigned to you yet. Ask an owner to assign a course to your account."}
            </div>
          ) : (
            <div className="space-y-2.5">
              {sortCoursesByCode(courses).map((course) => {
                const active = course.id === selectedCourseId;
                const isEditingThis = course.id === editingCourseId;
                return (
                  <div
                    key={course.id}
                    className={`rounded-2xl border p-4 transition ${
                      active
                        ? "border-brand-blue bg-brand-blue/5"
                        : "border-border-subtle bg-brand-white"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCourseId(course.id);
                        setLessonModuleId("");
                        if (editingCourseId && editingCourseId !== course.id) {
                          setEditingCourseId(null);
                        }
                      }}
                      className="w-full text-left"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          {course.course_code && (
                            <span className="mr-2 inline-block rounded bg-brand-navy px-2 py-0.5 font-mono text-[10px] font-semibold text-brand-white">
                              {course.course_code}
                            </span>
                          )}
                          <span className="font-heading text-sm font-bold text-brand-navy">
                            {course.title}
                          </span>
                        </div>
                        <span
                          className={`rounded px-2 py-0.5 font-mono text-[10px] font-semibold ${
                            course.is_published
                              ? "bg-brand-blue/15 text-brand-blue"
                              : "bg-surface-subtle text-brand-charcoal/65"
                          }`}
                        >
                          {course.is_published ? "Published" : "Draft"}
                        </span>
                      </div>
                      <p className="mt-1 font-mono text-xs text-brand-charcoal/55">
                        /courses/{course.slug}
                      </p>
                    </button>

                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border-subtle pt-3">
                      <button
                        type="button"
                        onClick={() => startEditingCourse(course)}
                        className={`inline-flex min-h-[36px] items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                          isEditingThis
                            ? "border-brand-blue bg-brand-blue text-brand-white"
                            : "border-border-subtle bg-brand-white text-brand-navy hover:bg-surface-subtle"
                        }`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTogglePublish(course)}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-border-subtle bg-brand-white px-2.5 py-1 text-xs font-semibold text-brand-navy hover:bg-surface-subtle"
                      >
                        {course.is_published ? (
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
                      <Link
                        href={`/courses/${course.slug}`}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-border-subtle bg-brand-white px-2.5 py-1 text-xs font-semibold text-brand-navy hover:bg-surface-subtle"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        View
                      </Link>
                      {isOwner && (
                        <button
                          type="button"
                          onClick={() => handleDeleteCourse(course.id)}
                          className="ml-auto inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-brand-charcoal/60 hover:bg-surface-subtle hover:text-brand-charcoal"
                          title="Delete course"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Selected Course Details + Modules & Lessons */}
        <div className="lg:col-span-7 space-y-5">
          {selectedCourse ? (
            <>
              {/* Edit Selected Course Panel */}
              {editingCourseId === selectedCourse.id ? (
                <div className="rounded-2xl border border-brand-blue bg-brand-white p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-heading text-base font-bold text-brand-navy">
                        Edit course: {selectedCourse.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-brand-charcoal/70">
                        Update details, cover image, intro video, or visibility
                        even while published.
                      </p>
                    </div>
                  </div>

                  <CourseForm
                    mode="edit"
                    values={editForm}
                    onChange={setEditForm}
                    onSubmit={handleUpdateCourse}
                    onCancel={() => setEditingCourseId(null)}
                    onFeedback={setFeedback}
                    busy={busy}
                    submitLabel="Save changes"
                    submitIcon={<Save className="h-4 w-4" />}
                  />
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border-subtle bg-brand-white px-5 py-4">
                  <div className="min-w-0">
                    <p className="font-heading text-sm font-bold text-brand-navy">
                      {selectedCourse.course_code
                        ? `${selectedCourse.course_code} · `
                        : ""}
                      {selectedCourse.title}
                    </p>
                    <p className="truncate text-xs text-brand-charcoal/65">
                      {selectedCourse.subtitle || "No subtitle set"} ·{" "}
                      {selectedCourse.level} · {selectedCourse.category}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => startEditingCourse(selectedCourse)}
                    className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg border border-border-subtle bg-surface-subtle px-3.5 py-2 text-xs font-semibold text-brand-navy hover:bg-brand-white"
                  >
                    <Pencil className="h-3.5 w-3.5 text-brand-blue" />
                    Edit course details
                  </button>
                </div>
              )}

              {/* Add Module */}
              <div className="rounded-2xl border border-border-subtle bg-brand-white p-5">
                <h3 className="flex items-center gap-2 font-heading text-base font-bold text-brand-navy">
                  <FolderPlus className="h-4 w-4 text-brand-blue" />
                  Add module to {selectedCourse.title}
                </h3>
                <form
                  onSubmit={handleCreateModule}
                  className="mt-3 flex flex-col gap-2.5 sm:flex-row"
                >
                  <input
                    type="text"
                    required
                    value={modTitle}
                    onChange={(e) => setModTitle(e.target.value)}
                    placeholder="Module title (e.g., Week 1: Fundamentals)"
                    className="flex-1 min-h-[44px] rounded-lg border border-border-subtle px-3.5 py-2 text-sm outline-none focus:border-brand-navy"
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="min-h-[44px] shrink-0 rounded-lg bg-brand-navy px-4 py-2 text-sm font-semibold text-brand-white hover:bg-brand-navy/90"
                  >
                    Add module
                  </button>
                </form>
              </div>

              {/* Add Lesson Video */}
              <div className="rounded-2xl border border-border-subtle bg-brand-white p-5">
                <h3 className="flex items-center gap-2 font-heading text-base font-bold text-brand-navy">
                  <Video className="h-4 w-4 text-brand-blue" />
                  Add video lesson (Unlisted YouTube)
                </h3>

                {courseModules.length === 0 ? (
                  <p className="mt-2 text-xs text-brand-charcoal/65">
                    Add at least one module above before adding video lessons.
                  </p>
                ) : (
                  <form onSubmit={handleCreateLesson} className="mt-3 space-y-3">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-medium text-brand-charcoal">
                          Module
                        </label>
                        <select
                          value={lessonModuleId || courseModules[0]?.id}
                          onChange={(e) => setLessonModuleId(e.target.value)}
                          className="mt-1 w-full min-h-[44px] rounded-lg border border-border-subtle bg-brand-white px-3 py-2 text-sm outline-none focus:border-brand-navy"
                        >
                          {courseModules.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.title}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-brand-charcoal">
                          Duration (minutes)
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={lessonMins}
                          onChange={(e) => setLessonMins(e.target.value)}
                          className="mt-1 w-full min-h-[44px] rounded-lg border border-border-subtle px-3.5 py-2 text-sm outline-none focus:border-brand-navy"
                        />
                      </div>
                    </div>

                    <input
                      type="text"
                      required
                      value={lessonTitle}
                      onChange={(e) => setLessonTitle(e.target.value)}
                      placeholder="Lesson title"
                      className="w-full min-h-[44px] rounded-lg border border-border-subtle px-3.5 py-2 text-sm outline-none focus:border-brand-navy"
                    />

                    <div>
                      <input
                        type="text"
                        required
                        value={lessonYtUrl}
                        onChange={(e) => setLessonYtUrl(e.target.value)}
                        placeholder="Paste Unlisted YouTube URL or 11-char ID"
                        className="w-full min-h-[44px] rounded-lg border border-border-subtle px-3.5 py-2 text-sm outline-none focus:border-brand-navy"
                      />
                      {parsedLessonYtId && (
                        <p className="mt-1 font-mono text-xs text-brand-blue">
                          Valid YouTube ID: {parsedLessonYtId}
                        </p>
                      )}
                    </div>

                    <textarea
                      rows={2}
                      value={lessonSummary}
                      onChange={(e) => setLessonSummary(e.target.value)}
                      placeholder="Optional lesson summary / notes..."
                      className="w-full rounded-lg border border-border-subtle px-3.5 py-2 text-sm outline-none focus:border-brand-navy"
                    />

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <label className="inline-flex items-center gap-2 text-xs font-medium text-brand-charcoal">
                        <input
                          type="checkbox"
                          checked={lessonFreePreview}
                          onChange={(e) =>
                            setLessonFreePreview(e.target.checked)
                          }
                          className="h-4 w-4 rounded border-border-subtle accent-brand-blue"
                        />
                        Free preview (watchable without sign-in)
                      </label>

                      <button
                        type="submit"
                        disabled={busy}
                        className="min-h-[44px] rounded-lg bg-brand-blue px-4 py-2 text-sm font-semibold text-brand-white hover:bg-brand-blue-hover disabled:opacity-60"
                      >
                        Add lesson
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {/* Existing Modules & Lessons List */}
              <div className="space-y-3">
                {courseModules.map((mod, idx) => {
                  const modLessons = lessons
                    .filter((l) => l.module_id === mod.id)
                    .sort((a, b) => a.sort_order - b.sort_order);

                  return (
                    <div
                      key={mod.id}
                      className="overflow-hidden rounded-2xl border border-border-subtle bg-brand-white"
                    >
                      <div className="flex items-center justify-between gap-2 border-b border-border-subtle bg-surface-subtle/60 px-4 py-3">
                        {editingModuleId === mod.id ? (
                          <form
                            onSubmit={(e) => handleUpdateModule(e, mod.id)}
                            className="flex flex-1 flex-wrap items-center gap-2"
                          >
                            <input
                              type="text"
                              required
                              value={editModTitle}
                              onChange={(e) => setEditModTitle(e.target.value)}
                              className="min-w-[180px] flex-1 min-h-[36px] rounded-lg border border-border-subtle bg-brand-white px-3 py-1.5 text-sm outline-none focus:border-brand-navy"
                            />
                            <button
                              type="submit"
                              disabled={busy}
                              className="min-h-[36px] rounded-lg bg-brand-blue px-3 py-1.5 text-xs font-semibold text-brand-white hover:bg-brand-blue-hover"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingModuleId(null)}
                              className="min-h-[36px] rounded-lg border border-border-subtle bg-brand-white px-3 py-1.5 text-xs font-semibold text-brand-navy hover:bg-surface-subtle"
                            >
                              Cancel
                            </button>
                          </form>
                        ) : (
                          <>
                            <div>
                              <span className="font-mono text-[11px] font-semibold text-brand-blue">
                                Module {idx + 1}
                              </span>
                              <h4 className="font-heading text-sm font-bold text-brand-navy">
                                {mod.title}
                              </h4>
                            </div>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingModuleId(mod.id);
                                  setEditModTitle(mod.title);
                                }}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-brand-charcoal/60 hover:bg-brand-white hover:text-brand-navy"
                                title="Edit module"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteModule(mod.id)}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-brand-charcoal/50 hover:bg-brand-white hover:text-brand-charcoal"
                                title="Delete module"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </>
                        )}
                      </div>

                      {modLessons.length === 0 ? (
                        <p className="px-4 py-3 text-xs text-brand-charcoal/60">
                          No lessons in this module yet.
                        </p>
                      ) : (
                        <ul className="divide-y divide-border-subtle">
                          {modLessons.map((lesson) => (
                            <li key={lesson.id} className="px-4 py-3 text-sm">
                              {editingLessonId === lesson.id ? (
                                <form
                                  onSubmit={(e) =>
                                    handleUpdateLesson(e, lesson.id)
                                  }
                                  className="space-y-3 rounded-xl bg-surface-subtle/50 p-3"
                                >
                                  <div className="grid gap-3 sm:grid-cols-2">
                                    <div>
                                      <label className="block text-xs font-medium text-brand-charcoal">
                                        Module
                                      </label>
                                      <select
                                        value={editLessonModuleId}
                                        onChange={(e) =>
                                          setEditLessonModuleId(e.target.value)
                                        }
                                        className="mt-1 w-full min-h-[40px] rounded-lg border border-border-subtle bg-brand-white px-3 py-1.5 text-sm outline-none focus:border-brand-navy"
                                      >
                                        {courseModules.map((m) => (
                                          <option key={m.id} value={m.id}>
                                            {m.title}
                                          </option>
                                        ))}
                                      </select>
                                    </div>
                                    <div>
                                      <label className="block text-xs font-medium text-brand-charcoal">
                                        Duration (minutes)
                                      </label>
                                      <input
                                        type="number"
                                        min="0"
                                        value={editLessonMins}
                                        onChange={(e) =>
                                          setEditLessonMins(e.target.value)
                                        }
                                        className="mt-1 w-full min-h-[40px] rounded-lg border border-border-subtle bg-brand-white px-3 py-1.5 text-sm outline-none focus:border-brand-navy"
                                      />
                                    </div>
                                  </div>

                                  <input
                                    type="text"
                                    required
                                    value={editLessonTitle}
                                    onChange={(e) =>
                                      setEditLessonTitle(e.target.value)
                                    }
                                    placeholder="Lesson title"
                                    className="w-full min-h-[40px] rounded-lg border border-border-subtle bg-brand-white px-3 py-1.5 text-sm outline-none focus:border-brand-navy"
                                  />

                                  <div>
                                    <input
                                      type="text"
                                      required
                                      value={editLessonYtUrl}
                                      onChange={(e) =>
                                        setEditLessonYtUrl(e.target.value)
                                      }
                                      placeholder="Unlisted YouTube URL or 11-char ID"
                                      className="w-full min-h-[40px] rounded-lg border border-border-subtle bg-brand-white px-3 py-1.5 text-sm outline-none focus:border-brand-navy"
                                    />
                                    {parsedEditLessonYtId && (
                                      <p className="mt-1 font-mono text-xs text-brand-blue">
                                        Valid YouTube ID: {parsedEditLessonYtId}
                                      </p>
                                    )}
                                  </div>

                                  <textarea
                                    rows={2}
                                    value={editLessonSummary}
                                    onChange={(e) =>
                                      setEditLessonSummary(e.target.value)
                                    }
                                    placeholder="Optional lesson summary / notes..."
                                    className="w-full rounded-lg border border-border-subtle bg-brand-white px-3 py-1.5 text-sm outline-none focus:border-brand-navy"
                                  />

                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <label className="inline-flex items-center gap-2 text-xs font-medium text-brand-charcoal">
                                      <input
                                        type="checkbox"
                                        checked={editLessonFreePreview}
                                        onChange={(e) =>
                                          setEditLessonFreePreview(
                                            e.target.checked
                                          )
                                        }
                                        className="h-4 w-4 rounded border-border-subtle accent-brand-blue"
                                      />
                                      Free preview
                                    </label>
                                    <div className="flex items-center gap-2">
                                      <button
                                        type="button"
                                        onClick={() => setEditingLessonId(null)}
                                        className="min-h-[36px] rounded-lg border border-border-subtle bg-brand-white px-3 py-1.5 text-xs font-semibold text-brand-navy hover:bg-surface-subtle"
                                      >
                                        Cancel
                                      </button>
                                      <button
                                        type="submit"
                                        disabled={busy}
                                        className="min-h-[36px] rounded-lg bg-brand-blue px-3.5 py-1.5 text-xs font-semibold text-brand-white hover:bg-brand-blue-hover disabled:opacity-60"
                                      >
                                        Save changes
                                      </button>
                                    </div>
                                  </div>
                                </form>
                              ) : (
                                <div className="flex items-center justify-between gap-3">
                                  <div className="min-w-0">
                                    <p className="truncate font-medium text-brand-charcoal">
                                      {lesson.title}
                                    </p>
                                    <p className="font-mono text-[11px] text-brand-charcoal/55">
                                      YouTube: {lesson.youtube_id}
                                      {lesson.is_free_preview
                                        ? " · Free preview"
                                        : ""}
                                    </p>
                                  </div>
                                  <div className="flex shrink-0 items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => startEditingLesson(lesson)}
                                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-brand-charcoal/60 hover:bg-surface-subtle hover:text-brand-navy"
                                      title="Edit lesson"
                                    >
                                      <Pencil className="h-4 w-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleDeleteLesson(lesson.id)
                                      }
                                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-brand-charcoal/50 hover:bg-surface-subtle hover:text-brand-charcoal"
                                      title="Delete lesson"
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </button>
                                  </div>
                                </div>
                              )}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="rounded-2xl border border-dashed border-border-subtle bg-brand-white p-8 text-center text-sm text-brand-charcoal/65">
              Select a course on the left to manage its details, modules, and
              video lessons.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
