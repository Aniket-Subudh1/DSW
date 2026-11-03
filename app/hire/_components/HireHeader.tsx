import Image from "next/image";
import Link from "next/link";

/** Slim sticky header shared by the hiring pages (same look as the contact page). */
export default function HireHeader({ back }: { back?: { href: string; label: string } }) {
  const target = back ?? { href: "/", label: "Home" };
  return (
    <>
      <header className="sticky top-0 z-50 flex items-center justify-between border-b border-white/6 bg-black/80 px-6 py-4 backdrop-blur-md md:px-10">
        <Link href="/" className="group flex items-center gap-2.5">
          <Image
            src="/logo/logo-v2.png"
            alt="Devsomeware"
            width={28}
            height={28}
            className="opacity-90"
          />
          <span
            className="text-sm font-bold tracking-wider text-white/80 uppercase transition-colors group-hover:text-white"
            style={{ fontFamily: "var(--font-museo-moderno)" }}
          >
            Devsomeware
          </span>
        </Link>
        <Link
          href={target.href}
          className="inline-flex items-center gap-1.5 text-[11px] tracking-widest text-white/30 uppercase transition-colors hover:text-white/70"
          style={{ fontFamily: "var(--font-geist-mono)" }}
        >
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden
          >
            <path d="M19 12H5M5 12l7-7M5 12l7 7" />
          </svg>
          {target.label}
        </Link>
      </header>
      <div
        className="h-px w-full"
        style={{
          background:
            "linear-gradient(to right, transparent, rgba(255,255,255,0.08) 25%, rgba(255,255,255,0.08) 75%, transparent)",
        }}
      />
    </>
  );
}
