"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { MailCheck, RefreshCw } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { GENDER_OPTIONS, LEVEL_OPTIONS } from "@/lib/student-options";

const inputClass =
  "mt-1.5 w-full min-h-[44px] rounded-lg border border-border-subtle bg-brand-white px-3.5 py-2.5 text-sm text-brand-charcoal outline-none transition focus:border-brand-navy focus:ring-2 focus:ring-brand-navy/15";

function SignupForm() {
  const [fullName, setFullName] = useState("");
  const [gender, setGender] = useState("");
  const [institution, setInstitution] = useState("");
  const [department, setDepartment] = useState("");
  const [level, setLevel] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [awaitingConfirmation, setAwaitingConfirmation] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/courses";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setResendMessage(null);
    setLoading(true);

    try {
      const supabase = createClient();
      const profileMeta = {
        full_name: fullName.trim(),
        gender: gender.trim(),
        institution: institution.trim(),
        department: department.trim(),
        level: level.trim(),
        whatsapp_number: whatsappNumber.trim(),
        phone_number: phoneNumber.trim(),
      };

      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
          data: profileMeta,
        },
      });

      if (signUpError) {
        setError(signUpError.message);
        setLoading(false);
        return;
      }

      if (data.session && data.user) {
        await supabase
          .from("profiles")
          .update(profileMeta)
          .eq("id", data.user.id);
        window.dispatchEvent(new Event("lwm:navigate-start"));
        window.location.assign(nextPath);
      } else {
        setAwaitingConfirmation(true);
        setLoading(false);
      }
    } catch {
      setError("Unable to reach authentication service. Check your .env.local keys.");
      setLoading(false);
    }
  }

  async function handleResendConfirmation() {
    setResending(true);
    setResendMessage(null);
    setError(null);
    try {
      const supabase = createClient();
      const { error: resendError } = await supabase.auth.resend({
        type: "signup",
        email: email.trim(),
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
        },
      });
      if (resendError) {
        setError(resendError.message);
      } else {
        setResendMessage("Confirmation email sent again. Please check your inbox or spam folder.");
      }
    } catch {
      setError("Unable to resend confirmation email right now.");
    } finally {
      setResending(false);
    }
  }

  return (
    <div className="w-full max-w-xl rounded-2xl border border-border-subtle bg-brand-white p-6 shadow-sm sm:p-8">
      <div className="flex flex-col items-start gap-3">
        <Image
          src="/brand/logo.png"
          alt="Learn With Marchinery"
          width={286}
          height={90}
          className="h-9 w-auto object-contain"
        />
        <div>
          <h1 className="font-heading text-xl font-bold text-brand-navy">
            Create your student account
          </h1>
          <p className="mt-0.5 text-xs text-brand-charcoal/65">
            The secret to getting ahead is getting started. Fields marked with{" "}
            <span className="text-red-600">*</span> are required.
          </p>
        </div>
      </div>

      {awaitingConfirmation ? (
        <div className="mt-6 rounded-xl border border-brand-navy/15 bg-surface-subtle/60 p-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-blue/10 text-brand-blue">
            <MailCheck className="h-6 w-6" />
          </div>
          <h2 className="mt-4 font-heading text-lg font-bold text-brand-navy">
            Confirm your email to complete signup
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-brand-charcoal/75">
            We sent a confirmation link to{" "}
            <strong className="font-semibold text-brand-navy">{email}</strong>.
            Your student account will be activated as soon as you confirm your
            email address.
          </p>

          {error && (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}
          {resendMessage && (
            <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800">
              {resendMessage}
            </div>
          )}

          <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={handleResendConfirmation}
              disabled={resending}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-brand-blue px-4 py-2 text-sm font-semibold text-brand-white transition hover:bg-brand-blue-hover disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${resending ? "animate-spin" : ""}`} />
              {resending ? "Resending..." : "Resend confirmation email"}
            </button>
            <button
              type="button"
              onClick={() => {
                setAwaitingConfirmation(false);
                setError(null);
                setResendMessage(null);
              }}
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-border-subtle bg-brand-white px-4 py-2 text-sm font-semibold text-brand-navy transition hover:bg-surface-subtle"
            >
              Use a different email
            </button>
          </div>
        </div>
      ) : (
      <>
      <div className="mt-6">
        <GoogleSignInButton
          nextPath={nextPath}
          label="Sign up with Google"
          onError={setError}
        />
      </div>

      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-border-subtle" />
        <span className="text-xs font-medium uppercase tracking-wider text-brand-charcoal/50">
          or with email
        </span>
        <div className="h-px flex-1 bg-border-subtle" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="fullName"
            className="block text-sm font-medium text-brand-charcoal"
          >
            Full Name <span className="text-red-600">*</span>
          </label>
          <input
            id="fullName"
            type="text"
            required
            autoComplete="name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="e.g., Ademokun Kehinde Abdulquadri"
            className={inputClass}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="gender"
              className="block text-sm font-medium text-brand-charcoal"
            >
              Gender <span className="text-red-600">*</span>
            </label>
            <select
              id="gender"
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
              htmlFor="institution"
              className="block text-sm font-medium text-brand-charcoal"
            >
              Institution <span className="text-red-600">*</span>
            </label>
            <input
              id="institution"
              type="text"
              required
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
              placeholder="e.g., Federal University of Technology, Akure"
              className={inputClass}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="department"
              className="block text-sm font-medium text-brand-charcoal"
            >
              Department <span className="text-red-600">*</span>
            </label>
            <input
              id="department"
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
              htmlFor="level"
              className="block text-sm font-medium text-brand-charcoal"
            >
              Level <span className="text-red-600">*</span>
            </label>
            <select
              id="level"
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

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="whatsappNumber"
              className="block text-sm font-medium text-brand-charcoal"
            >
              WhatsApp Number <span className="text-red-600">*</span>
            </label>
            <input
              id="whatsappNumber"
              type="tel"
              required
              autoComplete="tel"
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value)}
              placeholder="e.g., 08012345678"
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor="phoneNumber"
              className="block text-sm font-medium text-brand-charcoal"
            >
              Phone Number <span className="text-brand-charcoal/50">(Optional)</span>
            </label>
            <input
              id="phoneNumber"
              type="tel"
              autoComplete="tel"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder="e.g., 08012345678"
              className={inputClass}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="email"
              className="block text-sm font-medium text-brand-charcoal"
            >
              Email Address <span className="text-red-600">*</span>
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g., yourname@gmail.com"
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-sm font-medium text-brand-charcoal"
            >
              Password <span className="text-red-600">*</span>
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className={inputClass}
            />
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-brand-navy/30 bg-brand-navy/5 px-3.5 py-2.5 text-sm text-brand-navy">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full min-h-[44px] rounded-lg bg-brand-blue px-4 py-2.5 text-sm font-semibold text-brand-white transition hover:bg-brand-blue-hover disabled:opacity-60"
        >
          {loading ? "Sending confirmation email..." : "Verify Email & Continue"}
        </button>
      </form>
      </>
      )}

      <p className="mt-6 text-center text-sm text-brand-charcoal/70">
        Already have an account?{" "}
        <Link
          href={`/login${nextPath !== "/courses" ? `?next=${encodeURIComponent(nextPath)}` : ""}`}
          className="font-semibold text-brand-navy hover:underline"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}

export default function SignupPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-surface-subtle px-4 py-10">
      <Suspense fallback={<div className="text-sm text-brand-charcoal/60">Loading...</div>}>
        <SignupForm />
      </Suspense>
    </main>
  );
}
