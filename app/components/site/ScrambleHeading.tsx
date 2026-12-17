"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrambleTextPlugin } from "gsap/ScrambleTextPlugin";

gsap.registerPlugin(ScrambleTextPlugin);

/**
 * A page title that decodes on arrival. The real words are in the HTML from the server, so search
 * engines, screen readers and visitors without JavaScript all get them; the scramble is only decoration.
 */
export default function ScrambleHeading({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const tween = gsap.to(el, {
      duration: 1.1,
      ease: "none",
      scrambleText: { text, chars: "█▓▒░_/\\|<>{}[]", revealDelay: 0.2, speed: 0.55 },
    });
    return () => {
      tween.kill();
      el.textContent = text;
    };
  }, [text]);

  return (
    <h1
      ref={ref}
      aria-label={text}
      className={className}
      style={{ fontFamily: "var(--font-museo-moderno)" }}
    >
      {text}
    </h1>
  );
}
