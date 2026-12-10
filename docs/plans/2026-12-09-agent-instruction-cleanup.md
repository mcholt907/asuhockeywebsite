# Agent instruction cleanup

Source: an audit of the repository's agent instruction files against Anthropic's ["Unhobbling agent harnesses"](https://claude.dev/blog/unhobbling-agent-harnesses/) (December 2026).

The audit found two kinds of problem:
- Current Claude models check their own work, plan without scripts and over-apply emphasis. Instructions written for older models now cost extra turns or steer the agent the wrong way.
- Several files describe code that has since moved.

Scope:
- Correct outdated facts.
- Make the scraper review optional instead of mandatory.
- Trim dated prompt text.
- Say when the kept rules apply.
- Have the JSON-validation hook report failures to Claude.

Only instruction and configuration files change: no application code, data or deployment settings. Historical plans in `docs/plans/` and `docs/superpowers/plans/` stay as written.

## Decisions before starting

| # | Question | Default |
| --- | --- | --- |
| D1 | Are Cursor (`.cursor/rules/`) and the `.agent` tool still used? | If not, delete both folders (Task 5a) instead of editing them. |
| D2 | Keep `scraper-reviewer` as a subagent, or move its checklist into a skill? | Keep the subagent, available on request (Task 2). |
| D3 | Keep `manage-recruit`? | Keep it, with the corrected premise and the full schema. `add-new-recruits.js`, `add-current-team.js` and `add-photos.js` maintain the same fields. |
| D4 | If `.agent` stays: delete `local-review.md`, or limit it to visual changes you want to check in the browser? | Your call. It conflicts with CLAUDE.md's commit, push and auto-merge flow. |
| D5 | If Cursor stays: should `process-task-list` stop only before push, pull request, merge and delete, instead of after every sub-task? | Narrow it (Task 5b). |

**Decided (2026-12-09):**
- D1: neither is used, so both folders were deleted (Task 5a). Task 5b, D4 and D5 no longer apply.
- D2: keep the subagent, available on request.
- D3: keep it, with the corrected premise and the full schema.

## Task 1: Correct stale facts

These are wording changes only; no behavior change is intended.

- **`.claude/agents/scraper-reviewer.md`**
  - Replace the "Scraper targets" table (`:10–16`). It names `scraper.js`, `transfer-scraper.js` and `alumni-scraper.js`, none of which exist. The new table:

    ```
    | File | Site | Data |
    |------|------|------|
    | `server/scrapers/news.js` | thesundevils.com, collegehockeynews.com | News |
    | `server/scrapers/schedule.js` | thesundevils.com, collegehockeynews.com, uscho.com | Schedule and results, CHN schedule links, USCHO team record |
    | `server/scrapers/stats.js` | collegehockeynews.com | Player stats |
    | `server/scrapers/roster.js` | collegehockeynews.com | Roster |
    | `server/scrapers/standings.js` | uscho.com | NCHC standings (via embedded JSON) |
    | `server/scrapers/transfers.js` | eliteprospects.com | Transfer portal |
    | `server/scrapers/alumni.js` | eliteprospects.com | Alumni stats |
    | `server/scrapers/recruiting.js` | eliteprospects.com | Recruiting classes |

    Every module is built on `server/scrapers/create-cached-scraper.js`, which owns caching, stale-while-revalidate, request coalescing, validation and fallback recovery. Source URLs live in `config/scraper-config.js`.
    ```

  - Replace the coalescing check (`:34`). The current check expects module-level promises, which `create-cached-scraper.js:24–25` replaced. New line: `- Request coalescing: does the scraper rely on createCachedScraper's built-in coalescing instead of adding its own module-level promise?`
- **`.claude/skills/add-article/SKILL.md`**
  - `:10`: change `server.js` to `server/routes/api.js`, where the merge and sort happen (`:49–51`).
  - `:19`: change the schema date to `"Month D, YYYY"`, to match the field note at `:25` and the stored entries.
- **`.claude/skills/manage-recruit/SKILL.md`**: replace the description (`:3`) and the opening line (`:6`). The site's `/recruiting` page reads EliteProspects data, not this section.
  - Description: `description: Add or remove a player in the recruiting section of asu_hockey_data.json, which only supplies player_link and shoots for players on the current roster and does not change the /recruiting page. Usage: /manage-recruit add "First Last" [class year e.g. 2026-2027] | /manage-recruit remove "First Last"`
  - Opening paragraph: "You are helping manage the recruiting section of `asu_hockey_data.json`. The site reads only `name`, `player_link` and `shoots` from it, to fill in those two fields for players on the current roster, including this season's freshmen (`server/services/roster-service.js`). The `/recruiting` page comes from EliteProspects data instead (in production, the `data/asu_recruiting_fallback.json` snapshot that the daily data refresh regenerates), so an entry added here does not appear on that page. If the user wants to change the recruiting page, tell them so before editing."
- **`CLAUDE.md`**
  - `:76`: the sitemap is in `server/app.js`, not `server.js`.
  - `:82`: the build command becomes "Build: `npm ci && npm run build` (npm's `postinstall` script installs Puppeteer's Chrome, and `postbuild` runs the prerender)." This matches `render.yaml:11` and the `package.json` scripts.

Commit: `agents: correct stale paths and commands in agent instructions`

## Task 2: Make the scraper reviewer optional

- Replace the description (`.claude/agents/scraper-reviewer.md:3`). The new line drops both the stale file names and "Invoke after editing any scraper file." Keep the checklist and the output format.
  - New description: `description: Reviews the ASU Hockey scrapers in server/scrapers/ for brittle CSS selectors and silent-data-loss risks. Use when the user asks for a scraper reliability review.`
- Why:
  - The article measured a required specialist at about 55% more cost than the same specialist offered but not required.
  - It measured a reviewer that checks every tool call at about 89% more cost, with no accuracy gain.
  - Two past plans show the mandate firing on every scraper edit.
- D2 alternative: move the checklist into `.claude/skills/scraper-review/SKILL.md` and delete the agent. The main agent then applies it with the full context of the edit.

Commit: `agents: make scraper-reviewer available on request instead of after every edit`

## Task 3: Trim dated prompt text in skills

- **`add-article/SKILL.md`**, step 3 (`:46–48`): end the step at "insert the new entry as the **first** item in the `manual_news` array." The comma instructions aren't needed, and they are wrong whenever the array has more than one entry.
- **`manage-recruit/SKILL.md`**
  - Delete `:8` ("ALWAYS read the full…"). Claude Code's edit tool already requires reading a file before editing it.
  - Delete the comma-hygiene step in the remove flow (`:37–39`) and the two comma steps in the add flow (`:56–57`), then renumber both flows.
- **`visualfix/SKILL.md`**: delete the "Red Flags — STOP and Measure First" section (`:21–27`). Each bullet repeats steps 2–4.
- **`add-line-chart/SKILL.md`**, step 1 (`:28–31`): end it at "Keep track of which upload path belongs to which game." Step 3 already confirms that each output line shows the expected date and opponent.
- Keep every `JSON.parse` validation step, and keep the "Never edit the manifest…" rule.

Commit: `skills: drop boosters and scripted steps current models don't need`

## Task 4: Say when CLAUDE.md's environment rules apply

- Replace `CLAUDE.md:7–10`. Production (Render), most CI jobs and cloud sessions run Linux. New text:

  ```
  - Local development is on Windows/PowerShell; production (Render), most CI jobs and cloud Claude Code sessions run Linux. On the Windows machine:
    - Account for path translation in bash commands
    - The `.claude` folder is hidden by default (dot-prefix)
    - After installing CLI tools (e.g., gh), a new shell may be needed for PATH refresh
    - Batch and pre-approve routine PowerShell commands where possible to minimize permission prompts
  ```

- `:31`: end the sentence with "Request coalescing lives inside `createCachedScraper`; individual scrapers do not add their own." This replaces "(no module-level promise variables anymore)".

Commit: `CLAUDE.md: say when the Windows rules apply`

## Task 5: Cursor rules and `.agent` (per D1)

**5a. If they are unused:** `git rm -r .cursor .agent`. Nothing else in the repository references them.

**5b. If they are still used:**
- **`.agent/skills/project_architecture/SKILL.md`**: replace the body (`:6–126`). It is an old copy of CLAUDE.md, with CRA/webpack, "No CI", the `/api/news` healthcheck and deleted files. New body:

  > The maintained architecture and workflow reference for this repository is `CLAUDE.md` at the repository root. Read it before working on the code: it covers the monorepo layout, the scrapers and caching pipeline, the data refresh workflow, development and test commands, deployment, and test structure.
  >
  > CLAUDE.md names `VITE_SENTRY_DSN` for browser-side Sentry; server-side Sentry in `server.js` reads `REACT_APP_SENTRY_DSN`.

- **`.cursor/rules/generate-tasks.mdc`**
  - Delete "It's likely to be about 5." (`:22`).
  - Replace the two test notes (`:45–46`). The current notes say `npx jest` runs everything, but it skips the server suite. They also say to place tests beside the code, but `jest.server.config.js` only runs tests inside `__tests__/`. New note: `- Unit tests go in __tests__/ folders: React tests in src/**/__tests__/ (run with npm test) and server tests, named *.test.js, in the root __tests__/ (run with npx jest --config jest.server.config.js). The two Jest configs are separate, and the server config only runs *.test.js files inside a __tests__/ folder.`
  - Keep the "Go" checkpoint. It states its reason and pauses once per PRD.
- **`.cursor/rules/process-task-list.mdc`** (D5)
  - `:11` becomes: `- **One sub-task at a time:** Finish each sub-task and update the task list before starting the next. Move on to the next sub-task without waiting for approval, but ask first before pushing, opening or merging a pull request, or deleting files: those reach beyond the local working copy or can't be undone from it. A go-ahead covers only the action and files it names.`
  - Delete `:15`.
  - `:38` becomes: `6. After implementing a sub-task, update the file, then continue with the next one; ask first only for the actions listed under Task Implementation.`
  - If any of these actions must never happen without approval, enforce that outside the prompt as well, for example in the tool's command-approval settings or with a pre-push hook.
- **`.agent/workflows/local-review.md`** (D4): delete it, or retitle it and limit it to visual changes. Either way, the push step still waits for approval.

Commit: `agents: remove unused Cursor and .agent instructions` (5a) or `agents: update Cursor and .agent instructions` (5b)

## Task 6: Report JSON validation failures to Claude

The first `PostToolUse` hook in `.claude/settings.json` validates `asu_hockey_data.json` after every Edit or Write, but it exits with code 1. Claude Code passes a PostToolUse hook's stderr to Claude only on exit code 2; other codes go to the user. So Claude never sees the failure. The article recommends: "Send specific verification failures back to Claude."

- Use the `update-config` skill to replace that hook's command. The new command should:
  - read the hook input from stdin;
  - do nothing unless `tool_input.file_path` is `asu_hockey_data.json` at the project root, so edits to other files aren't flagged for a problem nobody introduced;
  - on a parse error, print the parser message to stderr and exit 2.
- Script body to JSON-escape into the `command` string, keeping the `node -e "…"` form:

  ```js
  const p=require('path'),fs=require('fs');
  const root=process.env.CLAUDE_PROJECT_DIR||process.cwd();
  const target=p.join(root,'asu_hockey_data.json');
  let f;try{f=JSON.parse(fs.readFileSync(0,'utf8')).tool_input.file_path}catch(e){process.exit(0)}
  if(!f||p.relative(target,p.resolve(root,f))!=='')process.exit(0);
  try{JSON.parse(fs.readFileSync(target,'utf8'))}catch(e){console.error('asu_hockey_data.json is not valid JSON after this edit: '+e.message);process.exit(2)}
  ```

- `path.relative` ignores letter case on Windows, so the path match works there too.
- Leave the prettier hook unchanged.
- Keep the skills' `JSON.parse` steps until the hook has been confirmed on the Windows machine and in a cloud session.

Commit: `hooks: send asu_hockey_data.json validation errors back to Claude`

## Verification and delivery

**Static checks**
- `git diff --stat` lists only the files named above.
- `.claude/settings.json` still parses: `node -e "JSON.parse(require('fs').readFileSync('.claude/settings.json','utf8'))"`.
- Searching `.claude/` and `CLAUDE.md` finds none of: `scraper.js`, `transfer-scraper.js`, `alumni-scraper.js`, `"date": "Mon DD, YYYY"`, `comma hygiene`, `Red Flags`, `contact sheet`, `Invoke after editing`, `anymore`.

**Behavior checks.** Run these on a scratch branch, one change at a time. If one regresses, revert that commit and re-add the rule in its shortest form, not the original.
- **Scraper reviewer:** put a positional selector such as `tbody tr:nth-child(2)` into a scraper. Ask Claude for a related change and check that it raises the selector risk without the reviewer. Compare turns and cost on two or three real scraper tasks, before and after.
- **add-line-chart:** add three or more charts in one upload. Every date-to-image mapping must be right.
- **manage-recruit and add-article:**
  - Add and remove an entry; the JSON stays valid without the comma steps.
  - Ask manage-recruit to "add a recruit to the recruiting page" and check that it explains the entry won't appear there.
- **visualfix:** on a known layout bug, it still measures before it edits.
- **Hook:**
  - Have Claude make an edit that leaves `asu_hockey_data.json` invalid. The parser message should reach Claude, and Claude should fix the file.
  - Editing another file prints nothing, and prettier still formats.
  - Check on the Windows machine and in a cloud session.
- **CLAUDE.md:** a cloud session no longer reaches for PowerShell, and the Windows machine still batches PowerShell commands.

**Delivery**
- Commit per task, push, open the PR, and auto-merge after CI.
- CI runs on every PR to `main`. No application code changes, so local test runs are optional.
- After the next model release, run `/doctor prompt-audit` again.

## Results (2026-12-09)

Implemented as planned, one commit per task:

| Task | Commit |
| --- | --- |
| 1. Stale facts | `agents: correct stale paths and commands in agent instructions` |
| 2. Scraper reviewer on request | `agents: make scraper-reviewer available on request instead of after every edit` |
| 3. Skill trims | `skills: drop boosters and scripted steps current models don't need` |
| 4. CLAUDE.md environment scope | `CLAUDE.md: say when the Windows rules apply` |
| 5a. Remove `.cursor` and `.agent` | `agents: remove unused Cursor and .agent instructions` |
| 6. Hook | `hooks: send asu_hockey_data.json validation errors back to Claude` |

**Static checks: passed.**
- The diff lists only the files named above.
- `.claude/settings.json` parses, and only the first hook's command changed.
- The search finds none of the removed text. Its only hits are `create-cached-scraper.js`, whose name contains `scraper.js`; that is the correct current path.
- Every file path named in the edited instruction files exists.
- The `JSON.parse` validation steps remain in `add-article` and `manage-recruit`.

**Hook: passed in a cloud session.**
- Piped tests of the stored command:
  - The real file, valid: exit 0.
  - An invalid file, given by absolute or relative path: exit 2, with the parser's message.
  - Another file, a nested file of the same name, unreadable input, or no file path: exit 0.
- Live test: an Edit that left `asu_hockey_data.json` invalid brought the parser's message back to Claude as a blocking hook error. The file was then restored from git.
- The prettier hook is unchanged. Prettier is not installed in that container, so the prettier hook did nothing there and was not tested.

**Behavior checks still to run** (listed under Verification):
- The hook on the Windows machine.
- The scraper-reviewer check with a seeded positional selector.
- A multi-image `add-line-chart` run.
- `manage-recruit` and `add-article` runs.
- `visualfix` on a known layout bug.
- The CLAUDE.md environment check, in a cloud session and on the Windows machine.

## Follow-ups (not in this change)

- Resolved in #150: `.claude/settings.local.json` was tracked and missing from `.gitignore`. It is now ignored, and its routine permission rules moved to `.claude/settings.json`; personal one-off rules stay in each local copy.
- Resolved: the comments in `src/components/recruiting/TransferCard.jsx:5` and `server/cache/caching-system.js:107` now name the current scraper code. The old file names in `server/scrapers/create-cached-scraper.js:5–6` stay, because they describe the copies that module replaced.
- Resolved in `2026-12-10-static-recruiting-cleanup.md`: the static `recruiting` section now holds only players who have arrived, the roster reads future classes from the recruiting snapshot, and the four root recruit scripts are gone.
