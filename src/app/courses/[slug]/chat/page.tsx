import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient, getCurrentProfile } from "@/lib/supabase/server";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { CourseChatClient } from "@/components/chat/CourseChatClient";
import { LearnLabGateCard } from "@/components/courses/LearnLabGateCard";
import { hasCourseWorkspaceAccess } from "@/lib/courses/access";
import type { Course, CourseMessage } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function CourseChatPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [profile, supabase] = await Promise.all([
    getCurrentProfile(),
    createClient(),
  ]);

  if (!profile) {
    redirect(`/login?next=${encodeURIComponent(`/courses/${slug}/chat`)}`);
  }

  const { data: courseData } = await supabase
    .from("courses")
    .select("*")
    .eq("slug", slug)
    .single();

  if (!courseData) notFound();
  const course = courseData as Course;

  const canAccess = await hasCourseWorkspaceAccess(supabase, course, profile);
  if (!canAccess) {
    return (
      <div className="flex min-h-screen flex-col bg-brand-white text-brand-charcoal">
        <Navbar profile={profile} />
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-12 sm:px-6">
          <LearnLabGateCard course={course} />
        </main>
        <Footer />
      </div>
    );
  }

  const { data: messagesData } = await supabase
    .from("course_messages")
    .select(
      "id, course_id, user_id, body, message_type, audio_url, audio_duration_seconds, is_pinned, mentions_teacher, created_at, profiles(full_name, avatar_url, role)"
    )
    .eq("course_id", course.id)
    .order("created_at", { ascending: false })
    .limit(50);

  const initialMessages = (
    (messagesData ?? []) as unknown as CourseMessage[]
  ).reverse();

  return (
    <div className="flex min-h-screen flex-col bg-brand-white text-brand-charcoal">
      <Navbar profile={profile} />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <Link
          href={`/courses/${course.slug}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-navy/75 hover:text-brand-navy"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to {course.title}
        </Link>

        <div className="mt-4 mb-6">
          <h1 className="font-heading text-2xl font-extrabold text-brand-navy sm:text-3xl">
            Course Chat
          </h1>
          <p className="mt-1.5 text-sm text-brand-charcoal/70">
            Discuss lessons, share study tips, and tag instructors for help.
          </p>
        </div>

        <CourseChatClient
          courseId={course.id}
          profile={profile}
          initialMessages={initialMessages}
          hasMoreInitial={initialMessages.length === 50}
          whatsappUrl={course.whatsapp_url}
        />
      </main>

      <Footer />
    </div>
  );
}
