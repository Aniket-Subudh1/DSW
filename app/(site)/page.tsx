import ScrollRibbon from "@/app/components/ScrollRibbon";
import Hero from "@/app/components/site/Hero";
import { PartnerCard, ProductCard } from "@/app/components/site/ProductCard";
import { Chips, DISPLAY, Divider, PillLink, Section } from "@/app/components/site/ui";
import { PRINCIPLES } from "@/lib/company";
import { PARTNER_BUILDS, PRODUCTS } from "@/lib/products";
import { SITE_CONFIG } from "@/lib/seo";

const CLOSING = [
  [
    "The company",
    `${SITE_CONFIG.legalName} is a private limited company incorporated in India, led by its three directors.`,
    "/about",
    "About us",
  ],
  [
    "Careers",
    "We hire engineers and designers to work on our own products.",
    "/hire",
    "Open roles",
  ],
  [
    "Work with us",
    "Alongside our products, we take on selected projects for other companies.",
    "/services",
    "Client work",
  ],
] as const;

/** What the products are built with, straight from their own entries. */
const STACK = [...new Set(PRODUCTS.flatMap((product) => product.stack))];

export default function Home() {
  return (
    <>
      {/* data-section markers feed the analytics drop-off chart; `display: contents` adds no box. */}
      <div data-section="hero" style={{ display: "contents" }}>
        <Hero />
      </div>
      <ScrollRibbon />

      <Section
        name="products"
        eyebrow="Our products"
        title="Four products, built and run by one team."
        lead="Each one is designed, engineered and operated by DevSomeware."
      >
        <div className="grid gap-6 md:grid-cols-2">
          {PRODUCTS.map((product) => (
            <ProductCard key={product.slug} product={product} />
          ))}
        </div>
      </Section>

      <Divider />

      <Section
        name="partners"
        eyebrow="Engineered with partners"
        title="Products we built for other companies."
        lead="These belong to the companies named on them. We did the engineering."
      >
        <div className="grid gap-6 md:grid-cols-3">
          {PARTNER_BUILDS.slice(0, 3).map((build) => (
            <PartnerCard key={build.name} build={build} />
          ))}
        </div>
        <div className="mt-10">
          <PillLink href="/partners">All partner builds</PillLink>
        </div>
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
      </Section>

      <Divider />

      <Section name="company">
        <div className="grid gap-6 md:grid-cols-3">
          {CLOSING.map(([title, text, href, label]) => (
            <div
              key={title}
              data-reveal
              className="flex flex-col rounded-2xl border border-white/8 p-7"
            >
              <h2 className="text-xl font-black text-white" style={DISPLAY}>
                {title}
              </h2>
              <p className="mt-3 flex-1 leading-relaxed text-white/55">{text}</p>
              <div className="mt-6">
                <PillLink href={href}>{label}</PillLink>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Divider />

      <Section name="techstack" eyebrow="Built with">
        <div data-reveal>
          <Chips items={STACK} />
        </div>
      </Section>
    </>
  );
}
