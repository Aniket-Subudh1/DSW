import Link from "next/link";
import ScrambleHeading from "./ScrambleHeading";

/* The site's look in a few pieces: mono eyebrows, Museo headings, hairline rules, pill links. */

export const MONO = { fontFamily: "var(--font-geist-mono)" } as const;
export const DISPLAY = { fontFamily: "var(--font-museo-moderno)" } as const;

const GUTTER = "px-6 sm:px-10 md:px-16 lg:px-24";

export function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-8 flex items-center gap-4">
      <span className="h-2 w-2 rounded-full bg-white/40" />
      <span className="text-[10px] tracking-[0.3em] text-white/45 uppercase" style={MONO}>
        {children}
      </span>
      <span className="h-px w-24 bg-white/8" />
    </div>
  );
}

/** The top of an inner page: an eyebrow, the big decoding title, and a lead paragraph. */
export function PageHero({
  eyebrow,
  title,
  lead,
  children,
}: {
  eyebrow: string;
  title: string;
  lead: string;
  children?: React.ReactNode;
}) {
  return (
    <section className={`relative overflow-hidden pt-32 pb-16 sm:pt-40 sm:pb-20 ${GUTTER}`}>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-1/4 h-[300px] w-[600px] rounded-full opacity-12"
        style={{
          background: "radial-gradient(ellipse, rgba(255,255,255,0.09) 0%, transparent 65%)",
        }}
      />
      <div className="relative z-10 mx-auto max-w-5xl">
        <Eyebrow>{eyebrow}</Eyebrow>
        <ScrambleHeading
          text={title}
          className="text-5xl leading-none font-black tracking-tight text-white uppercase sm:text-6xl md:text-7xl lg:text-8xl"
        />
        <p className="mt-6 max-w-2xl text-base leading-relaxed text-white/55 sm:text-lg">{lead}</p>
        {children}
      </div>
    </section>
  );
}

export function Divider() {
  return (
    <span
      aria-hidden="true"
      className="block h-px w-full"
      style={{
        background:
          "linear-gradient(to right, transparent, rgba(255,255,255,0.08) 25%, rgba(255,255,255,0.08) 75%, transparent)",
      }}
    />
  );
}

/** A titled block of a page. `name` feeds the analytics drop-off chart (data-section). */
export function Section({
  name,
  eyebrow,
  title,
  lead,
  children,
}: {
  name?: string;
  eyebrow?: string;
  title?: string;
  lead?: string;
  children: React.ReactNode;
}) {
  return (
    <section data-section={name} className={`py-16 sm:py-20 ${GUTTER}`}>
      <div className="mx-auto max-w-5xl">
        {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
        {title ? (
          <h2
            data-reveal
            className="max-w-3xl text-3xl leading-tight font-black tracking-tight text-white sm:text-4xl md:text-5xl"
            style={DISPLAY}
          >
            {title}
          </h2>
        ) : null}
        {lead ? (
          <p
            data-reveal
            className="mt-5 max-w-2xl text-base leading-relaxed text-white/55 sm:text-lg"
          >
            {lead}
          </p>
        ) : null}
        <div className={title || lead ? "mt-12" : ""}>{children}</div>
      </div>
    </section>
  );
}

export function PillLink({
  href,
  children,
  solid = false,
}: {
  href: string;
  children: React.ReactNode;
  solid?: boolean;
}) {
  const external = /^https?:/.test(href);
  const className = `inline-flex items-center gap-2 rounded-full border px-5 py-2.5 text-[11px] font-semibold tracking-widest uppercase transition-all ${
    solid
      ? "border-white bg-white text-black hover:bg-white/85"
      : "border-white/15 bg-white/6 text-white/75 hover:border-white/30 hover:bg-white/10 hover:text-white"
  }`;
  return external ? (
    <a href={href} className={className} style={MONO}>
      {children} <span aria-hidden="true">↗</span>
    </a>
  ) : (
    <Link href={href} className={className} style={MONO}>
      {children} <span aria-hidden="true">→</span>
    </Link>
  );
}

export function Tag({ children, accent }: { children: React.ReactNode; accent?: string }) {
  return (
    <span
      className="inline-flex rounded-md border px-2.5 py-1 text-[10px] font-semibold tracking-[0.22em] uppercase"
      style={{
        ...MONO,
        color: accent ?? "rgba(255,255,255,0.6)",
        borderColor: accent ? `${accent}55` : "rgba(255,255,255,0.12)",
        background: accent ? `${accent}14` : "rgba(255,255,255,0.03)",
      }}
    >
      {children}
    </span>
  );
}

/** Small mono chips for a stack or a list of short facts. */
export function Chips({ items }: { items: string[] }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {items.map((item) => (
        <li
          key={item}
          className="rounded-md border border-white/8 bg-white/3 px-2.5 py-1 text-[11px] text-white/55"
          style={MONO}
        >
          {item}
        </li>
      ))}
    </ul>
  );
}
