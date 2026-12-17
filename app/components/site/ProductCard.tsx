import Image from "next/image";
import Link from "next/link";
import type { PartnerBuild, Product } from "@/lib/products";
import { Chips, DISPLAY, MONO, Tag } from "./ui";

const CARD =
  "group flex h-full flex-col overflow-hidden rounded-2xl border border-white/8 bg-white/[0.02] transition-colors hover:border-white/20";

/** The picture at the top of a card; a product without a screenshot yet shows its name instead. */
function Cover({ image, name, accent }: { image?: string; name: string; accent: string }) {
  return (
    <div className="relative aspect-[16/9] overflow-hidden border-b border-white/8 bg-black">
      {image ? (
        <Image
          src={image}
          alt={`${name} screenshot`}
          fill
          sizes="(min-width: 768px) 480px, 100vw"
          className="object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
        />
      ) : (
        <div
          aria-hidden="true"
          className="flex h-full items-center justify-center text-3xl font-black text-white/85"
          style={{
            ...DISPLAY,
            background: `radial-gradient(ellipse at 30% 20%, ${accent}40 0%, transparent 65%)`,
          }}
        >
          {name}
        </div>
      )}
    </div>
  );
}

export function ProductCard({ product }: { product: Product }) {
  const { slug, name, tagline, category, status, platforms, image, accent } = product;
  return (
    <Link href={`/products/${slug}`} className={CARD} data-reveal>
      <Cover image={image} name={name} accent={accent} />
      <div className="flex flex-1 flex-col p-6">
        <div className="flex items-center justify-between gap-3">
          <Tag accent={accent}>{category}</Tag>
          <span className="text-[10px] tracking-[0.2em] text-white/40 uppercase" style={MONO}>
            {status} · {platforms}
          </span>
        </div>
        <h3 className="mt-5 text-2xl font-black text-white" style={DISPLAY}>
          {name}
        </h3>
        <p className="mt-2 flex-1 leading-relaxed text-white/55">{tagline}</p>
        <span className="mt-6 text-[11px] tracking-widest text-white/50 uppercase" style={MONO}>
          About {name} <span aria-hidden="true">→</span>
        </span>
      </div>
    </Link>
  );
}

export function PartnerCard({ build }: { build: PartnerBuild }) {
  const { name, owner, what, role, stack, url, image, accent } = build;
  return (
    <article className={CARD} data-reveal>
      <Cover image={image} name={name} accent={accent} />
      <div className="flex flex-1 flex-col p-6">
        <p className="text-[10px] tracking-[0.2em] text-white/40 uppercase" style={MONO}>
          Owned by {owner}
        </p>
        <h3 className="mt-4 text-2xl font-black text-white" style={DISPLAY}>
          {name}
        </h3>
        <p className="mt-2 leading-relaxed text-white/55">{what}</p>
        <p className="mt-3 flex-1 leading-relaxed text-white/75">{role}</p>
        <div className="mt-5">
          <Chips items={stack} />
        </div>
        <a
          href={url}
          className="mt-6 text-[11px] tracking-widest text-white/50 uppercase transition-colors hover:text-white"
          style={MONO}
        >
          {new URL(url).host.replace(/^www\./, "")} <span aria-hidden="true">↗</span>
        </a>
      </div>
    </article>
  );
}
