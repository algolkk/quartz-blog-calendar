// Pure helpers shared by the server-rendered component and the client script (which bundles
// this file), so both draw the same grid.

export interface CalendarPost {
  /** Title */
  t: string;
  /** Link, relative to the page the calendar is on */
  h: string;
}

/** Posts by day, keyed `YYYY-MM-DD` */
export type PostsByDay = Record<string, CalendarPost[]>;

export interface CalendarData {
  locale: string;
  weekStart: number;
  posts: PostsByDay;
  /** The day of the page's own post, if the page is one */
  current?: string;
  /** Label template for a day with several posts (`{count}`) */
  postsLabel: string;
}

export interface YearMonth {
  year: number;
  /** 1–12 */
  month: number;
}

const pad = (n: number) => String(n).padStart(2, "0");

// Local getters on purpose: created-modified-date reads date-only frontmatter as local midnight,
// so the local calendar day is the day the author wrote.
export function dayKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function keyOf(year: number, month: number, day: number): string {
  return `${year}-${pad(month)}-${pad(day)}`;
}

export function parseMonth(key: string): YearMonth {
  const [year, month] = key.split("-").map(Number);
  return { year: year!, month: month! };
}

export function addMonths({ year, month }: YearMonth, delta: number): YearMonth {
  const index = year * 12 + (month - 1) + delta;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

export function compareMonths(a: YearMonth, b: YearMonth): number {
  return a.year * 12 + a.month - (b.year * 12 + b.month);
}

/** Weeks of the month; days outside it are `null`. `weekStart`: 0 = Sunday, 1 = Monday. */
export function monthGrid({ year, month }: YearMonth, weekStart: number): (number | null)[][] {
  // UTC so the build machine's time zone can't shift the weekday
  const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const lead = (firstWeekday - weekStart + 7) % 7;

  const cells: (number | null)[] = Array(lead).fill(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  const weeks: (number | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

/** Day of the week (0 = Sunday) of column `column` */
export function weekdayOfColumn(column: number, weekStart: number): number {
  return (column + weekStart) % 7;
}

export function monthLabel(locale: string, { year, month }: YearMonth): string {
  return new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, 1)));
}

export function weekdayLabels(locale: string, weekStart: number): string[] {
  const format = new Intl.DateTimeFormat(locale, { weekday: "narrow", timeZone: "UTC" });
  // 2023-01-01 was a Sunday
  return Array.from({ length: 7 }, (_, column) =>
    format.format(new Date(Date.UTC(2023, 0, 1 + weekdayOfColumn(column, weekStart)))),
  );
}

/** The first and last months with posts, or undefined if there are none */
export function postRange(posts: PostsByDay): { first: YearMonth; last: YearMonth } | undefined {
  const keys = Object.keys(posts).sort();
  if (keys.length === 0) return undefined;
  return { first: parseMonth(keys[0]!), last: parseMonth(keys[keys.length - 1]!) };
}

/** The month shown first: the page's own post's month, else the latest month with posts */
export function initialMonth(data: CalendarData, fallback: YearMonth): YearMonth {
  if (data.current) return parseMonth(data.current);
  return postRange(data.posts)?.last ?? fallback;
}

/** Whether there are posts before / after `shown`, i.e. whether the arrows lead anywhere */
export function navigable(posts: PostsByDay, shown: YearMonth): { prev: boolean; next: boolean } {
  const range = postRange(posts);
  if (!range) return { prev: false, next: false };
  return {
    prev: compareMonths(range.first, shown) < 0,
    next: compareMonths(range.last, shown) > 0,
  };
}

export interface CellModel {
  day: number;
  key: string;
  classes: string[];
  /** link: one post; list: several (shown below the grid); plain: none */
  kind: "link" | "list" | "plain";
  posts: CalendarPost[];
}

export function cellModel(
  shown: YearMonth,
  day: number,
  column: number,
  data: CalendarData,
  today?: string,
): CellModel {
  const key = keyOf(shown.year, shown.month, day);
  const posts = data.posts[key] ?? [];
  const weekday = weekdayOfColumn(column, data.weekStart);
  const classes: string[] = [];
  if (weekday === 0) classes.push("is-sun");
  if (weekday === 6) classes.push("is-sat");
  if (posts.length > 0) classes.push("has-posts");
  if (key === data.current) classes.push("is-current");
  if (key === today) classes.push("is-today");
  const kind = posts.length === 0 ? "plain" : posts.length === 1 ? "link" : "list";
  return { day, key, classes, kind, posts };
}

export function postsLabel(template: string, count: number): string {
  return template.replace("{count}", String(count));
}
