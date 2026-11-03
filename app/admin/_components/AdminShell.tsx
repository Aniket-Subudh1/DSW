"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { BarChart3, Briefcase, LayoutDashboard, LogOut, Settings, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { adminFetch } from "../_lib/api";
import { fontDisplay, fontMono } from "./ui";

const NAV_ITEMS = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/leads", label: "Leads", icon: Users },
  { href: "/admin/hiring", label: "Hiring", icon: Briefcase },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/admin/settings", label: "Settings", icon: Settings },
] as const;

function isActive(pathname: string, href: string) {
  return href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
}

export async function logout() {
  try {
    await adminFetch("/api/admin/auth/logout", { method: "POST" });
  } finally {
    window.location.assign("/admin/login");
  }
}

export default function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [loggingOut, setLoggingOut] = useState(false);

  return (
    <div className="min-h-dvh bg-black text-white">
      <div
        className="pointer-events-none fixed inset-0 z-[60] bg-repeat opacity-[0.04]"
        style={{ backgroundImage: "url('/assets/noise.png')", backgroundSize: "200px 200px" }}
        aria-hidden
      />

      {/*
        Desktop sidebar. Uses `fixed` rather than `sticky`: globals.css sets
        `overflow-x: hidden` on html/body, which turns body into a scroll container
        and silently disables sticky positioning.
      */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-white/[0.06] bg-black px-4 py-6 md:flex">
        <Brand />
        <nav className="mt-10 flex flex-col gap-1" aria-label="Main">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = isActive(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors",
                  active
                    ? "bg-white/[0.08] text-white"
                    : "text-white/50 hover:bg-white/[0.04] hover:text-white"
                )}
              >
                <Icon className="size-4" aria-hidden />
                {label}
              </Link>
            );
          })}
        </nav>
        <button
          type="button"
          disabled={loggingOut}
          onClick={() => {
            setLoggingOut(true);
            void logout();
          }}
          className="mt-auto flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-white/40 transition-colors hover:bg-white/[0.04] hover:text-white disabled:opacity-50"
        >
          <LogOut className="size-4" aria-hidden />
          Sign out
        </button>
      </aside>

      <div className="flex min-h-dvh min-w-0 flex-col md:pl-64">
        {/* Mobile header (fixed for the same reason as the sidebar) */}
        <header className="fixed inset-x-0 top-0 z-50 box-content flex h-14 items-center justify-between border-b border-white/[0.06] bg-black/90 px-5 pt-[env(safe-area-inset-top)] backdrop-blur-md md:hidden">
          <Brand compact />
        </header>

        <main className="flex-1 px-4 pt-[calc(4.75rem+env(safe-area-inset-top))] pb-[calc(5.5rem+env(safe-area-inset-bottom))] sm:px-6 md:px-10 md:py-10">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>

      {/* Mobile bottom tab bar */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-5 border-t border-white/[0.08] bg-black/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
      >
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                fontMono,
                "flex flex-col items-center gap-1 py-2.5 text-[10px] tracking-wider uppercase transition-colors",
                active ? "text-white" : "text-white/40"
              )}
            >
              <Icon className="size-5" aria-hidden />
              {label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

function Brand({ compact }: { compact?: boolean }) {
  return (
    <Link href="/admin" className="flex items-center gap-2.5 px-2">
      <Image src="/logo/logo-v2.png" alt="" width={26} height={26} className="opacity-90" />
      <div className="flex flex-col leading-none">
        <span
          className={cn(fontDisplay, "text-sm font-bold tracking-wider text-white/90 uppercase")}
        >
          Devsomeware
        </span>
        {!compact && (
          <span
            className={cn(fontMono, "mt-1 text-[9px] tracking-[0.25em] text-white/35 uppercase")}
          >
            Leads
          </span>
        )}
      </div>
    </Link>
  );
}
