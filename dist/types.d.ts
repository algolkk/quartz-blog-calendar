export { BlogCalendarOptions } from './components/index.js';
import '@quartz-community/types';

interface CalendarPost {
    /** Title */
    t: string;
    /** Link, relative to the page the calendar is on */
    h: string;
}
/** Posts by day, keyed `YYYY-MM-DD` */
type PostsByDay = Record<string, CalendarPost[]>;
interface CalendarData {
    locale: string;
    weekStart: number;
    posts: PostsByDay;
    /** The day of the page's own post, if the page is one */
    current?: string;
    /** Label template for a day with several posts (`{count}`) */
    postsLabel: string;
}

export type { CalendarData, CalendarPost, PostsByDay };
