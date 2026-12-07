"use client";

import Image from "next/image";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";

function NavigationLoaderInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [navigating, setNavigating] = useState(false);
  const timeoutRef = useRef<number | null>(null);
  const popTimerRef = useRef<number | null>(null);

  const search = searchParams.toString();
  const routeKey = search ? `${pathname}?${search}` : pathname;
  const routeKeyRef = useRef(routeKey);

  // Clear immediately when the new route commits so the loader lasts
  // exactly as long as the page transition takes.
  useLayoutEffect(() => {
    routeKeyRef.current = routeKey;
    setNavigating(false);
    if (popTimerRef.current !== null) {
      window.clearTimeout(popTimerRef.current);
      popTimerRef.current = null;
    }
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, [routeKey]);

  useEffect(() => {
    function startNavigating() {
      setNavigating(true);
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
      }
      timeoutRef.current = window.setTimeout(() => {
        setNavigating(false);
        timeoutRef.current = null;
      }, 10000);
    }

    function handleDocumentClick(e: MouseEvent) {
      if (
        e.defaultPrevented ||
        e.button !== 0 ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey
      ) {
        return;
      }

      const target = e.target as Element | null;
      const anchor = target?.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;

      const rawHref = anchor.getAttribute("href") ?? "";
      if (
        anchor.target === "_blank" ||
        anchor.hasAttribute("download") ||
        rawHref.startsWith("mailto:") ||
        rawHref.startsWith("tel:")
      ) {
        return;
      }

      let nextUrl: URL;
      try {
        nextUrl = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }

      if (nextUrl.origin !== window.location.origin) return;

      const nextRouteKey = nextUrl.search
        ? `${nextUrl.pathname}${nextUrl.search}`
        : nextUrl.pathname;

      // Same-page hash navigation does not trigger a route load
      if (nextRouteKey === routeKeyRef.current) {
        return;
      }

      startNavigating();
    }

    function handlePopState() {
      const targetRouteKey = window.location.search
        ? `${window.location.pathname}${window.location.search}`
        : window.location.pathname;

      // Ignore hash-only history changes
      if (targetRouteKey === routeKeyRef.current) {
        return;
      }

      // Brief grace window so instant router-cache back/forward transitions
      // do not flash, while real fetches show the loader until complete.
      if (popTimerRef.current !== null) {
        window.clearTimeout(popTimerRef.current);
      }
      popTimerRef.current = window.setTimeout(() => {
        popTimerRef.current = null;
        startNavigating();
      }, 60);
    }

    function handleCustomStart() {
      startNavigating();
    }

    document.addEventListener("click", handleDocumentClick, true);
    window.addEventListener("popstate", handlePopState);
    window.addEventListener("lwm:navigate-start", handleCustomStart);

    return () => {
      document.removeEventListener("click", handleDocumentClick, true);
      window.removeEventListener("popstate", handlePopState);
      window.removeEventListener("lwm:navigate-start", handleCustomStart);
      if (popTimerRef.current !== null) {
        window.clearTimeout(popTimerRef.current);
      }
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  if (!navigating) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading page"
      className="fixed inset-0 z-50 flex items-center justify-center bg-brand-white/85 px-4 backdrop-blur-sm"
    >
      {/* Top Progress Bar */}
      <div className="fixed inset-x-0 top-0 h-1 overflow-hidden bg-brand-navy/10">
        <div className="nav-progress-bar h-full w-1/2 bg-brand-blue" />
      </div>

      {/* Centered Animated Logo Indicator */}
      <div className="flex flex-col items-center gap-4 rounded-2xl border border-border-subtle bg-brand-white px-8 py-7 shadow-lg">
        <div className="relative flex h-24 w-24 items-center justify-center">
          <div
            aria-hidden="true"
            className="absolute inset-0 animate-spin rounded-full border-[3px] border-brand-navy/15 border-t-brand-blue"
          />
          <div className="nav-logo-pulse flex h-16 w-16 items-center justify-center rounded-full bg-brand-white p-2">
            <Image
              src="/brand/logo.png"
              alt="Learn With Marchinery"
              width={140}
              height={44}
              className="h-auto w-full object-contain"
              priority
            />
          </div>
        </div>
        <p className="font-mono text-xs font-semibold tracking-wide text-brand-navy/75">
          Loading...
        </p>
      </div>
    </div>
  );
}

export function NavigationLoader() {
  return (
    <Suspense fallback={null}>
      <NavigationLoaderInner />
    </Suspense>
  );
}
