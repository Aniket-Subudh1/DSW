import Image from "next/image";
import Link from "next/link";
import { NoiseBackground } from "@/app/components/ui/noise-background";
import { PRODUCTS } from "@/lib/products";
import Diamond from "./Diamond";
import { MONO } from "./ui";

const GLOW = ["rgb(180, 120, 255)", "rgb(100, 180, 255)", "rgb(255, 180, 100)"];

const FACTS = [
  ["Our own products", `${PRODUCTS.length} products that we design, build and run ourselves.`],
  ["One team", "Product, design and engineering sit together, from first sketch to support."],
  ["Made in India", "A private limited company, incorporated in India."],
] as const;

const delay = (seconds: number) => ({ animationDelay: `${seconds}s` });

/** The home page's opening: what the company is, in one sentence, over the paper-cut backdrop. */
export default function Hero() {
  return (
    <section className="relative min-h-[100svh] w-full overflow-hidden bg-black">
      <Image src="/assets/bg.png" alt="" fill priority quality={100} className="object-cover" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 bg-[url('/assets/noise.png')] bg-[length:200px_200px] bg-repeat opacity-10 mix-blend-soft-light"
      />
      <div className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-r from-black/70 via-black/35 to-transparent" />
      <div className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-black/55 via-transparent to-black/20" />

      <div className="relative z-20 flex min-h-[100svh] items-center pt-24 pb-10 sm:pt-28 lg:pt-0 lg:pb-0">
        <div className="w-full px-6 sm:px-10 lg:px-20">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-2 xl:gap-16">
            <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
              <div
                className="rise mb-6 flex items-center gap-3 sm:mb-9 lg:mt-20"
                style={delay(0.1)}
              >
                <span className="h-px w-10 bg-white/35 sm:w-14" />
                <Diamond />
                <span className="h-px w-10 bg-white/35 sm:w-14" />
              </div>

              <h1
                className="rise max-w-[18ch] text-[30px] leading-[1.15] font-medium text-white/95 sm:text-[44px]"
                style={{ fontFamily: "var(--font-museo-moderno)", ...delay(0.2) }}
              >
                We build our own software products.
              </h1>

              <p
                className="rise mt-7 max-w-[60ch] text-base leading-[1.65] text-white/65 sm:mt-10 sm:text-lg"
                style={delay(0.3)}
              >
                DevSomeware designs, builds and runs {PRODUCTS.length} products of its own:
                Evensquare for shared expenses, Aaksharkul for learning, PG Master for hostels and
                QwikTest for exams.
              </p>
            </div>

            <div
              className="rise flex flex-col items-center justify-center gap-5 sm:gap-7 lg:row-span-2 lg:mt-16"
              style={delay(0.4)}
            >
              <NoiseBackground
                containerClassName="w-full max-w-[700px] h-[214px] sm:w-[380px] sm:h-[254px] lg:w-[460px] lg:h-[307px] xl:w-[540px] xl:h-[360px] p-[4px] rounded-sm bg-black backdrop-blur-none"
                className="h-full w-full rounded-lg"
                gradientColors={GLOW}
                speed={0.06}
              >
                <div className="relative h-full w-full overflow-hidden bg-black">
                  <Image
                    src="/assets/bann.png"
                    alt="We build products that actually scale"
                    fill
                    priority
                    sizes="(min-width: 1280px) 540px, (min-width: 1024px) 460px, 100vw"
                    className="object-cover"
                  />
                </div>
              </NoiseBackground>

              <NoiseBackground
                containerClassName="w-full sm:w-fit p-1.5 rounded-full bg-neutral-900"
                gradientColors={GLOW}
              >
                <Link
                  href="/products"
                  className="flex min-w-[220px] items-center justify-center gap-2 rounded-full bg-gradient-to-r from-black via-neutral-950 to-neutral-900 px-5 py-3 text-[11px] font-semibold tracking-[0.24em] text-white/85 uppercase shadow-[0px_1px_0px_0px_rgba(255,255,255,0.08)_inset] transition-all duration-150 hover:text-white active:scale-95 sm:min-w-0 sm:px-6 sm:text-sm sm:tracking-widest"
                >
                  See the products
                  <span aria-hidden="true" className="text-sm leading-none text-white/70">
                    &rarr;
                  </span>
                </Link>
              </NoiseBackground>
            </div>

            <div className="rise mb-4 lg:mb-8" style={delay(0.5)}>
              <NoiseBackground
                containerClassName="w-full p-[2px] rounded-lg bg-black"
                gradientColors={GLOW}
                speed={0.05}
              >
                <dl className="grid rounded-[5px] bg-black/90 px-5 py-5 sm:grid-cols-3 sm:px-6">
                  {FACTS.map(([term, detail], i) => (
                    <div
                      key={term}
                      className={`py-3 sm:py-0 ${i ? "border-t border-white/[0.08] sm:border-t-0 sm:border-l sm:pl-6" : ""} ${i < 2 ? "sm:pr-6" : ""}`}
                    >
                      <dt
                        className="mb-1.5 text-[9px] tracking-[0.18em] text-white/45 uppercase"
                        style={MONO}
                      >
                        {term}
                      </dt>
                      <dd className="text-[13px] leading-[1.5] font-medium text-white/85 sm:text-[12px]">
                        {detail}
                      </dd>
                    </div>
                  ))}
                </dl>
              </NoiseBackground>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
