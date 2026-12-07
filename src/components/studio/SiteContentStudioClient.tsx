"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Users,
  Share2,
  LayoutTemplate,
  Save,
  Plus,
  Trash2,
  CheckCircle2,
  BookOpen,
  Upload,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { compressImageToWebP } from "@/lib/media/image-compress";
import type {
  ImpactStatItem,
  SiteSettings,
  TeamMember,
  TeamSection,
} from "@/types/database";

interface SiteContentStudioClientProps {
  initialSettings: SiteSettings;
  initialTeam: TeamMember[];
}

type EditorTab = "team" | "social" | "landing";

export function SiteContentStudioClient({
  initialSettings,
  initialTeam,
}: SiteContentStudioClientProps) {
  const [activeTab, setActiveTab] = useState<EditorTab>("team");
  const [settings, setSettings] = useState<SiteSettings>(initialSettings);
  const [team, setTeam] = useState<TeamMember[]>(initialTeam);

  const [savingSettings, setSavingSettings] = useState(false);
  const [savingMemberId, setSavingMemberId] = useState<string | null>(null);
  const [uploadingPhotoForId, setUploadingPhotoForId] = useState<string | null>(null);
  const [creatingMember, setCreatingMember] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function saveSiteSettings(e: React.FormEvent) {
    e.preventDefault();
    setSavingSettings(true);
    setStatusMessage(null);
    setErrorMessage(null);

    const supabase = createClient();
    const { error } = await supabase.from("site_settings").upsert({
      id: "default",
      hero_badge: settings.hero_badge,
      hero_title: settings.hero_title,
      hero_subtitle: settings.hero_subtitle,
      story_video_youtube_id: settings.story_video_youtube_id,
      about_story: settings.about_story,
      about_founded: settings.about_founded,
      about_mission: settings.about_mission,
      about_vision: settings.about_vision,
      impact_stats: settings.impact_stats,
      contact_phone: settings.contact_phone,
      contact_whatsapp: settings.contact_whatsapp,
      contact_email: settings.contact_email,
      contact_location: settings.contact_location,
      payment_details: settings.payment_details,
      social_links: settings.social_links,
      updated_at: new Date().toISOString(),
    });

    setSavingSettings(false);
    if (error) {
      setErrorMessage(error.message);
      return;
    }
    setStatusMessage("Site settings saved and live on the landing page.");
  }

  function updateTeamField<K extends keyof TeamMember>(
    id: string,
    field: K,
    value: TeamMember[K]
  ) {
    setTeam((prev) =>
      prev.map((m) => (m.id === id ? { ...m, [field]: value } : m))
    );
  }

  function updateTeamSocial(
    id: string,
    key: keyof TeamMember["social_links"],
    value: string
  ) {
    setTeam((prev) =>
      prev.map((m) =>
        m.id === id
          ? { ...m, social_links: { ...m.social_links, [key]: value } }
          : m
      )
    );
  }

  async function saveTeamMember(member: TeamMember) {
    setSavingMemberId(member.id);
    setStatusMessage(null);
    setErrorMessage(null);

    const supabase = createClient();
    const payload = {
      name: member.name.trim(),
      role: member.role.trim(),
      section: member.section,
      institution: member.institution.trim(),
      department: member.department.trim(),
      level: member.level.trim(),
      bio: member.bio.trim(),
      achievements: member.achievements.filter((a) => a.trim().length > 0),
      image_url: member.image_url.trim(),
      image_position: member.image_position || "object-center",
      social_links: member.social_links,
      sort_order: member.sort_order,
      updated_at: new Date().toISOString(),
    };

    const isFallbackId = member.id.startsWith("default-");
    const query = isFallbackId
      ? supabase.from("team_members").insert(payload).select("*").single()
      : supabase
          .from("team_members")
          .update(payload)
          .eq("id", member.id)
          .select("*")
          .single();

    const { data, error } = await query;
    setSavingMemberId(null);

    if (error || !data) {
      setErrorMessage(error?.message ?? "Failed to save team member.");
      return;
    }

    setTeam((prev) =>
      prev.map((m) => (m.id === member.id ? (data as TeamMember) : m))
    );
    setStatusMessage(`Saved ${member.name}.`);
  }

  async function addTeamMember() {
    setCreatingMember(true);
    setStatusMessage(null);
    setErrorMessage(null);

    const supabase = createClient();
    const nextOrder =
      team.reduce((max, m) => Math.max(max, m.sort_order), 0) + 1;

    const { data, error } = await supabase
      .from("team_members")
      .insert({
        name: "New Team Member",
        role: "Brand Ambassador — Learn with Marchinery",
        section: "ambassador",
        institution: "Federal University of Technology Akure (FUTA)",
        department: "",
        level: "",
        bio: "",
        achievements: [],
        image_url: "",
        image_position: "object-center",
        social_links: {},
        sort_order: nextOrder,
      })
      .select("*")
      .single();

    setCreatingMember(false);
    if (error || !data) {
      setErrorMessage(error?.message ?? "Could not add team member.");
      return;
    }

    setTeam((prev) => [...prev, data as TeamMember]);
    setStatusMessage("Added new team member card.");
  }

  async function deleteTeamMember(id: string) {
    setStatusMessage(null);
    setErrorMessage(null);

    if (id.startsWith("default-")) {
      setTeam((prev) => prev.filter((m) => m.id !== id));
      return;
    }

    const supabase = createClient();
    const { error } = await supabase
      .from("team_members")
      .delete()
      .eq("id", id);

    if (error) {
      setErrorMessage(error.message);
      return;
    }

    setTeam((prev) => prev.filter((m) => m.id !== id));
    setStatusMessage("Team member removed.");
  }

  async function handleTeamPhotoUpload(memberId: string, file: File) {
    setUploadingPhotoForId(memberId);
    setStatusMessage(null);
    setErrorMessage(null);

    try {
      const compressed = await compressImageToWebP(file, {
        maxWidth: 1000,
        maxHeight: 1000,
        quality: 0.85,
      });
      const supabase = createClient();
      const safeId = memberId.replace(/[^a-zA-Z0-9_-]/g, "");
      const path = `team/${safeId}-${Date.now()}.webp`;

      const { error: uploadError } = await supabase.storage
        .from("course-media")
        .upload(path, compressed, { upsert: true });

      if (uploadError) {
        setErrorMessage(uploadError.message);
        return;
      }

      const { data: urlData } = supabase.storage
        .from("course-media")
        .getPublicUrl(path);

      updateTeamField(memberId, "image_url", urlData.publicUrl);
      setStatusMessage("Photo uploaded! Click Save Member to publish.");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to upload photo."
      );
    } finally {
      setUploadingPhotoForId(null);
    }
  }

  function updateImpactStat(
    index: number,
    field: keyof ImpactStatItem,
    value: string | number
  ) {
    setSettings((prev) => ({
      ...prev,
      impact_stats: prev.impact_stats.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      ),
    }));
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-brand-navy sm:text-3xl">
            Site &amp; Team Content Editor
          </h1>
          <p className="mt-1 text-sm text-brand-charcoal/70">
            Edit landing page copy, team member writeups &amp; contacts, social
            media links, and impact numbers.
          </p>
        </div>
        <Link
          href="/studio/courses"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-border-subtle bg-brand-white px-4 py-2 text-sm font-semibold text-brand-navy transition hover:bg-surface-subtle"
        >
          <BookOpen className="h-4 w-4 text-brand-blue" />
          Edit Courses
        </Link>
      </div>

      {statusMessage && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {statusMessage}
        </div>
      )}
      {errorMessage && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
          {errorMessage}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setActiveTab("team")}
          className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            activeTab === "team"
              ? "bg-brand-navy text-brand-white"
              : "border border-border-subtle bg-brand-white text-brand-charcoal hover:bg-surface-subtle"
          }`}
        >
          <Users className="h-4 w-4" />
          Team Members ({team.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("social")}
          className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            activeTab === "social"
              ? "bg-brand-navy text-brand-white"
              : "border border-border-subtle bg-brand-white text-brand-charcoal hover:bg-surface-subtle"
          }`}
        >
          <Share2 className="h-4 w-4" />
          Social Media &amp; Contact
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("landing")}
          className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            activeTab === "landing"
              ? "bg-brand-navy text-brand-white"
              : "border border-border-subtle bg-brand-white text-brand-charcoal hover:bg-surface-subtle"
          }`}
        >
          <LayoutTemplate className="h-4 w-4" />
          Hero, About &amp; Impact
        </button>
      </div>

      {/* Tab 1: Team Members */}
      {activeTab === "team" && (
        <div className="space-y-5">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={addTeamMember}
              disabled={creatingMember}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-brand-blue px-4 py-2 text-sm font-semibold text-brand-white transition hover:bg-brand-blue-hover disabled:opacity-60"
            >
              <Plus className="h-4 w-4" />
              {creatingMember ? "Adding..." : "Add Team Member"}
            </button>
          </div>

          {team.map((member) => (
            <div
              key={member.id}
              className="space-y-4 rounded-2xl border border-border-subtle bg-brand-white p-4 sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-3">
                <h2 className="font-heading text-lg font-bold text-brand-navy">
                  {member.name || "Unnamed Member"}
                </h2>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => saveTeamMember(member)}
                    disabled={savingMemberId === member.id}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-brand-blue px-4 py-2 text-xs font-semibold text-brand-white transition hover:bg-brand-blue-hover disabled:opacity-60"
                  >
                    <Save className="h-4 w-4" />
                    {savingMemberId === member.id ? "Saving..." : "Save Member"}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteTeamMember(member.id)}
                    aria-label={`Delete ${member.name}`}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-border-subtle text-brand-charcoal/70 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-brand-charcoal/80">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={member.name}
                    onChange={(e) =>
                      updateTeamField(member.id, "name", e.target.value)
                    }
                    className="mt-1 w-full min-h-[44px] rounded-xl border border-border-subtle px-3 text-sm outline-none focus:border-brand-navy"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-brand-charcoal/80">
                    Role Title
                  </label>
                  <input
                    type="text"
                    value={member.role}
                    onChange={(e) =>
                      updateTeamField(member.id, "role", e.target.value)
                    }
                    className="mt-1 w-full min-h-[44px] rounded-xl border border-border-subtle px-3 text-sm outline-none focus:border-brand-navy"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-brand-charcoal/80">
                    Group Section
                  </label>
                  <select
                    value={member.section}
                    onChange={(e) =>
                      updateTeamField(
                        member.id,
                        "section",
                        e.target.value as TeamSection
                      )
                    }
                    className="mt-1 w-full min-h-[44px] rounded-xl border border-border-subtle bg-brand-white px-3 text-sm outline-none focus:border-brand-navy"
                  >
                    <option value="founder">Founders</option>
                    <option value="ambassador">Brand Ambassadors</option>
                    <option value="technical">Technical Team</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-brand-charcoal/80">
                    Institution
                  </label>
                  <input
                    type="text"
                    value={member.institution}
                    onChange={(e) =>
                      updateTeamField(member.id, "institution", e.target.value)
                    }
                    className="mt-1 w-full min-h-[44px] rounded-xl border border-border-subtle px-3 text-sm outline-none focus:border-brand-navy"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-brand-charcoal/80">
                    Department
                  </label>
                  <input
                    type="text"
                    value={member.department}
                    onChange={(e) =>
                      updateTeamField(member.id, "department", e.target.value)
                    }
                    className="mt-1 w-full min-h-[44px] rounded-xl border border-border-subtle px-3 text-sm outline-none focus:border-brand-navy"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-brand-charcoal/80">
                    Level (optional)
                  </label>
                  <input
                    type="text"
                    value={member.level}
                    onChange={(e) =>
                      updateTeamField(member.id, "level", e.target.value)
                    }
                    placeholder="300L"
                    className="mt-1 w-full min-h-[44px] rounded-xl border border-border-subtle px-3 text-sm outline-none focus:border-brand-navy"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-brand-charcoal/80">
                    Instructor / Member Photo
                  </label>
                  <div className="mt-1 flex items-center gap-3">
                    {member.image_url ? (
                      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-border-subtle bg-surface-subtle">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={member.image_url}
                          alt={member.name || "Member"}
                          className={`h-full w-full object-cover ${member.image_position || "object-center"}`}
                        />
                      </div>
                    ) : (
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-dashed border-border-subtle bg-surface-subtle text-brand-charcoal/40">
                        <Users className="h-5 w-5" />
                      </div>
                    )}

                    <div className="flex flex-1 flex-wrap items-center gap-2">
                      <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-border-subtle bg-surface-subtle px-3.5 py-2 text-xs font-semibold text-brand-navy transition hover:bg-brand-white">
                        <Upload className="h-4 w-4 text-brand-blue" />
                        <span>
                          {uploadingPhotoForId === member.id
                            ? "Uploading..."
                            : member.image_url
                              ? "Change Photo"
                              : "Upload Photo"}
                        </span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/gif"
                          disabled={uploadingPhotoForId === member.id}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleTeamPhotoUpload(member.id, file);
                            e.target.value = "";
                          }}
                          className="sr-only"
                        />
                      </label>

                      {member.image_url && (
                        <button
                          type="button"
                          onClick={() =>
                            updateTeamField(member.id, "image_url", "")
                          }
                          aria-label="Remove photo"
                          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-border-subtle text-brand-charcoal/60 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-brand-charcoal/80">
                    Face Framing
                  </label>
                  <select
                    value={member.image_position || "object-center"}
                    onChange={(e) =>
                      updateTeamField(
                        member.id,
                        "image_position",
                        e.target.value
                      )
                    }
                    className="mt-1 w-full min-h-[44px] rounded-xl border border-border-subtle bg-brand-white px-3 text-sm outline-none focus:border-brand-navy"
                  >
                    <option value="object-center">Center Face</option>
                    <option value="object-[50%_25%]">Upper Center</option>
                    <option value="object-top">Top</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-brand-charcoal/80">
                    Sort Order
                  </label>
                  <input
                    type="number"
                    value={member.sort_order}
                    onChange={(e) =>
                      updateTeamField(
                        member.id,
                        "sort_order",
                        Number(e.target.value) || 0
                      )
                    }
                    className="mt-1 w-full min-h-[44px] rounded-xl border border-border-subtle px-3 text-sm outline-none focus:border-brand-navy"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-brand-charcoal/80">
                  Writeup / Bio
                </label>
                <textarea
                  rows={3}
                  value={member.bio}
                  onChange={(e) =>
                    updateTeamField(member.id, "bio", e.target.value)
                  }
                  className="mt-1 w-full rounded-xl border border-border-subtle p-3 text-sm outline-none focus:border-brand-navy"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-brand-charcoal/80">
                  Selected Achievements (one per line)
                </label>
                <textarea
                  rows={3}
                  value={member.achievements.join("\n")}
                  onChange={(e) =>
                    updateTeamField(
                      member.id,
                      "achievements",
                      e.target.value.split("\n")
                    )
                  }
                  className="mt-1 w-full rounded-xl border border-border-subtle p-3 text-sm outline-none focus:border-brand-navy"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {(
                  [
                    ["phone", "Phone"],
                    ["instagram", "Instagram URL"],
                    ["facebook", "Facebook URL"],
                    ["x", "X (Twitter) URL"],
                    ["linkedin", "LinkedIn URL"],
                    ["tiktok", "TikTok URL"],
                    ["telegram", "Telegram URL"],
                  ] as const
                ).map(([key, label]) => (
                  <div key={key}>
                    <label className="block text-xs font-semibold text-brand-charcoal/75">
                      {label}
                    </label>
                    <input
                      type="text"
                      value={member.social_links?.[key] ?? ""}
                      onChange={(e) =>
                        updateTeamSocial(member.id, key, e.target.value)
                      }
                      className="mt-1 w-full min-h-[44px] rounded-xl border border-border-subtle px-3 text-xs outline-none focus:border-brand-navy"
                    />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 2: Social Media & Contact */}
      {activeTab === "social" && (
        <form
          onSubmit={saveSiteSettings}
          className="space-y-5 rounded-2xl border border-border-subtle bg-brand-white p-4 sm:p-6"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-brand-charcoal/80">
                Contact Phone
              </label>
              <input
                type="text"
                value={settings.contact_phone}
                onChange={(e) =>
                  setSettings({ ...settings, contact_phone: e.target.value })
                }
                className="mt-1 w-full min-h-[44px] rounded-xl border border-border-subtle px-3 text-sm outline-none focus:border-brand-navy"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-brand-charcoal/80">
                WhatsApp Link
              </label>
              <input
                type="url"
                value={settings.contact_whatsapp}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    contact_whatsapp: e.target.value,
                  })
                }
                className="mt-1 w-full min-h-[44px] rounded-xl border border-border-subtle px-3 text-sm outline-none focus:border-brand-navy"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-brand-charcoal/80">
                Contact Email
              </label>
              <input
                type="email"
                value={settings.contact_email}
                onChange={(e) =>
                  setSettings({ ...settings, contact_email: e.target.value })
                }
                className="mt-1 w-full min-h-[44px] rounded-xl border border-border-subtle px-3 text-sm outline-none focus:border-brand-navy"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-brand-charcoal/80">
                Payment Details
              </label>
              <input
                type="text"
                value={settings.payment_details}
                onChange={(e) =>
                  setSettings({ ...settings, payment_details: e.target.value })
                }
                className="mt-1 w-full min-h-[44px] rounded-xl border border-border-subtle px-3 text-sm outline-none focus:border-brand-navy"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-brand-charcoal/80">
              Physical Location Label
            </label>
            <input
              type="text"
              value={settings.contact_location}
              onChange={(e) =>
                setSettings({ ...settings, contact_location: e.target.value })
              }
              className="mt-1 w-full min-h-[44px] rounded-xl border border-border-subtle px-3 text-sm outline-none focus:border-brand-navy"
            />
          </div>

          <h2 className="pt-2 font-heading text-base font-bold text-brand-navy">
            Learn With Marchinery Social Media
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {(
              [
                ["instagram", "Instagram URL"],
                ["tiktok", "TikTok URL"],
                ["facebook", "Facebook URL"],
                ["linkedin", "LinkedIn URL"],
                ["telegram", "Telegram URL"],
                ["x", "X (Twitter) URL"],
                ["youtube", "YouTube URL"],
              ] as const
            ).map(([key, label]) => (
              <div key={key}>
                <label className="block text-xs font-semibold text-brand-charcoal/80">
                  {label}
                </label>
                <input
                  type="url"
                  value={settings.social_links?.[key] ?? ""}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      social_links: {
                        ...settings.social_links,
                        [key]: e.target.value,
                      },
                    })
                  }
                  className="mt-1 w-full min-h-[44px] rounded-xl border border-border-subtle px-3 text-sm outline-none focus:border-brand-navy"
                />
              </div>
            ))}
          </div>

          <button
            type="submit"
            disabled={savingSettings}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-brand-blue px-5 py-2.5 text-sm font-semibold text-brand-white transition hover:bg-brand-blue-hover disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {savingSettings ? "Saving..." : "Save Social & Contact"}
          </button>
        </form>
      )}

      {/* Tab 3: Hero, About & Impact */}
      {activeTab === "landing" && (
        <form
          onSubmit={saveSiteSettings}
          className="space-y-5 rounded-2xl border border-border-subtle bg-brand-white p-4 sm:p-6"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-brand-charcoal/80">
                Hero Award Badge
              </label>
              <input
                type="text"
                value={settings.hero_badge}
                onChange={(e) =>
                  setSettings({ ...settings, hero_badge: e.target.value })
                }
                className="mt-1 w-full min-h-[44px] rounded-xl border border-border-subtle px-3 text-sm outline-none focus:border-brand-navy"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-brand-charcoal/80">
                &ldquo;Our Story in 4 Minutes&rdquo; YouTube ID / URL
              </label>
              <input
                type="text"
                value={settings.story_video_youtube_id}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    story_video_youtube_id: e.target.value,
                  })
                }
                placeholder="e.g. dQw4w9WgXcQ"
                className="mt-1 w-full min-h-[44px] rounded-xl border border-border-subtle px-3 text-sm outline-none focus:border-brand-navy"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-brand-charcoal/80">
              Hero Headline
            </label>
            <input
              type="text"
              value={settings.hero_title}
              onChange={(e) =>
                setSettings({ ...settings, hero_title: e.target.value })
              }
              className="mt-1 w-full min-h-[44px] rounded-xl border border-border-subtle px-3 text-sm outline-none focus:border-brand-navy"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-brand-charcoal/80">
              Hero Subtitle
            </label>
            <textarea
              rows={2}
              value={settings.hero_subtitle}
              onChange={(e) =>
                setSettings({ ...settings, hero_subtitle: e.target.value })
              }
              className="mt-1 w-full rounded-xl border border-border-subtle p-3 text-sm outline-none focus:border-brand-navy"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-brand-charcoal/80">
                Our Story
              </label>
              <textarea
                rows={3}
                value={settings.about_story}
                onChange={(e) =>
                  setSettings({ ...settings, about_story: e.target.value })
                }
                className="mt-1 w-full rounded-xl border border-border-subtle p-3 text-sm outline-none focus:border-brand-navy"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-brand-charcoal/80">
                Why We Were Founded
              </label>
              <textarea
                rows={3}
                value={settings.about_founded}
                onChange={(e) =>
                  setSettings({ ...settings, about_founded: e.target.value })
                }
                className="mt-1 w-full rounded-xl border border-border-subtle p-3 text-sm outline-none focus:border-brand-navy"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-brand-charcoal/80">
                Our Mission
              </label>
              <textarea
                rows={3}
                value={settings.about_mission}
                onChange={(e) =>
                  setSettings({ ...settings, about_mission: e.target.value })
                }
                className="mt-1 w-full rounded-xl border border-border-subtle p-3 text-sm outline-none focus:border-brand-navy"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-brand-charcoal/80">
                Our Vision
              </label>
              <textarea
                rows={3}
                value={settings.about_vision}
                onChange={(e) =>
                  setSettings({ ...settings, about_vision: e.target.value })
                }
                className="mt-1 w-full rounded-xl border border-border-subtle p-3 text-sm outline-none focus:border-brand-navy"
              />
            </div>
          </div>

          <div>
            <h2 className="font-heading text-base font-bold text-brand-navy">
              Our Impact So Far
            </h2>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {settings.impact_stats.map((stat, idx) => (
                <div
                  key={idx}
                  className="space-y-2 rounded-xl border border-border-subtle bg-surface-subtle/50 p-3"
                >
                  <div className="flex gap-2">
                    <input
                      type="number"
                      value={stat.target}
                      onChange={(e) =>
                        updateImpactStat(
                          idx,
                          "target",
                          Number(e.target.value) || 0
                        )
                      }
                      className="w-24 min-h-[44px] rounded-lg border border-border-subtle bg-brand-white px-2.5 text-sm outline-none"
                    />
                    <input
                      type="text"
                      value={stat.suffix}
                      onChange={(e) =>
                        updateImpactStat(idx, "suffix", e.target.value)
                      }
                      className="w-16 min-h-[44px] rounded-lg border border-border-subtle bg-brand-white px-2.5 text-sm outline-none"
                    />
                  </div>
                  <input
                    type="text"
                    value={stat.label}
                    onChange={(e) =>
                      updateImpactStat(idx, "label", e.target.value)
                    }
                    className="w-full min-h-[44px] rounded-lg border border-border-subtle bg-brand-white px-2.5 text-xs outline-none"
                  />
                </div>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={savingSettings}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-brand-blue px-5 py-2.5 text-sm font-semibold text-brand-white transition hover:bg-brand-blue-hover disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {savingSettings ? "Saving..." : "Save Landing Content"}
          </button>
        </form>
      )}
    </div>
  );
}
