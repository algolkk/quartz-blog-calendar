import { createRequire } from 'module';
import { jsxs, jsx } from 'preact/jsx-runtime';

createRequire(import.meta.url);

// node_modules/@quartz-community/utils/dist/lang.js
function classNames(...classes) {
  return classes.filter(Boolean).join(" ");
}

// src/i18n/locales/en-US.ts
var en_US_default = {
  components: {
    blogCalendar: {
      title: "Calendar",
      previousMonth: "Previous month",
      nextMonth: "Next month",
      /** Label of a day with several posts; `{count}` is replaced */
      posts: "{count} posts"
    }
  }
};

// src/i18n/locales/ja-JP.ts
var ja_JP_default = {
  components: {
    blogCalendar: {
      title: "\u30AB\u30EC\u30F3\u30C0\u30FC",
      previousMonth: "\u524D\u306E\u6708",
      nextMonth: "\u6B21\u306E\u6708",
      posts: "{count} \u4EF6\u306E\u8A18\u4E8B"
    }
  }
};

// src/i18n/index.ts
var locales = {
  "en-US": en_US_default,
  "ja-JP": ja_JP_default
};
function i18n(locale) {
  return locales[locale] || en_US_default;
}

// src/calendar.ts
var pad = (n) => String(n).padStart(2, "0");
function dayKey(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
function keyOf(year, month, day) {
  return `${year}-${pad(month)}-${pad(day)}`;
}
function parseMonth(key) {
  const [year, month] = key.split("-").map(Number);
  return { year, month };
}
function compareMonths(a, b) {
  return a.year * 12 + a.month - (b.year * 12 + b.month);
}
function monthGrid({ year, month }, weekStart) {
  const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const lead = (firstWeekday - weekStart + 7) % 7;
  const cells = Array(lead).fill(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}
function weekdayOfColumn(column, weekStart) {
  return (column + weekStart) % 7;
}
function monthLabel(locale, { year, month }) {
  return new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "long",
    timeZone: "UTC"
  }).format(new Date(Date.UTC(year, month - 1, 1)));
}
function weekdayLabels(locale, weekStart) {
  const format = new Intl.DateTimeFormat(locale, { weekday: "narrow", timeZone: "UTC" });
  return Array.from(
    { length: 7 },
    (_, column) => format.format(new Date(Date.UTC(2023, 0, 1 + weekdayOfColumn(column, weekStart))))
  );
}
function postRange(posts) {
  const keys = Object.keys(posts).sort();
  if (keys.length === 0) return void 0;
  return { first: parseMonth(keys[0]), last: parseMonth(keys[keys.length - 1]) };
}
function initialMonth(data, fallback) {
  if (data.current) return parseMonth(data.current);
  return postRange(data.posts)?.last ?? fallback;
}
function navigable(posts, shown) {
  const range = postRange(posts);
  if (!range) return { prev: false, next: false };
  return {
    prev: compareMonths(range.first, shown) < 0,
    next: compareMonths(range.last, shown) > 0
  };
}
function cellModel(shown, day, column, data, today) {
  const key = keyOf(shown.year, shown.month, day);
  const posts = data.posts[key] ?? [];
  const weekday = weekdayOfColumn(column, data.weekStart);
  const classes = [];
  if (weekday === 0) classes.push("is-sun");
  if (weekday === 6) classes.push("is-sat");
  if (posts.length > 0) classes.push("has-posts");
  if (key === data.current) classes.push("is-current");
  if (key === today) classes.push("is-today");
  const kind = posts.length === 0 ? "plain" : posts.length === 1 ? "link" : "list";
  return { day, key, classes, kind, posts };
}
function postsLabel(template, count) {
  return template.replace("{count}", String(count));
}
function simplifySlug(fp) {
  const res = stripSlashes(trimSuffix(fp, "index"), true);
  return res.length === 0 ? "/" : res;
}
function joinSegments(...args) {
  if (args.length === 0) {
    return "";
  }
  let joined = args.filter((segment) => segment !== "" && segment !== "/").map((segment) => stripSlashes(segment)).join("/");
  const first = args[0];
  const last = args[args.length - 1];
  if (first?.startsWith("/")) {
    joined = "/" + joined;
  }
  if (last?.endsWith("/")) {
    joined = joined + "/";
  }
  return joined;
}
function endsWith(s, suffix) {
  return s === suffix || s.endsWith("/" + suffix);
}
function trimSuffix(s, suffix) {
  if (endsWith(s, suffix)) {
    s = s.slice(0, -suffix.length);
  }
  return s;
}
function stripSlashes(s, onlyStripPrefix) {
  if (s.startsWith("/")) {
    s = s.substring(1);
  }
  if (!onlyStripPrefix && s.endsWith("/")) {
    s = s.slice(0, -1);
  }
  return s;
}
function pathToRoot(slug2) {
  let rootPath = slug2.split("/").filter((x) => x !== "").slice(0, -1).map((_) => "..").join("/");
  if (rootPath.length === 0) {
    rootPath = ".";
  }
  return rootPath;
}
function resolveRelative(current, target) {
  const res = joinSegments(pathToRoot(current), simplifySlug(target));
  return res;
}
var LATIN_FOLDS = {
  \u0142: "l",
  \u0141: "L",
  \u00F8: "o",
  \u00D8: "O",
  \u0111: "d",
  \u0110: "D",
  \u00F0: "d",
  \u00D0: "D",
  \u0127: "h",
  \u0126: "H",
  \u0167: "t",
  \u0166: "T",
  \u0140: "l",
  \u013F: "L",
  \u0131: "i",
  \u019A: "l",
  \u0180: "b",
  \u0268: "i",
  \u0289: "u",
  \u00DF: "ss",
  "\u1E9E": "SS",
  \u00E6: "ae",
  \u00C6: "AE",
  \u0153: "oe",
  \u0152: "OE",
  \u00FE: "th",
  \u00DE: "Th"
};
new RegExp(`[${Object.keys(LATIN_FOLDS).join("")}]`, "gu");

// src/collect.ts
function slugIn(slug, prefix) {
  const p = prefix.replace(/^\/+|\/+$/g, "");
  return p === "" || slug === p || slug.startsWith(`${p}/`);
}
function isFolderIndex(slug) {
  return slug === "index" || slug.endsWith("/index");
}
function postDate(file, folder, dateType) {
  const slug = file.slug;
  if (!slug || isFolderIndex(slug) || !slugIn(slug, folder)) return void 0;
  const fallback = file.fallbackDates;
  if (Array.isArray(fallback) && fallback.includes(dateType)) return void 0;
  const date = file.dates?.[dateType];
  return date instanceof Date && !Number.isNaN(date.getTime()) ? date : void 0;
}
function collectPosts(allFiles, current, folder, dateType) {
  const dated = [];
  for (const file of allFiles) {
    const date = postDate(file, folder, dateType);
    if (!date) continue;
    dated.push({
      key: dayKey(date),
      time: date.getTime(),
      title: file.frontmatter?.title ?? file.slug,
      slug: file.slug
    });
  }
  dated.sort((a, b) => a.time - b.time || a.title.localeCompare(b.title));
  const posts = {};
  for (const { key, title, slug } of dated) {
    (posts[key] ??= []).push({ t: title, h: resolveRelative(current, slug) });
  }
  return posts;
}

// src/components/styles/calendar.scss
var calendar_default = ".blog-calendar {\n  flex-shrink: 0;\n}\n.blog-calendar .blog-calendar-title {\n  margin: 0.5rem 0;\n}\n.blog-calendar .blog-calendar-header {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  margin-bottom: 0.25rem;\n}\n.blog-calendar .blog-calendar-header button {\n  background: none;\n  border: none;\n  padding: 0 0.5rem;\n  font-size: 1.2rem;\n  line-height: 1;\n  color: var(--darkgray);\n  cursor: pointer;\n}\n.blog-calendar .blog-calendar-header button:hover:not(:disabled) {\n  color: var(--secondary);\n}\n.blog-calendar .blog-calendar-header button:disabled {\n  color: var(--lightgray);\n  cursor: default;\n}\n.blog-calendar .blog-calendar-month {\n  font-weight: 600;\n  color: var(--dark);\n}\n.blog-calendar .blog-calendar-grid {\n  width: 100%;\n  margin: 0;\n  border-collapse: collapse;\n  table-layout: fixed;\n  font-size: 0.85rem;\n  text-align: center;\n}\n.blog-calendar .blog-calendar-grid tr {\n  border: none;\n}\n.blog-calendar .blog-calendar-grid th,\n.blog-calendar .blog-calendar-grid td {\n  padding: 0.15rem 0;\n  border: none;\n  text-align: center;\n}\n.blog-calendar .blog-calendar-grid th {\n  font-weight: 400;\n  color: var(--gray);\n}\n.blog-calendar .blog-calendar-grid td {\n  color: var(--darkgray);\n}\n.blog-calendar .blog-calendar-grid td > a,\n.blog-calendar .blog-calendar-grid td > button,\n.blog-calendar .blog-calendar-grid td > span {\n  display: inline-block;\n  min-width: 1.8em;\n  line-height: 1.8em;\n  border-radius: 50%;\n}\n.blog-calendar .blog-calendar-grid td > a,\n.blog-calendar .blog-calendar-grid td > button {\n  font-weight: 600;\n  color: var(--secondary);\n  background-color: var(--highlight);\n}\n.blog-calendar .blog-calendar-grid td > a {\n  padding: 0;\n  text-decoration: none;\n}\n.blog-calendar .blog-calendar-grid td > button {\n  border: none;\n  padding: 0;\n  font: inherit;\n  font-weight: 600;\n  cursor: pointer;\n}\n.blog-calendar .blog-calendar-grid td > button[aria-expanded=true] {\n  color: var(--light);\n  background-color: var(--secondary);\n}\n.blog-calendar .blog-calendar-grid td.is-today > * {\n  outline: 1px solid var(--tertiary);\n}\n.blog-calendar .blog-calendar-grid td.is-current > a, .blog-calendar .blog-calendar-grid td.is-current > button {\n  color: var(--light);\n  background-color: var(--secondary);\n}\n.blog-calendar .blog-calendar-daylist {\n  margin: 0.25rem 0 0;\n  padding-left: 1.2rem;\n  font-size: 0.9rem;\n}\n\n@media all and (max-width: 1200px) {\n  .page > #quartz-body .sidebar.right > .blog-calendar,\n  .page > #quartz-body .sidebar.right > :is(.mobile-only, .desktop-only) > .blog-calendar {\n    flex: 1 1 16rem;\n    max-width: 24rem;\n    max-height: none;\n  }\n}\n@media all and (max-width: 800px) {\n  .page > #quartz-body .sidebar.right > .blog-calendar,\n  .page > #quartz-body .sidebar.right > :is(.mobile-only, .desktop-only) > .blog-calendar {\n    flex-basis: 100%;\n    max-width: none;\n  }\n}\n@media (pointer: coarse) {\n  .blog-calendar .blog-calendar-header button {\n    padding: 0.4rem 0.8rem;\n  }\n  .blog-calendar .blog-calendar-grid td > a,\n  .blog-calendar .blog-calendar-grid td > button,\n  .blog-calendar .blog-calendar-grid td > span {\n    min-width: 2.6em;\n    line-height: 2.6em;\n  }\n}";

// src/components/scripts/calendar.inline.ts
var calendar_inline_default = 'var y=e=>String(e).padStart(2,"0");function v(e){return`${e.getFullYear()}-${y(e.getMonth()+1)}-${y(e.getDate())}`}function H(e,t,n){return`${e}-${y(t)}-${y(n)}`}function b(e){let[t,n]=e.split("-").map(Number);return{year:t,month:n}}function M({year:e,month:t},n){let o=e*12+(t-1)+n;return{year:Math.floor(o/12),month:o%12+1}}function L(e,t){return e.year*12+e.month-(t.year*12+t.month)}function w({year:e,month:t},n){let o=new Date(Date.UTC(e,t-1,1)).getUTCDay(),r=new Date(Date.UTC(e,t,0)).getUTCDate(),i=(o-n+7)%7,s=Array(i).fill(null);for(let a=1;a<=r;a++)s.push(a);for(;s.length%7!==0;)s.push(null);let l=[];for(let a=0;a<s.length;a+=7)l.push(s.slice(a,a+7));return l}function U(e,t){return(e+t)%7}function T(e,{year:t,month:n}){return new Intl.DateTimeFormat(e,{year:"numeric",month:"long",timeZone:"UTC"}).format(new Date(Date.UTC(t,n-1,1)))}function q(e){let t=Object.keys(e).sort();if(t.length!==0)return{first:b(t[0]),last:b(t[t.length-1])}}function S(e,t){let n=q(e);return n?{prev:L(n.first,t)<0,next:L(n.last,t)>0}:{prev:!1,next:!1}}function Y(e,t,n,o,r){let i=H(e.year,e.month,t),s=o.posts[i]??[],l=U(n,o.weekStart),a=[];l===0&&a.push("is-sun"),l===6&&a.push("is-sat"),s.length>0&&a.push("has-posts"),i===o.current&&a.push("is-current"),i===r&&a.push("is-today");let p=s.length===0?"plain":s.length===1?"link":"list";return{day:t,key:i,classes:a,kind:p,posts:s}}function x(e,t){return e.replace("{count}",String(t))}var C=new WeakSet;function B(e){let t=e.querySelector(".blog-calendar-data")?.textContent;if(t)try{return JSON.parse(t)}catch{return}}function P(e,t){let n=document.createElement("td");e.classes.length>0&&(n.className=e.classes.join(" "));let o;if(e.kind==="link"){let r=document.createElement("a");r.href=e.posts[0].h,r.className="internal",r.title=e.posts[0].t,o=r}else if(e.kind==="list"){let r=document.createElement("button");r.type="button",r.dataset.day=e.key,r.setAttribute("aria-expanded","false"),r.title=x(t,e.posts.length),o=r}else o=document.createElement("span");return o.textContent=String(e.day),n.append(o),n}function N(e){let t=B(e),n=e.querySelector("tbody"),o=e.querySelector(".blog-calendar-month"),r=e.querySelector(".blog-calendar-prev"),i=e.querySelector(".blog-calendar-next"),s=e.querySelector(".blog-calendar-daylist");if(!t||!n||!o||!r||!i||!s||!e.dataset.month)return;let l=b(e.dataset.month),a=v(new Date),p=()=>{s.hidden=!0,s.replaceChildren();for(let c of n.querySelectorAll("button[aria-expanded=\'true\']"))c.setAttribute("aria-expanded","false")},g=()=>{p(),o.textContent=T(t.locale,l),n.replaceChildren(...w(l,t.weekStart).map(u=>{let d=document.createElement("tr");return u.forEach((m,h)=>{d.append(m===null?document.createElement("td"):P(Y(l,m,h,t,a),t.postsLabel))}),d}));let c=S(t.posts,l);r.disabled=!c.prev,i.disabled=!c.next},A=c=>{let u=c.getAttribute("aria-expanded")==="true";if(p(),u)return;let d=t.posts[c.dataset.day??""]??[];s.setAttribute("aria-label",x(t.postsLabel,d.length)),s.replaceChildren(...d.map(m=>{let h=document.createElement("li"),f=document.createElement("a");return f.href=m.h,f.className="internal",f.textContent=m.t,h.append(f),h})),s.hidden=!1,c.setAttribute("aria-expanded","true")},k=()=>{l=M(l,-1),g()},E=()=>{l=M(l,1),g()},D=c=>{let u=c.target.closest("button[data-day]");u&&n.contains(u)&&A(u)};r.addEventListener("click",k),i.addEventListener("click",E),n.addEventListener("click",D),C.add(e),e.dataset.month===a.slice(0,7)&&g(),window.addCleanup(()=>{r.removeEventListener("click",k),i.removeEventListener("click",E),n.removeEventListener("click",D),C.delete(e)})}document.addEventListener("nav",()=>{for(let e of document.querySelectorAll(".blog-calendar"))C.has(e)||N(e)});\n';
var defaultOptions = {
  folder: "blog",
  dateType: "created",
  weekStart: 0,
  showIn: []
};
var jsonForScript = (value) => JSON.stringify(value).replace(/</g, "\\u003c");
function Cell({ cell, label }) {
  const className = cell.classes.join(" ") || void 0;
  if (cell.kind === "link") {
    const post = cell.posts[0];
    return /* @__PURE__ */ jsx("td", { class: className, children: /* @__PURE__ */ jsx("a", { href: post.h, class: "internal", title: post.t, children: cell.day }) });
  }
  if (cell.kind === "list") {
    return /* @__PURE__ */ jsx("td", { class: className, children: /* @__PURE__ */ jsx(
      "button",
      {
        type: "button",
        "data-day": cell.key,
        "aria-expanded": "false",
        title: postsLabel(label, cell.posts.length),
        children: cell.day
      }
    ) });
  }
  return /* @__PURE__ */ jsx("td", { class: className, children: /* @__PURE__ */ jsx("span", { children: cell.day }) });
}
var BlogCalendar_default = ((userOpts) => {
  const opts = { ...defaultOptions, ...userOpts };
  const weekStart = Number(opts.weekStart) === 1 ? 1 : 0;
  const BlogCalendar = ({
    fileData,
    allFiles,
    cfg,
    displayClass
  }) => {
    const slug = fileData.slug;
    if (opts.showIn.length > 0 && !opts.showIn.some((prefix) => slugIn(slug, prefix))) {
      return null;
    }
    const locale = cfg.locale ?? "en-US";
    const t = i18n(locale).components.blogCalendar;
    const ownDate = postDate(fileData, opts.folder, opts.dateType);
    const data = {
      locale,
      weekStart,
      posts: collectPosts(allFiles, slug, opts.folder, opts.dateType),
      current: ownDate ? dayKey(ownDate) : void 0,
      postsLabel: t.posts
    };
    const now = /* @__PURE__ */ new Date();
    const shown = initialMonth(data, { year: now.getFullYear(), month: now.getMonth() + 1 });
    const nav = navigable(data.posts, shown);
    const title = opts.title ?? t.title;
    return /* @__PURE__ */ jsxs(
      "div",
      {
        class: classNames(displayClass, "blog-calendar"),
        "data-month": keyOf(shown.year, shown.month, 1).slice(0, 7),
        children: [
          title && /* @__PURE__ */ jsx("h3", { class: "blog-calendar-title", children: title }),
          /* @__PURE__ */ jsxs("div", { class: "blog-calendar-header", children: [
            /* @__PURE__ */ jsx(
              "button",
              {
                type: "button",
                class: "blog-calendar-prev",
                "aria-label": t.previousMonth,
                disabled: !nav.prev,
                children: "\u2039"
              }
            ),
            /* @__PURE__ */ jsx("span", { class: "blog-calendar-month", "aria-live": "polite", children: monthLabel(locale, shown) }),
            /* @__PURE__ */ jsx(
              "button",
              {
                type: "button",
                class: "blog-calendar-next",
                "aria-label": t.nextMonth,
                disabled: !nav.next,
                children: "\u203A"
              }
            )
          ] }),
          /* @__PURE__ */ jsxs("table", { class: "blog-calendar-grid", children: [
            /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsx("tr", { children: weekdayLabels(locale, weekStart).map((label) => /* @__PURE__ */ jsx("th", { scope: "col", children: label })) }) }),
            /* @__PURE__ */ jsx("tbody", { children: monthGrid(shown, weekStart).map((week) => /* @__PURE__ */ jsx("tr", { children: week.map(
              (day, column) => day === null ? /* @__PURE__ */ jsx("td", {}) : /* @__PURE__ */ jsx(Cell, { cell: cellModel(shown, day, column, data), label: data.postsLabel })
            ) })) })
          ] }),
          /* @__PURE__ */ jsx("ul", { class: "blog-calendar-daylist", hidden: true }),
          /* @__PURE__ */ jsx(
            "script",
            {
              type: "application/json",
              class: "blog-calendar-data",
              dangerouslySetInnerHTML: { __html: jsonForScript(data) }
            }
          )
        ]
      }
    );
  };
  BlogCalendar.css = calendar_default;
  BlogCalendar.afterDOMLoaded = calendar_inline_default;
  return BlogCalendar;
});

export { BlogCalendar_default as BlogCalendar };
//# sourceMappingURL=index.js.map
//# sourceMappingURL=index.js.map