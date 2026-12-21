// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { h, render } from "preact";
import type { GlobalConfiguration, QuartzPluginData } from "@quartz-community/types";
// Importing the component also runs its client script: outside tsup the `.inline.ts` import is a
// plain module, so it registers the "nav" listener under test
import BlogCalendar from "../src/components/BlogCalendar";

const page = (slug: string, title: string, created: string) =>
  ({
    slug,
    frontmatter: { title },
    dates: {
      created: new Date(`${created}T00:00:00`),
      modified: new Date(),
      published: new Date(),
    },
  }) as unknown as QuartzPluginData;

const allFiles = [
  page("blog/a", "A", "2026-11-03"),
  page("blog/b", "B", "2026-12-07"),
  page("blog/c", "C", "2026-12-07"),
  page("blog/d", "D", "2026-12-15"),
];

function mount(slug: string, opts = {}) {
  const Component = BlogCalendar(opts);
  const fileData = allFiles.find((f) => f.slug === slug) ?? ({ slug } as QuartzPluginData);
  document.body.innerHTML = "";
  render(
    h(
      Component as never,
      {
        fileData,
        allFiles,
        cfg: { locale: "ja-JP" } as GlobalConfiguration,
        ctx: undefined,
        externalResources: { css: [], js: [] },
        children: [],
        tree: undefined,
      } as never,
    ),
    document.body,
  );
  document.dispatchEvent(new CustomEvent("nav", { detail: { url: slug } }));
  return document.querySelector<HTMLElement>(".blog-calendar");
}

const month = () => document.querySelector(".blog-calendar-month")!.textContent;
const linkedDays = () =>
  Array.from(document.querySelectorAll("tbody td.has-posts")).map((td) => td.textContent);

beforeEach(() => {
  window.addCleanup = vi.fn();
  // Keep "today" out of the months under test
  vi.useFakeTimers({ now: new Date("2030-01-01T12:00:00"), toFake: ["Date"] });
});

describe("client script", () => {
  it("starts on the post's own month and moves between months with posts", () => {
    mount("blog/a");
    expect(month()).toBe("2026年11月");
    const prev = document.querySelector<HTMLButtonElement>(".blog-calendar-prev")!;
    const next = document.querySelector<HTMLButtonElement>(".blog-calendar-next")!;
    expect(prev.disabled).toBe(true);

    next.click();
    expect(month()).toBe("2026年12月");
    expect(linkedDays()).toEqual(["7", "15"]);
    expect(next.disabled).toBe(true);
    expect(prev.disabled).toBe(false);

    prev.click();
    expect(month()).toBe("2026年11月");
    expect(linkedDays()).toEqual(["3"]);
  });

  it("lists the posts of a day with several, and closes the list on a second click", () => {
    mount("index");
    const button = () =>
      document.querySelector<HTMLButtonElement>("button[data-day='2026-12-07']")!;
    const list = document.querySelector<HTMLUListElement>(".blog-calendar-daylist")!;

    button().click();
    expect(list.hidden).toBe(false);
    expect(Array.from(list.querySelectorAll("a")).map((a) => a.textContent)).toEqual(["B", "C"]);
    expect(button().getAttribute("aria-expanded")).toBe("true");

    button().click();
    expect(list.hidden).toBe(true);
    expect(button().getAttribute("aria-expanded")).toBe("false");
  });

  it("does not add listeners twice when nav fires again for the same calendar", () => {
    mount("blog/a");
    document.dispatchEvent(new CustomEvent("nav", { detail: { url: "blog/a" } }));
    document.querySelector<HTMLButtonElement>(".blog-calendar-next")!.click();
    // One listener: one month forward, not two
    expect(month()).toBe("2026年12月");
  });

  it("marks today once the visitor's month is shown", () => {
    vi.setSystemTime(new Date("2026-12-15T12:00:00"));
    mount("index");
    expect(document.querySelector("td.is-today")?.textContent).toBe("15");
  });

  it("renders nothing outside showIn", () => {
    expect(mount("notes/x", { showIn: ["blog"] })).toBeNull();
    expect(mount("blog/a", { showIn: ["blog"] })).not.toBeNull();
  });
});
