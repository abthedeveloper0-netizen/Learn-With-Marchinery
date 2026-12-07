"use client";

import { useState } from "react";
import { Upload, Youtube, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { compressImageToWebP } from "@/lib/media/image-compress";
import {
  extractYouTubeId,
  getYouTubeThumbnailUrl,
} from "@/lib/media/youtube";
import type { Course, CourseAccessType } from "@/types/database";

export interface CourseFormValues {
  courseCode: string;
  title: string;
  slug: string;
  subtitle: string;
  description: string;
  category: string;
  level: string;
  accessType: CourseAccessType;
  priceLabel: string;
  whatsappUrl: string;
  introUrl: string;
  coverUrl: string;
  isPublished: boolean;
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function courseToFormValues(course: Course): CourseFormValues {
  return {
    courseCode: course.course_code ?? "",
    title: course.title ?? "",
    slug: course.slug ?? "",
    subtitle: course.subtitle ?? "",
    description: course.description ?? "",
    category: course.category || "General",
    level: course.level || "100 Level",
    accessType: course.access_type ?? "free",
    priceLabel: course.price_label ?? "",
    whatsappUrl: course.whatsapp_url ?? "",
    introUrl: course.intro_youtube_id ?? "",
    coverUrl: course.cover_image_url ?? "",
    isPublished: course.is_published,
  };
}

export const EMPTY_COURSE_FORM: CourseFormValues = {
  courseCode: "",
  title: "",
  slug: "",
  subtitle: "",
  description: "",
  category: "General",
  level: "100 Level",
  accessType: "free",
  priceLabel: "",
  whatsappUrl: "",
  introUrl: "",
  coverUrl: "",
  isPublished: true,
};

interface CourseFormProps {
  mode: "create" | "edit";
  values: CourseFormValues;
  onChange: (next: CourseFormValues) => void;
  onSubmit: (e: React.FormEvent, parsedIntroId: string | null) => void;
  onCancel?: () => void;
  onFeedback: (feedback: { ok: boolean; message: string }) => void;
  busy: boolean;
  submitLabel: string;
  submitIcon?: React.ReactNode;
}

export function CourseForm({
  mode,
  values,
  onChange,
  onSubmit,
  onCancel,
  onFeedback,
  busy,
  submitLabel,
  submitIcon,
}: CourseFormProps) {
  const [uploadingCover, setUploadingCover] = useState(false);
  const parsedIntroId = values.introUrl
    ? extractYouTubeId(values.introUrl)
    : null;

  async function handleCoverUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);

    try {
      const compressed = await compressImageToWebP(file, {
        maxWidth: 1600,
        maxHeight: 1000,
        quality: 0.82,
      });
      const supabase = createClient();
      const path = `covers/${Date.now()}-${compressed.name}`;
      const { error: uploadError } = await supabase.storage
        .from("course-media")
        .upload(path, compressed, { upsert: true });

      if (uploadError) {
        onFeedback({ ok: false, message: uploadError.message });
        return;
      }

      const { data: urlData } = supabase.storage
        .from("course-media")
        .getPublicUrl(path);

      onChange({ ...values, coverUrl: urlData.publicUrl });
      onFeedback({
        ok: true,
        message: "Cover image compressed and uploaded.",
      });
    } catch (err) {
      onFeedback({
        ok: false,
        message: err instanceof Error ? err.message : "Image upload failed.",
      });
    } finally {
      setUploadingCover(false);
    }
  }

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!values.title.trim()) return;

    if (values.introUrl.trim() && !parsedIntroId) {
      onFeedback({
        ok: false,
        message:
          "Intro YouTube link is invalid. Paste a valid YouTube URL or 11-character ID.",
      });
      return;
    }

    onSubmit(e, parsedIntroId);
  }

  return (
    <form onSubmit={handleFormSubmit} className="mt-5 grid gap-4 sm:grid-cols-2">
      <div>
        <label className="block text-sm font-medium text-brand-charcoal">
          Course code *
        </label>
        <input
          type="text"
          required
          value={values.courseCode}
          onChange={(e) => {
            const code = e.target.value.toUpperCase();
            onChange({
              ...values,
              courseCode: code,
              slug:
                mode === "create" && !values.slug
                  ? slugify(`${code} ${values.title}`)
                  : values.slug,
            });
          }}
          placeholder="e.g., MTH 101"
          className="mt-1.5 w-full min-h-[44px] rounded-lg border border-border-subtle px-3.5 py-2 font-mono text-sm uppercase outline-none focus:border-brand-navy"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-brand-charcoal">
          Course title *
        </label>
        <input
          type="text"
          required
          value={values.title}
          onChange={(e) => {
            const nextTitle = e.target.value;
            onChange({
              ...values,
              title: nextTitle,
              slug:
                mode === "create" && !values.slug
                  ? slugify(`${values.courseCode} ${nextTitle}`)
                  : values.slug,
            });
          }}
          placeholder="e.g., Elementary Mathematics I"
          className="mt-1.5 w-full min-h-[44px] rounded-lg border border-border-subtle px-3.5 py-2 text-sm outline-none focus:border-brand-navy"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-brand-charcoal">
          URL slug
        </label>
        <input
          type="text"
          value={values.slug}
          onChange={(e) =>
            onChange({ ...values, slug: slugify(e.target.value) })
          }
          placeholder="mth-101-elementary-mathematics-i"
          className="mt-1.5 w-full min-h-[44px] rounded-lg border border-border-subtle px-3.5 py-2 font-mono text-sm outline-none focus:border-brand-navy"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-brand-charcoal">
          Short subtitle
        </label>
        <input
          type="text"
          value={values.subtitle}
          onChange={(e) => onChange({ ...values, subtitle: e.target.value })}
          placeholder="One-line summary shown on course cards"
          className="mt-1.5 w-full min-h-[44px] rounded-lg border border-border-subtle px-3.5 py-2 text-sm outline-none focus:border-brand-navy"
        />
      </div>

      <div className="sm:col-span-2">
        <label className="block text-sm font-medium text-brand-charcoal">
          Course description
        </label>
        <textarea
          rows={3}
          value={values.description}
          onChange={(e) => onChange({ ...values, description: e.target.value })}
          placeholder="Course outline, topics, and learning objectives..."
          className="mt-1.5 w-full rounded-lg border border-border-subtle px-3.5 py-2 text-sm outline-none focus:border-brand-navy"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-brand-charcoal">
          Department / Faculty
        </label>
        <input
          type="text"
          value={values.category}
          onChange={(e) => onChange({ ...values, category: e.target.value })}
          placeholder="General, Engineering, Sciences..."
          className="mt-1.5 w-full min-h-[44px] rounded-lg border border-border-subtle px-3.5 py-2 text-sm outline-none focus:border-brand-navy"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-brand-charcoal">
          Level
        </label>
        <select
          value={values.level}
          onChange={(e) => onChange({ ...values, level: e.target.value })}
          className="mt-1.5 w-full min-h-[44px] rounded-lg border border-border-subtle bg-brand-white px-3 py-2 text-sm outline-none focus:border-brand-navy"
        >
          <option value="100 Level">100 Level</option>
          <option value="200 Level">200 Level</option>
          <option value="300 Level">300 Level</option>
          <option value="400 Level">400 Level</option>
          <option value="500 Level">500 Level</option>
          <option value="Postgraduate">Postgraduate</option>
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-brand-charcoal">
          Intro video (Unlisted YouTube URL or ID)
        </label>
        <div className="relative mt-1.5">
          <Youtube className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-charcoal/45" />
          <input
            type="text"
            value={values.introUrl}
            onChange={(e) => onChange({ ...values, introUrl: e.target.value })}
            placeholder="https://youtu.be/..."
            className="w-full min-h-[44px] rounded-lg border border-border-subtle pl-9 pr-3.5 py-2 text-sm outline-none focus:border-brand-navy"
          />
        </div>
        {parsedIntroId && (
          <div className="mt-2 flex items-center gap-2 text-xs text-brand-blue">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={getYouTubeThumbnailUrl(parsedIntroId)}
              alt="YouTube preview"
              className="h-10 w-16 rounded object-cover"
            />
            <span className="font-mono">ID: {parsedIntroId}</span>
          </div>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-brand-charcoal">
          Cover image (auto-compressed to WebP)
        </label>
        <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
          <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border border-border-subtle bg-surface-subtle px-4 py-2 text-xs font-semibold text-brand-navy hover:bg-brand-white">
            <Upload className="h-4 w-4 text-brand-blue" />
            {uploadingCover
              ? "Uploading..."
              : values.coverUrl
                ? "Replace image"
                : "Upload image"}
            <input
              type="file"
              accept="image/*"
              onChange={handleCoverUpload}
              className="hidden"
            />
          </label>
          {values.coverUrl && (
            <div className="flex items-center gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={values.coverUrl}
                alt="Course cover preview"
                className="h-10 w-16 rounded border border-border-subtle object-cover"
              />
              <button
                type="button"
                onClick={() => onChange({ ...values, coverUrl: "" })}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-brand-charcoal/70 hover:bg-surface-subtle hover:text-brand-navy"
              >
                <X className="h-3.5 w-3.5" />
                Remove
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="sm:col-span-2 grid gap-4 rounded-xl border border-border-subtle bg-surface-subtle/60 p-4 sm:grid-cols-3">
        <div>
          <label className="block text-sm font-medium text-brand-charcoal">
            Course access
          </label>
          <select
            value={values.accessType}
            onChange={(e) =>
              onChange({
                ...values,
                accessType: e.target.value as CourseAccessType,
              })
            }
            className="mt-1.5 w-full min-h-[44px] rounded-lg border border-border-subtle bg-brand-white px-3.5 py-2 text-sm outline-none focus:border-brand-navy"
          >
            <option value="free">Free (Account required)</option>
            <option value="learnlab">LearnLab (Paid / Enrolled)</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-brand-charcoal">
            Price label (for LearnLab)
          </label>
          <input
            type="text"
            value={values.priceLabel}
            onChange={(e) =>
              onChange({ ...values, priceLabel: e.target.value })
            }
            placeholder="e.g. ₦5,000"
            className="mt-1.5 w-full min-h-[44px] rounded-lg border border-border-subtle bg-brand-white px-3.5 py-2 text-sm outline-none focus:border-brand-navy"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-brand-charcoal">
            WhatsApp group / signup link
          </label>
          <input
            type="url"
            value={values.whatsappUrl}
            onChange={(e) =>
              onChange({ ...values, whatsappUrl: e.target.value })
            }
            placeholder="https://chat.whatsapp.com/..."
            className="mt-1.5 w-full min-h-[44px] rounded-lg border border-border-subtle bg-brand-white px-3.5 py-2 text-sm outline-none focus:border-brand-navy"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 sm:col-span-2 pt-2">
        <label className="inline-flex items-center gap-2 text-sm font-medium text-brand-charcoal">
          <input
            type="checkbox"
            checked={values.isPublished}
            onChange={(e) =>
              onChange({ ...values, isPublished: e.target.checked })
            }
            className="h-4 w-4 rounded border-border-subtle accent-brand-blue"
          />
          {mode === "create"
            ? "Publish immediately to catalog"
            : "Published in catalog"}
        </label>

        <div className="flex items-center gap-2.5">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              disabled={busy || uploadingCover}
              className="inline-flex min-h-[44px] items-center rounded-lg border border-border-subtle bg-brand-white px-4 py-2.5 text-sm font-semibold text-brand-navy transition hover:bg-surface-subtle disabled:opacity-60"
            >
              Cancel
            </button>
          )}
          <button
            type="submit"
            disabled={busy || uploadingCover}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-brand-blue px-5 py-2.5 text-sm font-semibold text-brand-white transition hover:bg-brand-blue-hover disabled:opacity-60"
          >
            {submitIcon}
            {submitLabel}
          </button>
        </div>
      </div>
    </form>
  );
}
