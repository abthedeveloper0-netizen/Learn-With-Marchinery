import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentProfile, isOwnerRole } from "@/lib/supabase/server";
import { sortCoursesByCode } from "@/lib/courses/sort";
import {
  TeamManagementClient,
  type TeamMemberRow,
} from "@/components/studio/TeamManagementClient";
import type { Course, CourseInstructor, Profile } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function StudioTeamPage() {
  const profile = await getCurrentProfile();

  if (!profile) {
    redirect("/login?next=/studio/team");
  }

  // Strict owner-only boundary: instructors are redirected back to /studio
  if (!isOwnerRole(profile.role)) {
    redirect("/studio");
  }

  const admin = createAdminClient();
  const [{ data: teamProfiles }, { data: coursesData }, { data: assignmentsData }] =
    await Promise.all([
      admin
        .from("profiles")
        .select("*")
        .in("role", ["developer", "owner", "instructor"])
        .order("role", { ascending: false })
        .order("created_at", { ascending: true }),
      admin
        .from("courses")
        .select("*")
        .order("course_code", { ascending: true })
        .order("title", { ascending: true }),
      admin.from("course_instructors").select("*"),
    ]);

  const profiles = (teamProfiles ?? []) as Profile[];
  const courses = sortCoursesByCode((coursesData ?? []) as Course[]);
  const assignments = (assignmentsData ?? []) as CourseInstructor[];

  // Resolve emails from auth.users server-side
  const emailById = new Map<string, string>();
  let page = 1;
  const perPage = 200;
  while (true) {
    const { data } = await admin.auth.admin.listUsers({ page, perPage });
    const users = data?.users ?? [];
    for (const u of users) {
      if (u.email) emailById.set(u.id, u.email);
    }
    if (users.length < perPage) break;
    page += 1;
  }

  const members: TeamMemberRow[] = profiles.map((p) => ({
    id: p.id,
    full_name: p.full_name,
    email: emailById.get(p.id) ?? "",
    role: p.role,
    created_at: p.created_at,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-extrabold tracking-tight text-brand-navy sm:text-3xl">
          Team &amp; Role Management
        </h1>
        <p className="mt-1 text-sm text-brand-charcoal/70">
          Promote registered users to Instructor or Owner by email, and manage
          who has studio access.
        </p>
      </div>

      <TeamManagementClient
        currentUserId={profile.id}
        currentUserRole={profile.role}
        initialMembers={members}
        courses={courses}
        initialAssignments={assignments}
      />
    </div>
  );
}
