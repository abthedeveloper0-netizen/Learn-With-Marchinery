export type UserRole = "student" | "instructor" | "owner" | "developer";

export interface Profile {
  id: string;
  full_name: string;
  avatar_url: string | null;
  role: UserRole;
  gender?: string;
  institution?: string;
  department?: string;
  level?: string;
  whatsapp_number?: string;
  phone_number?: string;
  created_at: string;
  updated_at: string;
}

export interface LearnLabRegistration {
  id: string;
  user_id: string | null;
  bundle_id?: string | null;
  full_name: string;
  gender: string;
  institution: string;
  department: string;
  level: string;
  whatsapp_number: string;
  email: string;
  phone_number: string;
  lesson_mode: "Physical" | "Online" | "Both";
  tutorial_format: "Physical" | "Online";
  attended_before: boolean;
  referral_source: string;
  selected_courses: string[];
  other_courses: string;
  expectation: string;
  payment_status: "Paid" | "Yet to Pay";
  payment_receipt_url: string | null;
  payment_reference: string;
  additional_info: string;
  agreed_terms: boolean;
  confirmed_accuracy: boolean;
  status: "pending" | "approved" | "rejected";
  created_at: string;
}

export type CourseAccessType = "free" | "learnlab";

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
  access_type?: CourseAccessType;
  price_label?: string;
  whatsapp_url?: string | null;
  is_published: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface CourseEnrollment {
  id: string;
  course_id: string;
  user_id: string;
  status: "active" | "pending";
  granted_by: string | null;
  created_at: string;
  profiles?: Pick<Profile, "full_name" | "avatar_url" | "role">;
}

export interface LearnLabBundle {
  id: string;
  title: string;
  slug: string;
  description: string;
  price_label: string;
  whatsapp_url: string | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface LearnLabBundleCourse {
  bundle_id: string;
  course_id: string;
  created_at?: string;
}

export interface LearnLabBundleEnrollment {
  id: string;
  bundle_id: string;
  user_id: string;
  status: "active" | "removed";
  registration_id: string | null;
  removal_reason: string;
  removed_by: string | null;
  removed_at: string | null;
  created_at: string;
  updated_at: string;
  profiles?: Pick<Profile, "full_name" | "avatar_url" | "role">;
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
  message_type?: "text" | "voice";
  audio_url?: string | null;
  audio_duration_seconds?: number;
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

export interface SocialLinks {
  instagram?: string;
  tiktok?: string;
  facebook?: string;
  linkedin?: string;
  telegram?: string;
  x?: string;
  youtube?: string;
  phone?: string;
}

export interface ImpactStatItem {
  target: number;
  suffix: string;
  label: string;
}

export interface SiteSettings {
  id: string;
  hero_badge: string;
  hero_title: string;
  hero_subtitle: string;
  story_video_youtube_id: string;
  about_story: string;
  about_founded: string;
  about_mission: string;
  about_vision: string;
  impact_stats: ImpactStatItem[];
  contact_phone: string;
  contact_whatsapp: string;
  contact_email: string;
  contact_location: string;
  payment_details: string;
  social_links: SocialLinks;
  updated_at: string;
}

export type TeamSection = "founder" | "ambassador" | "technical";

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  section: TeamSection;
  institution: string;
  department: string;
  level: string;
  bio: string;
  achievements: string[];
  image_url: string;
  image_position: string;
  social_links: SocialLinks;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
}
