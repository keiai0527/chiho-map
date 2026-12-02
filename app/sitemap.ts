import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/config";
import { getAllMembers, getCities } from "@/lib/data";
import { getCitySoudan } from "@/lib/soudan/cities";
import { LIFE_THEMES } from "@/lib/themes";

const SITE = SITE_URL;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const cities = await getCities();
  const members = await getAllMembers();
  const now = new Date();

  return [
    { url: `${SITE}/`, lastModified: now, changeFrequency: "weekly", priority: 1.0 },
    { url: `${SITE}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE}/hajimete`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE}/support`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE}/themes`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    ...LIFE_THEMES.map((t) => ({
      url: `${SITE}/themes/${t.id}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...cities.map((c) => ({
      url: `${SITE}/${c.id}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...cities.map((c) => ({
      url: `${SITE}/hikaku/${c.id}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
    { url: `${SITE}/soudan`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    ...cities
      .filter((c) => getCitySoudan(c.id))
      .map((c) => ({
        url: `${SITE}/${c.id}/soudan`,
        lastModified: now,
        changeFrequency: "monthly" as const,
        priority: 0.7,
      })),
    ...members.map((m) => ({
      url: `${SITE}/giin/${m.id}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}
