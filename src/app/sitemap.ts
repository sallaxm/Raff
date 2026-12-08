import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";
import { supabasePublic } from "@/lib/supabase/public";

// Rebuilt at most once an hour.
export const revalidate = 3600;

const PAGE_SIZE = 1000;

/** Public pages plus every course and program page, so they can be found on Google. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const now = new Date();

  const pages: MetadataRoute.Sitemap = [
    { url: `${base}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${base}/browse`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/resources`, changeFrequency: "daily", priority: 0.6 },
    { url: `${base}/about`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${base}/guidelines`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${base}/terms`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${base}/privacy`, changeFrequency: "yearly", priority: 0.2 },
  ];

  const supabase = supabasePublic();
  if (!supabase) return pages;

  // Courses (paged, PostgREST caps responses at 1000 rows).
  const courses: { id: string }[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("courses")
      .select("id")
      .order("id")
      .range(from, from + PAGE_SIZE - 1);
    if (error || !data?.length) break;
    courses.push(...data);
    if (data.length < PAGE_SIZE) break;
  }

  const [{ data: counts }, { data: majors }, { data: colleges }] = await Promise.all([
    supabase.from("course_resource_counts").select("course_id, resource_count, last_upload_at"),
    supabase.from("majors").select("id"),
    supabase.from("colleges").select("slug"),
  ]);
  const byCourse = new Map((counts ?? []).map((c) => [c.course_id as string, c]));

  for (const c of courses) {
    const stat = byCourse.get(c.id);
    pages.push({
      url: `${base}/course/${c.id}`,
      lastModified: stat?.last_upload_at ? new Date(stat.last_upload_at as string) : undefined,
      changeFrequency: "weekly",
      // Courses that already have files are the most useful landing pages.
      priority: stat && (stat.resource_count as number) > 0 ? 0.7 : 0.4,
    });
  }
  for (const m of majors ?? []) pages.push({ url: `${base}/browse/major/${m.id}`, changeFrequency: "monthly", priority: 0.5 });
  for (const c of colleges ?? []) {
    if (c.slug) pages.push({ url: `${base}/browse/college/${c.slug}`, changeFrequency: "monthly", priority: 0.5 });
  }

  return pages;
}
