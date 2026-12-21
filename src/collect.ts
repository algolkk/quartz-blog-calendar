import type { FullSlug, QuartzPluginData } from "@quartz-community/types";
import { resolveRelative } from "@quartz-community/utils/path";
import { dayKey, type PostsByDay } from "./calendar";

export type DateType = "created" | "modified" | "published";

/** Whether `slug` is `prefix` itself or lies under it (`blog` matches `blog/x`, not `blogroll`) */
export function slugIn(slug: string, prefix: string): boolean {
  const p = prefix.replace(/^\/+|\/+$/g, "");
  return p === "" || slug === p || slug.startsWith(`${p}/`);
}

export function isFolderIndex(slug: string): boolean {
  return slug === "index" || slug.endsWith("/index");
}

/** The post's date, or undefined when the page is not a post or has no real date of that type */
export function postDate(
  file: QuartzPluginData,
  folder: string,
  dateType: DateType,
): Date | undefined {
  const slug = file.slug;
  if (!slug || isFolderIndex(slug) || !slugIn(slug, folder)) return undefined;
  // A date no source gave is the build time (listed in `fallbackDates`): it isn't a posting day
  const fallback = (file as Record<string, unknown>).fallbackDates;
  if (Array.isArray(fallback) && fallback.includes(dateType)) return undefined;
  const date = file.dates?.[dateType];
  return date instanceof Date && !Number.isNaN(date.getTime()) ? date : undefined;
}

export function collectPosts(
  allFiles: QuartzPluginData[],
  current: FullSlug,
  folder: string,
  dateType: DateType,
): PostsByDay {
  const dated: { key: string; time: number; title: string; slug: FullSlug }[] = [];
  for (const file of allFiles) {
    const date = postDate(file, folder, dateType);
    if (!date) continue;
    dated.push({
      key: dayKey(date),
      time: date.getTime(),
      title: file.frontmatter?.title ?? file.slug!,
      slug: file.slug!,
    });
  }
  dated.sort((a, b) => a.time - b.time || a.title.localeCompare(b.title));

  const posts: PostsByDay = {};
  for (const { key, title, slug } of dated) {
    (posts[key] ??= []).push({ t: title, h: resolveRelative(current, slug) });
  }
  return posts;
}
