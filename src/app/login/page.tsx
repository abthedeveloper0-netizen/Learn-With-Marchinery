"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";

function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/courses";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const result = (await res.json()) as { ok: boolean; error?: string };

      if (!res.ok || !result.ok) {
        setError(result.error ?? "Sign in failed.");
        setLoading(false);
        return;
      }

      window.dispatchEvent(new Event("lwm:navigate-start"));
      window.location.assign(nextPath);
    } catch {
      setError("Unable to reach authentication service. Check your .env.local keys.");
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md rounded-2xl border border-border-subtle bg-brand-white p-6 shadow-sm sm:p-8">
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
            Sign in to your account
          </h1>
          <p className="mt-0.5 font-sans text-xs text-brand-charcoal/65">
            The secret to getting ahead is getting started.
          </p>
        </div>
      </div>

      <div className="mt-6">
        <GoogleSignInButton
          nextPath={nextPath}
          label="Continue with Google"
          onError={setError}
        />
      </div>

      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-border-subtle" />
        <span className="text-xs font-medium uppercase tracking-wider text-brand-charcoal/50">
          or
        </span>
        <div className="h-px flex-1 bg-border-subtle" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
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
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            className="mt-1.5 w-full min-h-[44px] rounded-lg border border-border-subtle bg-brand-white px-3.5 py-2.5 text-sm text-brand-charcoal outline-none transition focus:border-brand-navy focus:ring-2 focus:ring-brand-navy/15"
          />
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
          {loading ? "Signing in..." : "Sign in"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-brand-charcoal/70">
        New to Learn With Marchinery?{" "}
        <Link
          href={`/signup${nextPath !== "/courses" ? `?next=${encodeURIComponent(nextPath)}` : ""}`}
          className="font-semibold text-brand-navy hover:underline"
        >
          Create a student account
        </Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-surface-subtle px-4 py-12">
      <Suspense fallback={<div className="text-sm text-brand-charcoal/60">Loading...</div>}>
        <LoginForm />
      </Suspense>
    </main>
  );
}
