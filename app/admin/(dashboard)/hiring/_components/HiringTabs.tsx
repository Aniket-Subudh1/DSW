"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { fontMono } from "../../../_components/ui";

const TABS = [
  { href: "/admin/hiring", label: "Jobs" },
  { href: "/admin/hiring/applications", label: "Applications" },
] as const;

export default function HiringTabs() {
  const pathname = usePathname();
  const active = pathname.startsWith("/admin/hiring/applications")
    ? "/admin/hiring/applications"
    : "/admin/hiring";

  return (
    <nav
      aria-label="Hiring sections"
      className="inline-flex rounded-full border border-white/10 bg-white/[0.03] p-1"
    >
      {TABS.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          aria-current={active === tab.href ? "page" : undefined}
          className={cn(
            fontMono,
            "rounded-full px-4 py-1.5 text-[11px] tracking-widest uppercase transition-colors",
            active === tab.href ? "bg-white text-black" : "text-white/50 hover:text-white"
          )}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
