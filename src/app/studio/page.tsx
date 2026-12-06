import Link from "next/link";
import {
  BookOpen,
  PlayCircle,
  FileText,
  Timer,
  Radio,
  Users,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";
import {
  createClient,
  getCurrentProfile,
  getStudioCourses,
  isDeveloperRole,
  isOwnerRole,
} from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function StudioOverviewPage() {
  const [profile, supabase] = await Promise.all([
    getCurrentProfile(),
    createClient(),
  ]);

  const isDeveloper = isDeveloperRole(profile?.role);
  const isOwner = isOwnerRole(profile?.role);
  const accessibleCourses = await getStudioCourses(profile);
  const courseIds = accessibleCourses.map((c) => c.id);

  let lessonCount = 0;
  let materialCount = 0;
  let examCount = 0;
  let liveCount = 0;

  if (courseIds.length > 0) {
    const [
      { count: lessons },
      { count: materials },
      { count: exams },
      { count: live },
    ] = await Promise.all([
      supabase
        .from("lessons")
        .select("*", { count: "exact", head: true })
        .in("course_id", courseIds),
      supabase
        .from("materials")
        .select("*", { count: "exact", head: true })
        .in("course_id", courseIds),
      supabase
        .from("mock_exams")
        .select("*", { count: "exact", head: true })
        .in("course_id", courseIds),
      supabase
        .from("live_sessions")
        .select("*", { count: "exact", head: true })
        .in("course_id", courseIds),
    ]);

    lessonCount = lessons ?? 0;
    materialCount = materials ?? 0;
    examCount = exams ?? 0;
    liveCount = live ?? 0;
  }

  const stats = [
    { label: isOwner ? "Courses" : "Assigned courses", value: accessibleCourses.length, icon: BookOpen },
    { label: "Lessons", value: lessonCount, icon: PlayCircle },
    { label: "Materials", value: materialCount, icon: FileText },
    { label: "Mock exams", value: examCount, icon: Timer },
    { label: "Live sessions", value: liveCount, icon: Radio },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-heading text-2xl font-extrabold tracking-tight text-brand-navy sm:text-3xl">
              {isDeveloper
                ? "Developer Studio"
                : isOwner
                  ? "Owner Studio"
                  : "Instructor Studio"}
            </h1>
            <span className="rounded-md bg-brand-blue/15 px-2.5 py-0.5 font-mono text-xs font-semibold text-brand-blue">
              {profile?.role}
            </span>
          </div>
          <p className="mt-1 text-sm text-brand-charcoal/70">
            {isOwner
              ? "Manage courses, study materials, mock exams, live sessions, and teaching team roles."
              : "Manage courses, lessons, study materials, mock exams, live sessions, and student Q&A."}
          </p>
        </div>

        {isOwner && (
          <Link
            href="/studio/team"
            className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-lg bg-brand-blue px-4 py-2.5 text-sm font-semibold text-brand-white transition hover:bg-brand-blue-hover"
          >
            <Users className="h-4 w-4" />
            Manage team &amp; roles
          </Link>
        )}
      </div>

      {/* Content Metrics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="rounded-2xl border border-border-subtle bg-brand-white p-4"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-brand-charcoal/65">
                  {stat.label}
                </span>
                <Icon className="h-4 w-4 text-brand-blue" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-brand-navy">
                {stat.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Role-Scoped Panels */}
      <div className="grid gap-5 lg:grid-cols-2">
        {/* Teaching & Content Tools (Owner + Instructor) */}
        <div className="rounded-2xl border border-border-subtle bg-brand-white p-6">
          <h2 className="font-heading text-lg font-bold text-brand-navy">
            Teaching &amp; content workspace
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-brand-charcoal/70">
            Your teaching tools cover courses, modules, YouTube lessons,
            study materials, past questions, mock exams, live sessions, and
            course chat moderation.
          </p>

          <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
            <Link
              href="/studio/courses"
              className="flex min-h-[44px] items-center justify-between rounded-xl border border-border-subtle bg-surface-subtle/50 px-4 py-2.5 text-sm font-semibold text-brand-navy transition hover:border-brand-navy/30"
            >
              <span>Courses &amp; lessons</span>
              <ArrowRight className="h-4 w-4 text-brand-blue" />
            </Link>
            <Link
              href="/studio/materials"
              className="flex min-h-[44px] items-center justify-between rounded-xl border border-border-subtle bg-surface-subtle/50 px-4 py-2.5 text-sm font-semibold text-brand-navy transition hover:border-brand-navy/30"
            >
              <span>Materials &amp; PDFs</span>
              <ArrowRight className="h-4 w-4 text-brand-blue" />
            </Link>
            <Link
              href="/studio/exams"
              className="flex min-h-[44px] items-center justify-between rounded-xl border border-border-subtle bg-surface-subtle/50 px-4 py-2.5 text-sm font-semibold text-brand-navy transition hover:border-brand-navy/30"
            >
              <span>Mock exams</span>
              <ArrowRight className="h-4 w-4 text-brand-blue" />
            </Link>
            <Link
              href="/studio/live"
              className="flex min-h-[44px] items-center justify-between rounded-xl border border-border-subtle bg-surface-subtle/50 px-4 py-2.5 text-sm font-semibold text-brand-navy transition hover:border-brand-navy/30"
            >
              <span>Live sessions</span>
              <ArrowRight className="h-4 w-4 text-brand-blue" />
            </Link>
          </div>
        </div>

        {/* Owner-Only Team Management Card */}
        {isOwner ? (
          <div className="rounded-2xl border border-brand-navy/15 bg-brand-white p-6">
            <div className="flex items-center gap-2 text-brand-navy">
              <ShieldCheck className="h-5 w-5 text-brand-blue" />
              <h2 className="font-heading text-lg font-bold">
                Team &amp; Role Management
              </h2>
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-brand-charcoal/70">
              Promote registered users to Instructor or Owner by email, or
              review who currently has teaching access.
            </p>
            <div className="mt-5">
              <Link
                href="/studio/team"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-brand-navy px-4 py-2.5 text-sm font-semibold text-brand-white transition hover:bg-brand-navy/90"
              >
                Open Team &amp; Roles
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-border-subtle bg-brand-white p-6">
            <h2 className="font-heading text-lg font-bold text-brand-navy">
              Instructor permissions
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-brand-charcoal/70">
              You have full access to teaching and content tools. Role
              assignments and team promotions are managed by the platform owner.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
