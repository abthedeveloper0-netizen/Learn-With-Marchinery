"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireOwnerProfile } from "@/lib/supabase/server";
import type { UserRole } from "@/types/database";

export interface TeamActionResult {
  ok: boolean;
  message: string;
}

const VALID_ROLES: UserRole[] = ["student", "instructor", "owner", "developer"];

async function findAuthUserByEmail(email: string) {
  const admin = createAdminClient();
  const normalized = email.trim().toLowerCase();

  let page = 1;
  const perPage = 200;

  while (true) {
    const { data, error } = await admin.auth.admin.listUsers({
      page,
      perPage,
    });

    if (error) {
      throw new Error(error.message);
    }

    const users = data?.users ?? [];
    const match = users.find(
      (u) => (u.email ?? "").trim().toLowerCase() === normalized
    );
    if (match) return match;

    if (users.length < perPage) break;
    page += 1;
  }

  return null;
}

async function ensureCanManageTargetRole(
  actorRole: UserRole,
  targetUserId: string,
  nextRole: UserRole
) {
  if (nextRole === "developer" && actorRole !== "developer") {
    throw new Error("Only a developer can assign the developer role.");
  }

  const admin = createAdminClient();
  const { data: targetProfile } = await admin
    .from("profiles")
    .select("role")
    .eq("id", targetUserId)
    .single();

  if (targetProfile?.role === "developer" && actorRole !== "developer") {
    throw new Error("Owners cannot modify a developer account's role.");
  }
}

async function ensureNotLastOwner(targetUserId: string, nextRole: UserRole) {
  if (nextRole === "owner") return;

  const admin = createAdminClient();
  const { data: targetProfile } = await admin
    .from("profiles")
    .select("role")
    .eq("id", targetUserId)
    .single();

  if (targetProfile?.role !== "owner") return;

  const { count } = await admin
    .from("profiles")
    .select("*", { count: "exact", head: true })
    .eq("role", "owner");

  if ((count ?? 0) <= 1) {
    throw new Error(
      "Cannot remove the only remaining owner. Promote another owner first."
    );
  }
}

export async function promoteUserByEmailAction(
  email: string,
  role: UserRole
): Promise<TeamActionResult> {
  try {
    const actor = await requireOwnerProfile();

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      return { ok: false, message: "Enter a valid email address." };
    }

    if (!VALID_ROLES.includes(role)) {
      return { ok: false, message: "Select a valid role." };
    }

    const authUser = await findAuthUserByEmail(trimmedEmail);
    if (!authUser) {
      return {
        ok: false,
        message: `No registered account found for ${trimmedEmail}. Ask them to sign up first.`,
      };
    }

    await ensureCanManageTargetRole(actor.role, authUser.id, role);
    await ensureNotLastOwner(authUser.id, role);

    const admin = createAdminClient();
    const fallbackName =
      (authUser.user_metadata?.full_name as string | undefined) ||
      trimmedEmail.split("@")[0];

    const { error: upsertError } = await admin.from("profiles").upsert(
      {
        id: authUser.id,
        full_name: fallbackName,
        role,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    );

    if (upsertError) {
      return { ok: false, message: upsertError.message };
    }

    revalidatePath("/studio/team");
    revalidatePath("/studio");

    const roleLabel =
      role === "developer"
        ? "Developer"
        : role === "owner"
          ? "Owner"
          : role === "instructor"
            ? "Instructor"
            : "Student";
    return {
      ok: true,
      message: `${trimmedEmail} now has ${roleLabel} access.`,
    };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error ? err.message : "Unable to update user role.",
    };
  }
}

export async function updateMemberRoleAction(
  userId: string,
  role: UserRole
): Promise<TeamActionResult> {
  try {
    const actor = await requireOwnerProfile();

    if (!userId || !VALID_ROLES.includes(role)) {
      return { ok: false, message: "Invalid member or role selection." };
    }

    await ensureCanManageTargetRole(actor.role, userId, role);
    await ensureNotLastOwner(userId, role);

    const admin = createAdminClient();
    const { error } = await admin
      .from("profiles")
      .update({
        role,
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId);

    if (error) {
      return { ok: false, message: error.message };
    }

    revalidatePath("/studio/team");
    revalidatePath("/studio");

    return {
      ok: true,
      message: `Role updated to ${role}.`,
    };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error ? err.message : "Unable to update member role.",
    };
  }
}

export async function setInstructorCoursesAction(
  instructorId: string,
  courseIds: string[]
): Promise<TeamActionResult> {
  try {
    const owner = await requireOwnerProfile();

    if (!instructorId) {
      return { ok: false, message: "Invalid instructor." };
    }

    const admin = createAdminClient();
    const { data: targetProfile } = await admin
      .from("profiles")
      .select("id, role")
      .eq("id", instructorId)
      .single();

    if (!targetProfile || targetProfile.role !== "instructor") {
      return {
        ok: false,
        message: "Courses can only be assigned to users with the Instructor role.",
      };
    }

    const { error: deleteError } = await admin
      .from("course_instructors")
      .delete()
      .eq("instructor_id", instructorId);

    if (deleteError) {
      return { ok: false, message: deleteError.message };
    }

    const uniqueCourseIds = Array.from(new Set(courseIds.filter(Boolean)));
    if (uniqueCourseIds.length > 0) {
      const rows = uniqueCourseIds.map((courseId) => ({
        course_id: courseId,
        instructor_id: instructorId,
        assigned_by: owner.id,
      }));

      const { error: insertError } = await admin
        .from("course_instructors")
        .insert(rows);

      if (insertError) {
        return { ok: false, message: insertError.message };
      }
    }

    revalidatePath("/studio/team");
    revalidatePath("/studio/courses");
    revalidatePath("/studio/materials");
    revalidatePath("/studio/exams");
    revalidatePath("/studio/live");
    revalidatePath("/studio");

    return {
      ok: true,
      message: `Updated course assignments (${uniqueCourseIds.length} ${
        uniqueCourseIds.length === 1 ? "course" : "courses"
      } assigned).`,
    };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error
          ? err.message
          : "Unable to update course assignments.",
    };
  }
}
