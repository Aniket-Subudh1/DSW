import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import Footer from "@/app/components/Footer";
import { getOpenJobBySlug } from "@/lib/hiring/jobs-repository";
import {
  JOB_LIST_FIELDS,
  JOB_LIST_LABELS,
  JOB_SLUG_PATTERN,
  WORK_MODE_LABELS,
  type EmploymentType,
  type PublicJob,
} from "@/lib/hiring/types";
import { createPageMetadata, SITE_CONFIG, absoluteUrl } from "@/lib/seo";
import HireHeader from "../_components/HireHeader";
import JobMeta from "../_components/JobMeta";
import ApplyForm from "./ApplyForm";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ slug: string }>;
}

const mono = { fontFamily: "var(--font-geist-mono)" };
const display = { fontFamily: "var(--font-museo-moderno)" };
const sans = { fontFamily: "var(--font-geist-sans)" };

/** De-duplicates the lookup between generateMetadata and the page render. */
const loadJob = cache(async (slug: string): Promise<PublicJob | null> => {
  if (!JOB_SLUG_PATTERN.test(slug)) return null;
  return getOpenJobBySlug(slug);
});

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const job = await loadJob(slug).catch(() => null);
  if (!job) return { title: "Role not found", robots: { index: false } };
  return createPageMetadata({
    title: `${job.title} — Hiring at Devsomeware`,
    description: job.summary.slice(0, 155),
    path: `/hire/${job.slug}`,
  });
}

const SCHEMA_EMPLOYMENT: Record<EmploymentType, string> = {
  "full-time": "FULL_TIME",
  "part-time": "PART_TIME",
  internship: "INTERN",
  contract: "CONTRACTOR",
};

function escapeHtml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** Google for Jobs structured data. https://developers.google.com/search/docs/appearance/structured-data/job-posting */
function jobPostingJsonLd(job: PublicJob): string {
  const description = [
    `<p>${escapeHtml(job.summary)}</p>`,
    ...JOB_LIST_FIELDS.filter((f) => job[f].length > 0).map(
      (f) =>
        `<p><strong>${escapeHtml(JOB_LIST_LABELS[f])}</strong></p><ul>${job[f]
          .map((item) => `<li>${escapeHtml(item)}</li>`)
          .join("")}</ul>`
    ),
  ].join("");

  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: job.title,
    description,
    datePosted: job.publishedAt,
    employmentType: SCHEMA_EMPLOYMENT[job.employmentType],
    url: absoluteUrl(`/hire/${job.slug}`),
    hiringOrganization: {
      "@type": "Organization",
      name: SITE_CONFIG.legalName,
      sameAs: absoluteUrl("/"),
      logo: absoluteUrl("/logo/logo-v2.png"),
    },
    ...(job.workMode === "remote"
      ? {
          jobLocationType: "TELECOMMUTE",
          applicantLocationRequirements: { "@type": "Country", name: "India" },
        }
      : {
          jobLocation: {
            "@type": "Place",
            address: {
              "@type": "PostalAddress",
              addressLocality: job.location,
              addressCountry: "IN",
            },
          },
        }),
    ...(job.department && { industry: job.department }),
  };
  // Escape "<" so the JSON can never close the surrounding <script> tag.
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export default async function JobPage({ params }: PageProps) {
  const { slug } = await params;
  const job = await loadJob(slug);
  if (!job) notFound();

  return (
    <div className="flex min-h-screen flex-col bg-black text-white">
      <script
        type="application/ld+json"
        // Serialized JSON with "<" escaped, so it cannot break out of the script tag.
        dangerouslySetInnerHTML={{ __html: jobPostingJsonLd(job) }}
      />
      <div
        className="pointer-events-none fixed inset-0 z-60 bg-repeat opacity-[0.04]"
        style={{ backgroundImage: "url('/assets/noise.png')", backgroundSize: "200px 200px" }}
        aria-hidden
      />
      <HireHeader back={{ href: "/hire", label: "All roles" }} />

      <main className="flex-1 px-6 pt-12 pb-24 md:px-10 md:pt-16 lg:px-20">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_26rem] lg:gap-16">
          {/* Description */}
          <article>
            <p className="text-[10px] tracking-[0.2em] text-white/40 uppercase" style={mono}>
              {job.department || "Open role"} · {WORK_MODE_LABELS[job.workMode]}
            </p>
            <h1 className="mt-3 text-4xl leading-tight font-bold md:text-5xl" style={display}>
              {job.title}
            </h1>
            <JobMeta job={job} className="mt-6" />

            <p
              className="mt-10 text-base leading-relaxed whitespace-pre-line text-white/70 md:text-lg"
              style={sans}
            >
              {job.summary}
            </p>

            {JOB_LIST_FIELDS.filter((f) => job[f].length > 0).map((field) => (
              <section key={field} className="mt-12">
                <h2 className="text-xl font-bold md:text-2xl" style={display}>
                  {JOB_LIST_LABELS[field]}
                </h2>
                <ul className="mt-5 space-y-3">
                  {job[field].map((item, i) => (
                    <li
                      key={i}
                      className="flex gap-3 text-[15px] leading-relaxed text-white/65"
                      style={sans}
                    >
                      <span
                        className="mt-[0.6em] size-1.5 shrink-0 rounded-full bg-white/40"
                        aria-hidden
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </article>

          {/* Apply */}
          <aside id="apply" className="lg:sticky lg:top-24 lg:self-start">
            <ApplyForm jobId={job.id} jobTitle={job.title} />
          </aside>
        </div>
      </main>

      <Footer />
    </div>
  );
}
