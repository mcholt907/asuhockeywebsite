---
name: add-article
description: Add a news article to the news feed (manual_news in asu_hockey_data.json). Usage: /add-article <url> "Title" [Source] [Mon DD, YYYY]
---

Add a hand-written entry to the `manual_news` array in `asu_hockey_data.json`. The server merges these with scraped articles and sorts everything by `date` at request time (`server/routes/api.js`), so array position doesn't affect the feed. Insert new entries first for readability.

All four fields are required strings:

```json
{
  "title": "Article headline",
  "link": "https://full-url-to-article",
  "date": "Month D, YYYY",
  "source": "Publication Name"
}
```

- `date` uses the full month name, e.g. `"June 22, 2026"`.
- `link` is the field name, not `url`.
- `source` is the publication, e.g. `"The Hockey News"`, `"State Press"`, `"Devils in Detail"`.

## Missing source or date

The user gives at least a URL and a title. For anything else, read the byline, publish date and publication from the page. Many sports sites (e.g. thehockeynews.com) return 403 to automated requests; if so, search the web for the title instead.

If you still can't determine the date confidently, ask for it rather than guessing. You may derive the source from the URL's domain.

If the page disagrees with the title, source or date the user gave, use what the user gave and mention the difference in your report.

## Finish

1. Check that the file still parses:
   ```bash
   node -e "JSON.parse(require('fs').readFileSync('asu_hockey_data.json','utf8')); console.log('JSON valid');"
   ```
2. Report the title, source, date and link. If you inferred the source or date, say so and ask the user to check it against the byline.

A bare `/add-article` only edits the file: this is an exception to CLAUDE.md's commit and PR workflow. Commit, push, open a PR or auto-merge only if the user asked for it, and then follow that workflow.
