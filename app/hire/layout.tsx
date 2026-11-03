import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/seo";

export const metadata: Metadata = createPageMetadata({
  title: "Hiring at Devsomeware — Open Roles",
  description:
    "Join Devsomeware. Explore open engineering, design and product roles and apply to build high-performance software for startups and businesses.",
  path: "/hire",
  keywords: [
    "Devsomeware careers",
    "Devsomeware jobs",
    "software developer jobs",
    "next.js developer jobs",
    "remote developer jobs India",
    "internship software development",
  ],
});

export default function HireLayout({ children }: { children: React.ReactNode }) {
  return children;
}
