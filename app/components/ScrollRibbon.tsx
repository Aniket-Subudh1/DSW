import { PRODUCTS } from "@/lib/products";

// Each product and what it is for, so the ribbon says what the company makes.
const ITEMS = PRODUCTS.flatMap((p) => [`{ ${p.name} }`, `{ ${p.category} }`]);

const TRACK = [...ITEMS, ...ITEMS];

export default function ScrollRibbon() {
  return (
    <div
      aria-hidden="true"
      className="w-full overflow-hidden border-y border-white/10 bg-black select-none"
    >
      <div className="w-full overflow-hidden border-b border-white/[0.07]">
        <div
          className="flex shrink-0 whitespace-nowrap text-white/55 will-change-transform"
          style={{ animation: "marquee-l 28s linear infinite" }}
        >
          {TRACK.map((text, i) => (
            <span
              key={i}
              className="inline-flex items-center gap-4 px-6 py-3 text-xs font-semibold tracking-[0.18em] uppercase sm:text-sm"
            >
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-white/30" />
              {text}
            </span>
          ))}
        </div>
      </div>

      <div className="w-full overflow-hidden">
        <div
          className="flex shrink-0 whitespace-nowrap text-white/30 will-change-transform"
          style={{ animation: "marquee-r 22s linear infinite" }}
        >
          {TRACK.map((text, i) => (
            <span
              key={i}
              className="inline-flex items-center gap-4 px-6 py-3 text-xs font-medium tracking-[0.18em] uppercase sm:text-sm"
            >
              <span className="h-1 w-1 shrink-0 rounded-full bg-white/20" />
              {text}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
