import Image from "next/image";
import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-brand-charcoal text-brand-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2">
            <div className="flex flex-col items-start gap-2">
              <span className="inline-flex items-center rounded-lg bg-brand-white px-2.5 py-1.5">
                <Image
                  src="/brand/logo.png"
                  alt="Learn With Marchinery"
                  width={286}
                  height={90}
                  className="h-8 w-auto object-contain"
                />
              </span>
              <span className="block font-sans text-xs font-medium text-white/80">
                The secret to getting ahead is getting started.
              </span>
            </div>
            <p className="mt-3 max-w-md font-sans text-sm leading-relaxed text-white/70">
              Structured video courses, curated study materials, past questions,
              and timed mock exams built for measurable progress.
            </p>
          </div>

          <div>
            <h3 className="font-heading text-sm font-semibold text-white">
              Platform
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-white/70">
              <li>
                <Link href="/courses" className="hover:text-brand-white">
                  Course catalog
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-brand-white">
                  Student sign in
                </Link>
              </li>
              <li>
                <Link href="/signup" className="hover:text-brand-white">
                  Create account
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-heading text-sm font-semibold text-white">
              Instructors
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-white/70">
              <li>
                <Link href="/studio" className="hover:text-brand-white">
                  Owner Studio
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-white/10 pt-6 text-xs text-white/50">
          © {new Date().getFullYear()} Learn With Marchinery. All rights
          reserved.
        </div>
      </div>
    </footer>
  );
}
