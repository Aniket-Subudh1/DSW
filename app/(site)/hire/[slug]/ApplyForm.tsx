"use client";

import Link from "next/link";
import { useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from "react";
import { FileText, UploadCloud, X } from "lucide-react";
import {
  APPLICATION_LIMITS,
  formatBytes,
  RESUME_ACCEPT,
  RESUME_EXTENSIONS,
  RESUME_MAX_BYTES,
} from "@/lib/hiring/types";
import { getAttribution } from "@/lib/analytics/client";

const mono = { fontFamily: "var(--font-geist-mono)" };
const display = { fontFamily: "var(--font-museo-moderno)" };
const sans = { fontFamily: "var(--font-geist-sans)" };

const inputCls =
  "w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white placeholder-white/25 outline-none transition-all focus:border-white/30 focus:bg-white/[0.07]";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface FormState {
  name: string;
  email: string;
  phone: string;
  location: string;
  experienceYears: string;
  linkedin: string;
  portfolio: string;
  coverNote: string;
  /** Honeypot — left empty by humans, filled by bots. */
  website: string;
}

const EMPTY: FormState = {
  name: "",
  email: "",
  phone: "",
  location: "",
  experienceYears: "",
  linkedin: "",
  portfolio: "",
  coverNote: "",
  website: "",
};

function checkResume(file: File): string | null {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!(RESUME_EXTENSIONS as readonly string[]).includes(ext)) {
    return "Please upload a PDF or Word document (.pdf, .doc, .docx).";
  }
  if (file.size > RESUME_MAX_BYTES) return "Resume must be 4 MB or smaller.";
  if (file.size === 0) return "That file is empty.";
  return null;
}

export default function ApplyForm({ jobId, jobTitle }: { jobId: string; jobTitle: string }) {
  const [form, setForm] = useState<FormState>(EMPTY);
  const [resume, setResume] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [status, setStatus] = useState<"idle" | "loading" | "success">("idle");
  const [error, setError] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  function handleChange(e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  function pickFile(file: File | undefined) {
    if (!file) return;
    const problem = checkResume(file);
    if (problem) {
      setError(problem);
      setResume(null);
      if (fileInput.current) fileInput.current.value = "";
      return;
    }
    setError("");
    setResume(file);
  }

  function onDrop(e: DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    setDragging(false);
    pickFile(e.dataTransfer.files?.[0]);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (status === "loading") return;

    if (!form.name.trim()) return setError("Please enter your full name.");
    if (!EMAIL_RE.test(form.email.trim())) return setError("Please enter a valid email address.");
    const digits = form.phone.replace(/\D/g, "");
    if (digits.length < 7 || digits.length > 15)
      return setError("Please enter a valid phone number.");
    if (!resume) return setError("Please attach your resume.");

    setStatus("loading");
    setError("");

    const body = new FormData();
    body.set("jobId", jobId);
    for (const [key, value] of Object.entries(form)) body.set(key, value);
    body.set("resume", resume);
    const attribution = getAttribution();
    if (attribution) body.set("attribution", JSON.stringify(attribution));

    try {
      const res = await fetch("/api/hire/apply", { method: "POST", body });
      const data: { error?: string } = await res.json().catch(() => ({}));
      if (!res.ok || data.error) throw new Error(data.error || "Something went wrong.");
      setStatus("success");
    } catch (err) {
      setStatus("idle");
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    }
  }

  if (status === "success") {
    return (
      <div className="rounded-3xl border border-white/[0.08] bg-white/[0.03] p-6 md:p-8">
        <div className="mb-6 flex size-14 items-center justify-center rounded-full border border-green-500/30 bg-green-500/10">
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#4ade80"
            strokeWidth="2.5"
            aria-hidden
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </div>
        <h2 className="text-2xl font-bold" style={display}>
          Application sent!
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-white/55" style={sans}>
          Thanks for applying for <span className="text-white">{jobTitle}</span>. We&apos;ll be in
          touch at <span className="text-white">{form.email}</span> if there&apos;s a fit.
        </p>
        <Link
          href="/hire"
          className="mt-8 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-black transition-colors hover:bg-white/90"
          style={sans}
        >
          ← See other roles
        </Link>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="relative space-y-4 rounded-3xl border border-white/[0.08] bg-white/[0.03] p-6 md:p-8"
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

      <div>
        <h2 className="text-2xl font-bold" style={display}>
          Apply for this role
        </h2>
        <p className="mt-1 text-sm text-white/40" style={sans}>
          Fields marked <span className="text-white">*</span> are required.
        </p>
      </div>

      <Field label="Full name" required>
        <input
          name="name"
          value={form.name}
          onChange={handleChange}
          required
          autoComplete="name"
          maxLength={APPLICATION_LIMITS.name}
          placeholder="Your name"
          className={inputCls}
        />
      </Field>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        <Field label="Email" required>
          <input
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            required
            autoComplete="email"
            maxLength={APPLICATION_LIMITS.email}
            placeholder="you@email.com"
            className={inputCls}
          />
        </Field>
        <Field label="Phone" required>
          <input
            name="phone"
            type="tel"
            value={form.phone}
            onChange={handleChange}
            required
            autoComplete="tel"
            maxLength={APPLICATION_LIMITS.phone}
            placeholder="+91 98765 43210"
            className={inputCls}
          />
        </Field>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        <Field label="Current location">
          <input
            name="location"
            value={form.location}
            onChange={handleChange}
            autoComplete="address-level2"
            maxLength={APPLICATION_LIMITS.location}
            placeholder="City"
            className={inputCls}
          />
        </Field>
        <Field label="Years of experience">
          <input
            name="experienceYears"
            type="number"
            inputMode="decimal"
            min={0}
            max={APPLICATION_LIMITS.maxExperienceYears}
            step={0.5}
            value={form.experienceYears}
            onChange={handleChange}
            placeholder="e.g. 2"
            className={inputCls}
          />
        </Field>
      </div>
      <Field label="LinkedIn">
        <input
          name="linkedin"
          value={form.linkedin}
          onChange={handleChange}
          maxLength={APPLICATION_LIMITS.url}
          placeholder="https://linkedin.com/in/…"
          className={inputCls}
        />
      </Field>
      <Field label="Portfolio / GitHub">
        <input
          name="portfolio"
          value={form.portfolio}
          onChange={handleChange}
          maxLength={APPLICATION_LIMITS.url}
          placeholder="https://github.com/…"
          className={inputCls}
        />
      </Field>

      <Field label="Resume" required group>
        {resume ? (
          <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-white/[0.05] px-4 py-3">
            <FileText className="size-5 shrink-0 text-white/60" aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm text-white" style={sans}>
                {resume.name}
              </p>
              <p className="text-[11px] text-white/40" style={mono}>
                {formatBytes(resume.size)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setResume(null);
                if (fileInput.current) fileInput.current.value = "";
              }}
              className="rounded-full p-1.5 text-white/40 transition-colors hover:bg-white/10 hover:text-white"
              aria-label="Remove resume"
            >
              <X className="size-4" />
            </button>
          </div>
        ) : (
          <label
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={(e) => {
              // Ignore leave events fired when moving onto the zone's own icon/text.
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false);
            }}
            onDrop={onDrop}
            className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-7 text-center transition-colors ${
              dragging
                ? "border-white/50 bg-white/[0.08]"
                : "border-white/15 bg-white/[0.02] hover:border-white/30 hover:bg-white/[0.04]"
            }`}
          >
            <UploadCloud className="size-6 text-white/40" aria-hidden />
            <span className="text-sm text-white/70" style={sans}>
              <span className="font-semibold text-white">Click to upload</span> or drag and drop
            </span>
            <span className="text-[11px] text-white/35" style={mono}>
              PDF, DOC or DOCX · max 4 MB
            </span>
            <input
              ref={fileInput}
              type="file"
              name="resume"
              accept={RESUME_ACCEPT}
              className="sr-only"
              onChange={(e) => pickFile(e.target.files?.[0])}
            />
          </label>
        )}
      </Field>

      <Field label="Why you? (optional)">
        <textarea
          name="coverNote"
          value={form.coverNote}
          onChange={handleChange}
          rows={4}
          maxLength={APPLICATION_LIMITS.coverNote}
          placeholder="A few lines about you, or something you've built that you're proud of."
          className={`${inputCls} resize-none`}
        />
      </Field>

      {error && (
        <p role="alert" className="text-sm text-red-400" style={mono}>
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={status === "loading"}
        className="w-full rounded-xl bg-white py-4 text-sm font-bold tracking-wide text-black transition hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-50"
        style={sans}
      >
        {status === "loading" ? "Submitting…" : "Submit application →"}
      </button>
      <p className="text-center text-[11px] leading-relaxed text-white/30" style={sans}>
        By applying you agree to our{" "}
        <Link href="/privacy" className="underline underline-offset-2 hover:text-white/60">
          privacy policy
        </Link>
        . We only use your details to evaluate your application.
      </p>
    </form>
  );
}

/** Renders a <label> so the text is tied to its input; `group` is for controls that contain their own label. */
function Field({
  label,
  required,
  group,
  children,
}: {
  label: string;
  required?: boolean;
  group?: boolean;
  children: React.ReactNode;
}) {
  const Wrapper = group ? "div" : "label";
  return (
    <Wrapper className="flex flex-col gap-1.5">
      <span className="text-xs tracking-wide text-white/50" style={mono}>
        {label}
        {required && <span className="ml-0.5 text-white">*</span>}
      </span>
      {children}
    </Wrapper>
  );
}
