import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Course, Profile } from "@/types/database";
import { sortCoursesByCode } from "@/lib/courses/sort";

export async function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local"
    );
  }

  const cookieStore = await cookies();

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(
        cookiesToSet: { name: string; value: string; options: CookieOptions }[]
      ) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Called from a Server Component where setting cookies is a no-op.
        }
      },
    },
  });
}

export async function getCurrentProfile(): Promise<Profile | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  return (data as Profile | null) ?? null;
}

export function isDeveloperRole(role?: string | null): boolean {
  return role === "developer";
}

export function isInstructorRole(role?: string | null): boolean {
  return role === "instructor" || role === "owner" || role === "developer";
}

export function isOwnerRole(role?: string | null): boolean {
  return role === "owner" || role === "developer";
}

export async function requireInstructorProfile(): Promise<Profile> {
  const profile = await getCurrentProfile();
  if (!profile || !isInstructorRole(profile.role)) {
    throw new Error("Instructor or owner access is required.");
  }
  return profile;
}

export async function requireOwnerProfile(): Promise<Profile> {
  const profile = await getCurrentProfile();
  if (!profile || !isOwnerRole(profile.role)) {
    throw new Error("Owner access is required.");
  }
  return profile;
}

/**
 * Returns the courses a studio user is allowed to manage, sorted by course_code:
 * - Owners see all courses.
 * - Instructors see only courses explicitly assigned to them in course_instructors.
 */
export async function getStudioCourses(
  profile: Profile | null
): Promise<Course[]> {
  if (!profile || !isInstructorRole(profile.role)) {
    return [];
  }

  const supabase = await createClient();

  if (isOwnerRole(profile.role)) {
    const { data } = await supabase
      .from("courses")
      .select("*")
      .order("course_code", { ascending: true })
      .order("title", { ascending: true });

    return sortCoursesByCode((data ?? []) as Course[]);
  }

  const { data: assignments } = await supabase
    .from("course_instructors")
    .select("course_id")
    .eq("instructor_id", profile.id);

  const courseIds = (assignments ?? []).map(
    (row: { course_id: string }) => row.course_id
  );

  if (courseIds.length === 0) {
    return [];
  }

  const { data } = await supabase
    .from("courses")
    .select("*")
    .in("id", courseIds)
    .order("course_code", { ascending: true })
    .order("title", { ascending: true });

  return sortCoursesByCode((data ?? []) as Course[]);
}
