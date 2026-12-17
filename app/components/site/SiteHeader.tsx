"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useSyncExternalStore } from "react";

export const NAV_LINKS = [
  { label: "Products", href: "/products" },
  { label: "Partners", href: "/partners" },
  { label: "About", href: "/about" },
  { label: "Careers", href: "/hire" },
  { label: "Work with us", href: "/services" },
];

function subscribeToScroll(onChange: () => void) {
  window.addEventListener("scroll", onChange, { passive: true });
  return () => window.removeEventListener("scroll", onChange);
}

/** The one header every public page shares: the wordmark, five links and the way to reach us. */
export default function SiteHeader() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  // Clear over the top of a page, solid once it scrolls. Read straight from the window, no effect.
  const scrolled = useSyncExternalStore(
    subscribeToScroll,
    () => window.scrollY > 24,
    () => false
  );

  const active = (href: string) => path === href || path.startsWith(`${href}/`);

  return (
    <header
      className={`fixed top-0 right-0 left-0 z-50 border-b transition-all duration-300 ${
        scrolled || open
          ? "border-white/[0.07] bg-black/80 backdrop-blur-md"
          : "border-transparent bg-transparent"
      }`}
    >
      <nav
        aria-label="Main"
        className="flex items-center justify-between px-6 py-4 sm:px-10 sm:py-5 lg:px-20"
      >
        <Link href="/" className="group flex shrink-0 items-center gap-3">
          <Image
            src="/logo/logo-v2.png"
            alt=""
            width={30}
            height={30}
            priority
            className="opacity-90 transition-opacity group-hover:opacity-100"
          />
          <span
            className="text-sm font-bold tracking-widest whitespace-nowrap text-white/85 transition-colors group-hover:text-white sm:text-base"
            style={{ fontFamily: "var(--font-museo-moderno)" }}
          >
            DEVSOMEWARE
          </span>
        </Link>

        <ul className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-8 lg:flex xl:gap-11">
          {NAV_LINKS.map(({ label, href }) => (
            <li key={href}>
              <Link
                href={href}
                aria-current={active(href) ? "page" : undefined}
                className="group relative text-sm font-medium tracking-wide text-white/60 transition-colors hover:text-white aria-[current=page]:text-white"
              >
                {label}
                <span className="absolute -bottom-1 left-0 h-px w-0 bg-white/80 transition-all duration-300 group-hover:w-full group-aria-[current=page]:w-full" />
              </Link>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-4">
          <Link
            href="/contact"
            className="hidden items-center rounded-full border border-white/15 bg-white/6 px-5 py-2 text-xs font-semibold tracking-widest text-white/70 uppercase transition-all hover:border-white/25 hover:bg-white/10 hover:text-white lg:inline-flex"
            style={{ fontFamily: "var(--font-geist-mono)" }}
          >
            Contact
          </Link>
          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-controls="site-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            className="flex h-8 w-8 items-center justify-center lg:hidden"
          >
            <span className="flex w-5 flex-col gap-1.5">
              <span
                className={`block h-px w-full bg-white/90 transition-transform duration-300 ${open ? "translate-y-[7px] rotate-45" : ""}`}
              />
              <span
                className={`block h-px w-full bg-white/90 transition-opacity duration-300 ${open ? "opacity-0" : ""}`}
              />
              <span
                className={`block h-px w-full bg-white/90 transition-transform duration-300 ${open ? "-translate-y-[7px] -rotate-45" : ""}`}
              />
            </span>
          </button>
        </div>
      </nav>

      <div
        id="site-menu"
        hidden={!open}
        className="border-t border-white/[0.07] px-6 pt-4 pb-10 lg:hidden"
      >
        <ul>
          {[...NAV_LINKS, { label: "Contact", href: "/contact" }].map(({ label, href }) => (
            <li key={href} className="border-b border-white/[0.07]">
              <Link
                href={href}
                onClick={() => setOpen(false)}
                className="block py-4 text-2xl font-bold tracking-wide text-white/90"
                style={{ fontFamily: "var(--font-museo-moderno)" }}
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </header>
  );
}
