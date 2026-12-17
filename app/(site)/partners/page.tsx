import { PartnerCard } from "@/app/components/site/ProductCard";
import { PageHero, PillLink, Section } from "@/app/components/site/ui";
import { PARTNER_BUILDS } from "@/lib/products";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata({
  title: "Partners: products we built for other companies",
  description:
    "Products DevSomeware engineered for other companies, each named with its owner: Saveful, Artistic, Jogaad India, ArtisTec and GT Tech.",
  path: "/partners",
});

export default function Partners() {
  return (
    <>
      <PageHero
        eyebrow="Engineered with partners"
        title="Partners"
        lead="Products we built for other companies. Each one belongs to the company named on it; we did the engineering."
      />
      <Section name="partners">
        <h2 className="sr-only">Partner builds</h2>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {PARTNER_BUILDS.map((build) => (
            <PartnerCard key={build.name} build={build} />
          ))}
        </div>
        <div className="mt-12 flex flex-wrap items-center gap-4">
          <PillLink href="/services">Work with us</PillLink>
          <PillLink href="/products">Our own products</PillLink>
        </div>
      </Section>
    </>
  );
}
