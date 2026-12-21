import type enUS from "./en-US";

export default {
  components: {
    blogCalendar: {
      title: "カレンダー",
      previousMonth: "前の月",
      nextMonth: "次の月",
      posts: "{count} 件の記事",
    },
  },
} satisfies typeof enUS;
