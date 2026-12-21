import {
  addMonths,
  cellModel,
  dayKey,
  monthGrid,
  monthLabel,
  navigable,
  parseMonth,
  postsLabel,
  type CalendarData,
  type CellModel,
  type YearMonth,
} from "../../calendar";

// 'nav' runs for every page; a calendar already set up must not get a second set of listeners
const ready = new WeakSet<Element>();

function readData(root: Element): CalendarData | undefined {
  const text = root.querySelector(".blog-calendar-data")?.textContent;
  if (!text) return undefined;
  try {
    return JSON.parse(text) as CalendarData;
  } catch {
    return undefined;
  }
}

// Mirrors <Cell> in BlogCalendar.tsx
function renderCell(cell: CellModel, label: string): HTMLTableCellElement {
  const td = document.createElement("td");
  if (cell.classes.length > 0) td.className = cell.classes.join(" ");
  let inner: HTMLElement;
  if (cell.kind === "link") {
    const a = document.createElement("a");
    a.href = cell.posts[0]!.h;
    a.className = "internal";
    a.title = cell.posts[0]!.t;
    inner = a;
  } else if (cell.kind === "list") {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.day = cell.key;
    button.setAttribute("aria-expanded", "false");
    button.title = postsLabel(label, cell.posts.length);
    inner = button;
  } else {
    inner = document.createElement("span");
  }
  inner.textContent = String(cell.day);
  td.append(inner);
  return td;
}

function setup(root: HTMLElement) {
  const data = readData(root);
  const tbody = root.querySelector("tbody");
  const label = root.querySelector(".blog-calendar-month");
  const prev = root.querySelector<HTMLButtonElement>(".blog-calendar-prev");
  const next = root.querySelector<HTMLButtonElement>(".blog-calendar-next");
  const dayList = root.querySelector<HTMLUListElement>(".blog-calendar-daylist");
  if (!data || !tbody || !label || !prev || !next || !dayList || !root.dataset.month) return;

  let shown: YearMonth = parseMonth(root.dataset.month);
  const today = dayKey(new Date());

  const closeDayList = () => {
    dayList.hidden = true;
    dayList.replaceChildren();
    for (const b of tbody.querySelectorAll("button[aria-expanded='true']")) {
      b.setAttribute("aria-expanded", "false");
    }
  };

  const render = () => {
    closeDayList();
    label.textContent = monthLabel(data.locale, shown);
    tbody.replaceChildren(
      ...monthGrid(shown, data.weekStart).map((week) => {
        const tr = document.createElement("tr");
        week.forEach((day, column) => {
          tr.append(
            day === null
              ? document.createElement("td")
              : renderCell(cellModel(shown, day, column, data, today), data.postsLabel),
          );
        });
        return tr;
      }),
    );
    const nav = navigable(data.posts, shown);
    prev.disabled = !nav.prev;
    next.disabled = !nav.next;
  };

  const showDay = (button: HTMLButtonElement) => {
    const wasOpen = button.getAttribute("aria-expanded") === "true";
    closeDayList();
    if (wasOpen) return;
    const posts = data.posts[button.dataset.day ?? ""] ?? [];
    dayList.setAttribute("aria-label", postsLabel(data.postsLabel, posts.length));
    dayList.replaceChildren(
      ...posts.map((post) => {
        const li = document.createElement("li");
        const a = document.createElement("a");
        a.href = post.h;
        a.className = "internal";
        a.textContent = post.t;
        li.append(a);
        return li;
      }),
    );
    dayList.hidden = false;
    button.setAttribute("aria-expanded", "true");
  };

  const onPrev = () => {
    shown = addMonths(shown, -1);
    render();
  };
  const onNext = () => {
    shown = addMonths(shown, 1);
    render();
  };
  const onClick = (e: Event) => {
    const button = (e.target as Element).closest<HTMLButtonElement>("button[data-day]");
    if (button && tbody.contains(button)) showDay(button);
  };

  prev.addEventListener("click", onPrev);
  next.addEventListener("click", onNext);
  tbody.addEventListener("click", onClick);
  ready.add(root);

  // The server can't know "today": redraw the month that contains it to mark it
  if (root.dataset.month === today.slice(0, 7)) render();

  window.addCleanup(() => {
    prev.removeEventListener("click", onPrev);
    next.removeEventListener("click", onNext);
    tbody.removeEventListener("click", onClick);
    ready.delete(root);
  });
}

document.addEventListener("nav", () => {
  for (const root of document.querySelectorAll<HTMLElement>(".blog-calendar")) {
    if (!ready.has(root)) setup(root);
  }
});
