"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X, LogOut, LayoutDashboard, BookOpen } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/types/database";

interface NavbarProps {
  profile: Profile | null;
  dark?: boolean;
}

export function Navbar({ profile, dark = false }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const supabase = createClient();

    if (!profile) {
      supabase.auth.getSession().then(({ data }) => {
        if (data.session) {
          router.refresh();
        }
      });
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (
        event === "SIGNED_IN" ||
        event === "SIGNED_OUT" ||
        event === "TOKEN_REFRESHED"
      ) {
        router.refresh();
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [profile, router]);

  const isInstructor =
    profile?.role === "instructor" ||
    profile?.role === "owner" ||
    profile?.role === "developer";
  const isOwner =
    profile?.role === "owner" || profile?.role === "developer";
  const studioLabel =
    profile?.role === "developer"
      ? "Developer Studio"
      : isOwner
        ? "Owner Studio"
        : "Instructor Studio";

  async function handleSignOut() {
    setSigningOut(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    setMobileOpen(false);
    router.refresh();
    router.push("/");
  }

  const navBg = dark
    ? "bg-brand-charcoal border-white/10 text-brand-white"
    : "bg-brand-white border-border-subtle text-brand-charcoal";

  const linkClass = (active: boolean) =>
    `inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
      active
        ? dark
          ? "bg-white/10 text-brand-white"
          : "bg-brand-navy/5 text-brand-navy font-semibold"
        : dark
          ? "text-white/75 hover:bg-white/5 hover:text-brand-white"
          : "text-brand-charcoal/80 hover:bg-surface-subtle hover:text-brand-navy"
    }`;

  return (
    <header className={`sticky top-0 z-40 border-b ${navBg}`}>
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2.5 sm:gap-4 sm:px-6 sm:py-3">
        <Link
          href="/"
          className="flex min-w-0 items-center gap-2.5 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue sm:gap-3"
        >
          <span
            className={`inline-flex shrink-0 items-center justify-center rounded-lg bg-brand-white p-1 ${
              dark ? "shadow-sm" : "border border-border-subtle"
            }`}
          >
            <Image
              src="/brand/logo.png"
              alt="Learn With Marchinery"
              width={120}
              height={120}
              className="h-9 w-auto object-contain sm:h-11"
              priority
            />
          </span>
          <span className="flex min-w-0 flex-col">
            <span
              className={`truncate font-heading text-sm font-bold leading-tight tracking-tight sm:text-lg ${
                dark ? "text-brand-white" : "text-brand-navy"
              }`}
            >
              Learn With Marchinery
            </span>
            <span
              className={`hidden font-sans text-[11px] font-medium leading-tight sm:block ${
                dark ? "text-white/70" : "text-brand-charcoal/65"
              }`}
            >
              The secret to getting ahead is getting started.
            </span>
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-2 md:flex">
          <Link
            href="/courses"
            className={linkClass(pathname.startsWith("/courses"))}
          >
            <BookOpen className="h-4 w-4" />
            Courses
          </Link>
          {isInstructor && (
            <Link
              href="/studio"
              className={linkClass(pathname.startsWith("/studio"))}
            >
              <LayoutDashboard className="h-4 w-4" />
              {studioLabel}
            </Link>
          )}
          {profile ? (
            <div className="ml-2 flex items-center gap-2 border-l border-current/15 pl-3">
              <span
                className={`text-xs font-medium ${
                  dark ? "text-white/70" : "text-brand-charcoal/70"
                }`}
              >
                {profile.full_name || "Student"}
              </span>
              {isInstructor && (
                <span className="rounded-md bg-brand-blue/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-brand-blue">
                  {profile.role}
                </span>
              )}
              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  dark
                    ? "bg-white/10 text-brand-white hover:bg-white/15"
                    : "border border-border-subtle text-brand-charcoal hover:bg-surface-subtle"
                }`}
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            </div>
          ) : (
            <div className="ml-2 flex items-center gap-2">
              <Link
                href="/login"
                className={linkClass(pathname === "/login")}
              >
                Sign in
              </Link>
              <Link
                href="/signup"
                className="inline-flex min-h-[40px] items-center rounded-lg bg-brand-blue px-4 py-2 text-sm font-semibold text-brand-white transition hover:bg-brand-blue-hover"
              >
                Get started
              </Link>
            </div>
          )}
        </nav>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          className="inline-flex h-11 w-11 items-center justify-center rounded-lg md:hidden hover:bg-current/10"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className={`border-t px-4 py-4 md:hidden ${
            dark
              ? "border-white/10 bg-brand-charcoal"
              : "border-border-subtle bg-brand-white"
          }`}
        >
          <div className="flex flex-col gap-2">
            <Link
              href="/courses"
              onClick={() => setMobileOpen(false)}
              className={linkClass(pathname.startsWith("/courses"))}
            >
              <BookOpen className="h-4 w-4" />
              Courses
            </Link>
            {isInstructor && (
              <Link
                href="/studio"
                onClick={() => setMobileOpen(false)}
                className={linkClass(pathname.startsWith("/studio"))}
              >
                <LayoutDashboard className="h-4 w-4" />
                {studioLabel}
              </Link>
            )}
            {profile ? (
              <>
                <div className="mt-2 flex items-center justify-between border-t border-current/10 pt-3">
                  <div>
                    <p className="text-sm font-semibold">
                      {profile.full_name || "Student"}
                    </p>
                    <p className="font-mono text-xs opacity-70">
                      {profile.role}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    disabled={signingOut}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-brand-blue px-4 py-2 text-sm font-semibold text-brand-white"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign out
                  </button>
                </div>
              </>
            ) : (
              <div className="mt-2 grid grid-cols-2 gap-2 border-t border-current/10 pt-3">
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-current/20 text-sm font-semibold"
                >
                  Sign in
                </Link>
                <Link
                  href="/signup"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-brand-blue text-sm font-semibold text-brand-white"
                >
                  Get started
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
