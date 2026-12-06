export type UserRole = "student" | "instructor" | "owner" | "developer";

export interface Profile {
  id: string;
  full_name: string;
  avatar_url: string | null;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface Course {
  id: string;
  slug: string;
  course_code: string;
  title: string;
  subtitle: string;
  description: string;
  cover_image_url: string | null;
  intro_youtube_id: string | null;
  category: string;
  level: string;
  is_published: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface CourseInstructor {
  course_id: string;
  instructor_id: string;
  assigned_by: string | null;
  created_at: string;
}

export interface Module {
  id: string;
  course_id: string;
  title: string;
  description: string;
  sort_order: number;
  created_at: string;
}

export interface Lesson {
  id: string;
  module_id: string;
  course_id: string;
  title: string;
  youtube_id: string;
  duration_seconds: number;
  summary: string;
  is_free_preview: boolean;
  sort_order: number;
  created_at: string;
}

export interface LessonProgress {
  id: string;
  user_id: string;
  lesson_id: string;
  course_id: string;
  completed: boolean;
  updated_at: string;
}

export interface LessonComment {
  id: string;
  lesson_id: string;
  user_id: string;
  parent_id: string | null;
  body: string;
  created_at: string;
  profiles?: Pick<Profile, "full_name" | "avatar_url" | "role">;
}

export type MaterialCategory = "study_material" | "past_question";

export interface Material {
  id: string;
  course_id: string;
  module_id: string | null;
  title: string;
  category: MaterialCategory;
  year: number | null;
  topic: string;
  file_url: string;
  file_size_bytes: number;
  created_at: string;
}

export interface MockExam {
  id: string;
  course_id: string;
  title: string;
  description: string;
  duration_minutes: number;
  pass_percentage: number;
  is_published: boolean;
  created_at: string;
}

export interface MockOption {
  key: "A" | "B" | "C" | "D" | string;
  text: string;
}

export interface MockQuestion {
  id: string;
  course_id: string;
  exam_id: string | null;
  topic: string;
  year: number | null;
  question_text: string;
  diagram_url: string | null;
  options: MockOption[];
  correct_option: string;
  explanation: string;
  sort_order: number;
  created_at: string;
}

export interface SanitizedMockQuestion {
  id: string;
  topic: string;
  year: number | null;
  question_text: string;
  diagram_url: string | null;
  options: MockOption[];
}

export interface MockAttempt {
  id: string;
  user_id: string;
  exam_id: string | null;
  course_id: string;
  question_ids: string[];
  answers: Record<string, string>;
  status: "in_progress" | "submitted";
  started_at: string;
  expires_at: string;
  submitted_at: string | null;
  score: number | null;
  total_questions: number;
  percentage: number | null;
  created_at: string;
}

export interface CourseMessage {
  id: string;
  course_id: string;
  user_id: string;
  body: string;
  is_pinned: boolean;
  mentions_teacher: boolean;
  created_at: string;
  profiles?: Pick<Profile, "full_name" | "avatar_url" | "role">;
}

export type LiveProvider = "youtube_live" | "google_meet" | "jitsi";
export type LiveStatus = "upcoming" | "live" | "ended";

export interface LiveSession {
  id: string;
  course_id: string;
  title: string;
  description: string;
  scheduled_at: string;
  duration_minutes: number;
  provider: LiveProvider;
  meeting_url: string;
  replay_youtube_id: string | null;
  status: LiveStatus;
  created_at: string;
}
