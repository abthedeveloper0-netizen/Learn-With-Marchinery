import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient, getCurrentProfile } from "@/lib/supabase/server";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { MaterialsHubClient } from "@/components/materials/MaterialsHubClient";
import { LearnLabGateCard } from "@/components/courses/LearnLabGateCard";
import { hasCourseWorkspaceAccess } from "@/lib/courses/access";
import type { Course, Material, Module } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function CourseMaterialsPage({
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
    redirect(`/login?next=${encodeURIComponent(`/courses/${slug}/materials`)}`);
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

  const [{ data: materialsData }, { data: modulesData }] = await Promise.all([
    supabase
      .from("materials")
      .select("*")
      .eq("course_id", course.id)
      .order("year", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("modules")
      .select("*")
      .eq("course_id", course.id)
      .order("sort_order", { ascending: true }),
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-brand-white text-brand-charcoal">
      <Navbar profile={profile} />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
        <Link
          href={`/courses/${course.slug}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-navy/75 hover:text-brand-navy"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to {course.title}
        </Link>

        <div className="mt-4 mb-8">
          <h1 className="font-heading text-2xl font-extrabold text-brand-navy sm:text-3xl">
            Study Materials &amp; Past Questions
          </h1>
          <p className="mt-1.5 text-sm text-brand-charcoal/70">
            Download lecture notes and filter past exam papers by year, topic,
            and module.
          </p>
        </div>

        <MaterialsHubClient
          materials={(materialsData ?? []) as Material[]}
          modules={(modulesData ?? []) as Module[]}
        />
      </main>

      <Footer />
    </div>
  );
}
