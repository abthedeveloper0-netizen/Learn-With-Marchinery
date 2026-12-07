import Link from "next/link";
import { ArrowLeft, ExternalLink, Lock, Sparkles } from "lucide-react";
import type { Course } from "@/types/database";

export function LearnLabGateCard({ course }: { course: Course }) {
  return (
    <div className="mx-auto max-w-xl rounded-2xl border border-border-subtle bg-brand-white p-6 sm:p-8">
      <div className="inline-flex items-center gap-1.5 rounded-full bg-brand-navy/10 px-3 py-1 font-mono text-xs font-semibold text-brand-navy">
        <Sparkles className="h-3.5 w-3.5 text-brand-blue" />
        LearnLab Paid Bundle
        {course.price_label ? ` · ${course.price_label}` : ""}
      </div>

      <h1 className="mt-4 font-heading text-2xl font-extrabold text-brand-navy">
        LearnLab bundle required for {course.title}
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-brand-charcoal/75">
        Free courses unlock automatically with your account.{" "}
        <strong className="font-semibold text-brand-navy">LearnLab</strong>{" "}
        courses are part of a paid, instructor-led bundle with interactive
        typing, voice notes, and live support.
      </p>

      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          href={`/learnlab/register${course.course_code ? `?course=${encodeURIComponent(course.course_code)}` : ""}`}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-brand-blue px-5 py-2.5 text-sm font-semibold text-brand-white transition hover:bg-brand-blue-hover"
        >
          Register &amp; Pay for Bundle
          <Sparkles className="h-4 w-4" />
        </Link>
        {course.whatsapp_url && (
          <a
            href={course.whatsapp_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-border-subtle bg-surface-subtle px-4 py-2.5 text-sm font-semibold text-brand-navy transition hover:bg-brand-white"
          >
            Join on WhatsApp
            <ExternalLink className="h-4 w-4" />
          </a>
        )}
        <Link
          href={`/courses/${course.slug}`}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-border-subtle bg-surface-subtle px-4 py-2.5 text-sm font-semibold text-brand-navy transition hover:bg-brand-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to course overview
        </Link>
      </div>

      <p className="mt-5 flex items-center gap-1.5 text-xs text-brand-charcoal/60">
        <Lock className="h-3.5 w-3.5 shrink-0" />
        Enrollment is open to anyone with an account &mdash; complete payment
        and accept the LearnLab agreement to unlock all bundle courses
        immediately.
      </p>
    </div>
  );
}
