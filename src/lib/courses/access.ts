import type { SupabaseClient } from "@supabase/supabase-js";
import type { Course, Profile } from "@/types/database";

export async function hasCourseWorkspaceAccess(
  supabase: SupabaseClient,
  course: Course,
  profile: Profile
): Promise<boolean> {
  if (course.access_type !== "learnlab") {
    return true;
  }

  if (
    profile.role === "owner" ||
    profile.role === "developer" ||
    profile.role === "instructor"
  ) {
    return true;
  }

  const [{ data: directEnrollment }, { data: bundleCourses }] =
    await Promise.all([
      supabase
        .from("course_enrollments")
        .select("id")
        .eq("course_id", course.id)
        .eq("user_id", profile.id)
        .eq("status", "active")
        .maybeSingle(),
      supabase
        .from("learnlab_bundle_courses")
        .select("bundle_id")
        .eq("course_id", course.id),
    ]);

  if (directEnrollment) {
    return true;
  }

  const bundleIds = (bundleCourses ?? []).map(
    (row: { bundle_id: string }) => row.bundle_id
  );
  if (bundleIds.length === 0) {
    return false;
  }

  const { data: activeBundleEnrollment } = await supabase
    .from("learnlab_bundle_enrollments")
    .select("id")
    .in("bundle_id", bundleIds)
    .eq("user_id", profile.id)
    .eq("status", "active")
    .limit(1)
    .maybeSingle();

  return Boolean(activeBundleEnrollment);
}
