# quartz-blog-calendar

A [Quartz](https://quartz.jzhao.xyz) v5 component that shows a month calendar of blog posts. Days with a post link to it; a day with several posts lists them below the calendar. The arrows move between months that have posts.

- Posts are the pages in one folder (`blog/` by default), dated by [created-modified-date](https://github.com/quartz-community/created-modified-date) (frontmatter `date` / `created`). Folder index pages and pages without a real date are left out.
- On a post, the calendar opens at that post's month and highlights its day; elsewhere at the month of the latest post. The visitor's today is marked when its month is shown.
- Month and weekday names follow the site's `locale` (`Intl.DateTimeFormat`). UI strings: `en-US`, `ja-JP`.

## Installation

```shell
npx quartz plugin add github:algolkk/quartz-blog-calendar
npx quartz plugin enable quartz-blog-calendar
```

During development, add the local checkout instead (`npx quartz plugin add ../quartz-blog-calendar`); it is symlinked, so run `npm run build` here and restart `quartz build --serve` to see changes.

## Configuration

```yaml title="quartz.config.yaml"
plugins:
  - source: github:algolkk/quartz-blog-calendar
    enabled: true
    options:
      folder: blog
      showIn: [index, blog]
    layout:
      position: right
      priority: 50
```

| Option      | Type                                     | Default        | Description                                                                              |
| ----------- | ---------------------------------------- | -------------- | ---------------------------------------------------------------------------------------- |
| `folder`    | `string`                                 | `"blog"`       | Folder of the posts, relative to the content folder (subfolders included).               |
| `dateType`  | `"created" \| "modified" \| "published"` | `"created"`    | Which date puts a post on the calendar.                                                  |
| `weekStart` | `0 \| 1`                                 | `0`            | First day of the week: 0 = Sunday, 1 = Monday.                                           |
| `showIn`    | `string[]`                               | `[]`           | Pages and folders to show the calendar on (`index` is the home page). Empty: every page. |
| `title`     | `string`                                 | locale default | Heading above the calendar ("Calendar" / "カレンダー"); `""` for none.                   |

Date-only frontmatter values are read as local midnight on the machine that builds the site, and the calendar uses that machine's calendar day, so a post stays on the day written in its frontmatter.

## Styling

The component's root is `.blog-calendar`. Day cells have `has-posts`, `is-current` (the page's own post), `is-today`, `is-sun` and `is-sat`, e.g. in `custom.scss`:

```scss
.blog-calendar td.is-sun > span {
  color: #d04040;
}
```

## Development

```shell
npm install
npm run check   # typecheck, lint, format, tests
npm run build   # dist/ is committed: rebuild before every commit
```

## License

MIT
