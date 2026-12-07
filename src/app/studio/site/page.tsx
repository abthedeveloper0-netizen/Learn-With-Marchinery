import { redirect } from "next/navigation";
import { createClient, getCurrentProfile } from "@/lib/supabase/server";
import { fetchSiteContent } from "@/lib/site-content";
import { SiteContentStudioClient } from "@/components/studio/SiteContentStudioClient";

export const dynamic = "force-dynamic";

export default async function StudioSitePage() {
  const [profile, supabase] = await Promise.all([
    getCurrentProfile(),
    createClient(),
  ]);

  if (!profile) {
    redirect("/login?next=/studio/site");
  }

  if (profile.role !== "owner" && profile.role !== "developer") {
    redirect("/studio");
  }

  const { settings, team } = await fetchSiteContent(supabase);

  return (
    <SiteContentStudioClient initialSettings={settings} initialTeam={team} />
  );
}
