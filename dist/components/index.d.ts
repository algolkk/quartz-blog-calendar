import { QuartzComponent } from '@quartz-community/types';

type DateType = "created" | "modified" | "published";

interface BlogCalendarOptions {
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
declare const _default: (userOpts?: Partial<BlogCalendarOptions>) => QuartzComponent;

export { _default as BlogCalendar, type BlogCalendarOptions };
