import { redirect } from "next/navigation";
import { createClient, getCurrentProfile } from "@/lib/supabase/server";
import { sortCoursesByCode } from "@/lib/courses/sort";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { LearnLabAuthClient } from "@/components/learnlab/LearnLabAuthClient";
import type {
  Course,
  LearnLabBundle,
  LearnLabBundleCourse,
} from "@/types/database";

export const dynamic = "force-dynamic";

export default async function LearnLabRegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ bundle?: string; course?: string; next?: string }>;
}) {
  const params = await searchParams;
  const [profile, supabase] = await Promise.all([
    getCurrentProfile(),
    createClient(),
  ]);

  if (!profile) {
    redirect("/login?next=/learnlab/register");
  }

  const [
    { data: userData },
    { data: coursesData },
    { data: bundlesData },
    { data: bundleCoursesData },
  ] = await Promise.all([
    supabase.auth.getUser(),
    supabase
      .from("courses")
      .select("*")
      .eq("is_published", true)
      .eq("access_type", "learnlab")
      .order("sort_order", { ascending: true }),
    supabase
      .from("learnlab_bundles")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),
    supabase.from("learnlab_bundle_courses").select("bundle_id, course_id"),
  ]);

  const courses = sortCoursesByCode((coursesData ?? []) as Course[]);
  const bundles = (bundlesData ?? []) as LearnLabBundle[];
  const bundleCourses = (bundleCoursesData ?? []) as LearnLabBundleCourse[];

  return (
    <div className="flex min-h-screen flex-col bg-surface-subtle text-brand-charcoal">
      <Navbar profile={profile} />
      <main className="flex-1 px-4 py-8 sm:px-6 sm:py-12">
        <LearnLabAuthClient
          profile={profile}
          userEmail={userData.user?.email ?? ""}
          courses={courses}
          bundles={bundles}
          bundleCourses={bundleCourses}
          initialBundleId={params.bundle ?? ""}
          initialCourseCode={params.course ?? ""}
          nextPath={params.next || "/learnlab"}
        />
      </main>
      <Footer />
    </div>
  );
}
