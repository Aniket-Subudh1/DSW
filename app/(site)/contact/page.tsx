"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { gsap } from "gsap";
import { useOutsideClick } from "@/hooks/use-outside-click";
import { getAttribution } from "@/lib/analytics/client";

const REVENUE_OPTIONS = [
  "Pre-revenue",
  "$1K - $10K / mo",
  "$10K - $50K / mo",
  "$50K - $200K / mo",
  "$200K+ / mo",
];

interface FormState {
  name: string;
  email: string;
  company: string;
  revenue: string;
  role: string;
  linkedin: string;
  /** Honeypot — left empty by humans, filled by bots. */
  website: string;
  message: string;
}

export default function ContactPage() {
  const [form, setForm] = useState<FormState>({
    name: "",
    email: "",
    company: "",
    revenue: "",
    role: "",
    linkedin: "",
    website: "",
    message: "",
  });

  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  const leftRef = useRef<HTMLDivElement>(null);
  const rightRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(".left-content > *", {
        y: 32,
        opacity: 0,
        duration: 0.8,
        stagger: 0.1,
        ease: "power3.out",
        clearProps: "all",
      });
      gsap.from(rightRef.current, {
        x: 40,
        opacity: 0,
        duration: 0.9,
        delay: 0.15,
        ease: "power3.out",
        clearProps: "all",
      });
    }, containerRef);
    return () => ctx.revert();
  }, []);

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("loading");
    setErrorMsg("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, type: "enterprise", attribution: getAttribution() }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || "Request failed.");
      }
      setStatus("success");
    } catch (err) {
      setStatus("error");
      setErrorMsg(err instanceof Error ? err.message : "Something went wrong.");
    }
  }

  return (
    <div ref={containerRef} className="flex min-h-screen flex-col bg-black text-white">
      <div className="flex flex-1 flex-col pt-20 lg:flex-row">
        <div
          ref={leftRef}
          className="relative flex flex-col justify-center overflow-hidden px-8 py-14 lg:sticky lg:top-0 lg:h-screen lg:w-[46%] lg:px-14 xl:px-20"
        >
          <div
            className="pointer-events-none absolute inset-0 opacity-30"
            style={{
              background:
                "radial-gradient(ellipse 60% 50% at 20% 50%, rgba(255,255,255,0.06) 0%, transparent 70%)",
            }}
          />

          <div className="left-content relative z-10 max-w-lg">
            <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/6 px-3 py-1.5">
              <Image src="/logo/logo-v2.png" alt="" width={16} height={16} className="opacity-80" />
              <span
                className="text-[10px] tracking-[0.2em] text-white/50 uppercase"
                style={{ fontFamily: "var(--font-geist-mono)" }}
              >
                Contact
              </span>
            </div>

            <h1
              className="mb-5 text-4xl leading-tight font-bold xl:text-5xl"
              style={{ fontFamily: "var(--font-museo-moderno)" }}
            >
              Talk to us
            </h1>

            <p
              className="mb-10 max-w-sm text-base leading-relaxed text-white/50"
              style={{ fontFamily: "var(--font-geist-sans)" }}
            >
              A question about one of our products, a partnership or a client project: write to us
              and a person replies within 24 hours.
            </p>

            <a
              href="mailto:hello@devsomeware.com"
              className="inline-flex items-center gap-2 text-sm text-white/40 transition-colors hover:text-white"
              style={{ fontFamily: "var(--font-geist-mono)" }}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <rect width="20" height="16" x="2" y="4" rx="2" />
                <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
              </svg>
              hello@devsomeware.com
            </a>
          </div>
        </div>
        <div
          className="hidden w-px self-stretch lg:block"
          style={{
            background:
              "linear-gradient(to bottom, transparent, rgba(255,255,255,0.08) 20%, rgba(255,255,255,0.08) 80%, transparent)",
          }}
        />
        <div
          ref={rightRef}
          className="flex flex-1 flex-col justify-center px-8 py-14 lg:px-14 xl:px-20"
        >
          {status === "success" ? (
            <div className="mx-auto flex h-full max-w-xl flex-col items-start justify-center lg:mx-0">
              <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-full border border-green-500/30 bg-green-500/10">
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#4ade80"
                  strokeWidth="2.5"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
              <h2
                className="mb-3 text-3xl font-bold"
                style={{ fontFamily: "var(--font-museo-moderno)" }}
              >
                We&apos;ve got your request!
              </h2>
              <p
                className="mb-8 text-sm text-white/50"
                style={{ fontFamily: "var(--font-geist-sans)" }}
              >
                Expect a reply at <span className="text-white">{form.email}</span> within 24 hours.
              </p>
              <Link
                href="/"
                className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-black transition-colors hover:bg-white/90"
                style={{ fontFamily: "var(--font-geist-sans)" }}
              >
                ← Back to home
              </Link>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="mx-auto w-full max-w-xl space-y-5 lg:mx-0"
              noValidate
            >
              <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
                <label>
                  Website
                  <input
                    name="website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={form.website}
                    onChange={handleChange}
                  />
                </label>
              </div>
              <h2
                className="mb-1 text-2xl font-bold"
                style={{ fontFamily: "var(--font-museo-moderno)" }}
              >
                Tell us about your project
              </h2>
              <p
                className="mb-6 text-sm text-white/40"
                style={{ fontFamily: "var(--font-geist-sans)" }}
              >
                All fields marked <span className="text-white">*</span> are required.
              </p>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Full Name" required>
                  <input
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    required
                    placeholder="Alex Johnson"
                    className={inputCls}
                  />
                </Field>
                <Field label="Work Email" required>
                  <input
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={handleChange}
                    required
                    placeholder="alex@company.com"
                    className={inputCls}
                  />
                </Field>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Company Name" required>
                  <input
                    name="company"
                    value={form.company}
                    onChange={handleChange}
                    required
                    placeholder="Acme Corp"
                    className={inputCls}
                  />
                </Field>
                <Field label="Company Revenue" required>
                  <CustomSelect
                    name="revenue"
                    value={form.revenue}
                    options={REVENUE_OPTIONS}
                    placeholder="Select range"
                    onChange={(val) => setForm((p) => ({ ...p, revenue: val }))}
                  />
                </Field>
              </div>
              <Field label="Your Role / Title" required>
                <input
                  name="role"
                  value={form.role}
                  onChange={handleChange}
                  required
                  placeholder="CTO, Founder, Product Manager …"
                  className={inputCls}
                />
              </Field>

              {/* Row 4 */}
              <Field label="LinkedIn Profile">
                <input
                  name="linkedin"
                  value={form.linkedin}
                  onChange={handleChange}
                  placeholder="https://linkedin.com/in/…"
                  className={inputCls}
                />
              </Field>

              <Field label="Anything we should know?">
                <textarea
                  name="message"
                  value={form.message}
                  onChange={handleChange}
                  rows={4}
                  placeholder="Project context, timeline, tech preferences…"
                  className={inputCls + " resize-none"}
                />
              </Field>

              {errorMsg && (
                <p
                  className="text-sm text-red-400"
                  style={{ fontFamily: "var(--font-geist-mono)" }}
                >
                  {errorMsg}
                </p>
              )}

              {/* Submit */}
              <button
                type="submit"
                disabled={status === "loading"}
                className="w-full rounded-xl bg-white py-4 text-sm font-bold tracking-wide text-black transition hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-50"
                style={{ fontFamily: "var(--font-geist-sans)" }}
              >
                {status === "loading" ? "Sending…" : "Send message →"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

const inputCls =
  "w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white placeholder-white/20 outline-none focus:border-white/30 focus:bg-white/[0.07] transition-all";

function CustomSelect({
  name,
  value,
  options,
  placeholder,
  onChange,
}: {
  name: string;
  value: string;
  options: string[];
  placeholder: string;
  onChange: (val: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useOutsideClick(
    ref,
    useCallback(() => setOpen(false), [])
  );

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`flex w-full items-center justify-between rounded-xl border ${
          open ? "border-white/30 bg-white/7" : "border-white/10 bg-white/4"
        } px-4 py-3 text-sm transition-all outline-none`}
      >
        <span className={value ? "text-white" : "text-white/20"}>{value || placeholder}</span>
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className={`text-white/30 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      {open && (
        <div className="absolute top-[calc(100%+6px)] right-0 left-0 z-50 overflow-hidden rounded-xl border border-white/10 bg-[#0d0d0d] shadow-[0_8px_32px_rgba(0,0,0,0.6)]">
          {options.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => {
                onChange(opt);
                setOpen(false);
              }}
              className={`w-full px-4 py-2.5 text-left text-sm transition-colors ${
                value === opt
                  ? "bg-white/10 text-white"
                  : "text-white/50 hover:bg-white/6 hover:text-white"
              }`}
              style={{ fontFamily: "var(--font-geist-sans)" }}
            >
              {opt}
            </button>
          ))}
        </div>
      )}
      <input type="hidden" name={name} value={value} required />
    </div>
  );
}

function Field({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span
        className="text-xs tracking-wide text-white/50"
        style={{ fontFamily: "var(--font-geist-mono)" }}
      >
        {label}
        {required && <span className="ml-0.5 text-white/80">*</span>}
      </span>
      {children}
    </label>
  );
}
