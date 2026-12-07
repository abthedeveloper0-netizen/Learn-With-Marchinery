"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Search, PlayCircle, BookOpen, Layers } from "lucide-react";
import type { Course } from "@/types/database";
import { getYouTubeThumbnailUrl } from "@/lib/media/youtube";

export interface CatalogCourse extends Course {
  lesson_count: number;
  module_count: number;
}

interface CourseCatalogClientProps {
  courses: CatalogCourse[];
}

export function CourseCatalogClient({ courses }: CourseCatalogClientProps) {
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedLevel, setSelectedLevel] = useState("All");

  const categories = useMemo(() => {
    const set = new Set<string>();
    courses.forEach((c) => {
      if (c.category) set.add(c.category);
    });
    return ["All", ...Array.from(set).sort()];
  }, [courses]);

  const levels = [
    "All",
    "100 Level",
    "200 Level",
    "300 Level",
    "400 Level",
    "500 Level",
    "Postgraduate",
  ];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return courses.filter((course) => {
      const matchesQuery =
        !q ||
        (course.course_code ?? "").toLowerCase().includes(q) ||
        course.title.toLowerCase().includes(q) ||
        course.subtitle.toLowerCase().includes(q) ||
        course.description.toLowerCase().includes(q) ||
        course.category.toLowerCase().includes(q);
      const matchesCat =
        selectedCategory === "All" || course.category === selectedCategory;
      const matchesLevel =
        selectedLevel === "All" ||
        course.level.toLowerCase() === selectedLevel.toLowerCase();
      return matchesQuery && matchesCat && matchesLevel;
    });
  }, [courses, query, selectedCategory, selectedLevel]);

  const grouped = useMemo(() => {
    const map = new Map<string, CatalogCourse[]>();
    filtered.forEach((course) => {
      const cat = course.category || "General";
      const list = map.get(cat) ?? [];
      list.push(course);
      map.set(cat, list);
    });
    return Array.from(map.entries());
  }, [filtered]);

  return (
    <div>
      {/* Search & Filter Bar */}
      <div className="rounded-2xl border border-border-subtle bg-surface-subtle/70 p-3 sm:p-5">
        <div className="flex flex-col gap-2.5 sm:gap-3 md:flex-row md:items-center">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-charcoal/45" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search course code or title..."
              className="w-full min-h-[44px] rounded-xl border border-border-subtle bg-brand-white pl-10 pr-4 text-sm text-brand-charcoal outline-none transition focus:border-brand-navy focus:ring-2 focus:ring-brand-navy/15"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:gap-2 sm:overflow-visible sm:pb-0">
            {levels.map((lvl) => {
              const active = selectedLevel === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setSelectedLevel(lvl)}
                  className={`min-h-[40px] shrink-0 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "bg-brand-navy text-brand-white"
                      : "border border-border-subtle bg-brand-white text-brand-charcoal/80 hover:border-brand-navy/30"
                  }`}
                >
                  {lvl}
                </button>
              );
            })}
          </div>
        </div>

        {/* Category Pills */}
        {categories.length > 1 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`min-h-[36px] rounded-full px-3.5 py-1 text-xs font-medium transition ${
                    active
                      ? "bg-brand-blue text-brand-white"
                      : "bg-brand-white text-brand-charcoal/75 border border-border-subtle hover:text-brand-navy"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Course Grid Grouped by Category */}
      {grouped.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-border-subtle bg-surface-subtle/50 px-6 py-14 text-center">
          <BookOpen className="mx-auto h-9 w-9 text-brand-navy/40" />
          <h2 className="mt-3 font-heading text-lg font-bold text-brand-navy">
            {courses.length === 0
              ? "No published courses yet"
              : "No courses match your filters"}
          </h2>
          <p className="mt-1 text-sm text-brand-charcoal/70">
            {courses.length === 0
              ? "Courses published in the Owner Studio will appear here automatically."
              : "Try clearing your search or switching category and level filters."}
          </p>
          {courses.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setSelectedCategory("All");
                setSelectedLevel("All");
              }}
              className="mt-4 inline-flex min-h-[40px] items-center rounded-lg bg-brand-navy px-4 py-2 text-xs font-semibold text-brand-white"
            >
              Reset filters
            </button>
          )}
        </div>
      ) : (
        <div className="mt-10 space-y-12">
          {grouped.map(([category, items]) => (
            <section key={category}>
              <div className="mb-5 flex items-baseline justify-between border-b border-border-subtle pb-3">
                <h2 className="font-heading text-xl font-bold text-brand-navy sm:text-2xl">
                  {category}
                </h2>
                <span className="font-mono text-xs text-brand-charcoal/60">
                  {items.length} {items.length === 1 ? "course" : "courses"}
                </span>
              </div>

              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {items.map((course) => {
                  const thumb =
                    course.cover_image_url ||
                    (course.intro_youtube_id
                      ? getYouTubeThumbnailUrl(course.intro_youtube_id)
                      : null);

                  return (
                    <Link
                      key={course.id}
                      href={`/courses/${course.slug}`}
                      className="group flex flex-col overflow-hidden rounded-2xl border border-border-subtle bg-brand-white transition hover:border-brand-navy/40"
                    >
                      <div className="relative aspect-[16/10] w-full overflow-hidden bg-brand-navy/5">
                        {thumb ? (
                          <Image
                            src={thumb}
                            alt={course.title}
                            fill
                            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                            className="object-cover transition duration-300 group-hover:scale-[1.02]"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-brand-navy text-brand-white/80">
                            <BookOpen className="h-8 w-8" />
                          </div>
                        )}
                        {course.intro_youtube_id && (
                          <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-md bg-brand-charcoal/85 px-2 py-1 text-[11px] font-medium text-brand-white backdrop-blur-sm">
                            <PlayCircle className="h-3.5 w-3.5 text-brand-blue" />
                            Preview
                          </span>
                        )}
                      </div>

                      <div className="flex flex-1 flex-col p-4">
                        <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                          {course.course_code && (
                            <span className="inline-block w-fit rounded bg-brand-navy px-2 py-0.5 font-mono text-[11px] font-semibold text-brand-white">
                              {course.course_code}
                            </span>
                          )}
                          <span
                            className={`inline-block w-fit rounded px-2 py-0.5 font-mono text-[11px] font-semibold ${
                              course.access_type === "learnlab"
                                ? "bg-brand-blue/15 text-brand-blue"
                                : "bg-surface-subtle text-brand-charcoal/75"
                            }`}
                          >
                            {course.access_type === "learnlab"
                              ? course.price_label
                                ? `LearnLab · ${course.price_label}`
                                : "LearnLab"
                              : "Free"}
                          </span>
                        </div>
                        <h3 className="font-heading text-base font-bold leading-snug text-brand-navy group-hover:text-brand-blue transition-colors">
                          {course.title}
                        </h3>
                        {(course.subtitle || course.description) && (
                          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-brand-charcoal/70">
                            {course.subtitle || course.description}
                          </p>
                        )}

                        <div className="mt-auto flex items-center justify-between border-t border-border-subtle pt-3 text-xs text-brand-charcoal/65">
                          <span className="inline-flex items-center gap-1 font-mono">
                            <Layers className="h-3.5 w-3.5 text-brand-navy/60" />
                            {course.module_count}m · {course.lesson_count}l
                          </span>
                          <span className="rounded-md bg-surface-subtle px-2 py-0.5 font-medium text-brand-navy">
                            {course.level}
                          </span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
