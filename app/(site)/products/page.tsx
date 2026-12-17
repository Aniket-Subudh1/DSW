import { ProductCard } from "@/app/components/site/ProductCard";
import { PageHero, PillLink, Section } from "@/app/components/site/ui";
import { PRODUCTS } from "@/lib/products";
import { absoluteUrl, createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata({
  title: "Products",
  description:
    "The software products DevSomeware builds and runs: Evensquare for shared expenses, Aaksharkul for learning, PG Master for hostels and QwikTest for online exams.",
  path: "/products",
});

const listSchema = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  itemListElement: PRODUCTS.map((product, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: product.name,
    url: absoluteUrl(`/products/${product.slug}`),
  })),
};

export default function Products() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(listSchema).replace(/</g, "\\u003c") }}
      />
      <PageHero
        eyebrow="Our products"
        title="Products"
        lead="Software that DevSomeware designs, builds and operates itself. Each product has its own site; this is the short version."
      />
      <Section name="products">
        <h2 className="sr-only">All products</h2>
        <div className="grid gap-6 md:grid-cols-2">
          {PRODUCTS.map((product) => (
            <ProductCard key={product.slug} product={product} />
          ))}
        </div>
        <div className="mt-12 flex flex-wrap items-center gap-4">
          <PillLink href="/partners">Products we built for partners</PillLink>
          <PillLink href="/contact">Ask about a product</PillLink>
        </div>
      </Section>
    </>
  );
}
