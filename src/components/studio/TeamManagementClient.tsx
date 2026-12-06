"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { UserPlus, ShieldCheck, CheckCircle2, AlertCircle, BookOpen } from "lucide-react";
import {
  promoteUserByEmailAction,
  setInstructorCoursesAction,
  updateMemberRoleAction,
} from "@/app/studio/team/actions";
import { formatCourseLabel, sortCoursesByCode } from "@/lib/courses/sort";
import type { Course, CourseInstructor, UserRole } from "@/types/database";

export interface TeamMemberRow {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  created_at: string;
}

interface TeamManagementClientProps {
  currentUserId: string;
  currentUserRole: UserRole;
  initialMembers: TeamMemberRow[];
  courses: Course[];
  initialAssignments: CourseInstructor[];
}

export function TeamManagementClient({
  currentUserId,
  currentUserRole,
  initialMembers,
  courses,
  initialAssignments,
}: TeamManagementClientProps) {
  const isDeveloper = currentUserRole === "developer";
  const sortedCourses = sortCoursesByCode(courses);
  const [email, setEmail] = useState("");
  const [targetRole, setTargetRole] = useState<"instructor" | "owner" | "developer">("instructor");
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [pendingMemberId, setPendingMemberId] = useState<string | null>(null);
  const [savingCoursesFor, setSavingCoursesFor] = useState<string | null>(null);
  const [assignmentsByInstructor, setAssignmentsByInstructor] = useState<
    Record<string, string[]>
  >(() => {
    const map: Record<string, string[]> = {};
    for (const row of initialAssignments) {
      if (!map[row.instructor_id]) map[row.instructor_id] = [];
      map[row.instructor_id].push(row.course_id);
    }
    return map;
  });
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  function handlePromoteSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);

    startTransition(async () => {
      const result = await promoteUserByEmailAction(email, targetRole);
      setFeedback(result);
      if (result.ok) {
        setEmail("");
        router.refresh();
      }
    });
  }

  function handleRoleChange(memberId: string, newRole: UserRole) {
    setFeedback(null);
    setPendingMemberId(memberId);

    startTransition(async () => {
      const result = await updateMemberRoleAction(memberId, newRole);
      setFeedback(result);
      setPendingMemberId(null);
      if (result.ok) {
        router.refresh();
      }
    });
  }

  function toggleCourseForInstructor(instructorId: string, courseId: string) {
    setAssignmentsByInstructor((prev) => {
      const current = prev[instructorId] ?? [];
      const exists = current.includes(courseId);
      return {
        ...prev,
        [instructorId]: exists
          ? current.filter((id) => id !== courseId)
          : [...current, courseId],
      };
    });
  }

  function handleSaveCourseAssignments(instructorId: string) {
    setFeedback(null);
    setSavingCoursesFor(instructorId);
    const courseIds = assignmentsByInstructor[instructorId] ?? [];

    startTransition(async () => {
      const result = await setInstructorCoursesAction(instructorId, courseIds);
      setFeedback(result);
      setSavingCoursesFor(null);
      if (result.ok) {
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-6">
      {/* Promote by Email Card */}
      <section className="rounded-2xl border border-border-subtle bg-brand-white p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-blue/10 text-brand-blue">
            <UserPlus className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-heading text-lg font-bold text-brand-navy">
              Promote by email
            </h2>
            <p className="mt-0.5 text-sm text-brand-charcoal/70">
              Grant Instructor or Owner access to any user who has already
              created an account.
            </p>
          </div>
        </div>

        <form
          onSubmit={handlePromoteSubmit}
          className="mt-5 grid gap-3 sm:grid-cols-12 sm:items-end"
        >
          <div className="sm:col-span-6">
            <label
              htmlFor="promote-email"
              className="block text-sm font-medium text-brand-charcoal"
            >
              User email address
            </label>
            <input
              id="promote-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="instructor@example.com"
              className="mt-1.5 w-full min-h-[44px] rounded-lg border border-border-subtle bg-brand-white px-3.5 py-2 text-sm text-brand-charcoal outline-none transition focus:border-brand-navy focus:ring-2 focus:ring-brand-navy/15"
            />
          </div>

          <div className="sm:col-span-3">
            <label
              htmlFor="promote-role"
              className="block text-sm font-medium text-brand-charcoal"
            >
              Role
            </label>
            <select
              id="promote-role"
              value={targetRole}
              onChange={(e) =>
                setTargetRole(
                  e.target.value as "instructor" | "owner" | "developer"
                )
              }
              className="mt-1.5 w-full min-h-[44px] rounded-lg border border-border-subtle bg-brand-white px-3 py-2 text-sm font-medium text-brand-charcoal outline-none transition focus:border-brand-navy focus:ring-2 focus:ring-brand-navy/15"
            >
              <option value="instructor">Instructor</option>
              <option value="owner">Owner</option>
              {isDeveloper && <option value="developer">Developer</option>}
            </select>
          </div>

          <div className="sm:col-span-3">
            <button
              type="submit"
              disabled={isPending}
              className="w-full min-h-[44px] rounded-lg bg-brand-blue px-4 py-2.5 text-sm font-semibold text-brand-white transition hover:bg-brand-blue-hover disabled:opacity-60"
            >
              {isPending && !pendingMemberId ? "Updating..." : "Update role"}
            </button>
          </div>
        </form>

        {feedback && (
          <div
            role="status"
            className={`mt-4 flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm ${
              feedback.ok
                ? "border-brand-blue/30 bg-brand-blue/10 text-brand-navy"
                : "border-brand-navy/30 bg-brand-navy/5 text-brand-navy"
            }`}
          >
            {feedback.ok ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}
      </section>

      {/* Role Permissions Reference */}
      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-border-subtle bg-brand-white p-5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-brand-blue" />
            <h3 className="font-heading text-sm font-bold text-brand-navy">
              Owner
            </h3>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-brand-charcoal/70">
            Full access to create and delete courses, assign courses to
            instructors, manage all content, and manage Team &amp; Roles.
          </p>
        </div>
        <div className="rounded-2xl border border-border-subtle bg-brand-white p-5">
          <h3 className="font-heading text-sm font-bold text-brand-navy">
            Instructor
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-brand-charcoal/70">
            Access to manage modules, lessons, materials, past questions, mock
            exams, live sessions, and chat only for courses assigned to them.
          </p>
        </div>
      </section>

      {/* Current Team List */}
      <section className="overflow-hidden rounded-2xl border border-border-subtle bg-brand-white">
        <div className="flex items-center justify-between border-b border-border-subtle px-5 py-4">
          <h2 className="font-heading text-base font-bold text-brand-navy sm:text-lg">
            Team members
          </h2>
          <span className="font-mono text-xs text-brand-charcoal/60">
            {initialMembers.length}{" "}
            {initialMembers.length === 1 ? "member" : "members"}
          </span>
        </div>

        {initialMembers.length === 0 ? (
          <div className="p-8 text-center text-sm text-brand-charcoal/65">
            No owners or instructors found yet.
          </div>
        ) : (
          <div className="divide-y divide-border-subtle">
            {initialMembers.map((member) => {
              const isSelf = member.id === currentUserId;
              const isLockedDeveloper =
                member.role === "developer" && !isDeveloper;
              const isUpdatingThis = isPending && pendingMemberId === member.id;
              const isSavingCourses = isPending && savingCoursesFor === member.id;
              const assignedIds = assignmentsByInstructor[member.id] ?? [];

              return (
                <div
                  key={member.id}
                  className="space-y-4 px-5 py-4"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-semibold text-brand-navy">
                          {member.full_name || "Unnamed user"}
                        </p>
                        {isSelf && (
                          <span className="rounded bg-surface-subtle px-2 py-0.5 font-mono text-[11px] font-medium text-brand-charcoal/70">
                            You
                          </span>
                        )}
                        <span
                          className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold ${
                            member.role === "developer"
                              ? "bg-brand-navy text-brand-white"
                              : member.role === "owner"
                                ? "bg-brand-blue/15 text-brand-blue"
                                : "bg-brand-navy/10 text-brand-navy"
                          }`}
                        >
                          {member.role}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-brand-charcoal/65">
                        {member.email || member.id}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {isLockedDeveloper ? (
                        <span
                          title="Only a developer can change this role"
                          className="inline-flex min-h-[44px] items-center rounded-lg border border-border-subtle bg-surface-subtle px-3 py-2 text-xs font-semibold text-brand-charcoal/70"
                        >
                          Protected (Developer)
                        </span>
                      ) : (
                        <>
                          <label
                            htmlFor={`role-${member.id}`}
                            className="sr-only"
                          >
                            Change role for {member.email || member.full_name}
                          </label>
                          <select
                            id={`role-${member.id}`}
                            value={member.role}
                            disabled={isUpdatingThis}
                            onChange={(e) =>
                              handleRoleChange(
                                member.id,
                                e.target.value as UserRole
                              )
                            }
                            className="min-h-[44px] rounded-lg border border-border-subtle bg-brand-white px-3 py-2 text-xs font-semibold text-brand-charcoal outline-none transition focus:border-brand-navy focus:ring-2 focus:ring-brand-navy/15 disabled:opacity-60"
                          >
                            {isDeveloper && (
                              <option value="developer">Developer</option>
                            )}
                            <option value="owner">Owner</option>
                            <option value="instructor">Instructor</option>
                            <option value="student">
                              Student (remove access)
                            </option>
                          </select>
                        </>
                      )}
                    </div>
                  </div>

                  {member.role === "instructor" && (
                    <div className="rounded-xl border border-border-subtle bg-surface-subtle/40 p-4">
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-2">
                          <BookOpen className="h-4 w-4 text-brand-blue" />
                          <span className="text-xs font-semibold text-brand-navy">
                            Assigned courses ({assignedIds.length})
                          </span>
                        </div>
                        {sortedCourses.length > 0 && (
                          <button
                            type="button"
                            disabled={isSavingCourses}
                            onClick={() => handleSaveCourseAssignments(member.id)}
                            className="inline-flex min-h-[36px] items-center justify-center rounded-lg bg-brand-navy px-3 py-1.5 text-xs font-semibold text-brand-white transition hover:bg-brand-navy/90 disabled:opacity-60"
                          >
                            {isSavingCourses
                              ? "Saving..."
                              : "Save course assignments"}
                          </button>
                        )}
                      </div>

                      {sortedCourses.length === 0 ? (
                        <p className="mt-2 text-xs text-brand-charcoal/65">
                          No courses created yet. Create a course first to assign it.
                        </p>
                      ) : (
                        <div className="mt-3 grid gap-2 sm:grid-cols-2">
                          {sortedCourses.map((course) => {
                            const checked = assignedIds.includes(course.id);
                            return (
                              <label
                                key={course.id}
                                className={`flex min-h-[40px] cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-xs transition ${
                                  checked
                                    ? "border-brand-blue/40 bg-brand-blue/10 font-semibold text-brand-navy"
                                    : "border-border-subtle bg-brand-white text-brand-charcoal/80 hover:bg-surface-subtle"
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() =>
                                    toggleCourseForInstructor(member.id, course.id)
                                  }
                                  className="h-4 w-4 rounded border-border-subtle text-brand-blue focus:ring-brand-blue"
                                />
                                <span className="truncate">
                                  {formatCourseLabel(course)}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
