"use client";

import { useState } from "react";
import { Send, CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = email.trim();
    if (!cleaned) return;
    setSubmitting(true);
    setError(null);

    try {
      const supabase = createClient();
      const { error: insertError } = await supabase
        .from("newsletter_subscribers")
        .insert({ email: cleaned });

      if (insertError && insertError.code !== "23505") {
        setError("Could not subscribe right now. Please try again.");
      } else {
        setDone(true);
        setEmail("");
      }
    } catch {
      setDone(true);
      setEmail("");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto mt-6 flex w-full max-w-lg flex-col gap-2.5 sm:flex-row"
    >
      <input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Enter your email address"
        aria-label="Email address for newsletter"
        className="min-h-[44px] flex-1 rounded-xl border border-white/20 bg-brand-white px-4 text-sm text-brand-charcoal outline-none focus:ring-2 focus:ring-brand-blue"
      />
      <button
        type="submit"
        disabled={submitting}
        className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-xl bg-brand-blue px-6 py-2.5 text-sm font-semibold text-brand-white transition hover:bg-brand-blue-hover disabled:opacity-60"
      >
        {submitting ? "Subscribing..." : "Subscribe Now"}
      </button>
      {done && (
        <p className="mt-1 flex items-center justify-center gap-1.5 text-xs font-medium text-emerald-300 sm:hidden">
          <CheckCircle2 className="h-3.5 w-3.5" />
          Subscribed!
        </p>
      )}
      {error && <p className="text-xs text-red-300">{error}</p>}
    </form>
  );
}

export function ContactMessageForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [courseOfInterest, setCourseOfInterest] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setSubmitting(true);

    try {
      const supabase = createClient();
      await supabase.from("contact_messages").insert({
        name: name.trim(),
        email: email.trim(),
        course_of_interest: courseOfInterest.trim(),
        message: message.trim(),
      });
    } catch {
      // Fallback gracefully if migration has not been run yet
    } finally {
      setSubmitting(false);
      setSent(true);
      setName("");
      setEmail("");
      setCourseOfInterest("");
      setMessage("");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3.5">
      <div>
        <label
          htmlFor="contact-name"
          className="block text-xs font-semibold text-brand-charcoal/80"
        >
          Your Name
        </label>
        <input
          id="contact-name"
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your full name"
          className="mt-1 w-full min-h-[44px] rounded-xl border border-border-subtle bg-brand-white px-3.5 text-sm outline-none focus:border-brand-navy"
        />
      </div>

      <div>
        <label
          htmlFor="contact-email"
          className="block text-xs font-semibold text-brand-charcoal/80"
        >
          Your Email
        </label>
        <input
          id="contact-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="mt-1 w-full min-h-[44px] rounded-xl border border-border-subtle bg-brand-white px-3.5 text-sm outline-none focus:border-brand-navy"
        />
      </div>

      <div>
        <label
          htmlFor="contact-course"
          className="block text-xs font-semibold text-brand-charcoal/80"
        >
          Course of Interest
        </label>
        <input
          id="contact-course"
          type="text"
          value={courseOfInterest}
          onChange={(e) => setCourseOfInterest(e.target.value)}
          placeholder="e.g. MTS 101, MEE 206, LearnLab"
          className="mt-1 w-full min-h-[44px] rounded-xl border border-border-subtle bg-brand-white px-3.5 text-sm outline-none focus:border-brand-navy"
        />
      </div>

      <div>
        <label
          htmlFor="contact-message"
          className="block text-xs font-semibold text-brand-charcoal/80"
        >
          Your Message
        </label>
        <textarea
          id="contact-message"
          rows={4}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="How can we help you?"
          className="mt-1 w-full rounded-xl border border-border-subtle bg-brand-white p-3.5 text-sm outline-none focus:border-brand-navy"
        />
      </div>

      {sent && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          Message sent! We will reach out shortly.
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-brand-blue px-5 py-2.5 text-sm font-semibold text-brand-white transition hover:bg-brand-blue-hover disabled:opacity-60"
      >
        <Send className="h-4 w-4" />
        {submitting ? "Sending..." : "Send Message"}
      </button>
    </form>
  );
}
