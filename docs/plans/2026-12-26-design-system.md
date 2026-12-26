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
