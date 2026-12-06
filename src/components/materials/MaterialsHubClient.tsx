"use client";

import { useMemo, useState } from "react";
import {
  Search,
  FileText,
  Download,
  BookMarked,
  Calendar,
  FolderOpen,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Material, Module } from "@/types/database";

interface MaterialsHubClientProps {
  materials: Material[];
  modules: Module[];
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "PDF";
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function MaterialsHubClient({
  materials,
  modules,
}: MaterialsHubClientProps) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<
    "all" | "study_material" | "past_question"
  >("all");
  const [selectedYear, setSelectedYear] = useState<string>("all");
  const [selectedTopic, setSelectedTopic] = useState<string>("all");
  const [selectedModule, setSelectedModule] = useState<string>("all");
  const [openingId, setOpeningId] = useState<string | null>(null);

  const moduleMap = useMemo(() => {
    const map = new Map<string, string>();
    modules.forEach((m) => map.set(m.id, m.title));
    return map;
  }, [modules]);

  const years = useMemo(() => {
    const set = new Set<number>();
    materials.forEach((m) => {
      if (m.year) set.add(m.year);
    });
    return Array.from(set).sort((a, b) => b - a);
  }, [materials]);

  const topics = useMemo(() => {
    const set = new Set<string>();
    materials.forEach((m) => {
      if (m.topic) set.add(m.topic);
    });
    return Array.from(set).sort();
  }, [materials]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return materials.filter((item) => {
      const matchesQ =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.topic.toLowerCase().includes(q);
      const matchesCat = category === "all" || item.category === category;
      const matchesYear =
        selectedYear === "all" || String(item.year ?? "") === selectedYear;
      const matchesTopic =
        selectedTopic === "all" || item.topic === selectedTopic;
      const matchesModule =
        selectedModule === "all" || item.module_id === selectedModule;
      return (
        matchesQ && matchesCat && matchesYear && matchesTopic && matchesModule
      );
    });
  }, [materials, query, category, selectedYear, selectedTopic, selectedModule]);

  async function handleOpenMaterial(item: Material) {
    if (item.file_url.startsWith("http")) {
      window.open(item.file_url, "_blank", "noopener,noreferrer");
      return;
    }

    setOpeningId(item.id);
    const supabase = createClient();
    const { data } = await supabase.storage
      .from("learning-materials")
      .createSignedUrl(item.file_url, 120);

    setOpeningId(null);
    if (data?.signedUrl) {
      window.open(data.signedUrl, "_blank", "noopener,noreferrer");
    }
  }

  return (
    <div>
      {/* Filter Controls */}
      <div className="rounded-2xl border border-border-subtle bg-surface-subtle/70 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-charcoal/45" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search study notes or past questions..."
              className="w-full min-h-[44px] rounded-xl border border-border-subtle bg-brand-white pl-10 pr-4 text-sm text-brand-charcoal outline-none focus:border-brand-navy focus:ring-2 focus:ring-brand-navy/15"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: "all", label: "All resources" },
                { id: "study_material", label: "Study materials" },
                { id: "past_question", label: "Past questions" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategory(tab.id)}
                className={`min-h-[40px] rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                  category === tab.id
                    ? "bg-brand-navy text-brand-white"
                    : "border border-border-subtle bg-brand-white text-brand-charcoal/80 hover:border-brand-navy/30"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="block text-[11px] font-medium text-brand-charcoal/65">
              Filter by year
            </label>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="mt-1 w-full min-h-[40px] rounded-lg border border-border-subtle bg-brand-white px-3 text-xs text-brand-charcoal outline-none focus:border-brand-navy"
            >
              <option value="all">All years</option>
              {years.map((y) => (
                <option key={y} value={String(y)}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-brand-charcoal/65">
              Filter by topic
            </label>
            <select
              value={selectedTopic}
              onChange={(e) => setSelectedTopic(e.target.value)}
              className="mt-1 w-full min-h-[40px] rounded-lg border border-border-subtle bg-brand-white px-3 text-xs text-brand-charcoal outline-none focus:border-brand-navy"
            >
              <option value="all">All topics</option>
              {topics.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-brand-charcoal/65">
              Filter by module
            </label>
            <select
              value={selectedModule}
              onChange={(e) => setSelectedModule(e.target.value)}
              className="mt-1 w-full min-h-[40px] rounded-lg border border-border-subtle bg-brand-white px-3 text-xs text-brand-charcoal outline-none focus:border-brand-navy"
            >
              <option value="all">All modules</option>
              {modules.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Results */}
      {filtered.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-border-subtle bg-surface-subtle/50 p-10 text-center">
          <FolderOpen className="mx-auto h-9 w-9 text-brand-navy/35" />
          <h2 className="mt-3 font-heading text-lg font-bold text-brand-navy">
            {materials.length === 0
              ? "No materials uploaded yet"
              : "No materials match your filters"}
          </h2>
          <p className="mt-1 text-sm text-brand-charcoal/70">
            {materials.length === 0
              ? "Study PDFs and past questions added in the Owner Studio will appear here."
              : "Try clearing one of the year, topic, or module filters."}
          </p>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => {
            const isPastQuestion = item.category === "past_question";
            const modTitle = item.module_id
              ? moduleMap.get(item.module_id)
              : null;

            return (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-border-subtle bg-brand-white p-5 transition hover:border-brand-navy/35"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold ${
                        isPastQuestion
                          ? "bg-brand-blue/15 text-brand-blue"
                          : "bg-brand-navy/10 text-brand-navy"
                      }`}
                    >
                      {isPastQuestion ? (
                        <BookMarked className="h-3 w-3" />
                      ) : (
                        <FileText className="h-3 w-3" />
                      )}
                      {isPastQuestion ? "Past question" : "Study material"}
                    </span>

                    {item.year && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-surface-subtle px-2 py-1 font-mono text-[11px] text-brand-charcoal/75">
                        <Calendar className="h-3 w-3" />
                        {item.year}
                      </span>
                    )}
                  </div>

                  <h3 className="mt-3 font-heading text-base font-bold text-brand-navy">
                    {item.title}
                  </h3>

                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-brand-charcoal/65">
                    <span>Topic: {item.topic}</span>
                    {modTitle && <span>· {modTitle}</span>}
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-border-subtle pt-3.5">
                  <span className="font-mono text-xs text-brand-charcoal/55">
                    {formatBytes(item.file_size_bytes)}
                  </span>

                  <button
                    type="button"
                    disabled={openingId === item.id}
                    onClick={() => handleOpenMaterial(item)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-brand-navy px-4 py-2 text-xs font-semibold text-brand-white transition hover:bg-brand-navy/90 disabled:opacity-60"
                  >
                    <Download className="h-3.5 w-3.5" />
                    {openingId === item.id ? "Opening..." : "Open PDF"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
