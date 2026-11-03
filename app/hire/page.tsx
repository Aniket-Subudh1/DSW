import Link from "next/link";
import Footer from "@/app/components/Footer";
import { listOpenJobs } from "@/lib/hiring/jobs-repository";
import type { PublicJob } from "@/lib/hiring/types";
import HireHeader from "./_components/HireHeader";
import JobBoard from "./_components/JobBoard";

// Always read live from the database: job changes show up immediately, and
// `next build` never needs database access.
export const dynamic = "force-dynamic";

const mono = { fontFamily: "var(--font-geist-mono)" };
const display = { fontFamily: "var(--font-museo-moderno)" };
const sans = { fontFamily: "var(--font-geist-sans)" };

const VALUES = [
  [
    "Ship real products",
    "Work on live products for startups and businesses — not throwaway demos.",
  ],
  ["Own your craft", "Small teams, direct ownership, and the room to make technical decisions."],
  ["Grow fast", "Mentorship from senior engineers, code reviews that teach, and steady growth."],
] as const;

export default async function HirePage() {
  let jobs: PublicJob[] = [];
  let loadError = false;
  try {
    jobs = await listOpenJobs();
  } catch (err) {
    console.error("[hire] failed to load jobs:", err);
    loadError = true;
  }

  return (
    <div className="flex min-h-screen flex-col bg-black text-white">
      <div
        className="pointer-events-none fixed inset-0 z-60 bg-repeat opacity-[0.04]"
        style={{ backgroundImage: "url('/assets/noise.png')", backgroundSize: "200px 200px" }}
        aria-hidden
      />
      <HireHeader />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden px-6 pt-16 pb-14 md:px-10 md:pt-24 md:pb-20 lg:px-20">
          <div
            className="pointer-events-none absolute inset-0 opacity-40"
            style={{
              background:
                "radial-gradient(ellipse 50% 60% at 15% 30%, rgba(255,255,255,0.07) 0%, transparent 70%)",
            }}
            aria-hidden
          />
          <div className="relative mx-auto max-w-5xl">
            <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/6 px-3 py-1.5">
              <span
                className={`size-1.5 rounded-full ${jobs.length ? "animate-pulse bg-emerald-400" : "bg-white/30"}`}
                aria-hidden
              />
              <span className="text-[10px] tracking-[0.2em] text-white/50 uppercase" style={mono}>
                {jobs.length
                  ? `${jobs.length} open ${jobs.length === 1 ? "role" : "roles"}`
                  : "Hiring"}
              </span>
            </div>
            <h1
              className="max-w-3xl text-4xl leading-[1.05] font-bold md:text-6xl xl:text-7xl"
              style={display}
            >
              Build what&apos;s next{" "}
              <span
                style={{
                  background: "linear-gradient(90deg, #fff 0%, rgba(255,255,255,0.45) 100%)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                }}
              >
                with us.
              </span>
            </h1>
            <p
              className="mt-6 max-w-xl text-base leading-relaxed text-white/50 md:text-lg"
              style={sans}
            >
              We&apos;re a team of engineers and designers building high-performance software for
              startups and growing businesses. If you care about craft and like shipping, we&apos;d
              love to meet you.
            </p>

            <div className="mt-12 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {VALUES.map(([title, body]) => (
                <div
                  key={title}
                  className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5"
                >
                  <p className="text-base font-bold text-white" style={display}>
                    {title}
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-white/45" style={sans}>
                    {body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Roles */}
        <section id="roles" className="px-6 pb-24 md:px-10 lg:px-20">
          <div className="mx-auto max-w-5xl">
            <h2 className="mb-8 text-2xl font-bold md:text-3xl" style={display}>
              Open roles
            </h2>
            {loadError ? (
              <div className="rounded-2xl border border-white/10 px-6 py-14 text-center">
                <p className="text-lg text-white" style={display}>
                  We couldn&apos;t load open roles right now
                </p>
                <p className="mt-2 text-sm text-white/45" style={sans}>
                  Please refresh in a moment.
                </p>
              </div>
            ) : jobs.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/10 px-6 py-16 text-center">
                <p className="text-xl text-white" style={display}>
                  No open roles right now
                </p>
                <p className="mx-auto mt-2 max-w-md text-sm text-white/45" style={sans}>
                  We&apos;re always happy to hear from great people. Tell us about yourself and
                  we&apos;ll reach out when something fits.
                </p>
                <Link
                  href="/contact"
                  className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-black transition-colors hover:bg-white/90"
                  style={sans}
                >
                  Get in touch →
                </Link>
              </div>
            ) : (
              <JobBoard jobs={jobs} />
            )}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
