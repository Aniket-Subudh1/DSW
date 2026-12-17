import Image from "next/image";
import Link from "next/link";
import { DISPLAY, Divider, MONO, PageHero, PillLink, Section } from "@/app/components/site/ui";
import { CONTACT_EMAIL, DIRECTORS, PRINCIPLES } from "@/lib/company";
import { PRODUCTS } from "@/lib/products";
import { createPageMetadata, SITE_CONFIG } from "@/lib/seo";

export const metadata = createPageMetadata({
  title: "About us: the company and its directors",
  description: `${SITE_CONFIG.legalName} is a company in India that builds and runs its own software products. Who we are, who leads it and how to reach us.`,
  path: "/about",
});

const initials = (name: string) =>
  name
    .split(" ")
    .map((part) => part[0])
    .join("");

const names = PRODUCTS.map((p) => p.name);
const productList = `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;

export default function About() {
  return (
    <>
      <PageHero
        eyebrow="About us"
        title="Who we are"
        lead={`${SITE_CONFIG.legalName} is a company in India that builds and runs its own software products.`}
      />

      <Section name="company">
        <div
          data-reveal
          className="relative flex flex-col items-start gap-8 overflow-hidden rounded-2xl border border-white/8 px-7 py-8 sm:flex-row sm:items-center sm:px-10"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse at 10% 50%, rgba(59,130,246,0.07) 0%, transparent 60%)",
            }}
          />
          <div className="relative z-10 flex-1">
            <h2 className="text-xl font-black text-white sm:text-2xl" style={DISPLAY}>
              {SITE_CONFIG.legalName}
            </h2>
            <p className="mt-2 max-w-xl leading-relaxed text-white/55">
              A private limited company, incorporated in India under the Companies Act, 2013.
            </p>
          </div>
          <ul className="relative z-10 flex shrink-0 flex-col gap-2">
            {[
              ["MCA", "Registered"],
              ["GST", "Compliant"],
            ].map(([value, label]) => (
              <li
                key={value}
                className="flex items-center gap-2.5 rounded-lg border border-white/8 bg-white/3 px-3 py-2"
              >
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500" />
                <span className="text-[10px] font-bold text-white/70" style={MONO}>
                  {value}
                </span>
                <span className="text-[10px] text-white/45" style={MONO}>
                  {label}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      <Divider />

      <Section
        name="story"
        eyebrow="Our story"
        title="From building for others to building our own."
      >
        <div className="max-w-2xl space-y-5 text-lg leading-relaxed text-white/60">
          <p data-reveal>
            DevSomeware was founded by three engineers. We began by building software for other
            companies, and that work taught us what makes a product last.
          </p>
          <p data-reveal>
            Today our own products come first. {productList} are designed, engineered and operated
            by the same team.
          </p>
          <p data-reveal>
            We still take on selected projects for other companies, and we name whose products those
            are.
          </p>
        </div>
        <div className="mt-10 flex flex-wrap gap-3">
          <PillLink href="/products">Our products</PillLink>
          <PillLink href="/partners">Built for partners</PillLink>
        </div>
      </Section>

      <Divider />

      <Section name="directors" eyebrow="Leadership" title="The directors.">
        <ul className="grid gap-6 md:grid-cols-3">
          {DIRECTORS.map((director) => (
            <li
              key={director.name}
              data-reveal
              className="flex flex-col rounded-2xl border border-white/8 p-7"
            >
              <div
                className="relative flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border text-lg font-black"
                style={{
                  ...DISPLAY,
                  borderColor: `${director.accent}55`,
                  background: `${director.accent}14`,
                  color: director.accent,
                }}
              >
                {"image" in director ? (
                  <Image
                    src={director.image}
                    alt={director.name}
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                ) : (
                  <span aria-hidden="true">{initials(director.name)}</span>
                )}
              </div>
              <h3 className="mt-5 text-xl font-black text-white" style={DISPLAY}>
                {director.name}
              </h3>
              <p className="mt-1 text-white/70">{director.role}</p>
              <p className="mt-1 flex-1 text-white/45">{director.focus}</p>
              <a
                href={director.linkedin}
                className="mt-6 text-[11px] tracking-widest text-white/50 uppercase transition-colors hover:text-white"
                style={MONO}
              >
                LinkedIn <span aria-hidden="true">↗</span>
              </a>
            </li>
          ))}
        </ul>
      </Section>

      <Divider />

      <Section name="principles" eyebrow="How we build" title="Small team. Whole product.">
        <ol className="grid gap-6 md:grid-cols-3">
          {PRINCIPLES.map(([title, text], i) => (
            <li key={title} data-reveal className="rounded-2xl border border-white/8 p-7">
              <p className="text-sm text-white/35" style={DISPLAY}>
                0{i + 1}
              </p>
              <h3 className="mt-4 text-xl font-black text-white" style={DISPLAY}>
                {title}
              </h3>
              <p className="mt-3 leading-relaxed text-white/55">{text}</p>
            </li>
          ))}
        </ol>
        <p className="mt-12 text-white/55">
          Write to us at{" "}
          <a href={`mailto:${CONTACT_EMAIL}`} className="text-white underline underline-offset-4">
            {CONTACT_EMAIL}
          </a>
          , or use the{" "}
          <Link href="/contact" className="text-white underline underline-offset-4">
            contact form
          </Link>
          .
        </p>
      </Section>
    </>
  );
}
