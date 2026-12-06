import {
  createClient,
  getCurrentProfile,
  getStudioCourses,
} from "@/lib/supabase/server";
import { MaterialsStudioClient } from "@/components/studio/MaterialsStudioClient";
import type { Material, Module } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function StudioMaterialsPage() {
  const [profile, supabase] = await Promise.all([
    getCurrentProfile(),
    createClient(),
  ]);

  const courses = await getStudioCourses(profile);
  const courseIds = courses.map((c) => c.id);

  let modules: Module[] = [];
  let materials: Material[] = [];

  if (courseIds.length > 0) {
    const [{ data: modulesData }, { data: materialsData }] = await Promise.all([
      supabase
        .from("modules")
        .select("*")
        .in("course_id", courseIds)
        .order("sort_order", { ascending: true }),
      supabase
        .from("materials")
        .select("*")
        .in("course_id", courseIds)
        .order("created_at", { ascending: false }),
    ]);

    modules = (modulesData ?? []) as Module[];
    materials = (materialsData ?? []) as Material[];
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-extrabold tracking-tight text-brand-navy sm:text-3xl">
          Study Materials &amp; Past Questions
        </h1>
        <p className="mt-1 text-sm text-brand-charcoal/70">
          Upload PDFs or attach external resource links organized by course,
          module, year, and topic.
        </p>
      </div>

      <MaterialsStudioClient
        courses={courses}
        modules={modules}
        initialMaterials={materials}
      />
    </div>
  );
}
