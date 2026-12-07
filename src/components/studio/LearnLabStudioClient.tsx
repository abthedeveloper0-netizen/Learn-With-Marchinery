"use client";

import { useMemo, useState } from "react";
import {
  Sparkles,
  Package,
  Plus,
  Save,
  CheckCircle2,
  UserX,
  RotateCcw,
  Search,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type {
  Course,
  LearnLabBundle,
  LearnLabBundleCourse,
  LearnLabBundleEnrollment,
  Profile,
} from "@/types/database";

interface LearnLabStudioClientProps {
  currentProfile: Profile;
  initialCourses: Course[];
  initialBundles: LearnLabBundle[];
  initialBundleCourses: LearnLabBundleCourse[];
  initialBundleEnrollments: LearnLabBundleEnrollment[];
}

export function LearnLabStudioClient({
  currentProfile,
  initialCourses,
  initialBundles,
  initialBundleCourses,
  initialBundleEnrollments,
}: LearnLabStudioClientProps) {
  const [courses] = useState<Course[]>(initialCourses);
  const [bundles, setBundles] = useState<LearnLabBundle[]>(initialBundles);
  const [bundleCourses, setBundleCourses] =
    useState<LearnLabBundleCourse[]>(initialBundleCourses);
  const [bundleEnrollments, setBundleEnrollments] = useState<
    LearnLabBundleEnrollment[]
  >(initialBundleEnrollments);

  const [selectedBundleId, setSelectedBundleId] = useState<string>(
    initialBundles[0]?.id ?? ""
  );

  const selectedBundle = useMemo(
    () => bundles.find((b) => b.id === selectedBundleId) ?? null,
    [bundles, selectedBundleId]
  );

  const [title, setTitle] = useState(selectedBundle?.title ?? "");
  const [description, setDescription] = useState(
    selectedBundle?.description ?? ""
  );
  const [priceLabel, setPriceLabel] = useState(
    selectedBundle?.price_label ?? "₦3,000"
  );
  const [whatsappUrl, setWhatsappUrl] = useState(
    selectedBundle?.whatsapp_url ?? ""
  );
  const [isActive, setIsActive] = useState(selectedBundle?.is_active ?? true);
  const [selectedCourseIds, setSelectedCourseIds] = useState<string[]>(() =>
    initialBundleCourses
      .filter((bc) => bc.bundle_id === (initialBundles[0]?.id ?? ""))
      .map((bc) => bc.course_id)
  );

  const [memberQuery, setMemberQuery] = useState("");
  const [removalReasons, setRemovalReasons] = useState<Record<string, string>>(
    {}
  );
  const [savingBundle, setSavingBundle] = useState(false);
  const [creatingBundle, setCreatingBundle] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function handleSelectBundle(bundleId: string) {
    setSelectedBundleId(bundleId);
    const bundle = bundles.find((b) => b.id === bundleId);
    setTitle(bundle?.title ?? "");
    setDescription(bundle?.description ?? "");
    setPriceLabel(bundle?.price_label ?? "₦3,000");
    setWhatsappUrl(bundle?.whatsapp_url ?? "");
    setIsActive(bundle?.is_active ?? true);
    setSelectedCourseIds(
      bundleCourses
        .filter((bc) => bc.bundle_id === bundleId)
        .map((bc) => bc.course_id)
    );
    setStatusMessage(null);
    setErrorMessage(null);
  }

  function toggleCourseInBundle(courseId: string) {
    setSelectedCourseIds((prev) =>
      prev.includes(courseId)
        ? prev.filter((id) => id !== courseId)
        : [...prev, courseId]
    );
  }

  async function handleCreateBundle() {
    setCreatingBundle(true);
    setStatusMessage(null);
    setErrorMessage(null);

    const supabase = createClient();
    const slug = `learnlab-bundle-${Date.now().toString(36)}`;
    const nextOrder =
      bundles.reduce((max, b) => Math.max(max, b.sort_order), 0) + 1;

    const { data, error } = await supabase
      .from("learnlab_bundles")
      .insert({
        title: "New LearnLab Bundle",
        slug,
        description: "",
        price_label: "₦3,000",
        is_active: true,
        sort_order: nextOrder,
      })
      .select("*")
      .single();

    setCreatingBundle(false);
    if (error || !data) {
      setErrorMessage(error?.message ?? "Could not create bundle.");
      return;
    }

    const created = data as LearnLabBundle;
    setBundles((prev) => [...prev, created]);
    handleSelectBundle(created.id);
    setStatusMessage("Created new LearnLab bundle.");
  }

  async function handleSaveBundle(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedBundleId) return;
    setSavingBundle(true);
    setStatusMessage(null);
    setErrorMessage(null);

    const supabase = createClient();
    const { data, error } = await supabase
      .from("learnlab_bundles")
      .update({
        title: title.trim(),
        description: description.trim(),
        price_label: priceLabel.trim(),
        whatsapp_url: whatsappUrl.trim() || null,
        is_active: isActive,
        updated_at: new Date().toISOString(),
      })
      .eq("id", selectedBundleId)
      .select("*")
      .single();

    if (error || !data) {
      setSavingBundle(false);
      setErrorMessage(error?.message ?? "Failed to update bundle.");
      return;
    }

    // Sync bundle courses
    await supabase
      .from("learnlab_bundle_courses")
      .delete()
      .eq("bundle_id", selectedBundleId);

    if (selectedCourseIds.length > 0) {
      const { error: linkError } = await supabase
        .from("learnlab_bundle_courses")
        .insert(
          selectedCourseIds.map((courseId) => ({
            bundle_id: selectedBundleId,
            course_id: courseId,
          }))
        );

      if (linkError) {
        setSavingBundle(false);
        setErrorMessage(linkError.message);
        return;
      }
    }

    setBundles((prev) =>
      prev.map((b) =>
        b.id === selectedBundleId ? (data as LearnLabBundle) : b
      )
    );
    setBundleCourses((prev) => [
      ...prev.filter((bc) => bc.bundle_id !== selectedBundleId),
      ...selectedCourseIds.map((courseId) => ({
        bundle_id: selectedBundleId,
        course_id: courseId,
      })),
    ]);

    setSavingBundle(false);
    setStatusMessage("LearnLab bundle and included courses saved.");
  }

  const currentBundleMembers = useMemo(() => {
    const q = memberQuery.trim().toLowerCase();
    return bundleEnrollments
      .filter((e) => e.bundle_id === selectedBundleId)
      .filter((e) => {
        if (!q) return true;
        const name = (e.profiles?.full_name ?? "").toLowerCase();
        return name.includes(q) || e.status.includes(q);
      });
  }, [bundleEnrollments, selectedBundleId, memberQuery]);

  async function handleRemoveForViolation(enrollment: LearnLabBundleEnrollment) {
    setStatusMessage(null);
    setErrorMessage(null);
    const reason = (removalReasons[enrollment.id] ?? "").trim();

    const supabase = createClient();
    const { data, error } = await supabase
      .from("learnlab_bundle_enrollments")
      .update({
        status: "removed",
        removal_reason: reason,
        removed_by: currentProfile.id,
        removed_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", enrollment.id)
      .select("*, profiles!learnlab_bundle_enrollments_user_id_fkey(full_name, avatar_url, role)")
      .single();

    if (error || !data) {
      setErrorMessage(error?.message ?? "Could not remove member.");
      return;
    }

    // Revoke their course_enrollments for courses in this bundle
    const courseIdsInBundle = bundleCourses
      .filter((bc) => bc.bundle_id === enrollment.bundle_id)
      .map((bc) => bc.course_id);

    if (courseIdsInBundle.length > 0) {
      await supabase
        .from("course_enrollments")
        .delete()
        .eq("user_id", enrollment.user_id)
        .in("course_id", courseIdsInBundle);
    }

    setBundleEnrollments((prev) =>
      prev.map((item) =>
        item.id === enrollment.id ? (data as LearnLabBundleEnrollment) : item
      )
    );
    setStatusMessage(
      "Member removed for violating the LearnLab agreement and bundle access revoked."
    );
  }

  async function handleRestoreMember(enrollment: LearnLabBundleEnrollment) {
    setStatusMessage(null);
    setErrorMessage(null);
    const supabase = createClient();

    const { data, error } = await supabase
      .from("learnlab_bundle_enrollments")
      .update({
        status: "active",
        removal_reason: "",
        removed_by: null,
        removed_at: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", enrollment.id)
      .select("*, profiles!learnlab_bundle_enrollments_user_id_fkey(full_name, avatar_url, role)")
      .single();

    if (error || !data) {
      setErrorMessage(error?.message ?? "Could not restore member.");
      return;
    }

    const courseIdsInBundle = bundleCourses
      .filter((bc) => bc.bundle_id === enrollment.bundle_id)
      .map((bc) => bc.course_id);

    if (courseIdsInBundle.length > 0) {
      await supabase.from("course_enrollments").upsert(
        courseIdsInBundle.map((courseId) => ({
          course_id: courseId,
          user_id: enrollment.user_id,
          status: "active" as const,
          granted_by: currentProfile.id,
        })),
        { onConflict: "course_id,user_id" }
      );
    }

    setBundleEnrollments((prev) =>
      prev.map((item) =>
        item.id === enrollment.id ? (data as LearnLabBundleEnrollment) : item
      )
    );
    setStatusMessage("Member access restored.");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-brand-blue/10 px-3 py-1 font-mono text-xs font-semibold text-brand-blue">
            <Sparkles className="h-3.5 w-3.5" />
            LearnLab Bundles &amp; Moderation
          </div>
          <h1 className="mt-2 font-heading text-2xl font-extrabold text-brand-navy sm:text-3xl">
            LearnLab Bundles &amp; Members
          </h1>
          <p className="mt-1 text-sm text-brand-charcoal/70">
            Configure multi-course LearnLab bundles. Anyone with an account can
            register and enroll by paying; you can remove anyone who violates
            the LearnLab agreement.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCreateBundle}
          disabled={creatingBundle}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-brand-navy px-4 py-2.5 text-sm font-semibold text-brand-white transition hover:bg-brand-blue disabled:opacity-60"
        >
          <Plus className="h-4 w-4" />
          {creatingBundle ? "Creating..." : "New Bundle"}
        </button>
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

      {/* Bundle Selector */}
      <div className="rounded-2xl border border-border-subtle bg-brand-white p-4 sm:p-6">
        <label
          htmlFor="learnlab-bundle-select"
          className="flex items-center gap-1.5 text-sm font-semibold text-brand-navy"
        >
          <Package className="h-4 w-4 text-brand-blue" />
          Select LearnLab Bundle
        </label>
        <select
          id="learnlab-bundle-select"
          value={selectedBundleId}
          onChange={(e) => handleSelectBundle(e.target.value)}
          className="mt-2 w-full min-h-[44px] rounded-xl border border-border-subtle bg-brand-white px-3.5 py-2.5 text-sm text-brand-charcoal outline-none focus:border-brand-navy"
        >
          {bundles.length === 0 && (
            <option value="">No bundles yet — click New Bundle</option>
          )}
          {bundles.map((b) => (
            <option key={b.id} value={b.id}>
              {b.title} ({b.price_label || "LearnLab"}) &mdash;{" "}
              {b.is_active ? "Active" : "Hidden"}
            </option>
          ))}
        </select>
      </div>

      {selectedBundle && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Bundle Settings & Included Courses */}
          <form
            onSubmit={handleSaveBundle}
            className="space-y-4 rounded-2xl border border-border-subtle bg-brand-white p-4 sm:p-6 lg:col-span-5"
          >
            <h2 className="font-heading text-lg font-bold text-brand-navy">
              Bundle Configuration
            </h2>

            <div>
              <label className="block text-xs font-semibold text-brand-charcoal/80">
                Bundle Title
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1.5 w-full min-h-[44px] rounded-xl border border-border-subtle px-3.5 py-2 text-sm outline-none focus:border-brand-navy"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-brand-charcoal/80">
                Description
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-border-subtle px-3.5 py-2 text-sm outline-none focus:border-brand-navy"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-brand-charcoal/80">
                  Bundle Price Label
                </label>
                <input
                  type="text"
                  value={priceLabel}
                  onChange={(e) => setPriceLabel(e.target.value)}
                  placeholder="₦3,000"
                  className="mt-1.5 w-full min-h-[44px] rounded-xl border border-border-subtle px-3.5 py-2 text-sm outline-none focus:border-brand-navy"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-brand-charcoal/80">
                  Bundle Status
                </label>
                <select
                  value={isActive ? "active" : "hidden"}
                  onChange={(e) => setIsActive(e.target.value === "active")}
                  className="mt-1.5 w-full min-h-[44px] rounded-xl border border-border-subtle bg-brand-white px-3 text-sm outline-none focus:border-brand-navy"
                >
                  <option value="active">Active (Open for Payment)</option>
                  <option value="hidden">Hidden</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-brand-charcoal/80">
                WhatsApp Cohort Link (Optional)
              </label>
              <input
                type="url"
                value={whatsappUrl}
                onChange={(e) => setWhatsappUrl(e.target.value)}
                placeholder="https://wa.me/2347012310010"
                className="mt-1.5 w-full min-h-[44px] rounded-xl border border-border-subtle px-3.5 py-2 text-sm outline-none focus:border-brand-navy"
              />
            </div>

            <div>
              <p className="text-xs font-semibold text-brand-charcoal/80">
                Courses Included in Bundle ({selectedCourseIds.length})
              </p>
              <div className="mt-2 max-h-60 space-y-1.5 overflow-y-auto rounded-xl border border-border-subtle bg-surface-subtle/50 p-3">
                {courses.map((course) => (
                  <label
                    key={course.id}
                    className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-xs hover:bg-brand-white"
                  >
                    <input
                      type="checkbox"
                      checked={selectedCourseIds.includes(course.id)}
                      onChange={() => toggleCourseInBundle(course.id)}
                      className="h-4 w-4 rounded accent-brand-blue"
                    />
                    <span className="font-mono font-semibold text-brand-navy">
                      {course.course_code || "COURSE"}
                    </span>
                    <span className="truncate text-brand-charcoal/80">
                      {course.title}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={savingBundle}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-brand-blue px-4 py-2.5 text-sm font-semibold text-brand-white transition hover:bg-brand-blue-hover disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {savingBundle ? "Saving Bundle..." : "Save Bundle Settings"}
            </button>
          </form>

          {/* Bundle Members & Agreement Violation Removal */}
          <div className="space-y-4 rounded-2xl border border-border-subtle bg-brand-white p-4 sm:p-6 lg:col-span-7">
            <div>
              <h2 className="font-heading text-lg font-bold text-brand-navy">
                Enrolled Bundle Members ({currentBundleMembers.length})
              </h2>
              <p className="mt-0.5 text-xs text-brand-charcoal/65">
                Students enroll automatically upon payment. Remove any member
                who violates the LearnLab agreement.
              </p>
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-charcoal/45" />
              <input
                type="search"
                value={memberQuery}
                onChange={(e) => setMemberQuery(e.target.value)}
                placeholder="Search members by name or status..."
                className="w-full min-h-[44px] rounded-xl border border-border-subtle bg-brand-white pl-9 pr-3 text-sm outline-none focus:border-brand-navy"
              />
            </div>

            {currentBundleMembers.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border-subtle p-6 text-center text-sm text-brand-charcoal/65">
                No members enrolled in this bundle yet.
              </p>
            ) : (
              <ul className="divide-y divide-border-subtle rounded-xl border border-border-subtle">
                {currentBundleMembers.map((enrollment) => {
                  const isRemoved = enrollment.status === "removed";
                  return (
                    <li
                      key={enrollment.id}
                      className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-sm font-semibold text-brand-navy">
                            {enrollment.profiles?.full_name || "Student"}
                          </p>
                          <span
                            className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold ${
                              isRemoved
                                ? "bg-red-50 text-red-700"
                                : "bg-emerald-50 text-emerald-700"
                            }`}
                          >
                            {isRemoved ? "Removed" : "Active"}
                          </span>
                        </div>
                        {isRemoved && enrollment.removal_reason && (
                          <p className="mt-1 text-xs text-red-700">
                            Reason: {enrollment.removal_reason}
                          </p>
                        )}
                      </div>

                      {isRemoved ? (
                        <button
                          type="button"
                          onClick={() => handleRestoreMember(enrollment)}
                          className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-border-subtle bg-surface-subtle px-3 py-1.5 text-xs font-semibold text-brand-navy transition hover:bg-brand-white"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Restore Access
                        </button>
                      ) : (
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                          <input
                            type="text"
                            value={removalReasons[enrollment.id] ?? ""}
                            onChange={(e) =>
                              setRemovalReasons((prev) => ({
                                ...prev,
                                [enrollment.id]: e.target.value,
                              }))
                            }
                            placeholder="Violation reason (optional)"
                            className="min-h-[40px] rounded-lg border border-border-subtle px-3 text-xs outline-none focus:border-brand-navy"
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveForViolation(enrollment)}
                            className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-100"
                          >
                            <UserX className="h-3.5 w-3.5" />
                            Remove
                          </button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
