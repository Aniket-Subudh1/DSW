import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Chips,
  DISPLAY,
  Divider,
  MONO,
  PageHero,
  PillLink,
  Section,
} from "@/app/components/site/ui";
import { PRODUCTS, productBySlug } from "@/lib/products";
import { absoluteUrl, createPageMetadata, SITE_CONFIG } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return PRODUCTS.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props) {
  const product = productBySlug((await params).slug);
  if (!product) return {};
  return createPageMetadata({
    title: `${product.name}: ${product.tagline.replace(/\.$/, "")}`,
    description: product.summary[0],
    path: `/products/${product.slug}`,
  });
}

export default async function ProductPage({ params }: Props) {
  const product = productBySlug((await params).slug);
  if (!product) notFound();
  const { name, tagline, category, status, platforms, summary, audience, features, stack } =
    product;

  // No rating or review: Google's app rich result needs real ones, and there are none to show yet.
  const schema = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name,
    description: summary[0],
    url: product.url,
    applicationCategory: category,
    operatingSystem: platforms,
    publisher: { "@type": "Organization", name: SITE_CONFIG.legalName, url: absoluteUrl("/") },
  };

  const facts = [
    ["Status", status],
    ["Runs on", platforms],
    ["Made for", audience],
    ["Made by", SITE_CONFIG.legalName],
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }}
      />
      <PageHero eyebrow={`${category} · ${status}`} title={name} lead={tagline}>
        <div className="mt-8 flex flex-wrap gap-3">
          {product.links.map(({ label, href }, i) => (
            <PillLink key={href} href={href} solid={i === 0}>
              {label}
            </PillLink>
          ))}
        </div>
      </PageHero>

      {product.image ? (
        <div className="px-6 sm:px-10 md:px-16 lg:px-24">
          <div
            data-reveal
            className="relative mx-auto aspect-[16/9] max-w-5xl overflow-hidden rounded-2xl border border-white/8"
          >
            <Image
              src={product.image}
              alt={`${name} screenshot`}
              fill
              priority
              sizes="(min-width: 1024px) 1024px, 100vw"
              className="object-cover object-top"
            />
          </div>
        </div>
      ) : null}

      <Section name="product">
        <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr]">
          <div>
            <h2 className="text-2xl font-black text-white sm:text-3xl" style={DISPLAY}>
              What {name} is
            </h2>
            <div className="mt-5 space-y-4 text-lg leading-relaxed text-white/60">
              {summary.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
            <h2 className="mt-12 text-2xl font-black text-white sm:text-3xl" style={DISPLAY}>
              What it does
            </h2>
            <ul className="mt-5">
              {features.map((feature) => (
                <li
                  key={feature}
                  data-reveal
                  className="flex gap-4 border-t border-white/8 py-4 text-white/65"
                >
                  <span aria-hidden="true" style={{ color: product.accent }}>
                    ▚
                  </span>
                  {feature}
                </li>
              ))}
            </ul>
          </div>

          <aside className="self-start rounded-2xl border border-white/8 p-7 lg:sticky lg:top-28">
            <dl className="space-y-5">
              {facts.map(([term, value]) => (
                <div key={term}>
                  <dt
                    className="text-[10px] tracking-[0.25em] text-white/40 uppercase"
                    style={MONO}
                  >
                    {term}
                  </dt>
                  <dd className="mt-1.5 text-white/80">{value}</dd>
                </div>
              ))}
              <div>
                <dt className="text-[10px] tracking-[0.25em] text-white/40 uppercase" style={MONO}>
                  Built with
                </dt>
                <dd className="mt-2.5">
                  <Chips items={stack} />
                </dd>
              </div>
            </dl>
          </aside>
        </div>
      </Section>

      <Divider />

      <Section name="more-products" eyebrow="More from DevSomeware">
        <ul className="grid gap-4 sm:grid-cols-3">
          {PRODUCTS.filter((other) => other.slug !== product.slug).map((other) => (
            <li key={other.slug}>
              <Link
                href={`/products/${other.slug}`}
                className="block h-full rounded-2xl border border-white/8 p-6 transition-colors hover:border-white/20"
              >
                <span className="text-lg font-black text-white" style={DISPLAY}>
                  {other.name}
                </span>
                <span className="mt-2 block text-sm leading-relaxed text-white/50">
                  {other.tagline}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
