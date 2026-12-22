---
name: manage-recruit
description: Add or remove a player in the recruiting section of asu_hockey_data.json, which fills in EliteProspects links and shoots on /roster for players who joined after the roster entries were curated. It does not change the /recruiting page. Usage: /manage-recruit add "First Last" [class year e.g. 2026-2027] | /manage-recruit remove "First Last" | /manage-recruit carry-over <season e.g. 2027-2028>
---

Manage the `recruiting` section of `asu_hockey_data.json`.

`/roster` lists players from a live CHN scrape. `server/services/roster-service.js` fills in each player's EliteProspects link and shoots, matching by name, from these sources in order:

1. The file's `roster` entries.
2. Its `recruiting` entries.
3. `data/asu_recruiting_fallback.json`, the daily refresh's snapshot of future classes.

This section is for current players that neither `roster` nor the snapshot covers: an arrived class, a transfer, a walk-on, a mid-season addition. Future commits need no entry here. The `/recruiting` page comes from the snapshot, so an entry added here does not appear there. If the user wants to change the recruiting page, tell them so before editing.

Entries are grouped by the season the player joined (e.g. "2026-2027") and keep this layout:

```json
{
  "number": "",
  "name": "First Last",
  "position": "G|D|F|W|C",
  "age": "",
  "birth_year": "YYYY",
  "birthplace": "City, ST, CAN|USA",
  "height": "X'Y\"",
  "weight": "XXX",
  "shoots": "L|R",
  "player_link": "https://www.eliteprospects.com/player/ID/slug",
  "player_photo": "",
  "current_team": ""
}
```

`name` and `player_link` are required, and `shoots` should be filled in when known. The site reads only those three. Fill in the other fields if the user supplies them; otherwise leave them as empty strings and don't ask for them.

## Add

1. Ask the user for anything missing: name, EliteProspects player URL, shoots, and the season they joined (default: `CURRENT_SEASON` in `config/scraper-config.js`).
2. Check `roster`, `recruiting` and the snapshot for the name. If the player is already there, tell the user they are covered, and add them only if the user still wants the entry.
3. Add the entry at the end of that season's array, creating the array if it doesn't exist.

## Remove

Find the player by name (case-insensitive) across all class years under `recruiting` and delete their whole entry.

## Carry over a class (season rollover)

Run `npm run carry-over-recruiting-class -- <season>` before `FUTURE_SEASONS` in `config/scraper-config.js` moves past that season, because the next refresh drops the class from the snapshot. The script skips players already in the file, so running it again is safe. The rest of the rollover is in CLAUDE.md ("Season Rollover").

## Finish

After an add or remove, check that the file still parses:

```bash
node -e "JSON.parse(require('fs').readFileSync('asu_hockey_data.json','utf8')); console.log('JSON valid');"
```

Report who was added, removed or skipped, and in which class year.
