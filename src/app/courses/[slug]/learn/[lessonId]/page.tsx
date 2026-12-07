import { notFound, redirect } from "next/navigation";
import { createClient, getCurrentProfile } from "@/lib/supabase/server";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { LessonPlayerClient } from "@/components/learn/LessonPlayerClient";
import { LearnLabGateCard } from "@/components/courses/LearnLabGateCard";
import { hasCourseWorkspaceAccess } from "@/lib/courses/access";
import type {
  Course,
  Lesson,
  LessonComment,
  Module,
} from "@/types/database";

export const dynamic = "force-dynamic";

export default async function LearnLessonPage({
  params,
}: {
  params: Promise<{ slug: string; lessonId: string }>;
}) {
  const { slug, lessonId } = await params;
  const [profile, supabase] = await Promise.all([
    getCurrentProfile(),
    createClient(),
  ]);

  if (!profile) {
    redirect(
      `/login?next=${encodeURIComponent(`/courses/${slug}/learn/${lessonId}`)}`
    );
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
  const currentLesson = lessons.find((l) => l.id === lessonId);

  if (!currentLesson) {
    if (!profile) {
      redirect(`/login?next=${encodeURIComponent(`/courses/${slug}/learn/${lessonId}`)}`);
    }
    notFound();
  }

  if (!profile && !currentLesson.is_free_preview) {
    redirect(`/login?next=${encodeURIComponent(`/courses/${slug}/learn/${lessonId}`)}`);
  }

  let completedIds: string[] = [];
  let comments: LessonComment[] = [];

  if (profile) {
    const [{ data: progressData }, { data: commentsData }] = await Promise.all([
      supabase
        .from("lesson_progress")
        .select("lesson_id")
        .eq("user_id", profile.id)
        .eq("course_id", course.id)
        .eq("completed", true),
      supabase
        .from("lesson_comments")
        .select(
          "id, lesson_id, user_id, parent_id, body, created_at, profiles(full_name, avatar_url, role)"
        )
        .eq("lesson_id", currentLesson.id)
        .order("created_at", { ascending: true }),
    ]);

    completedIds = (progressData ?? []).map((p: { lesson_id: string }) => p.lesson_id);
    comments = (commentsData ?? []) as unknown as LessonComment[];
  }

  return (
    <div className="min-h-screen bg-brand-charcoal">
      <Navbar profile={profile} dark />
      <LessonPlayerClient
        course={course}
        modules={modules}
        lessons={lessons}
        currentLesson={currentLesson}
        initialCompletedIds={completedIds}
        initialComments={comments}
        profile={profile}
      />
    </div>
  );
}
