# Swiss-grid monochrome redesign — design

Date: 2026-12-03
Status: approved (direction: Swiss grid; scope: global system + key pages)
Owner: Akshat Naruka

## Problem

The site read as "basic": 118 KB of CSS across three files, a dark olive +
coral accent, serif-italic headings, a left rail with ~20 links, and dense
prose. Busy, not designed. The request: plain black and white, minimal text,
clear headings, good layouts and animations, easy to see and use.

## Position

> Stark monochrome Swiss grid. One type family. One colour: black. One
> background: white. Big type, 1px rules, strict grid, generous whitespace.

No accent colour anywhere — including the badge SVGs and the generated
terminal capture. Grade letters, not grade colours, carry meaning.

## Research

- **caveman** (`skills/caveman/caveman/SKILL.md`) is a terse voice, not broken
  grammar: answer first, kill ceremony, one idea per sentence, 20-word max,
  and keep commands, paths, numbers and code verbatim. `caveman-compress`
  ships file contents to a model provider; it was not used. The rules were
  applied directly and deterministically.
- **21st.dev MCP** (free tier) supplied the motion parameters, not the code:
  - *Scroll Reveal* (id 18674): `opacity 0→1`, `y 24→0`, `0.5s easeOut`,
    `0.12s` stagger, `0.3` threshold, once-only.
  - *Minimalist Hero* (id 4582): stark white, heavy black type, minimal nav.
  - *Brutal Button* / *Marquee*: thick border, press-snap, slow ticker.
  These are React/Motion components and cannot drop into a zero-dependency
  static site. Their parameters were translated into ~40 lines of vanilla
  `IntersectionObserver` + CSS. Zero runtime dependencies.

## Design

### 1. `site/assets/minimal.css`

Loaded **last**, after `style.css`, `product.css`, `workbench.css`. Overrides
both token sets (`--paper`, `--ink`, `--p-bg`, `--p-action`, …), neutralises
`prefers-color-scheme: dark` to the same light scheme, and forces one sans
type family with no italics and `border-radius: 0`.

- Pure `#000` / `#fff`, neutral grays only (`#111`, `#333`, `#555`, `#666`,
  `#888`, `#999`, `#e0e0e0`, `#e5e5e5`, `#f4f4f4`).
- 1px black rules between sections; numbered sections (`01 / …`) in mono.
- Cards: 1px border, hover invert to black, 3px translate.
- Buttons: black rect, white text, hover invert, 2px press translate.
- Stats in a bordered grid; a black marquee strip for the key numbers.
- Utility pages (leaderboard, badges, about) inherit the same system.

Legacy rules use higher specificity (`.product-site .site-nav.library-rail`),
so the shell overrides are explicit and `!important` where required.

### 2. `site/assets/motion.js`

`[data-reveal]` → `opacity 0→1`, `translateY(24px)→0`, `0.5s ease-out`,
`transition-delay: calc(var(--i) * 0.12s)`. `IntersectionObserver` with
`threshold: 0.3`, unobserve after first reveal (once-only). Stagger computed
from sibling index, capped at 6. Reduced-motion and no-`IntersectionObserver`
fallbacks reveal everything immediately. A 1.2s load safety net guarantees
content is never permanently hidden. Marquee and all transitions disabled
under `prefers-reduced-motion: reduce`.

### 3. `site/lib/shell.js`

Thin sticky top bar: wordmark, five primary links (Skills, Quality, Badges,
Guides, Sources), search, GitHub, and an "Index" button. A full-screen white
menu (`#site-nav`) holds **every** link from the old rail so navigation and
link-resolution tests stay green. DOM hooks required by `product.js`
(`#site-head`, `#site-nav`, `#nav-mobile-toggle`, `.product-footer`) are kept.

### 4. Caveman copy

Homepage rebuilt: giant full-width H1, one command, real generated demo,
black stats marquee, then six terse sections — `One number`, `Four checks`,
`Numbers`, `One command`, `No catch`, `Browse`. All facts, numbers and
commands preserved verbatim; filler removed. Leaderboard, badges and about
copy trimmed to the same voice. All caveats retained.

### 5. Monochrome assets

`scripts/build-check-demo.js` and `cli/lib/badge.js` now emit only neutral
colours. The demo remains generated from real `aidentity check` output;
`--check` in `scripts/check-all.sh` keeps it honest.

## Non-goals

- No React, no Tailwind, no build step, no runtime dependencies.
- No new routes or pages. All 1,388 pages, sitemap, canonicals and JSON-LD
  unchanged.
- No rewrite of deep catalog page markup; they inherit the new system.
- No colour, gradients, shadows, or decorative imagery.
- No changes to the CLI, registry, or npm package.

## Testing

- `tests/minimal-design.test.js` — neutral-only hex tokens, dark-mode
  neutralised, plain headings, no radius/shadows, motion fallbacks, build
  wiring, shell DOM hooks, every legacy nav destination present.
- `tests/homepage-conversion.test.js` — extended with caveman filler checks,
  section order, monochrome CSS load order, 21st timing parameters in CSS/JS,
  marquee, and nav integrity.
- `./scripts/check-all.sh` — 162 `node --test` tests and 41 `scripts/test.js`
  checks green.
- `node site/build.js` — 1,388 pages.
- Manual QuickLook renders of `/`, `/leaderboard/`, `/badges/`, `/library/`,
  `/about/`, and a skill detail page.

## Risks

| Risk | Mitigation |
| --- | --- |
| Override layer fights legacy specificity | Explicit `.product-site … !important` shell overrides; all 1,388 pages still build and link-resolution tests pass |
| `[data-reveal]` hides content if JS fails | Reduced-motion fallback, no-observer fallback, 1.2s load safety net, CSS only hides when JS can reveal |
| Trimming copy loses a caveat | `tests/homepage-conversion.test.js` asserts all five `positioning.NOT_CLAIMED` strings survive |
| Coloured assets break the monochrome rule | Hex-token test on `minimal.css`; demo and badge generators hard-coded to neutral colours |
| Motion annoys or excludes users | Reduced-motion media query disables all animation and reveals instantly |
