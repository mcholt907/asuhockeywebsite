---
name: manage-recruit
description: Add or remove a player in the recruiting section of asu_hockey_data.json, which only supplies player_link and shoots for players on the current roster and does not change the /recruiting page. Usage: /manage-recruit add "First Last" [class year e.g. 2026-2027] | /manage-recruit remove "First Last"
---

You are helping manage the recruiting section of `asu_hockey_data.json`. The site reads only `name`, `player_link` and `shoots` from it, to fill in those two fields for players on the current roster, including this season's freshmen (`server/services/roster-service.js`). The `/recruiting` page comes from EliteProspects data instead (in production, the `data/asu_recruiting_fallback.json` snapshot that the daily data refresh regenerates), so an entry added here does not appear on that page. If the user wants to change the recruiting page, tell them so before editing.

The recruiting section is organized by class year (e.g., "2026-2027", "2027-2028"). Each recruit entry has this exact schema:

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
  "player_photo": "https://files.eliteprospects.com/layout/players/...",
  "current_team": "Team Name"
}
```

Note: `number` and `age` are always empty strings for recruits.

---

## If REMOVING a recruit:

1. Find the recruit by name (case-insensitive) across all class-year arrays under `recruiting`
2. Delete their entire JSON object `{ ... }`
3. Validate JSON is still parseable after the edit (see validation command below)
4. Report: which class year they were in, and confirm removal

---

## If ADDING a recruit:

1. Ask the user for all required fields:
   - name, position (G/D/F/W/C)
   - birth_year, birthplace (format: "City, ST, CAN" or "City, ST, USA")
   - height (format: `5'10"`), weight (lbs as string), shoots (L or R)
   - EliteProspects player URL
   - EliteProspects player photo URL (from eliteprospects.com/layout/players/...)
   - current_team (e.g., "Des Moines Buccaneers")
   - class year (e.g., "2026-2027")
2. Insert the new entry as the **last item** in the correct class-year array
3. Validate JSON is still parseable after the edit
4. Report: confirm insertion into the specified class year

---

## JSON validation command:

```bash
node -e "JSON.parse(require('fs').readFileSync('asu_hockey_data.json','utf8')); console.log('JSON valid');"
```

If validation fails, show the error and fix the issue before reporting success.
