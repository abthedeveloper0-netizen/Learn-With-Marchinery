import Image from "next/image";
import Link from "next/link";
import type { SocialLinks } from "@/types/database";

interface FooterProps {
  socialLinks?: SocialLinks;
}

export function Footer({ socialLinks }: FooterProps) {
  const socials = [
    { label: "Instagram", href: socialLinks?.instagram || "#" },
    { label: "TikTok", href: socialLinks?.tiktok || "#" },
    { label: "Facebook", href: socialLinks?.facebook || "#" },
    { label: "LinkedIn", href: socialLinks?.linkedin || "#" },
    { label: "Telegram", href: socialLinks?.telegram || "#" },
  ].filter((item) => Boolean(item.href));

  return (
    <footer
      id="contact-footer"
      className="border-t border-white/10 bg-brand-charcoal text-brand-white"
    >
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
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
                Making Learning Simpler, One Concept at a Time.
              </span>
            </div>
            <p className="mt-3 max-w-xs font-sans text-xs leading-relaxed text-white/70">
              University-level academic tutoring for engineering and science
              students.
            </p>
          </div>

          <div>
            <h3 className="font-heading text-sm font-semibold text-white">
              Quick Links
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-white/70">
              <li>
                <Link href="/#about" className="hover:text-brand-white">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/#team" className="hover:text-brand-white">
                  Our Team
                </Link>
              </li>
              <li>
                <Link href="/#gallery" className="hover:text-brand-white">
                  Gallery
                </Link>
              </li>
              <li>
                <Link href="/courses" className="hover:text-brand-white">
                  Courses
                </Link>
              </li>
              <li>
                <Link href="/learnlab" className="hover:text-brand-white">
                  LearnLab
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-heading text-sm font-semibold text-white">
              Support
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-white/70">
              <li>
                <Link href="/#contact" className="hover:text-brand-white">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link href="/#resources" className="hover:text-brand-white">
                  Free Resources
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-brand-white">
                  Student Sign In
                </Link>
              </li>
              <li>
                <Link href="/signup" className="hover:text-brand-white">
                  Create Account
                </Link>
              </li>
              <li>
                <Link href="/studio" className="hover:text-brand-white">
                  Owner Studio
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-heading text-sm font-semibold text-white">
              Connect
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-white/70">
              {socials.map((s) => (
                <li key={s.label}>
                  <a
                    href={s.href}
                    target={s.href.startsWith("http") ? "_blank" : undefined}
                    rel={
                      s.href.startsWith("http")
                        ? "noopener noreferrer"
                        : undefined
                    }
                    className="hover:text-brand-white"
                  >
                    {s.label}
                  </a>
                </li>
              ))}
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
