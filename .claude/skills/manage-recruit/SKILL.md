---
name: manage-recruit
description: Add or remove a player in the recruiting section of asu_hockey_data.json, which fills in EliteProspects links and shoots on /roster for players who joined after the roster entries were curated. It does not change the /recruiting page. Usage: /manage-recruit add "First Last" [class year e.g. 2026-2027] | /manage-recruit remove "First Last" | /manage-recruit carry-over <season e.g. 2027-2028>
---

You are helping manage the recruiting section of `asu_hockey_data.json`.

`/roster` lists players from a live CHN scrape. `server/services/roster-service.js` fills in each player's EliteProspects link and shoots, matching by name, from these sources in order:

1. The file's `roster` entries.
2. Its `recruiting` entries.
3. `data/asu_recruiting_fallback.json`, the daily refresh's snapshot of future classes.

The site reads only `name`, `player_link` and `shoots` from an entry.

This section is for current players that neither `roster` nor the snapshot covers: an arrived class, a transfer, a walk-on, a mid-season addition. Future commits need no entry here, because the snapshot already supplies them. The `/recruiting` page comes from that snapshot, not from this section, so an entry added here does not appear there. If the user wants to change the recruiting page, tell them so before editing.

Entries are grouped by the season the player joined (e.g., "2026-2027"). Each entry keeps this layout:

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

`name` and `player_link` are required, and `shoots` should be filled in when known. Fill in the other fields if the user supplies them; otherwise leave them as empty strings. Nothing on the site shows them, so don't ask for them.

---

## If CARRYING OVER a class (season rollover):

1. Run `npm run carry-over-recruiting-class -- <season>`. Do this before `FUTURE_SEASONS` in `config/scraper-config.js` moves past that season, because the next refresh drops the class from the snapshot.
2. The script copies the class from the snapshot and skips players already in the file, so running it again is safe.
3. Report the added and skipped names it prints.

---

## If REMOVING a recruit:

1. Find the player by name (case-insensitive) across all class-year arrays under `recruiting`
2. Delete their entire JSON object `{ ... }`
3. Validate JSON is still parseable after the edit (see validation command below)
4. Report which class year they were in, and confirm the removal

---

## If ADDING a recruit:

1. Ask the user for anything missing from:
   - name
   - EliteProspects player URL (`https://www.eliteprospects.com/player/ID/slug`)
   - shoots (L or R)
   - the season they joined (default: `CURRENT_SEASON` in `config/scraper-config.js`)
2. Check `roster`, `recruiting` and the snapshot for the name. If the player is already there, tell the user they are covered, and add them only if the user still wants the entry.
3. Insert the new entry as the **last item** in that season's array, and create the array if it doesn't exist
4. Validate JSON is still parseable after the edit
5. Report: confirm insertion into the specified class year

---

## JSON validation command:

```bash
node -e "JSON.parse(require('fs').readFileSync('asu_hockey_data.json','utf8')); console.log('JSON valid');"
```

If validation fails, show the error and fix the issue before reporting success.
