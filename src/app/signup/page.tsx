"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { createClient } from "@/lib/supabase/client";

function SignupForm() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/courses";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);

    try {
      const supabase = createClient();
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
          data: {
            full_name: fullName.trim(),
          },
        },
      });

      if (signUpError) {
        setError(signUpError.message);
        setLoading(false);
        return;
      }

      if (data.session) {
        router.refresh();
        window.location.assign(nextPath);
      } else {
        setNotice(
          "Account created. Check your email inbox to confirm your address, then sign in."
        );
        setLoading(false);
      }
    } catch {
      setError("Unable to reach authentication service. Check your .env.local keys.");
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md rounded-2xl border border-border-subtle bg-brand-white p-6 shadow-sm sm:p-8">
      <div className="flex items-center gap-3.5">
        <span className="inline-flex items-center justify-center rounded-xl border border-border-subtle bg-brand-white p-1">
          <Image
            src="/brand/logo.png"
            alt="Learn With Marchinery"
            width={120}
            height={120}
            className="h-14 w-auto object-contain"
          />
        </span>
        <div>
          <h1 className="font-heading text-xl font-bold text-brand-navy">
            Create your account
          </h1>
          <p className="text-xs text-brand-charcoal/65">
            The secret to getting ahead is getting started.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label
            htmlFor="fullName"
            className="block text-sm font-medium text-brand-charcoal"
          >
            Full name
          </label>
          <input
            id="fullName"
            type="text"
            required
            autoComplete="name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Ada Lovelace"
            className="mt-1.5 w-full min-h-[44px] rounded-lg border border-border-subtle bg-brand-white px-3.5 py-2.5 text-sm text-brand-charcoal outline-none transition focus:border-brand-navy focus:ring-2 focus:ring-brand-navy/15"
          />
        </div>

        <div>
          <label
            htmlFor="email"
            className="block text-sm font-medium text-brand-charcoal"
          >
            Email address
          </label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="mt-1.5 w-full min-h-[44px] rounded-lg border border-border-subtle bg-brand-white px-3.5 py-2.5 text-sm text-brand-charcoal outline-none transition focus:border-brand-navy focus:ring-2 focus:ring-brand-navy/15"
          />
        </div>

        <div>
          <label
            htmlFor="password"
            className="block text-sm font-medium text-brand-charcoal"
          >
            Password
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
            className="mt-1.5 w-full min-h-[44px] rounded-lg border border-border-subtle bg-brand-white px-3.5 py-2.5 text-sm text-brand-charcoal outline-none transition focus:border-brand-navy focus:ring-2 focus:ring-brand-navy/15"
          />
        </div>

        {error && (
          <div className="rounded-lg border border-brand-navy/30 bg-brand-navy/5 px-3.5 py-2.5 text-sm text-brand-navy">
            {error}
          </div>
        )}

        {notice && (
          <div className="rounded-lg border border-brand-navy/25 bg-brand-navy/5 px-3.5 py-2.5 text-sm text-brand-navy">
            {notice}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full min-h-[44px] rounded-lg bg-brand-blue px-4 py-2.5 text-sm font-semibold text-brand-white transition hover:bg-brand-blue-hover disabled:opacity-60"
        >
          {loading ? "Creating account..." : "Create account"}
        </button>
      </form>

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
    <main className="flex min-h-screen flex-col items-center justify-center bg-surface-subtle px-4 py-12">
      <Suspense fallback={<div className="text-sm text-brand-charcoal/60">Loading...</div>}>
        <SignupForm />
      </Suspense>
      <Link
        href="/courses"
        className="mt-6 text-sm font-medium text-brand-navy/80 hover:text-brand-navy"
      >
        Back to course catalog
      </Link>
    </main>
  );
}
