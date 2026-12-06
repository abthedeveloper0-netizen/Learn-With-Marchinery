import type { Course } from "@/types/database";

/**
 * Sort courses alphabetically/naturally by `course_code` (courses without a code
 * sort after coded courses), then by `title` as a deterministic tie-breaker.
 */
export function sortCoursesByCode<T extends Pick<Course, "course_code" | "title">>(
  courses: T[]
): T[] {
  return [...courses].sort((a, b) => {
    const codeA = (a.course_code ?? "").trim();
    const codeB = (b.course_code ?? "").trim();

    if (codeA && !codeB) return -1;
    if (!codeA && codeB) return 1;

    if (codeA && codeB) {
      const codeCompare = codeA.localeCompare(codeB, undefined, {
        numeric: true,
        sensitivity: "base",
      });
      if (codeCompare !== 0) return codeCompare;
    }

    return a.title.localeCompare(b.title, undefined, {
      numeric: true,
      sensitivity: "base",
    });
  });
}

/**
 * Format a course option label with its course code first when present,
 * e.g. "MEE 101 — Introduction to engineering drawing".
 */
export function formatCourseLabel(
  course: Pick<Course, "course_code" | "title">
): string {
  const code = (course.course_code ?? "").trim();
  return code ? `${code} — ${course.title}` : course.title;
}
