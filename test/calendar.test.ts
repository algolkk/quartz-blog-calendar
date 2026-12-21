import { describe, expect, it } from "vitest";
import type { QuartzPluginData } from "@quartz-community/types";
import {
  addMonths,
  cellModel,
  initialMonth,
  monthGrid,
  monthLabel,
  navigable,
  weekdayLabels,
  type CalendarData,
} from "../src/calendar";
import { collectPosts, postDate, slugIn } from "../src/collect";
import { assertFullSlug } from "./helpers";

const page = (slug: string, created?: string, extra: Record<string, unknown> = {}) =>
  ({
    slug,
    frontmatter: { title: slug.split("/").pop() },
    dates: created
      ? {
          created: new Date(`${created}T00:00:00`),
          modified: new Date(),
          published: new Date(),
        }
      : undefined,
    ...extra,
  }) as unknown as QuartzPluginData;

describe("monthGrid", () => {
  it("pads December 2026 (starts on a Tuesday) for a Sunday start", () => {
    const weeks = monthGrid({ year: 2026, month: 12 }, 0);
    expect(weeks[0]).toEqual([null, null, 1, 2, 3, 4, 5]);
    expect(weeks.at(-1)).toEqual([27, 28, 29, 30, 31, null, null]);
  });

  it("shifts the columns for a Monday start", () => {
    expect(monthGrid({ year: 2026, month: 12 }, 1)[0]).toEqual([null, 1, 2, 3, 4, 5, 6]);
  });

  it("handles leap years", () => {
    expect(monthGrid({ year: 2028, month: 2 }, 0).flat().filter(Boolean)).toHaveLength(29);
  });
});

describe("addMonths", () => {
  it("crosses year boundaries both ways", () => {
    expect(addMonths({ year: 2026, month: 12 }, 1)).toEqual({ year: 2027, month: 1 });
    expect(addMonths({ year: 2026, month: 1 }, -1)).toEqual({ year: 2025, month: 12 });
  });
});

describe("labels", () => {
  it("formats months and weekdays for the locale", () => {
    expect(monthLabel("ja-JP", { year: 2026, month: 12 })).toBe("2026年12月");
    expect(weekdayLabels("ja-JP", 0)).toEqual(["日", "月", "火", "水", "木", "金", "土"]);
    expect(weekdayLabels("ja-JP", 1)[0]).toBe("月");
  });
});

describe("slugIn", () => {
  it("matches the folder and what is under it, not a longer name", () => {
    expect(slugIn("blog/post", "blog")).toBe(true);
    expect(slugIn("blog", "blog/")).toBe(true);
    expect(slugIn("blogroll", "blog")).toBe(false);
    expect(slugIn("anything", "")).toBe(true);
  });
});

describe("postDate", () => {
  it("skips folder indexes, other folders and fallback dates", () => {
    expect(postDate(page("blog/index", "2026-12-01"), "blog", "created")).toBeUndefined();
    expect(postDate(page("notes/a", "2026-12-01"), "blog", "created")).toBeUndefined();
    expect(
      postDate(page("blog/a", "2026-12-01", { fallbackDates: ["created"] }), "blog", "created"),
    ).toBeUndefined();
    expect(postDate(page("blog/a"), "blog", "created")).toBeUndefined();
    expect(postDate(page("blog/a", "2026-12-01"), "blog", "created")).toBeInstanceOf(Date);
  });
});

describe("collectPosts", () => {
  const files = [
    page("blog/2026-12-07-plugin-design", "2026-12-07"),
    page("blog/2026-12-07-coffee", "2026-12-07"),
    page("blog/2026-11-03-hello", "2026-11-03"),
    page("blog/index", "2026-12-01"),
    page("notes/git/cheatsheet", "2026-12-07"),
  ];

  it("groups posts by local day, sorted, with links relative to the current page", () => {
    const posts = collectPosts(files, assertFullSlug("blog/index"), "blog", "created");
    expect(Object.keys(posts).sort()).toEqual(["2026-11-03", "2026-12-07"]);
    expect(posts["2026-12-07"]!.map((p) => p.t)).toEqual([
      "2026-12-07-coffee",
      "2026-12-07-plugin-design",
    ]);
    expect(posts["2026-11-03"]![0]!.h).toBe("../blog/2026-11-03-hello");
  });
});

describe("initialMonth / navigable / cellModel", () => {
  const data: CalendarData = {
    locale: "ja-JP",
    weekStart: 0,
    postsLabel: "{count} 件の記事",
    posts: {
      "2026-11-03": [{ t: "a", h: "./a" }],
      "2026-12-07": [
        { t: "b", h: "./b" },
        { t: "c", h: "./c" },
      ],
    },
  };
  const fallback = { year: 2000, month: 1 };

  it("starts at the page's own month, else the latest month with posts", () => {
    expect(initialMonth({ ...data, current: "2026-11-03" }, fallback)).toEqual({
      year: 2026,
      month: 11,
    });
    expect(initialMonth(data, fallback)).toEqual({ year: 2026, month: 12 });
    expect(initialMonth({ ...data, posts: {} }, fallback)).toEqual(fallback);
  });

  it("only offers arrows towards months with posts", () => {
    expect(navigable(data.posts, { year: 2026, month: 12 })).toEqual({ prev: true, next: false });
    expect(navigable(data.posts, { year: 2026, month: 11 })).toEqual({ prev: false, next: true });
    expect(navigable({}, { year: 2026, month: 11 })).toEqual({ prev: false, next: false });
  });

  it("links a single post, lists several, and marks weekends and today", () => {
    const shown = { year: 2026, month: 12 };
    // 2026-12-06 is a Sunday: column 0 with a Sunday start
    expect(cellModel(shown, 6, 0, data).classes).toEqual(["is-sun"]);
    expect(cellModel(shown, 7, 1, data, "2026-12-07")).toMatchObject({
      kind: "list",
      classes: ["has-posts", "is-today"],
    });
    expect(cellModel({ year: 2026, month: 11 }, 3, 2, data).kind).toBe("link");
  });
});
