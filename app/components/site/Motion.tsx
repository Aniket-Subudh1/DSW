"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Reveals [data-reveal] elements as they scroll into view. Pages stay server-rendered; this only adds a
 * class. The layout's inline script un-hides everything if this never runs.
 */
export default function Motion() {
  const path = usePathname();

  useEffect(() => {
    document.documentElement.dataset.motion = "ready";
    const pending = document.querySelectorAll<HTMLElement>("[data-reveal]:not(.is-in)");
    if (!("IntersectionObserver" in window)) {
      pending.forEach((el) => el.classList.add("is-in"));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-in");
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px" }
    );
    pending.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [path]);

  return null;
}
