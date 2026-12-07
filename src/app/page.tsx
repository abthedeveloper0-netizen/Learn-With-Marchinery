import Image from "next/image";
import Link from "next/link";
import {
  PlayCircle,
  MessageSquare,
  Award,
  Lightbulb,
  ShieldCheck,
  Users,
  Target,
  TrendingUp,
  Star,
  BookOpen,
  FileText,
  Calculator,
  Phone,
  Mail,
  MapPin,
  CreditCard,
  ExternalLink,
  Sparkles,
  MessageCircle,
} from "lucide-react";
import { createClient, getCurrentProfile } from "@/lib/supabase/server";
import { sortCoursesByCode } from "@/lib/courses/sort";
import { fetchSiteContent } from "@/lib/site-content";
import { getYouTubeEmbedUrl } from "@/lib/media/youtube";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import {
  CourseCatalogClient,
  type CatalogCourse,
} from "@/components/courses/CourseCatalogClient";
import { ImpactStats } from "@/components/home/ImpactStats";
import {
  NewsletterForm,
  ContactMessageForm,
} from "@/components/home/LandingForms";
import type { TeamMember } from "@/types/database";

export const dynamic = "force-dynamic";

const CORE_VALUES = [
  {
    title: "Excellence",
    description: "High-quality tutorials for every student's best.",
    icon: Award,
  },
  {
    title: "Simplicity",
    description: "Complex concepts made clear and practical.",
    icon: Lightbulb,
  },
  {
    title: "Integrity",
    description: "Honesty, professionalism, and accountability.",
    icon: ShieldCheck,
  },
  {
    title: "Inclusion",
    description: "Modern methods for engaging learning.",
    icon: Users,
  },
  {
    title: "Student Success",
    description: "Everything centered on student growth.",
    icon: Target,
  },
  {
    title: "Continuous Growth",
    description: "Always improving to serve students better.",
    icon: TrendingUp,
  },
];

const CLASS_PHOTOS = Array.from({ length: 20 }, (_, i) => ({
  src: `/images/classes/class-${String(i + 1).padStart(2, "0")}.webp`,
  alt: `Learn With Marchinery tutorial session ${i + 1}`,
}));

const STUDENT_STORIES = [
  {
    name: "Ojo Heritage",
    program: "Logistics and Transport Technology | 300 Level",
    quote:
      "In 100 level, I attended Learn with Marchinery tutorials but got confused because Marchinery's method was different from what I knew. I actually disliked it at first. But when I got to 200 level and courses like MTS 202 and MEE 207 became harder, I decided to give it another try. I attended tutorials almost every Sunday, and this time it helped me tremendously. Learn with Marchinery changed my academic journey for good. Thank you Marchinery!",
    image: "/images/students/student-1.webp",
  },
  {
    name: 'Adepetu Joel "Flint"',
    program: "Metallurgical and Materials Engineering",
    quote:
      "Learn With Marchinery literally saved my semester. Balancing work and school left me with very little time to read, but their exam tutorials gave me exactly what I needed to crush my exams. Learn with Marchinery is truly a lifesaver for working-class students like me.",
    image: "/images/students/student-2.webp",
  },
  {
    name: "Ogunleye Omotoyosi Yvonne",
    program: "Biomedical Engineering | 300 Level",
    quote:
      "I discovered Learn with Marchinery through its founder during a Mathematics lecture. What makes Learn with Marchinery different is the teaching system and how he connects with students. He explains things in a way that makes you actually understand, not just memorize. He is patient, approachable, and genuinely cares about his students' success. Abdul is one of a kind!",
    image: "/images/students/student-3.webp",
  },
];

const QUICK_REVIEWS = [
  {
    quote:
      "Learn with Marchinery changed my academic journey for good. Sunday tutorials made MTS 202 and MEE 207 click.",
    author: "Ojo Heritage",
    dept: "Logistics & Transport Tech, FUTA",
  },
  {
    quote:
      "Learn With Marchinery literally saved my semester. Balancing work and school became manageable with their exam tutorials.",
    author: 'Adepetu Joel "Flint"',
    dept: "Metallurgical & Materials Eng., FUTA",
  },
  {
    quote:
      "He explains things in a way that makes you actually understand, not just memorize. Patient, approachable, and truly cares.",
    author: "Ogunleye Omotoyosi Yvonne",
    dept: "Biomedical Engineering, FUTA",
  },
];

const FREE_RESOURCES = [
  {
    title: "FUTA E-Library",
    description:
      "Access past questions, lecture notes, and study materials for all courses on our Telegram E-Library.",
    cta: "Join Telegram E-Library",
    href: "https://t.me/learnwithmarchinery",
    icon: BookOpen,
  },
  {
    title: "Study Tips Guide",
    description:
      "Proven exam-preparation techniques, active recall strategies, and study habits from top-performing students.",
    cta: "Get Study Tips",
    href: "/courses",
    icon: FileText,
  },
  {
    title: "Mathematics Formula Sheet",
    description:
      "Quick-reference formula summaries for calculus, linear algebra, differential equations, and engineering maths.",
    cta: "Get Formula Sheet",
    href: "/courses",
    icon: Calculator,
  },
];

const LATEST_ARTICLES = [
  {
    title: "How to Prepare for MTS 201 Exams",
    summary:
      "Learn effective strategies to ace your mathematical method exams with confidence and speed.",
    tag: "Mathematics",
    href: "/courses/mts-201",
  },
  {
    title: "Common Mistakes in MEE 207 and How to Avoid Them",
    summary:
      "Identify frequent free-body diagram and equilibrium errors students make in Applied Mechanics.",
    tag: "Mechanics",
    href: "/courses/mee-207",
  },
  {
    title: "5 Study Habits of Successful Engineering Students",
    summary:
      "Adopt these practical habits to improve your academic performance and retention every semester.",
    tag: "Study Skills",
    href: "/courses",
  },
];

function TeamMemberCard({ member }: { member: TeamMember }) {
  const socials = [
    { key: "instagram", label: "Instagram", href: member.social_links?.instagram },
    { key: "facebook", label: "Facebook", href: member.social_links?.facebook },
    { key: "tiktok", label: "TikTok", href: member.social_links?.tiktok },
    { key: "x", label: "X", href: member.social_links?.x },
    { key: "linkedin", label: "LinkedIn", href: member.social_links?.linkedin },
    { key: "telegram", label: "Telegram", href: member.social_links?.telegram },
  ].filter((s) => Boolean(s.href));

  const phone = member.social_links?.phone;
  const imgPosition = member.image_position || "object-center";

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-border-subtle bg-brand-white shadow-xs">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface-subtle">
        {member.image_url ? (
          <Image
            src={member.image_url}
            alt={member.name}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className={`object-cover ${imgPosition}`}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-brand-navy/10 text-brand-navy">
            <Users className="h-10 w-10" />
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="font-mono text-xs font-semibold text-brand-blue">
          {member.role}
        </p>
        <h3 className="mt-1 font-heading text-lg font-bold text-brand-navy">
          {member.name}
        </h3>

        {(member.institution || member.department || member.level) && (
          <div className="mt-2 space-y-0.5 text-xs text-brand-charcoal/75">
            {member.institution && (
              <p>
                <strong className="font-semibold text-brand-navy">
                  Institution:
                </strong>{" "}
                {member.institution}
              </p>
            )}
            {member.department && (
              <p>
                <strong className="font-semibold text-brand-navy">
                  Department:
                </strong>{" "}
                {member.department}
              </p>
            )}
            {member.level && (
              <p>
                <strong className="font-semibold text-brand-navy">
                  Level:
                </strong>{" "}
                {member.level}
              </p>
            )}
          </div>
        )}

        <p className="mt-3 text-sm leading-relaxed text-brand-charcoal/80">
          {member.bio}
        </p>

        {member.achievements && member.achievements.length > 0 && (
          <div className="mt-4 rounded-xl border border-border-subtle bg-surface-subtle/60 p-3">
            <p className="font-heading text-xs font-bold text-brand-navy">
              Selected Achievements
            </p>
            <ul className="mt-1.5 grid grid-cols-1 gap-1 text-xs text-brand-charcoal/75">
              {member.achievements.map((item) => (
                <li key={item} className="flex items-start gap-1.5">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-blue" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {(socials.length > 0 || phone) && (
          <div className="mt-auto flex flex-wrap gap-1.5 pt-4">
            {socials.map((s) => (
              <a
                key={s.key}
                href={s.href}
                target={s.href?.startsWith("http") ? "_blank" : undefined}
                rel={
                  s.href?.startsWith("http")
                    ? "noopener noreferrer"
                    : undefined
                }
                className="inline-flex min-h-[36px] items-center rounded-lg border border-border-subtle bg-surface-subtle px-2.5 py-1 text-xs font-medium text-brand-navy transition hover:border-brand-navy/30 hover:bg-brand-white"
              >
                {s.label}
              </a>
            ))}
            {phone && (
              <a
                href={`tel:${phone.replace(/\s+/g, "")}`}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-border-subtle bg-surface-subtle px-2.5 py-1 font-mono text-xs font-medium text-brand-navy transition hover:border-brand-navy/30 hover:bg-brand-white"
              >
                <Phone className="h-3 w-3 text-brand-blue" />
                {phone}
              </a>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

export default async function HomePage() {
  const [profile, supabase] = await Promise.all([
    getCurrentProfile(),
    createClient(),
  ]);

  const [{ data: coursesData }, { settings, team }] = await Promise.all([
    supabase
      .from("courses")
      .select("*")
      .eq("is_published", true)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false }),
    fetchSiteContent(supabase),
  ]);

  const courses: CatalogCourse[] = sortCoursesByCode(
    (coursesData ?? []).map((c) => ({
      ...c,
      module_count: 0,
      lesson_count: 0,
    }))
  );

  const founders = team.filter((m) => m.section === "founder");
  const ambassadors = team.filter((m) => m.section === "ambassador");
  const technical = team.filter((m) => m.section === "technical");

  const brandSocials = [
    { label: "Instagram", href: settings.social_links?.instagram },
    { label: "TikTok", href: settings.social_links?.tiktok },
    { label: "Facebook", href: settings.social_links?.facebook },
    { label: "LinkedIn", href: settings.social_links?.linkedin },
    { label: "Telegram", href: settings.social_links?.telegram },
    { label: "X", href: settings.social_links?.x },
  ].filter((s) => Boolean(s.href));

  return (
    <div className="flex min-h-screen flex-col bg-brand-white text-brand-charcoal">
      <Navbar profile={profile} />

      <main className="flex-1">
        {/* Hero */}
        <section className="border-b border-border-subtle bg-brand-white">
          <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-12 lg:items-center lg:gap-12 lg:py-20">
            <div className="hero-enter min-w-0 lg:col-span-7">
              {settings.hero_badge && (
                <div className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-brand-navy px-3.5 py-1 text-xs font-semibold text-brand-white">
                  <Award className="h-3.5 w-3.5 text-brand-blue" />
                  {settings.hero_badge}
                </div>
              )}
              <h1 className="font-heading text-3xl font-extrabold leading-[1.12] tracking-tight text-brand-navy sm:text-4xl lg:text-5xl">
                {settings.hero_title}
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-brand-charcoal/75 sm:text-lg">
                {settings.hero_subtitle}
              </p>

              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  href="/courses"
                  className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-brand-blue px-6 py-2.5 text-sm font-semibold text-brand-white transition-[background-color,transform] duration-200 hover:bg-brand-blue-hover active:scale-[0.98]"
                >
                  Explore Courses
                </Link>
                {profile ? (
                  <Link
                    href="/learnlab"
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-brand-navy/20 bg-brand-white px-5 py-2.5 text-sm font-semibold text-brand-navy transition hover:border-brand-navy/40 hover:bg-surface-subtle"
                  >
                    <Sparkles className="h-4 w-4 text-brand-blue" />
                    LearnLab Cohorts
                  </Link>
                ) : (
                  <Link
                    href="/signup"
                    className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-brand-navy/20 bg-surface-subtle px-5 py-2.5 text-sm font-semibold text-brand-navy transition hover:bg-brand-white"
                  >
                    Register Now
                  </Link>
                )}
              </div>
            </div>

            {/* Brand Lockup & Learning Modes Card */}
            <div className="hero-enter min-w-0 lg:col-span-5">
              <div className="overflow-hidden rounded-2xl border border-brand-navy/15 bg-brand-navy p-6 text-brand-white shadow-sm sm:p-7">
                <div className="flex items-center gap-3.5 border-b border-white/15 pb-5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-white p-1.5">
                    <Image
                      src="/brand/logo.png"
                      alt="Learn With Marchinery logo"
                      width={40}
                      height={40}
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="font-heading text-lg font-bold tracking-tight text-brand-white">
                      Learn With Marchinery
                    </p>
                    <p className="text-xs text-white/75">
                      The secret to getting ahead is getting started.
                    </p>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-white/15 bg-white/5 p-3.5">
                    <PlayCircle className="h-5 w-5 text-brand-blue" />
                    <p className="mt-2 font-heading text-sm font-bold text-brand-white">
                      Free Courses
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-white/70">
                      Video lessons, PDFs &amp; mock exams unlocked with a free
                      account.
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/15 bg-white/5 p-3.5">
                    <MessageSquare className="h-5 w-5 text-brand-blue" />
                    <p className="mt-2 font-heading text-sm font-bold text-brand-white">
                      LearnLab Cohorts
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-white/70">
                      Paid guided bundle (account required) with live chat,
                      voice notes &amp; WhatsApp support.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* About Us & Core Values */}
        <section
          id="about"
          className="scroll-mt-20 border-b border-border-subtle bg-surface-subtle/60"
        >
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-16">
            <div className="max-w-2xl">
              <h2 className="font-heading text-2xl font-extrabold text-brand-navy sm:text-3xl">
                About Us
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-brand-charcoal/75 sm:text-base">
                Learn with Marchinery is a student learning brand committed to
                transforming the way students learn.
              </p>
            </div>

            <div className="mt-8 grid gap-8 lg:grid-cols-12">
              <div className="space-y-5 lg:col-span-6">
                <div className="rounded-2xl border border-border-subtle bg-brand-white p-5 sm:p-6">
                  <h3 className="font-heading text-base font-bold text-brand-navy">
                    Our Story
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-brand-charcoal/75">
                    {settings.about_story}
                  </p>
                  <h4 className="mt-4 font-heading text-sm font-bold text-brand-navy">
                    Why We Were Founded
                  </h4>
                  <p className="mt-1.5 text-sm leading-relaxed text-brand-charcoal/75">
                    {settings.about_founded}
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl border border-border-subtle bg-brand-white p-5">
                    <h3 className="font-heading text-base font-bold text-brand-navy">
                      Our Mission
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-brand-charcoal/75">
                      {settings.about_mission}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-border-subtle bg-brand-white p-5">
                    <h3 className="font-heading text-base font-bold text-brand-navy">
                      Our Vision
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-brand-charcoal/75">
                      {settings.about_vision}
                    </p>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  {CORE_VALUES.map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.title}
                        className="rounded-2xl border border-border-subtle bg-brand-white p-4 sm:p-5"
                      >
                        <Icon className="h-5 w-5 text-brand-blue" />
                        <h3 className="mt-2.5 font-heading text-sm font-bold text-brand-navy">
                          {item.title}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-brand-charcoal/70">
                          {item.description}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Meet The Team */}
        <section
          id="team"
          className="scroll-mt-20 border-b border-border-subtle bg-brand-white"
        >
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-16">
            <div className="max-w-2xl">
              <h2 className="font-heading text-2xl font-extrabold text-brand-navy sm:text-3xl">
                Meet The Team
              </h2>
              <p className="mt-1.5 text-sm text-brand-charcoal/70">
                The brilliant minds behind Learn With Marchinery.
              </p>
            </div>

            {founders.length > 0 && (
              <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
                {founders.map((member) => (
                  <TeamMemberCard key={member.id} member={member} />
                ))}
              </div>
            )}

            {ambassadors.length > 0 && (
              <div className="mt-12">
                <div className="mb-6 flex items-center gap-3">
                  <span className="h-px flex-1 bg-border-subtle" />
                  <span className="font-mono text-xs font-semibold uppercase tracking-widest text-brand-blue">
                    Brand Ambassadors
                  </span>
                  <span className="h-px flex-1 bg-border-subtle" />
                </div>
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {ambassadors.map((member) => (
                    <TeamMemberCard key={member.id} member={member} />
                  ))}
                </div>
              </div>
            )}

            {technical.length > 0 && (
              <div className="mt-12">
                <div className="mb-6 flex items-center gap-3">
                  <span className="h-px flex-1 bg-border-subtle" />
                  <span className="font-mono text-xs font-semibold uppercase tracking-widest text-brand-blue">
                    Technical Team
                  </span>
                  <span className="h-px flex-1 bg-border-subtle" />
                </div>
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {technical.map((member) => (
                    <TeamMemberCard key={member.id} member={member} />
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Our Classes In Pictures */}
        <section
          id="gallery"
          className="scroll-mt-20 border-b border-border-subtle bg-surface-subtle/60"
        >
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-16">
            <div className="max-w-2xl">
              <h2 className="font-heading text-2xl font-extrabold text-brand-navy sm:text-3xl">
                Our Classes in Pictures
              </h2>
              <p className="mt-1.5 text-sm text-brand-charcoal/70">
                Moments from physical tutorials, revision sessions, and live
                problem-solving workshops.
              </p>
            </div>

            <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {CLASS_PHOTOS.map((photo) => (
                <div
                  key={photo.src}
                  className="relative aspect-[4/3] overflow-hidden rounded-xl border border-border-subtle bg-brand-white"
                >
                  <Image
                    src={photo.src}
                    alt={photo.alt}
                    fill
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                    className="object-cover object-center transition-transform duration-300 hover:scale-[1.03]"
                  />
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Our Story in 4 Minutes */}
        <section className="border-b border-border-subtle bg-brand-white">
          <div className="mx-auto max-w-4xl px-4 py-14 text-center sm:px-6">
            <h2 className="font-heading text-2xl font-extrabold text-brand-navy sm:text-3xl">
              Our Story in 4 Minutes
            </h2>
            <p className="mt-2 text-sm text-brand-charcoal/70">
              Watch our story and see how we are transforming education one
              concept at a time.
            </p>
            <div className="mt-7 overflow-hidden rounded-2xl border border-border-subtle bg-surface-subtle shadow-sm">
              {settings.story_video_youtube_id ? (
                <div className="aspect-video w-full">
                  <iframe
                    src={getYouTubeEmbedUrl(settings.story_video_youtube_id)}
                    title="Learn With Marchinery: Our Journey"
                    className="h-full w-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ) : (
                <div className="flex aspect-video w-full flex-col items-center justify-center gap-3 p-6">
                  <PlayCircle className="h-12 w-12 text-brand-blue" />
                  <p className="font-heading text-base font-bold text-brand-navy">
                    Learn With Marchinery: Our Journey
                  </p>
                  <p className="max-w-md text-xs text-brand-charcoal/65">
                    Add your YouTube video link in Studio &rarr; Site &amp; Team
                    Editor to display your 4-minute story here.
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Our Courses */}
        <section
          id="courses"
          className="scroll-mt-20 mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-16"
        >
          <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3">
            <div>
              <h2 className="font-heading text-2xl font-extrabold text-brand-navy sm:text-3xl">
                Our Courses
              </h2>
              <p className="mt-1 text-sm text-brand-charcoal/70">
                University-level courses designed for engineering and science
                students.
              </p>
            </div>
            <Link
              href="/courses"
              className="inline-flex min-h-[44px] items-center text-sm font-semibold text-brand-blue hover:underline"
            >
              View all courses
            </Link>
          </div>
          <CourseCatalogClient courses={courses} />
        </section>

        {/* Our Impact So Far */}
        <section
          id="impact"
          className="scroll-mt-20 bg-brand-navy text-brand-white"
        >
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14">
            <div className="max-w-2xl">
              <h2 className="font-heading text-2xl font-extrabold text-brand-white sm:text-3xl">
                Our Impact So Far
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-white/75">
                Since its inception, Learn with Marchinery has grown into a
                learning community focused on simplifying complex academic
                concepts and helping students learn with greater confidence.
              </p>
            </div>

            <ImpactStats stats={settings.impact_stats} />

            <p className="mt-7 text-xs italic leading-relaxed text-white/70 sm:text-sm">
              From physical classrooms to online platforms, Learn with
              Marchinery continues to create engaging learning experiences for
              students through tutorials, revision sessions, problem-solving
              classes, and interactive academic programmes. And we&apos;re still
              counting.
            </p>
          </div>
        </section>

        {/* Students We've Assisted */}
        <section className="border-b border-border-subtle bg-brand-white">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-16">
            <div className="max-w-2xl">
              <h2 className="font-heading text-2xl font-extrabold text-brand-navy sm:text-3xl">
                Students We&apos;ve Assisted
              </h2>
              <p className="mt-1.5 text-sm text-brand-charcoal/70">
                Real students, real success stories.
              </p>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
              {STUDENT_STORIES.map((story) => (
                <article
                  key={story.name}
                  className="flex flex-col overflow-hidden rounded-2xl border border-border-subtle bg-brand-white shadow-xs"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface-subtle">
                    <Image
                      src={story.image}
                      alt={story.name}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover object-center"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="font-heading text-base font-bold text-brand-navy">
                      {story.name}
                    </h3>
                    <p className="font-mono text-xs text-brand-blue">
                      {story.program}
                    </p>
                    <p className="mt-3 text-sm leading-relaxed text-brand-charcoal/75">
                      &ldquo;{story.quote}&rdquo;
                    </p>
                  </div>
                </article>
              ))}
            </div>

            {/* What Students Say */}
            <div className="mt-12 border-t border-border-subtle pt-10">
              <div className="text-center">
                <h3 className="font-heading text-xl font-extrabold text-brand-navy sm:text-2xl">
                  What Students Say
                </h3>
                <p className="mt-1 text-xs text-brand-charcoal/65 sm:text-sm">
                  Quick reviews from our students
                </p>
              </div>
              <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
                {QUICK_REVIEWS.map((review) => (
                  <div
                    key={review.author}
                    className="rounded-2xl border border-border-subtle bg-surface-subtle/60 p-5"
                  >
                    <div className="flex items-center gap-1 text-amber-500">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className="h-4 w-4 fill-amber-400 text-amber-400"
                        />
                      ))}
                    </div>
                    <p className="mt-3 text-xs leading-relaxed text-brand-charcoal/80">
                      &ldquo;{review.quote}&rdquo;
                    </p>
                    <p className="mt-3 font-heading text-xs font-bold text-brand-navy">
                      — {review.author}
                    </p>
                    <p className="text-[11px] text-brand-charcoal/60">
                      {review.dept}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Free Resources & Latest Articles */}
        <section
          id="resources"
          className="scroll-mt-20 border-b border-border-subtle bg-surface-subtle/60"
        >
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-16">
            <div className="max-w-2xl">
              <h2 className="font-heading text-2xl font-extrabold text-brand-navy sm:text-3xl">
                Free Resources
              </h2>
              <p className="mt-1.5 text-sm text-brand-charcoal/70">
                Access free study materials and academic resources.
              </p>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
              {FREE_RESOURCES.map((res) => {
                const Icon = res.icon;
                const isExternal = res.href.startsWith("http");
                return (
                  <div
                    key={res.title}
                    className="flex flex-col rounded-2xl border border-border-subtle bg-brand-white p-5"
                  >
                    <Icon className="h-6 w-6 text-brand-blue" />
                    <h3 className="mt-3 font-heading text-base font-bold text-brand-navy">
                      {res.title}
                    </h3>
                    <p className="mt-1.5 flex-1 text-xs leading-relaxed text-brand-charcoal/75">
                      {res.description}
                    </p>
                    {isExternal ? (
                      <a
                        href={res.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-4 inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-brand-blue px-4 py-2 text-xs font-semibold text-brand-white transition hover:bg-brand-blue-hover"
                      >
                        {res.cta}
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    ) : (
                      <Link
                        href={res.href}
                        className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-brand-blue px-4 py-2 text-xs font-semibold text-brand-white transition hover:bg-brand-blue-hover"
                      >
                        {res.cta}
                      </Link>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Latest Articles */}
            <div className="mt-14">
              <div className="max-w-2xl">
                <h3 className="font-heading text-xl font-extrabold text-brand-navy sm:text-2xl">
                  Latest Articles
                </h3>
                <p className="mt-1 text-sm text-brand-charcoal/70">
                  Tips and insights to help you excel.
                </p>
              </div>
              <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
                {LATEST_ARTICLES.map((article) => (
                  <article
                    key={article.title}
                    className="flex flex-col rounded-2xl border border-border-subtle bg-brand-white p-5"
                  >
                    <span className="w-fit rounded bg-brand-navy/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-brand-navy">
                      {article.tag}
                    </span>
                    <h4 className="mt-3 font-heading text-base font-bold text-brand-navy">
                      {article.title}
                    </h4>
                    <p className="mt-1.5 flex-1 text-xs leading-relaxed text-brand-charcoal/75">
                      {article.summary}
                    </p>
                    <Link
                      href={article.href}
                      className="mt-4 inline-flex min-h-[44px] items-center text-xs font-semibold text-brand-blue hover:underline"
                    >
                      Explore course &rarr;
                    </Link>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Join Our Newsletter */}
        <section className="bg-brand-navy py-12 text-brand-white sm:py-14">
          <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
            <h2 className="font-heading text-2xl font-extrabold text-brand-white sm:text-3xl">
              Join Our Newsletter
            </h2>
            <p className="mt-2 text-sm text-white/75">
              Get study tips, course updates, and exclusive resources delivered
              to your inbox.
            </p>
            <NewsletterForm />
          </div>
        </section>

        {/* Get In Touch & Our Location */}
        <section
          id="contact"
          className="scroll-mt-20 bg-brand-white py-14 sm:py-16"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <h2 className="font-heading text-2xl font-extrabold text-brand-navy sm:text-3xl">
                Get In Touch
              </h2>
              <p className="mt-1.5 text-sm text-brand-charcoal/70">
                Reach out for any questions, registration support, or academic
                assistance.
              </p>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
              <div className="space-y-4 rounded-2xl border border-border-subtle bg-surface-subtle/60 p-5 sm:p-6 lg:col-span-5">
                <h3 className="font-heading text-base font-bold text-brand-navy">
                  Contact Marchinery
                </h3>

                <div className="space-y-3 text-sm text-brand-charcoal/80">
                  <p className="flex items-start gap-2.5">
                    <CreditCard className="mt-0.5 h-4 w-4 shrink-0 text-brand-blue" />
                    <span>
                      <strong className="block text-xs text-brand-navy">
                        Tutorial Payment
                      </strong>
                      {settings.payment_details}
                    </span>
                  </p>
                  <p className="flex items-center gap-2.5">
                    <Phone className="h-4 w-4 shrink-0 text-brand-blue" />
                    <a
                      href={`tel:${settings.contact_phone.replace(/\s+/g, "")}`}
                      className="hover:underline"
                    >
                      {settings.contact_phone}
                    </a>
                  </p>
                  <p className="flex items-center gap-2.5">
                    <Mail className="h-4 w-4 shrink-0 text-brand-blue" />
                    <a
                      href={`mailto:${settings.contact_email}`}
                      className="break-all hover:underline"
                    >
                      {settings.contact_email}
                    </a>
                  </p>
                  <p className="flex items-start gap-2.5">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-blue" />
                    <span>{settings.contact_location}</span>
                  </p>
                </div>

                {brandSocials.length > 0 && (
                  <div className="pt-2">
                    <p className="text-xs font-semibold text-brand-navy">
                      Follow Learn With Marchinery
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {brandSocials.map((s) => (
                        <a
                          key={s.label}
                          href={s.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[40px] items-center rounded-lg border border-border-subtle bg-brand-white px-3 py-1.5 text-xs font-semibold text-brand-navy transition hover:border-brand-navy/30"
                        >
                          {s.label}
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-border-subtle bg-surface-subtle/60 p-5 sm:p-6 lg:col-span-7">
                <h3 className="mb-4 font-heading text-base font-bold text-brand-navy">
                  Send a Message
                </h3>
                <ContactMessageForm />
              </div>
            </div>

            {/* Our Location */}
            <div className="mt-10 overflow-hidden rounded-2xl border border-border-subtle bg-surface-subtle">
              <div className="border-b border-border-subtle px-5 py-3">
                <h3 className="font-heading text-sm font-bold text-brand-navy">
                  Our Location — {settings.contact_location}
                </h3>
              </div>
              <div className="h-64 w-full sm:h-80">
                <iframe
                  title="Federal University of Technology, Akure (FUTA) Map"
                  src="https://www.openstreetmap.org/export/embed.html?bbox=5.125%2C7.285%2C5.155%2C7.315&layer=mapnik&marker=7.302%2C5.137"
                  className="h-full w-full border-0"
                  loading="lazy"
                />
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Floating WhatsApp Support Button (safe-area aware) */}
      {settings.contact_whatsapp && (
        <a
          href={settings.contact_whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat with Learn With Marchinery on WhatsApp"
          className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-30 inline-flex h-12 w-12 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg transition hover:scale-105 hover:bg-emerald-700 sm:right-6"
        >
          <MessageCircle className="h-6 w-6" />
        </a>
      )}

      <Footer socialLinks={settings.social_links} />
    </div>
  );
}
