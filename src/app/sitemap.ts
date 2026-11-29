import type { MetadataRoute } from "next";
import { site } from "@/config/site";
import { listPublicSlugs } from "@/server/services/public-menu";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const slugs = await listPublicSlugs().catch(() => []);
  return [
    { url: site.url, changeFrequency: "weekly", priority: 1 },
    ...slugs.map((s) => ({ url: `${site.url}/${s.slug}`, lastModified: s.menu_updated_at, changeFrequency: "daily" as const, priority: 0.8 })),
  ];
}
