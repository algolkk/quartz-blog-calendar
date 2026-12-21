import type {
  QuartzComponent,
  QuartzComponentConstructor,
  QuartzComponentProps,
} from "@quartz-community/types";
import { classNames } from "../util/lang";
import { i18n } from "../i18n";
import {
  cellModel,
  dayKey,
  initialMonth,
  keyOf,
  monthGrid,
  monthLabel,
  navigable,
  postsLabel,
  weekdayLabels,
  type CalendarData,
  type CellModel,
} from "../calendar";
import { collectPosts, postDate, slugIn, type DateType } from "../collect";
import style from "./styles/calendar.scss";
// @ts-expect-error - inline script import handled by Quartz bundler
import script from "./scripts/calendar.inline.ts";

export interface BlogCalendarOptions {
  /** Folder whose pages are the posts (relative to the content folder) */
  folder: string;
  /** Which date of a post puts it on the calendar */
  dateType: DateType;
  /** First day of the week: 0 = Sunday, 1 = Monday */
  weekStart: 0 | 1;
  /** Show the calendar only on these pages and folders (`index` is the home page); empty = everywhere */
  showIn: string[];
  /** Heading; defaults to the locale's "Calendar", "" for none */
  title?: string;
}

const defaultOptions: BlogCalendarOptions = {
  folder: "blog",
  dateType: "created",
  weekStart: 0,
  showIn: [],
};

// JSON inside <script> must not contain "</script>" or "<!--"
const jsonForScript = (value: unknown) => JSON.stringify(value).replace(/</g, "\\u003c");

function Cell({ cell, label }: { cell: CellModel; label: string }) {
  const className = cell.classes.join(" ") || undefined;
  if (cell.kind === "link") {
    const post = cell.posts[0]!;
    return (
      <td class={className}>
        <a href={post.h} class="internal" title={post.t}>
          {cell.day}
        </a>
      </td>
    );
  }
  if (cell.kind === "list") {
    return (
      <td class={className}>
        <button
          type="button"
          data-day={cell.key}
          aria-expanded="false"
          title={postsLabel(label, cell.posts.length)}
        >
          {cell.day}
        </button>
      </td>
    );
  }
  return (
    <td class={className}>
      <span>{cell.day}</span>
    </td>
  );
}

export default ((userOpts?: Partial<BlogCalendarOptions>) => {
  // Component-only plugins get the YAML options as they are, without the manifest's defaults
  const opts: BlogCalendarOptions = { ...defaultOptions, ...userOpts };
  const weekStart = Number(opts.weekStart) === 1 ? 1 : 0;

  const BlogCalendar: QuartzComponent = ({
    fileData,
    allFiles,
    cfg,
    displayClass,
  }: QuartzComponentProps) => {
    const slug = fileData.slug!;
    if (opts.showIn.length > 0 && !opts.showIn.some((prefix) => slugIn(slug, prefix))) {
      return null;
    }

    const locale = cfg.locale ?? "en-US";
    const t = i18n(locale).components.blogCalendar;
    const ownDate = postDate(fileData, opts.folder, opts.dateType);
    const data: CalendarData = {
      locale,
      weekStart,
      posts: collectPosts(allFiles, slug, opts.folder, opts.dateType),
      current: ownDate ? dayKey(ownDate) : undefined,
      postsLabel: t.posts,
    };

    const now = new Date();
    const shown = initialMonth(data, { year: now.getFullYear(), month: now.getMonth() + 1 });
    const nav = navigable(data.posts, shown);
    const title = opts.title ?? t.title;

    return (
      <div
        class={classNames(displayClass, "blog-calendar")}
        data-month={keyOf(shown.year, shown.month, 1).slice(0, 7)}
      >
        {title && <h3 class="blog-calendar-title">{title}</h3>}
        <div class="blog-calendar-header">
          <button
            type="button"
            class="blog-calendar-prev"
            aria-label={t.previousMonth}
            disabled={!nav.prev}
          >
            ‹
          </button>
          <span class="blog-calendar-month" aria-live="polite">
            {monthLabel(locale, shown)}
          </span>
          <button
            type="button"
            class="blog-calendar-next"
            aria-label={t.nextMonth}
            disabled={!nav.next}
          >
            ›
          </button>
        </div>
        <table class="blog-calendar-grid">
          <thead>
            <tr>
              {weekdayLabels(locale, weekStart).map((label) => (
                <th scope="col">{label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {monthGrid(shown, weekStart).map((week) => (
              <tr>
                {week.map((day, column) =>
                  day === null ? (
                    <td />
                  ) : (
                    <Cell cell={cellModel(shown, day, column, data)} label={data.postsLabel} />
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
        <ul class="blog-calendar-daylist" hidden></ul>
        <script
          type="application/json"
          class="blog-calendar-data"
          dangerouslySetInnerHTML={{ __html: jsonForScript(data) }}
        />
      </div>
    );
  };

  BlogCalendar.css = style;
  BlogCalendar.afterDOMLoaded = script;

  return BlogCalendar;
}) satisfies QuartzComponentConstructor<Partial<BlogCalendarOptions>>;
