---
name: visualfix
description: Use when fixing a visual or layout bug (uneven heights, misalignment, spacing, overflow, cards not uniform) in this site's CSS, before editing any CSS property.
---

# Visual Fix

Find the real layout culprit in a live browser before touching CSS. Guessing at properties like `align-items` produces "barely a difference" fixes and wasted round-trips.

**Core principle: no CSS edit until computed dimensions identify the culprit.**

## Workflow

1. **Screenshot the baseline.** Open the affected page at `http://localhost:3000/...` and take a screenshot. If the user attached a screenshot, match its page and viewport first and confirm you can see the same problem. Check mobile too if relevant: the bottom nav appears below 840px.
2. **Measure, don't guess.** Read the affected elements and their containers with `getComputedStyle` and `getBoundingClientRect`: `height`, `padding`, `margin`, `flex`/`grid` properties, `line-height` and box sizes.
3. **Name the culprit.** State which element and which property cause the problem, with the measured numbers as evidence. If the numbers don't explain the symptom, keep measuring.
4. **Apply the minimal CSS edit,** re-screenshot at the same viewports, and compare with the baseline. If the change isn't clearly visible, the diagnosis was wrong: return to step 2. After two failed fixes, stop and show the user the measurements and screenshots.

## Project Notes

- Use the Playwright MCP browser tools if this session has them. Otherwise write a short script with the `playwright` library; keep it and the screenshots out of the commit.
- Both dev servers must be running: `npm start` (Vite, :3000) and `node server.js` (Express, :5000).
- If the page has no data because the scraped sites are blocked, stub the `/api/*` responses in Playwright so the layout has realistic content to measure.
- Design tokens live in `src/styles/tokens.css` and shared classes in `src/styles/components.css`; the rules are in `docs/plans/2026-12-26-design-system.md`. Check light and dark (`colorScheme` in Playwright).
