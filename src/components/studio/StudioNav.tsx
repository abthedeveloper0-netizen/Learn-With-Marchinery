"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  BookOpen,
  FileText,
  Timer,
  Radio,
  ExternalLink,
  Sparkles,
  Globe,
} from "lucide-react";

interface StudioNavProps {
  isOwner: boolean;
}

export function StudioNav({ isOwner }: StudioNavProps) {
  const pathname = usePathname();

  const items = [
    {
      href: "/studio",
      label: "Overview",
      icon: LayoutDashboard,
      active: pathname === "/studio",
    },
    {
      href: "/studio/courses",
      label: "Courses & Lessons",
      icon: BookOpen,
      active: pathname.startsWith("/studio/courses"),
    },
    {
      href: "/studio/materials",
      label: "Materials",
      icon: FileText,
      active: pathname.startsWith("/studio/materials"),
    },
    {
      href: "/studio/exams",
      label: "Mock Exams",
      icon: Timer,
      active: pathname.startsWith("/studio/exams"),
    },
    {
      href: "/studio/live",
      label: "Live Sessions",
      icon: Radio,
      active: pathname.startsWith("/studio/live"),
    },
    {
      href: "/studio/learnlab",
      label: "LearnLab Cohorts",
      icon: Sparkles,
      active: pathname.startsWith("/studio/learnlab"),
    },
    ...(isOwner
      ? [
          {
            href: "/studio/site",
            label: "Site & Team Editor",
            icon: Globe,
            active: pathname.startsWith("/studio/site"),
          },
          {
            href: "/studio/team",
            label: "Team & Roles",
            icon: Users,
            active: pathname.startsWith("/studio/team"),
          },
        ]
      : []),
  ];

  return (
    <>
      {/* Mobile Horizontal Nav */}
      <nav
        aria-label="Studio navigation"
        className="flex items-center gap-2 overflow-x-auto border-b border-border-subtle bg-brand-white px-4 py-2.5 lg:hidden"
      >
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
                item.active
                  ? "bg-brand-navy text-brand-white"
                  : "border border-border-subtle bg-surface-subtle/60 text-brand-charcoal hover:bg-surface-subtle"
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
        <Link
          href="/courses"
          className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg border border-border-subtle bg-brand-white px-3.5 py-2 text-sm font-medium text-brand-navy hover:bg-surface-subtle"
        >
          <ExternalLink className="h-4 w-4 text-brand-blue" />
          Catalog
        </Link>
      </nav>

      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-border-subtle bg-brand-white lg:block">
        <div className="sticky top-[77px] flex flex-col gap-1 p-4">
          <p className="px-3 pb-2 text-xs font-semibold text-brand-charcoal/55">
            {isOwner ? "Owner workspace" : "Instructor workspace"}
          </p>
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex min-h-[44px] items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                  item.active
                    ? "bg-brand-navy text-brand-white"
                    : "text-brand-charcoal/80 hover:bg-surface-subtle hover:text-brand-navy"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}

          <div className="my-3 border-t border-border-subtle" />

          <Link
            href="/courses"
            className="flex min-h-[44px] items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium text-brand-navy/80 transition hover:bg-surface-subtle hover:text-brand-navy"
          >
            <span className="flex items-center gap-2.5">
              <BookOpen className="h-4 w-4 text-brand-blue" />
              View public catalog
            </span>
            <ExternalLink className="h-3.5 w-3.5 opacity-60" />
          </Link>
        </div>
      </aside>
    </>
  );
}
