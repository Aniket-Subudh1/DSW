import Link from "next/link";
import { DISPLAY, Divider, MONO, PageHero } from "./ui";

type LegalSection = { id: string; title: string; body: { heading: string; text: string }[] };

/** A policy page: its title, when it last changed, a table of contents and the sections themselves. */
export default function LegalPage({
  title,
  intro,
  updated,
  sections,
  closing,
  other,
}: {
  title: string;
  intro: string;
  updated: string;
  sections: LegalSection[];
  closing?: string;
  other: { href: string; label: string };
}) {
  return (
    <>
      <PageHero eyebrow="Legal" title={title} lead={intro}>
        <p className="mt-4 text-xs text-white/40" style={MONO}>
          Last updated: {updated}
        </p>
      </PageHero>
      <Divider />
      <section className="px-6 py-16 sm:px-10 md:px-16 lg:px-24">
        <div className="mx-auto grid max-w-5xl grid-cols-1 items-start gap-12 lg:grid-cols-[220px_1fr] lg:gap-16">
          <nav
            className="sticky top-28 hidden flex-col gap-1 lg:flex"
            aria-label="Table of contents"
          >
            <p className="mb-3 text-[9px] tracking-[0.3em] text-white/40 uppercase" style={MONO}>
              Contents
            </p>
            {sections.map((section) => (
              <a
                key={section.id}
                href={`#${section.id}`}
                className="border-l border-white/8 py-1 pl-3 text-xs leading-snug text-white/45 transition-colors hover:border-white/30 hover:text-white/75"
              >
                {section.title}
              </a>
            ))}
            <div className="mt-6 border-t border-white/7 pt-5">
              <Link
                href={other.href}
                className="text-xs text-white/45 transition-colors hover:text-white/75"
                style={MONO}
              >
                {other.label} →
              </Link>
            </div>
          </nav>

          <div className="flex flex-col gap-12">
            {sections.map((section) => (
              <div key={section.id} id={section.id} className="flex scroll-mt-28 flex-col gap-5">
                <h2
                  className="text-xl leading-snug font-black text-white sm:text-2xl"
                  style={DISPLAY}
                >
                  {section.title}
                </h2>
                {section.body.map((item) => (
                  <div key={item.heading} className="flex flex-col gap-1.5">
                    <h3 className="text-sm font-bold text-white/75" style={DISPLAY}>
                      {item.heading}
                    </h3>
                    <p className="text-sm leading-relaxed text-white/55">{item.text}</p>
                  </div>
                ))}
              </div>
            ))}
            {closing ? (
              <>
                <div className="h-px w-full bg-white/7" />
                <p className="text-xs leading-relaxed text-white/45">{closing}</p>
              </>
            ) : null}
          </div>
        </div>
      </section>
    </>
  );
}
