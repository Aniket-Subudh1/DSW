import { MetadataRoute } from "next";
import { listOpenJobs } from "@/lib/hiring/jobs-repository";
import { PRODUCTS } from "@/lib/products";
import { getBaseUrl } from "@/lib/seo";

// Job URLs come from the database, so build the sitemap per request (no DB access at build time).
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getBaseUrl();
  const now = new Date();

  const routes: Array<{
    path: string;
    changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
    priority: number;
  }> = [
    { path: "/", changeFrequency: "weekly", priority: 1 },
    { path: "/products", changeFrequency: "weekly", priority: 0.9 },
    ...PRODUCTS.map((product) => ({
      path: `/products/${product.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.9,
    })),
    { path: "/partners", changeFrequency: "monthly", priority: 0.7 },
    { path: "/about", changeFrequency: "monthly", priority: 0.8 },
    { path: "/services", changeFrequency: "monthly", priority: 0.6 },
    { path: "/hire", changeFrequency: "weekly", priority: 0.7 },
    { path: "/contact", changeFrequency: "monthly", priority: 0.7 },
    { path: "/privacy", changeFrequency: "yearly", priority: 0.4 },
    { path: "/terms", changeFrequency: "yearly", priority: 0.4 },
    { path: "/refund", changeFrequency: "yearly", priority: 0.3 },
  ];

  const entries: MetadataRoute.Sitemap = routes.map((route) => ({
    url: `${baseUrl}${route.path}`,
    lastModified: now,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));

  // A database hiccup must never break the whole sitemap.
  try {
    const jobs = await listOpenJobs();
    for (const job of jobs) {
      entries.push({
        url: `${baseUrl}/hire/${job.slug}`,
        lastModified: job.publishedAt ? new Date(job.publishedAt) : now,
        changeFrequency: "weekly",
        priority: 0.6,
      });
    }
  } catch (err) {
    console.error("[sitemap] failed to load jobs:", err);
  }

  return entries;
}
