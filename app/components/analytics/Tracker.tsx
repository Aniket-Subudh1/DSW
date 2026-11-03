"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { flush, getSession, randomId, track, trackingDisabled } from "@/lib/analytics/client";
import { classifyCta } from "@/lib/analytics/sources";
import { LIMITS, SCROLL_MILESTONES } from "@/lib/analytics/types";

/** Share of the page that has been on screen, 0–100. */
function scrollDepth(): number {
  const doc = document.documentElement;
  const scrollable = doc.scrollHeight - window.innerHeight;
  // Pages that barely scroll (or the home preloader) don't produce depth data.
  if (scrollable < 50) return 0;
  return Math.min(
    100,
    Math.round(((window.scrollY + window.innerHeight) / doc.scrollHeight) * 100)
  );
}

/** `display: contents` wrappers have no box, so observe their first real child. */
function observableTarget(el: Element): Element | null {
  return getComputedStyle(el).display === "contents" ? el.firstElementChild : el;
}

let lastView: { state: PageState; at: number } | null = null;

const THRESHOLDS = Array.from({ length: 21 }, (_, i) => i / 20);

interface PageState {
  pv: string;
  path: string;
  maxDepth: number;
  milestones: Set<number>;
  sections: Set<string>;
  engagedMs: number;
  visibleSince: number | null;
}

/**
 * First-party, cookieless analytics tracker. Mounted once in the root layout.
 * Tracks page views, scroll depth, home-page section reach, call-to-action
 * clicks and engaged time, and sends them in small batches to /api/track.
 */
export default function Tracker() {
  const pathname = usePathname();
  const page = useRef<PageState | null>(null);

  // Page view on every route change (and engagement for the page being left).
  useEffect(() => {
    if (trackingDisabled()) return;

    const cleanup = (state: PageState) => () => {
      sendEngagement(state);
      flush();
    };

    // React dev mode mounts effects twice: reuse a page view started <1.5s ago
    // for the same path instead of recording a duplicate.
    if (lastView && lastView.state.path === pathname && Date.now() - lastView.at < 1500) {
      const reused = lastView.state;
      if (reused.visibleSince === null && document.visibilityState === "visible") {
        reused.visibleSince = Date.now();
      }
      page.current = reused;
      return cleanup(reused);
    }

    const { isNew, session } = getSession();
    const state: PageState = {
      pv: randomId(),
      path: pathname,
      maxDepth: 0,
      milestones: new Set(),
      sections: new Set(),
      engagedMs: 0,
      visibleSince: document.visibilityState === "visible" ? Date.now() : null,
    };
    page.current = state;
    lastView = { state, at: Date.now() };

    track(
      "pageview",
      state.pv,
      isNew
        ? {
            landing: true,
            ...(session.referrerHost && { referrerHost: session.referrerHost }),
            ...(session.utmSource && { utmSource: session.utmSource }),
            ...(session.utmMedium && { utmMedium: session.utmMedium }),
            ...(session.utmCampaign && { utmCampaign: session.utmCampaign }),
          }
        : { landing: false },
      pathname
    );

    return cleanup(state);
  }, [pathname]);

  // Scroll depth, engagement, section reach and CTA clicks (listeners set up once).
  useEffect(() => {
    if (trackingDisabled()) return;

    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const state = page.current;
        if (!state) return;
        const depth = scrollDepth();
        if (depth > state.maxDepth) state.maxDepth = depth;
        for (const m of SCROLL_MILESTONES) {
          if (depth >= m && !state.milestones.has(m)) {
            state.milestones.add(m);
            track("scroll", state.pv, { depth: m }, state.path);
          }
        }
      });
    };

    const onVisibility = () => {
      const state = page.current;
      if (!state) return;
      if (document.visibilityState === "hidden") {
        sendEngagement(state);
        flush();
      } else if (state.visibleSince === null) {
        // Back to the tab: keep counting (a "hidden" flush paused the clock).
        state.visibleSince = Date.now();
      }
    };

    const onPageHide = () => {
      if (page.current) sendEngagement(page.current);
      flush();
    };

    const onClick = (e: MouseEvent) => {
      const state = page.current;
      const anchor = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!state || !anchor) return;
      // textContent (not innerText) so CSS uppercase doesn't split "Book a Call" / "BOOK A CALL".
      const label = (anchor.getAttribute("aria-label") || anchor.textContent || "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, LIMITS.label);
      const kind = classifyCta(anchor.getAttribute("href") ?? "", label, location.origin);
      if (!kind) return;
      const section = anchor.closest("[data-section]")?.getAttribute("data-section") ?? undefined;
      track("cta", state.pv, { kind, label, ...(section && { section }) }, state.path);
      flush(); // The click usually navigates away — send now.
    };

    // Section reach: a section counts once ≥40% of it (or of the screen) has been visible.
    const observed = new WeakSet<Element>();
    const sectionOf = new WeakMap<Element, string>();
    const io = new IntersectionObserver(
      (entries) => {
        const state = page.current;
        if (!state) return;
        for (const entry of entries) {
          const name = sectionOf.get(entry.target);
          if (!name || state.sections.has(name) || !entry.isIntersecting) continue;
          const needed = Math.min(entry.boundingClientRect.height, window.innerHeight) * 0.4;
          if (entry.intersectionRect.height >= needed && needed > 0) {
            state.sections.add(name);
            track("section", state.pv, { section: name }, state.path);
          }
        }
      },
      { threshold: THRESHOLDS }
    );

    const scanSections = () => {
      document.querySelectorAll("[data-section]").forEach((el) => {
        const target = observableTarget(el);
        const name = el.getAttribute("data-section");
        if (!target || !name || observed.has(target)) return;
        observed.add(target);
        sectionOf.set(target, name);
        io.observe(target);
      });
    };
    scanSections();
    // Sections can mount later (e.g. after the home preloader) — rescan on DOM changes.
    let scanTimer: ReturnType<typeof setTimeout> | null = null;
    const mo = new MutationObserver(() => {
      if (scanTimer) return;
      scanTimer = setTimeout(() => {
        scanTimer = null;
        scanSections();
      }, 300);
    });
    mo.observe(document.body, { childList: true, subtree: true });

    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onPageHide);
    document.addEventListener("click", onClick, true);

    return () => {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onPageHide);
      document.removeEventListener("click", onClick, true);
      io.disconnect();
      mo.disconnect();
      if (scanTimer) clearTimeout(scanTimer);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return null;
}

/**
 * Sends the time this page has been visible (cumulative, so the server keeps
 * the max per page view) and the deepest scroll reached.
 */
function sendEngagement(state: PageState) {
  if (state.visibleSince !== null) {
    state.engagedMs += Date.now() - state.visibleSince;
    state.visibleSince = null;
  }
  if (state.engagedMs < 1000) return;
  track("engage", state.pv, { ms: state.engagedMs, depth: state.maxDepth }, state.path);
}
