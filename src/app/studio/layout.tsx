import { redirect } from "next/navigation";
import { getCurrentProfile, isInstructorRole, isOwnerRole } from "@/lib/supabase/server";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { StudioNav } from "@/components/studio/StudioNav";

export const dynamic = "force-dynamic";

export default async function StudioLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await getCurrentProfile();

  if (!profile) {
    redirect("/login?next=/studio");
  }

  if (!isInstructorRole(profile.role)) {
    redirect("/courses");
  }

  const isOwner = isOwnerRole(profile.role);

  return (
    <div className="flex min-h-screen flex-col bg-surface-subtle text-brand-charcoal">
      <Navbar profile={profile} />
      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col lg:flex-row">
        <StudioNav isOwner={isOwner} />
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
      <Footer />
    </div>
  );
}
