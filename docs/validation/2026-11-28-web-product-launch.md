GATE: OPEN 7 (rounds used up). No waivers. Functional and repository checks pass.

# Web product and repository delivery

Date: 2026-11-28. Local macOS checkout, Node v26.8.1, isolated headless Chrome. Changes are local and unpublished. This report follows the earlier [resource discovery milestone](2026-11-28-resource-discovery.md); its earlier counts and unchanged-MCP statement describe that earlier delivery only.

## Implemented result

Aidentity now provides a working static resource app: one library across 640 unique IDs and 12 resource types; source/license details; query/type URL state; saved selections; public selection sharing; metadata export; and clear reference-only entries. Three guided powers cover fixing a bug, reviewing a change, and understanding a project. The website, CLI, and MCP read the same catalog and power definitions.

The setup page generates an agent/role/profile dry-run command. It states client capability limits and does not claim a copy operation installs resources. MCP adds four read-only tools while preserving existing tools. Canonical tool definitions also generate the public MCP manifest.

The homepage, navigation, footer, practical guides, trust/team-adoption pages, machine manifests, pricing copy, and sitemap now describe current behavior. Existing skill URLs stay canonical; non-skill resources have discoverable library detail URLs. The repository includes current screenshots, an inspectable debugging fixture, a changelog, contribution instructions, a research-backed roadmap, and [launch drafts](../launch/2026-11-28-launch-kit.md).

## Verification

| Check | Observed result |
|---|---|
| `bash scripts/check-all.sh` | Pass. 31 tests, registry freshness, security scan freshness, setup prompts, catalog validation/freshness, license policy, tool documentation, and repository validation. |
| Site page contracts | All 640 catalog IDs are represented. Generated product-page navigation, resource links, and local assets resolve. Pointer pages offer upstream references without hosted instructions. Sitemap includes canonical non-skill routes. |
| `npm run test:browser` | 65 checks pass. See [browser evidence](2026-11-28-web-browser.json). |
| Functional scope | Search, type filtering, URL state, saved IDs, persistence across navigation, share payload, export payload, unknown-ID empty state, pointer details, task workflow, and changed-agent dry-run setup. |
| Responsive and accessibility scope | Horizontal fit and primary action visibility at 1440, 1024, 820, 768, 390, and 320 pixels; first 24 keyboard stops and focus outline; closed navigation contained in the header at tablet widths; mobile menu/Escape; dark mode; reduced motion; all 640 rows readable without JavaScript. |
| Browser errors and requests | Zero observed runtime errors, zero failed HTTP assets, and zero external requests on the exercised pages. The font is self-hosted. |
| Package coverage | Every non-null catalog path and required CLI/power/license file is included. 2,707 files; approximately 9.1 MB compressed in this dry-run. See [package evidence](2026-11-28-web-package-summary.json). |
| Local fixture | The before-version reproduces a failing assertion; the repair passes two focused cases. See [fixture evidence](2026-11-28-first-task.json). This runs known local code, not an AI benchmark. |
| Copy lint | Homepage: zero failures, zero warnings, 441 words. |
| Performance | Desktop and mobile, median of three local loads: zero failures/warnings, no layout shift, no broken requests, approximately 69 KiB compressed transfer. See [performance evidence](2026-11-28-web-performance.json). Local CPU measurements are not production field metrics. |
| Visual artifacts | [Desktop homepage](../assets/home.png), [desktop library](../assets/library.png), [mobile library](../assets/library-mobile.png), [dark/reduced-motion homepage](../assets/home-mobile.png), and the regenerated 1200 × 630 social preview. Additional full-page captures at 1024, 820, and 768 pixels were inspected locally; final viewport screenshots are saved as `docs/assets/home-1024.png`, `home-820.png`, and `home-768.png`. |

Final site build: 1,221 generated HTML pages. Product-page link checks cover all resource detail pages. The [repository gate transcript](2026-11-28-web-repository-gate.txt) records the final pass.

Tablet screenshots exposed a legacy navigation rule that expanded over the hero at 768–820 pixels. A containment regression assertion reproduced the failure; the breakpoint reset fixed it. An initial browser extension of the tests also caught a missing favicon on the new social-preview source page. The icon reference was added and the 65-check run then passed. Clipboard and export payloads are intercepted in the isolated test; no operating-system clipboard or user download was changed or verified.

## Open design findings

The mandatory design skill's checker is not green. Its exact [output](2026-11-28-web-design.txt) remains available. No findings were hidden or waived. The [design-taste-frontend skill](/Users/akshatnaruka/.codex/skills/design-taste-frontend/SKILL.md) requires “three rounds at most”; the final checker says “Stop fixing: put these open FAILs and the waivers in your report, then finish.” All three rounds have run, so the open findings are reported here instead of being presented as a pass:

- `no-visual` on the task section: native workflow chips and linked cards are not recognized as a picture/effect/mock.
- `no-visual` on the native-format section: the file-format typography and real preview command are not recognized as a visual.
- `text-only` on setup questions: the FAQ is written as readable text without a separate picture.
- `copy-headings`: the dictionary rejects literal task/setup headings and some FAQ labels.
- `motion-layer`: the checker expects the skill kit's named motion stylesheet. The app uses independently authored hover/focus and entrance CSS. The kit has no available license file, so its runtime was not redistributed.
- `moment-none`: the checker expects a dealt kit moment. The implemented native-format type/hover treatment is independent of that runtime.
- `neighbour` at mobile width: the following source section enters the viewport after the task section. Mobile sections follow content height rather than forcing artificial screen-sized padding.

These are unresolved checker findings and design decisions, not a passing design certification. The general consistency check also reports non-blocking navigation/copy/spacing warnings. The functional focus and viewport assertions above are separate evidence and do not turn these findings into passes.

Design choices: software resource library; split hero with actual clickable resources; warm paper, ink, and rust maintain the existing identity; self-hosted Outfit and monospace file names; flat native UI surfaces; one independent type treatment; restrained entrance/pointer feedback; no decorative shader, stock photography, or unlicensed kit assets. The interface remains readable with reduced motion and without browser JavaScript.

## Release findings and proof limits

The existing source records for `community-design`, `designspells`, and `shadcn` name different projects from their local license files. Their recorded revisions also need verification. Do not treat the automated license gate as resolution of this provenance discrepancy. No new upstream skill content was imported in this delivery. Review these imports before a new public release or promotional launch.

The existing gate warning for the suggested Apache NOTICE file under `agentii-ai-agentii-investment-intelligence` remains. Two `test-driven-development` names also remain, with distinct IDs. The static scanner records four advisories and zero critical findings across 2,510 skill files. Those are scoped scan results, not runtime guarantees.

This delivery intentionally changes MCP content to add the requested tools, while preserving its pre-existing executable mode. Existing `.claude/skills/` content was preserved. No commits, remote repository settings, release, npm publish, production deployment, outreach, or promotional messages were performed.

A managed install/update/remove/restore engine, local companion, cross-client runtime integration, three real agent task outcomes, five-user unaided setup trials, and retention measurements remain roadmap work. Node 18/20 execution, hosted CI, third-party MCP clients, and production browser behavior were not tested here. Automated checks cannot establish adoption or make a repository famous. The launch kit gives a concrete exposure/feedback loop once the corresponding release and provenance review are ready.
