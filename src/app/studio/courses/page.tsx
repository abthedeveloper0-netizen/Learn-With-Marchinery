import {
  createClient,
  getCurrentProfile,
  getStudioCourses,
  isOwnerRole,
} from "@/lib/supabase/server";
import { CoursesStudioClient } from "@/components/studio/CoursesStudioClient";
import type { Lesson, Module } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function StudioCoursesPage() {
  const [profile, supabase] = await Promise.all([
    getCurrentProfile(),
    createClient(),
  ]);

  const isOwner = isOwnerRole(profile?.role);
  const courses = await getStudioCourses(profile);
  const courseIds = courses.map((c) => c.id);

  let modules: Module[] = [];
  let lessons: Lesson[] = [];

  if (courseIds.length > 0) {
    const [{ data: modulesData }, { data: lessonsData }] = await Promise.all([
      supabase
        .from("modules")
        .select("*")
        .in("course_id", courseIds)
        .order("sort_order", { ascending: true }),
      supabase
        .from("lessons")
        .select("*")
        .in("course_id", courseIds)
        .order("sort_order", { ascending: true }),
    ]);

    modules = (modulesData ?? []) as Module[];
    lessons = (lessonsData ?? []) as Lesson[];
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-extrabold tracking-tight text-brand-navy sm:text-3xl">
          Courses, Modules &amp; Video Lessons
        </h1>
        <p className="mt-1 text-sm text-brand-charcoal/70">
          {isOwner
            ? "Create courses, upload cover images, and add Unlisted YouTube video lessons."
            : "Manage modules and Unlisted YouTube video lessons for courses assigned to you."}
        </p>
      </div>

      <CoursesStudioClient
        isOwner={isOwner}
        initialCourses={courses}
        initialModules={modules}
        initialLessons={lessons}
      />
    </div>
  );
}
