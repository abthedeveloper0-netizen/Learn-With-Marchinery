import {
  createClient,
  getCurrentProfile,
  getStudioCourses,
} from "@/lib/supabase/server";
import { ExamsStudioClient } from "@/components/studio/ExamsStudioClient";
import type { MockExam, MockQuestion } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function StudioExamsPage() {
  const [profile, supabase] = await Promise.all([
    getCurrentProfile(),
    createClient(),
  ]);

  const courses = await getStudioCourses(profile);
  const courseIds = courses.map((c) => c.id);

  let exams: MockExam[] = [];
  let questions: MockQuestion[] = [];

  if (courseIds.length > 0) {
    const [{ data: examsData }, { data: questionsData }] = await Promise.all([
      supabase
        .from("mock_exams")
        .select("*")
        .in("course_id", courseIds)
        .order("created_at", { ascending: false }),
      supabase
        .from("mock_questions")
        .select("*")
        .in("course_id", courseIds)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false }),
    ]);

    exams = (examsData ?? []) as MockExam[];
    questions = (questionsData ?? []) as MockQuestion[];
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-extrabold tracking-tight text-brand-navy sm:text-3xl">
          Mock Exams &amp; Question Bank
        </h1>
        <p className="mt-1 text-sm text-brand-charcoal/70">
          Create timed mock exams and add multiple-choice questions with
          optional diagrams and explanations.
        </p>
      </div>

      <ExamsStudioClient
        courses={courses}
        initialExams={exams}
        initialQuestions={questions}
      />
    </div>
  );
}
