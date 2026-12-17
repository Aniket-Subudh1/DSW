import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/seo";

export const metadata: Metadata = createPageMetadata({
  title: "Careers: open roles",
  description:
    "Join DevSomeware. Explore open engineering, design and product roles and help build our own software products.",
  path: "/hire",
  keywords: [
    "DevSomeware careers",
    "DevSomeware jobs",
    "software developer jobs",
    "next.js developer jobs",
    "remote developer jobs India",
    "internship software development",
  ],
});

export default function HireLayout({ children }: { children: React.ReactNode }) {
  return children;
}
