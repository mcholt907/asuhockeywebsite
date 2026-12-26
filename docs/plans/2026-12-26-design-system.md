# Design system

One spec for every page and component, based on Apple's Human Interface Guidelines (HIG). Spacing, grid, type and responsive rules from five other systems fill the gaps. Where they disagree, Apple wins, then the simpler rule.

Values live in `src/styles/tokens.css`, shared pieces in `src/styles/components.css`. `src/styles/__tests__/design-system.test.js` fails when CSS uses a value outside the tokens.

## Principles

1. **Content first.** Controls stay quiet. Brand color marks what is interactive or selected and does not decorate, with one exception: the jersey stripe in the header, the site's signature.
2. **One meaning per style.** A filled tint capsule always means "selected" or "the main action".
3. **Accessible by default.** Contrast, touch size, keyboard focus and text scaling are requirements of every component.
4. **Same thing, same look.** Use a shared class before writing page CSS.

## Spacing

One scale, in 4px steps on an 8px rhythm: **4, 8, 12, 16, 24, 32, 48, 64**. Nothing else.

| Use | Value |
| --- | --- |
| Icon to label, title to detail | 4–8 |
| Inside controls, list rows | 8–12 |
| Between cards (gutter) | 16; 24 from 1200px |
| Inside cards | 16; 24 from 840px |
| Between sections | 32; 48 from 840px |
| Page margin | 16; 24 from 600px; 32 from 840px |

Things that belong together sit closer than things that don't. Prefer space to lines and boxes. Chart marks keep a 2px gap, which is part of the drawing and not layout spacing.

## Grid and breakpoints

- 24 columns from 600px, one column below. Content stops at 1200px.
- Layout changes only at **600, 840 and 1200px**.
- Cards, tables and sections align to the grid. Buttons and icons inside them use spacing tokens.
- Below 840px navigation is a floating tab bar; from 840px it is in the header.
- Wide tables scroll inside their card and keep the first column in view. The page itself never scrolls sideways.
- Running text stops at about 60 characters a line (`--measure`).

## Typography

Barlow Condensed in three weights: 400, 600, 700. Sizes follow Apple's text styles and line heights sit on the 4px grid.

| Style | Size / line | Use |
| --- | --- | --- |
| Display | 48/52 bold | Page title from 840px |
| Title 1 | 34/40 bold | Page title below 840px |
| Title 2 | 28/32 bold | Section title, key numbers |
| Title 3 | 22/28 semibold | Card title |
| Headline | 17/24 semibold | Row title, buttons |
| Body | 17/24 | Text |
| Subhead | 15/20 | Supporting text |
| Caption | 13/16 | Labels, chart axes; the smallest size |

The Home photo and the big analytics score use Hero (48–80). Sizes are in rem so browser text settings work. No all caps, letter-spacing or italics. Numbers in tables use tabular figures and align right.

## Color and appearance

- Every page follows the system's light or dark setting. Photos, the header and the maroon score card always use the dark appearance.
- Text contrast is at least 4.5:1, or 3:1 for large text.
- Color is never the only signal. Results also say W, L or T, and charts have legends and values.
- In charts, ASU is always maroon and the opponent always gold.

## Shape, depth and motion

- Corners: 4 for chart marks and flags, 8 for media inside cards, 16 for cards, full for controls.
- Only floating layers (tab bar, notification) are translucent or cast a shadow. Content is flat.
- Motion takes 150 or 250ms and stops when the visitor asks for reduced motion.

## The jersey stripe

The header is a jersey stripe: 8px gold, 4px white, a maroon band with the logo and navigation, 4px white, 8px gold. It has been part of the site from the beginning.

- It looks the same in light and dark. The browser toolbar takes the maroon on phones that support it.
- The knit is a drawn stitch, 5×4px, that repeats over all five bands. It stays sharp at any size and is hidden for visitors who ask for more contrast.
- Use it once per page, in the header. Everything else stays flat, so the stripe stands out.

## Controls

- Targets are at least 44×44px. Two exceptions: tab bar items on phones, where eight must fit (36–41px wide, 50px tall), and bars in the archive's game chart (32–39px wide, 256px tall). Both stay above Apple's 28px minimum. Links inside sentences are exempt.
- Segmented controls switch between closely related views and have at most five segments. Menus handle longer lists.
- One filled button per view. Other actions are tinted or plain.
- Everything pressable has a pressed state and a visible focus ring. Links that leave the site carry an arrow and say so to screen readers.

## Color roles

Pick a color by what it does. Each one adapts to light and dark by itself.

| Token | Use |
| --- | --- |
| `--bg`, `--surface`, `--fill` | Page, card, and quiet fill inside a card or control |
| `--label`, `--label-secondary` | Main and supporting text |
| `--separator`, `--control-border` | Lines between rows; borders of text fields and menus |
| `--tint`, `--on-tint`, `--tint-fill` | Links, selection and main actions; text on a tint; soft tint behind a button or highlighted row |
| `--brand` | The maroon header band and score card, always with `.appearance-dark` |
| `--jersey-gold`, `--jersey-white`, `--jersey-knit` | The header stripe only |
| `--data-asu`, `--data-opponent` | Chart marks |
| `--positive`, `--warning-fill`, `--warning-label` | Good results and warnings |

## Shared pieces

Look here before writing page CSS. Components are in `src/components/`, classes in `src/styles/components.css`.

| Need | Use |
| --- | --- |
| Page container | `.page` |
| Page title, with one control at the right | `PageHeader` |
| Section title, with an optional control | `.section-header` |
| Columns | `.grid` with `.span-m-*` from 600px, `.span-*` from 840px and `.span-l-*` from 1200px |
| Card | `.card`; `.card--flush` for edge-to-edge content; `.card--brand` with `.appearance-dark` for maroon |
| Rows of links or facts | `.list` with `.list-row`, `.row-title` and `.row-detail` |
| Table | `TableScroll` around `.data-table`, with `.numeric` on number columns and `.row-header` on the row name; `SortableTable` when columns sort |
| Two to five related views | `SegmentedControl` |
| Longer choice or text input | `.field` |
| Action | `.button`, `.button--filled` for the main one, `.button--plain` for minor ones |
| Link to another site | `ExternalLink` |
| Player photo or position letter | `.player-identity` with `.player-photo-frame` |
| Short label, small print, chart key | `.tag`, `.footnote`, `.legend` |
| Warning | `.notice` |
| Loading, error or nothing to show | `.loading-message`, `.error-message`, `.empty-message` |

## Adding or changing a page

1. Start with `.page` and `PageHeader`, then compose the shared pieces. Page CSS holds only what is unique to that page.
2. If two pages need the same thing, move it to `components.css` or `src/components/` and add it to the table above.
3. If no token fits, first try the nearest one. Add a token only for a new role, with a light and a dark value, and record it here.
4. A new page also needs a route in `src/App.jsx`, an entry in `src/config/navigation.js`, an icon in `MobileBottomNav.jsx`, its path in `scripts/prerender.js`, and an entry in `server/services/sitemap-metadata.js`. The tab bar is full at eight items, so decide what a ninth replaces.

Check before shipping:

- Light and dark, at 375, 840 and 1440px, with nothing scrolling sideways except wide tables and the tab bar.
- Every control works by keyboard with a visible focus ring, and is at least 44×44px.
- Text contrast on every surface it sits on.
- The loading, error and empty states.
- `npm test -- --testPathPatterns="design-system"` passes. It covers values, breakpoints and undefined tokens. It can't judge layout, contrast or wording.

## Where each rule comes from

| Source | Taken | Not used |
| --- | --- | --- |
| [Apple HIG](https://developer.apple.com/design/human-interface-guidelines/) | Text styles, contrast, 44px controls, tab bar, segmented controls, light and dark, translucent tab bar, reduced motion | System font: Barlow Condensed is the brand font, so sizes stay at 13px or above. Translucent header: the jersey stripe is solid |
| [Fluent 2](https://fluent2.microsoft.design/layout) | 4px base unit, tokens instead of raw values, proximity | 2, 6 and 10px steps; its breakpoints |
| [Ant Design](https://ant.design/docs/spec/layout) | 24-column grid, tabular figures, few styles | 14px body text; 7:1 contrast as a rule |
| [Material 3](https://m3.material.io/foundations/layout/breakpoints/overview) | 600/840/1200 breakpoints, 16px phone margin, bottom bar on small screens, 40–60 character lines | 1600px breakpoint |
| [Atlassian](https://atlassian.design/foundations/spacing) | 8px rhythm, small/medium/large spacing roles, capped page width | 2, 6, 20, 40 and 80px steps; 12-column grid |
| [Carbon](https://www.carbondesignsystem.com/building-blocks/foundations/spacing/overview) | Spacing tokens for every margin and gap, stepping up the scale at breakpoints | 16-column grid; its breakpoints |

All six were read on December 26, 2026. Token values for the last five were also checked against their official npm packages.

## Browser support

Colors use CSS `light-dark()`: Chrome and Edge 123, Firefox 120, Safari 17.5 or later. Older browsers show the content with default colors. `build.cssTarget` in `vite.config.mjs` keeps Vite from rewriting it, because the rewritten form ignores the always-dark areas.
