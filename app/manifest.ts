import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "DevSomeware",
    short_name: "DevSomeware",
    description:
      "DevSomeware builds and runs its own software products: Evensquare, Aaksharkul, PG Master and QwikTest.",
    start_url: "/",
    display: "standalone",
    background_color: "#050505",
    theme_color: "#050505",
    icons: [
      {
        src: "/favicon.ico",
        sizes: "48x48",
        type: "image/x-icon",
      },
    ],
  };
}
