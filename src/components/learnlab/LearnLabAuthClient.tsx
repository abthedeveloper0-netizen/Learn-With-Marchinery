"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Package,
  Sparkles,
  Upload,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  GENDER_OPTIONS,
  LEARNLAB_PAYMENT_DETAILS,
  LEVEL_OPTIONS,
  REFERRAL_OPTIONS,
} from "@/lib/student-options";
import type {
  Course,
  LearnLabBundle,
  LearnLabBundleCourse,
  Profile,
} from "@/types/database";

interface LearnLabAuthClientProps {
  profile: Profile;
  userEmail: string;
  courses: Course[];
  bundles: LearnLabBundle[];
  bundleCourses: LearnLabBundleCourse[];
  initialBundleId?: string;
  initialCourseCode?: string;
  nextPath?: string;
}

const inputClass =
  "mt-1.5 w-full min-h-[42px] rounded-lg border border-border-subtle bg-brand-white px-3.5 py-2 text-sm text-brand-charcoal outline-none transition focus:border-brand-navy focus:ring-2 focus:ring-brand-navy/15";

const MAX_RECEIPT_BYTES = 10 * 1024 * 1024;

export function LearnLabAuthClient({
  profile,
  userEmail,
  courses,
  bundles,
  bundleCourses,
  initialBundleId = "",
  initialCourseCode = "",
  nextPath = "/learnlab",
}: LearnLabAuthClientProps) {
  const defaultBundleId = useMemo(() => {
    if (initialBundleId && bundles.some((b) => b.id === initialBundleId)) {
      return initialBundleId;
    }
    if (initialCourseCode) {
      const targetCourse = courses.find(
        (c) =>
          c.course_code?.toLowerCase() === initialCourseCode.toLowerCase()
      );
      if (targetCourse) {
        const matchLink = bundleCourses.find(
          (bc) => bc.course_id === targetCourse.id
        );
        if (matchLink && bundles.some((b) => b.id === matchLink.bundle_id)) {
          return matchLink.bundle_id;
        }
      }
    }
    return bundles[0]?.id ?? "";
  }, [initialBundleId, initialCourseCode, bundles, courses, bundleCourses]);

  const [selectedBundleId, setSelectedBundleId] =
    useState<string>(defaultBundleId);

  const selectedBundle = useMemo(
    () => bundles.find((b) => b.id === selectedBundleId) ?? null,
    [bundles, selectedBundleId]
  );

  const includedBundleCourses = useMemo(() => {
    if (!selectedBundle) return [];
    const courseIds = new Set(
      bundleCourses
        .filter((bc) => bc.bundle_id === selectedBundle.id)
        .map((bc) => bc.course_id)
    );
    return courses.filter((c) => courseIds.has(c.id));
  }, [selectedBundle, bundleCourses, courses]);

  // Registration state (pre-filled from signed-in account profile)
  const [fullName, setFullName] = useState(profile.full_name ?? "");
  const [gender, setGender] = useState(profile.gender ?? "");
  const [institution, setInstitution] = useState(profile.institution ?? "");
  const [department, setDepartment] = useState(profile.department ?? "");
  const [level, setLevel] = useState(profile.level ?? "");
  const [whatsappNumber, setWhatsappNumber] = useState(
    profile.whatsapp_number ?? ""
  );
  const [email, setEmail] = useState(userEmail ?? "");
  const [phoneNumber, setPhoneNumber] = useState(profile.phone_number ?? "");

  const [lessonMode, setLessonMode] = useState<"Physical" | "Online" | "Both">(
    "Physical"
  );
  const [tutorialFormat, setTutorialFormat] = useState<"Physical" | "Online">(
    "Physical"
  );
  const [attendedBefore, setAttendedBefore] = useState<"Yes" | "No">("No");
  const [referralSource, setReferralSource] = useState("");
  const [otherCourses, setOtherCourses] = useState("");
  const [expectation, setExpectation] = useState("");
  const [paymentStatus, setPaymentStatus] = useState<"Paid" | "Yet to Pay">(
    "Paid"
  );
  const [paymentReference, setPaymentReference] = useState("");
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [additionalInfo, setAdditionalInfo] = useState("");
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [confirmedAccuracy, setConfirmedAccuracy] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedNotice, setSubmittedNotice] = useState<{
    enrolled: boolean;
    message: string;
  } | null>(null);

  async function handleRegisterSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmittedNotice(null);

    if (!selectedBundleId) {
      setError("Please select a LearnLab bundle.");
      return;
    }
    if (paymentStatus === "Paid" && !receiptFile && !paymentReference.trim()) {
      setError(
        "Please upload your payment receipt or enter a payment reference to unlock your bundle."
      );
      return;
    }
    if (receiptFile && receiptFile.size > MAX_RECEIPT_BYTES) {
      setError("Payment receipt must be 10MB or smaller.");
      return;
    }
    if (!agreedTerms || !confirmedAccuracy) {
      setError(
        "Please accept the LearnLab Terms & Agreement and confirm the accuracy of your information."
      );
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createClient();

      // Upload payment receipt if provided
      let receiptUrl: string | null = null;
      if (receiptFile) {
        const ext = receiptFile.name.split(".").pop() || "bin";
        const filePath = `${profile.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from("payment-receipts")
          .upload(filePath, receiptFile, { upsert: false });

        if (!uploadError) {
          receiptUrl = filePath;
        }
      }

      const selectedCourseCodes = includedBundleCourses.map(
        (c) => c.course_code || c.title
      );

      const res = await fetch("/api/learnlab/enroll", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bundleId: selectedBundleId,
          fullName,
          gender,
          institution,
          department,
          level,
          whatsappNumber,
          email,
          phoneNumber,
          lessonMode,
          tutorialFormat,
          attendedBefore: attendedBefore === "Yes",
          referralSource,
          selectedCourses: selectedCourseCodes,
          otherCourses,
          expectation,
          paymentStatus,
          paymentReceiptUrl: receiptUrl,
          paymentReference,
          additionalInfo,
          agreedTerms,
          confirmedAccuracy,
        }),
      });

      const result = (await res.json()) as {
        ok: boolean;
        enrolled?: boolean;
        bundleTitle?: string;
        courseCount?: number;
        error?: string;
      };

      if (!res.ok || !result.ok) {
        setError(result.error ?? "Unable to complete LearnLab registration.");
        setSubmitting(false);
        return;
      }

      setSubmittedNotice({
        enrolled: Boolean(result.enrolled),
        message: result.enrolled
          ? `You are now enrolled in ${result.bundleTitle ?? "the LearnLab Bundle"}! All ${result.courseCount ?? includedBundleCourses.length} courses in the bundle are unlocked immediately.`
          : "Your LearnLab registration details were saved. Complete payment and submit your receipt/reference to unlock the bundle immediately.",
      });
      setSubmitting(false);
    } catch {
      setError("Unable to submit registration right now. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/learnlab"
          className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-brand-navy hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to LearnLab
        </Link>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border-subtle bg-brand-white shadow-sm">
        {/* Header banner */}
        <div className="border-b border-white/10 bg-brand-navy px-6 py-6 text-center text-brand-white sm:px-8">
          <div className="mx-auto flex items-center justify-center gap-2.5">
            <Image
              src="/brand/logo.png"
              alt="Learn With Marchinery"
              width={286}
              height={90}
              className="h-9 w-auto rounded bg-brand-white/95 px-2 py-1 object-contain"
            />
          </div>
          <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-0.5 font-mono text-[11px] font-semibold text-brand-white">
            <Sparkles className="h-3 w-3 text-brand-blue" />
            LearnLab Bundle Registration
          </div>
          <h1 className="mt-2 font-heading text-2xl font-extrabold text-brand-white">
            Register &amp; Unlock Your LearnLab Bundle
          </h1>
          <p className="mt-1 text-xs text-white/75">
            Open to anyone with an account &mdash; pay and accept the LearnLab
            agreement to unlock all bundle courses immediately.
          </p>
        </div>

        {submittedNotice ? (
          <div className="p-6 text-center sm:p-10">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
            <h2 className="mt-3 font-heading text-xl font-bold text-brand-navy">
              {submittedNotice.enrolled
                ? "LearnLab Bundle Unlocked!"
                : "Registration Saved"}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-brand-charcoal/75">
              {submittedNotice.message}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href={nextPath}
                className="inline-flex min-h-[44px] items-center rounded-lg bg-brand-blue px-5 py-2.5 text-sm font-semibold text-brand-white transition hover:bg-brand-blue-hover"
              >
                Go to LearnLab Workspace
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleRegisterSubmit} className="space-y-5 p-6 sm:p-8">
            {/* Bundle Selection */}
            <div className="rounded-xl border border-brand-navy/15 bg-surface-subtle/60 p-4">
              <label
                htmlFor="reg-bundle"
                className="flex items-center gap-1.5 text-sm font-semibold text-brand-navy"
              >
                <Package className="h-4 w-4 text-brand-blue" />
                Select LearnLab Bundle <span className="text-red-600">*</span>
              </label>

              {bundles.length === 0 ? (
                <p className="mt-2 text-xs text-red-700">
                  No active LearnLab bundles are configured yet.
                </p>
              ) : (
                <>
                  <select
                    id="reg-bundle"
                    required
                    value={selectedBundleId}
                    onChange={(e) => setSelectedBundleId(e.target.value)}
                    className={inputClass}
                  >
                    {bundles.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.title} ({b.price_label || "LearnLab Bundle"})
                      </option>
                    ))}
                  </select>

                  {selectedBundle && (
                    <div className="mt-3">
                      <p className="text-xs font-semibold text-brand-navy">
                        Courses included in this bundle (
                        {includedBundleCourses.length}):
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {includedBundleCourses.map((c) => (
                          <span
                            key={c.id}
                            className="rounded-md border border-border-subtle bg-brand-white px-2.5 py-1 font-mono text-xs font-semibold text-brand-navy"
                          >
                            {c.course_code ? `${c.course_code} — ` : ""}
                            {c.title}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Full Name */}
            <div>
              <label
                htmlFor="reg-fullName"
                className="block text-sm font-medium text-brand-charcoal"
              >
                Full Name <span className="text-red-600">*</span>
              </label>
              <input
                id="reg-fullName"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g., Ademokun Kehinde Abdulquadri"
                className={inputClass}
              />
            </div>

            {/* Gender + Institution */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="reg-gender"
                  className="block text-sm font-medium text-brand-charcoal"
                >
                  Gender <span className="text-red-600">*</span>
                </label>
                <select
                  id="reg-gender"
                  required
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className={inputClass}
                >
                  <option value="">Select Gender</option>
                  {GENDER_OPTIONS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="reg-institution"
                  className="block text-sm font-medium text-brand-charcoal"
                >
                  Institution <span className="text-red-600">*</span>
                </label>
                <input
                  id="reg-institution"
                  type="text"
                  required
                  value={institution}
                  onChange={(e) => setInstitution(e.target.value)}
                  placeholder="e.g., Federal University of Technology, Akure"
                  className={inputClass}
                />
              </div>
            </div>

            {/* Department + Level */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="reg-department"
                  className="block text-sm font-medium text-brand-charcoal"
                >
                  Department <span className="text-red-600">*</span>
                </label>
                <input
                  id="reg-department"
                  type="text"
                  required
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="e.g., Industrial and Production Engineering"
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="reg-level"
                  className="block text-sm font-medium text-brand-charcoal"
                >
                  Level <span className="text-red-600">*</span>
                </label>
                <select
                  id="reg-level"
                  required
                  value={level}
                  onChange={(e) => setLevel(e.target.value)}
                  className={inputClass}
                >
                  <option value="">Select Level</option>
                  {LEVEL_OPTIONS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* WhatsApp + Email */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="reg-whatsapp"
                  className="block text-sm font-medium text-brand-charcoal"
                >
                  WhatsApp Number <span className="text-red-600">*</span>
                </label>
                <input
                  id="reg-whatsapp"
                  type="tel"
                  required
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  placeholder="e.g., 08012345678"
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="reg-email"
                  className="block text-sm font-medium text-brand-charcoal"
                >
                  Gmail / Email Address <span className="text-red-600">*</span>
                </label>
                <input
                  id="reg-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g., yourname@gmail.com"
                  className={inputClass}
                />
              </div>
            </div>

            {/* Phone (Optional) */}
            <div>
              <label
                htmlFor="reg-phone"
                className="block text-sm font-medium text-brand-charcoal"
              >
                Phone Number{" "}
                <span className="text-brand-charcoal/50">(Optional)</span>
              </label>
              <input
                id="reg-phone"
                type="tel"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="e.g., 08012345678"
                className={inputClass}
              />
            </div>

            {/* Mode of Lesson */}
            <div>
              <span className="block text-sm font-medium text-brand-charcoal">
                Mode of Lesson <span className="text-red-600">*</span>
              </span>
              <div className="mt-2 flex flex-wrap gap-5">
                {(["Physical", "Online", "Both"] as const).map((opt) => (
                  <label
                    key={opt}
                    className="inline-flex cursor-pointer items-center gap-2 text-sm text-brand-charcoal"
                  >
                    <input
                      type="radio"
                      name="lessonMode"
                      value={opt}
                      checked={lessonMode === opt}
                      onChange={() => setLessonMode(opt)}
                      className="h-4 w-4 accent-brand-blue"
                    />
                    {opt}
                  </label>
                ))}
              </div>
            </div>

            {/* Preferred Tutorial Format */}
            <div>
              <span className="block text-sm font-medium text-brand-charcoal">
                Preferred Tutorial Format{" "}
                <span className="text-red-600">*</span>
              </span>
              <div className="mt-2 flex flex-wrap gap-5">
                {(["Physical", "Online"] as const).map((opt) => (
                  <label
                    key={opt}
                    className="inline-flex cursor-pointer items-center gap-2 text-sm text-brand-charcoal"
                  >
                    <input
                      type="radio"
                      name="tutorialFormat"
                      value={opt}
                      checked={tutorialFormat === opt}
                      onChange={() => setTutorialFormat(opt)}
                      className="h-4 w-4 accent-brand-blue"
                    />
                    {opt}
                  </label>
                ))}
              </div>
            </div>

            {/* Attended Before */}
            <div>
              <span className="block text-sm font-medium text-brand-charcoal">
                Have you attended a Learn with Marchinery tutorial before?{" "}
                <span className="text-red-600">*</span>
              </span>
              <div className="mt-2 flex flex-wrap gap-5">
                {(["Yes", "No"] as const).map((opt) => (
                  <label
                    key={opt}
                    className="inline-flex cursor-pointer items-center gap-2 text-sm text-brand-charcoal"
                  >
                    <input
                      type="radio"
                      name="attendedBefore"
                      value={opt}
                      checked={attendedBefore === opt}
                      onChange={() => setAttendedBefore(opt)}
                      className="h-4 w-4 accent-brand-blue"
                    />
                    {opt}
                  </label>
                ))}
              </div>
            </div>

            {/* How did you hear about us */}
            <div>
              <label
                htmlFor="reg-referral"
                className="block text-sm font-medium text-brand-charcoal"
              >
                How did you hear about Learn with Marchinery?{" "}
                <span className="text-red-600">*</span>
              </label>
              <select
                id="reg-referral"
                required
                value={referralSource}
                onChange={(e) => setReferralSource(e.target.value)}
                className={inputClass}
              >
                <option value="">Select an option</option>
                {REFERRAL_OPTIONS.map((ref) => (
                  <option key={ref} value={ref}>
                    {ref}
                  </option>
                ))}
              </select>
            </div>

            {/* Other Courses Note */}
            <div>
              <label
                htmlFor="reg-other-courses"
                className="block text-sm font-medium text-brand-charcoal"
              >
                Additional Courses / Notes{" "}
                <span className="text-brand-charcoal/50">(Optional)</span>
              </label>
              <input
                id="reg-other-courses"
                type="text"
                value={otherCourses}
                onChange={(e) => setOtherCourses(e.target.value)}
                placeholder="Any specific course focus within the bundle, e.g., MEE 201, EEE 201"
                className={inputClass}
              />
            </div>

            {/* Expectation */}
            <div>
              <label
                htmlFor="reg-expectation"
                className="block text-sm font-medium text-brand-charcoal"
              >
                What do you expect to gain from this tutorial?{" "}
                <span className="text-red-600">*</span>
              </label>
              <textarea
                id="reg-expectation"
                required
                rows={3}
                value={expectation}
                onChange={(e) => setExpectation(e.target.value)}
                placeholder="e.g., Better understanding of MEE 201, improve my grades..."
                className={`${inputClass} min-h-[84px]`}
              />
            </div>

            {/* Payment Details Box */}
            <div className="rounded-xl border border-brand-navy/20 bg-brand-navy/5 px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-brand-navy">
                Payment Details{" "}
                {selectedBundle?.price_label
                  ? `(${selectedBundle.price_label})`
                  : ""}
              </p>
              <p className="mt-1 font-mono text-sm font-semibold text-brand-blue">
                {LEARNLAB_PAYMENT_DETAILS.accountNumber} &ndash;{" "}
                {LEARNLAB_PAYMENT_DETAILS.accountName} &ndash;{" "}
                {LEARNLAB_PAYMENT_DETAILS.bank}
              </p>
            </div>

            {/* Payment Status */}
            <div>
              <span className="block text-sm font-medium text-brand-charcoal">
                Payment Status <span className="text-red-600">*</span>
              </span>
              <div className="mt-2 flex flex-wrap gap-5">
                {(["Paid", "Yet to Pay"] as const).map((opt) => (
                  <label
                    key={opt}
                    className="inline-flex cursor-pointer items-center gap-2 text-sm text-brand-charcoal"
                  >
                    <input
                      type="radio"
                      name="paymentStatus"
                      value={opt}
                      checked={paymentStatus === opt}
                      onChange={() => setPaymentStatus(opt)}
                      className="h-4 w-4 accent-brand-blue"
                    />
                    {opt}
                  </label>
                ))}
              </div>
              {paymentStatus === "Yet to Pay" && (
                <p className="mt-1.5 text-xs text-amber-700">
                  LearnLab access unlocks automatically as soon as you pay and
                  submit your receipt or payment reference.
                </p>
              )}
            </div>

            {/* Payment Receipt / Reference */}
            <div>
              <label
                htmlFor="reg-receipt"
                className="block text-sm font-medium text-brand-charcoal"
              >
                Payment Reference / Upload Payment Receipt{" "}
                {paymentStatus === "Paid" && (
                  <span className="text-red-600">*</span>
                )}
              </label>
              <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                <label className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-lg border border-border-subtle bg-surface-subtle px-3.5 py-2 text-xs font-semibold text-brand-navy transition hover:bg-brand-white">
                  <Upload className="h-4 w-4 text-brand-blue" />
                  <span>
                    {receiptFile ? receiptFile.name : "Choose Receipt File"}
                  </span>
                  <input
                    id="reg-receipt"
                    type="file"
                    accept="image/jpeg,image/png,image/gif,image/webp,application/pdf,.doc,.docx"
                    onChange={(e) =>
                      setReceiptFile(e.target.files?.[0] ?? null)
                    }
                    className="sr-only"
                  />
                </label>
                <input
                  type="text"
                  value={paymentReference}
                  onChange={(e) => setPaymentReference(e.target.value)}
                  placeholder="Or paste transfer reference / sender name"
                  className="min-h-[42px] flex-1 rounded-lg border border-border-subtle bg-brand-white px-3.5 py-2 text-sm text-brand-charcoal outline-none transition focus:border-brand-navy focus:ring-2 focus:ring-brand-navy/15"
                />
              </div>
              <p className="mt-1 text-xs text-brand-charcoal/55">
                Accepted: JPEG, PNG, GIF, WebP, PDF, DOC (Max: 10MB)
              </p>
            </div>

            {/* Additional Information */}
            <div>
              <label
                htmlFor="reg-additional"
                className="block text-sm font-medium text-brand-charcoal"
              >
                Additional Information{" "}
                <span className="text-brand-charcoal/50">(Optional)</span>
              </label>
              <textarea
                id="reg-additional"
                rows={2}
                value={additionalInfo}
                onChange={(e) => setAdditionalInfo(e.target.value)}
                placeholder="Any special requests..."
                className={`${inputClass} min-h-[72px]`}
              />
            </div>

            {/* Agreements */}
            <div className="space-y-2.5 pt-1">
              <label className="flex cursor-pointer items-start gap-2.5 text-sm text-brand-charcoal">
                <input
                  type="checkbox"
                  checked={agreedTerms}
                  onChange={(e) => setAgreedTerms(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded accent-brand-blue"
                />
                <span>
                  I agree to the LearnLab Agreement and Terms &amp; Conditions
                  (violation of the agreement may result in removal by the
                  owner). <span className="text-red-600">*</span>
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-2.5 text-sm text-brand-charcoal">
                <input
                  type="checkbox"
                  checked={confirmedAccuracy}
                  onChange={(e) => setConfirmedAccuracy(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded accent-brand-blue"
                />
                <span>
                  I confirm that the information provided is accurate and agree
                  to abide by the rules and guidelines of Learn with
                  Marchinery. <span className="text-red-600">*</span>
                </span>
              </label>
            </div>

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || bundles.length === 0}
              className="w-full min-h-[46px] rounded-lg bg-brand-blue px-5 py-3 text-sm font-semibold text-brand-white transition hover:bg-brand-blue-hover disabled:opacity-60"
            >
              {submitting
                ? "Processing Enrollment..."
                : paymentStatus === "Paid"
                  ? "Pay & Unlock LearnLab Bundle"
                  : "Save Registration"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
