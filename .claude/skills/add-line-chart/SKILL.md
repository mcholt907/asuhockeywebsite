---
name: add-line-chart
description: Add game-day line chart image(s) so the matching Schedule page game cards show a "Lines" link. Usage: /add-line-chart (attach one or more line chart images) [YYYY-MM-DD "Opponent"]
---

Add ASU's game-day line chart graphics (the lineup sheets posted on game day) to the Schedule page.

`src/data/lineCharts.json` maps a game date (`YYYY-MM-DD`) to an image under `public/assets/line-charts/<season>/`. The Schedule page looks up each game card's date there and shows a **Lines** pill next to Box/Metrics, even before a result exists. The match is by exact date, so use the game date shown on the schedule.

`npm run add-line-chart` does all the file work: it orients the image, caps it at 1600px wide, converts it to WebP (which strips EXIF/location data), names it, and updates the manifest. Running it again for a date replaces that date's chart. Never edit the manifest or the image folder by hand.

## Steps

1. **Identify each game.** Read each image's header: `ASU vs <Opponent>` and `GAME N - <MONTH D, YYYY>`. A date or opponent the user passed takes precedence; if it disagrees with the header, mention that in your report. If the header is unreadable or ambiguous, ask rather than guess. Keep track of which upload path belongs to which game.

2. **Add each chart:**
   ```bash
   npm run add-line-chart -- "<image path>" <YYYY-MM-DD> "<Opponent>"
   ```
   The script needs `sharp`; if it's missing, install dependencies as CLAUDE.md describes. Poll rankings such as `#5` are dropped from the filename automatically. Confirm each output line shows the expected date and opponent.

3. **Verify once,** after the last chart:
   ```bash
   npx jest --config jest.server.config.js __tests__/line-charts.test.js
   npm test -- --testPathPatterns="Schedule"
   ```
   The first test fails if the manifest and the image folder drift apart.

4. **Commit only** `src/data/lineCharts.json` and the new or changed files under `public/assets/line-charts/`, with a message such as `content: add line chart for Nov 21 at Minnesota Duluth`. Do not commit the original uploads. Then follow CLAUDE.md's push and PR workflow.

5. **Report** each game you added (date, opponent, file path) and anything you replaced.
