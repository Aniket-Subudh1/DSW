"use client";

import dynamic from "next/dynamic";
import diamondAnimation from "@/public/assets/diamond.json";

// lottie-web reads `document` when it loads, so the player is fetched in the browser only.
const Lottie = dynamic(() => import("lottie-react"), { ssr: false });

/** The small turning diamond above the home page's headline. Decoration only. */
export default function Diamond() {
  return (
    <div aria-hidden="true" className="h-16 w-16 sm:h-20 sm:w-20">
      <Lottie
        animationData={diamondAnimation}
        loop
        className="h-full w-full opacity-75 mix-blend-screen"
      />
    </div>
  );
}
