import { createClient, getCurrentProfile } from "@/lib/supabase/server";
import { sortCoursesByCode } from "@/lib/courses/sort";
import { LearnLabStudioClient } from "@/components/studio/LearnLabStudioClient";
import type {
  Course,
  LearnLabBundle,
  LearnLabBundleCourse,
  LearnLabBundleEnrollment,
} from "@/types/database";

export const dynamic = "force-dynamic";

export default async function StudioLearnLabPage() {
  const [profile, supabase] = await Promise.all([
    getCurrentProfile(),
    createClient(),
  ]);

  if (!profile) return null;

  const [
    { data: coursesData },
    { data: bundlesData },
    { data: bundleCoursesData },
    { data: bundleEnrollmentsData },
  ] = await Promise.all([
    supabase
      .from("courses")
      .select("*")
      .order("sort_order", { ascending: true }),
    supabase
      .from("learnlab_bundles")
      .select("*")
      .order("sort_order", { ascending: true }),
    supabase.from("learnlab_bundle_courses").select("bundle_id, course_id"),
    supabase
      .from("learnlab_bundle_enrollments")
      .select("*, profiles!learnlab_bundle_enrollments_user_id_fkey(full_name, avatar_url, role)")
      .order("created_at", { ascending: false }),
  ]);

  const courses = sortCoursesByCode((coursesData ?? []) as Course[]);
  const bundles = (bundlesData ?? []) as LearnLabBundle[];
  const bundleCourses = (bundleCoursesData ?? []) as LearnLabBundleCourse[];
  const bundleEnrollments = (bundleEnrollmentsData ??
    []) as LearnLabBundleEnrollment[];

  return (
    <LearnLabStudioClient
      currentProfile={profile}
      initialCourses={courses}
      initialBundles={bundles}
      initialBundleCourses={bundleCourses}
      initialBundleEnrollments={bundleEnrollments}
    />
  );
}
