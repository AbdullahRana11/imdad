# Imdad (امداد) Simulation UI — "Margalla Morning" (`semester/ui`)

Offline, rule-based emergency dispatch **support simulation** console for SE314.

> **Simulation Notice:** Imdad SE314 Educational Simulation. Fictional units, synthetic response times, offline rule engine. Not approved by or connected to Rescue 1122 or any live dispatch.

## Architecture & Feature Layout

- `src/app/` — 56px solid green Top Bar (`CommandBar`), 64px sticky Clock & Scenario Strip (`ClockStrip`), Plain/Engineer switch, `ResetModal`, `ShortcutsModal`, `Shell`, and lazy route definitions (`routes.tsx`).
- `src/features/map/` — Lazy-loaded MapLibre GL JS + PMTiles offline vector map (`RealMap`, `mapStyle.ts`, `zone-centers.ts`) for Rawalpindi & Islamabad with straight-line distance overlays (`lib/geo.ts`), unit drawers, accessible list fallback, and honest synthetic `ISO` tray.
- `src/features/operations/` — Two-column viewport (`58%` map left, `42%` `CaseStory` right), 4-step progress bar, sole elevated `Your next step` panel, `Why this suggestion?`, hairline `What we know`, collapsible `Technical details`, `UnitsDrawer`, and bottom `Activity log`.
- `src/features/policy/` — Dark CodeMirror 6 Rulebook editor (`IBM Plex Mono`), humanized `"Rules in order"` list, plain + technical diagnostics, and `What changed` summary (`lib/policyDiff.ts`).
- `src/features/audit/`, `src/features/help/`, `src/features/settings/`, `src/features/tour/`, `src/features/legal/`, `src/features/styleguide/`, `src/features/notfound/`.
- `src/lib/plain.ts` — Plain-language mapping (`caseHeadline`, `deriveProgress`, `deriveNextAction`, `buildWhy`, `plainUrgency`, `plainPhase`, `plainUnitStatus`, `plainTrace`, `GLOSSARY`).
- `src/lib/i18n/` — English (LTR) & Urdu (RTL) strings (`TODO_URDU_REVIEW.md` marks every Urdu string for human sign-off).

## Design Tokens & Self-Hosted OFL Fonts

- **Tokens (`src/styles/tokens.css`):** `--page` `#FBFCFA`, `--rail` `#F1F5F0`, `--paper` `#FFFFFF`, Margalla green `#07231A`–`#1B8562`, availability/action green `#17A468` / `#117A4D`, Marigold `#F2A900`, urgency vermilion `#D9412B`, soon amber `#D98A0B`, with full Light and Night themes.
- **Role-Mixed Radii:** `3px` urgency/distance labels and Simulation mark, `6px` inputs/buttons/zone cards, `14px` elevated Next Action plate & modals, `full` status lamps.
- **Typography (`public/fonts/`, SIL Open Font License 1.1):**
  - Headings & Clock Hero: **Bricolage Grotesque** (`OFL-Bricolage-Grotesque.txt`)
  - UI & Body (`16px` base): **Figtree** (`OFL-Figtree.txt`)
  - Codes, Hashes & Rulebook Source: **IBM Plex Mono** (`OFL-IBM-Plex-Mono.txt`)
  - Urdu RTL: **Noto Nastaliq Urdu** (`OFL-Noto-Nastaliq-Urdu.txt`)

## Rebuilding the Offline Rawalpindi & Islamabad PMTiles Map

Generated using [`go-pmtiles`](https://github.com/protomaps/go-pmtiles) from Protomaps OpenStreetMap basemap data (© OpenStreetMap contributors):

```powershell
.\semester\.tools\pmtiles\pmtiles.exe extract `
  https://build.protomaps.com/20261213.pmtiles `
  semester\ui\public\tiles\rawalpindi-islamabad.pmtiles `
  --bbox=72.85,33.45,73.30,33.80 `
  --maxzoom=14
```

Static map label glyph ranges (`Noto Sans Regular` and `Noto Sans Medium`) sit under `public/map/fonts/` and are served offline with byte-range (`HTTP 206`) support in `SimulationServer.java`.

## Development & Verification

```powershell
cd semester/ui
npm install
npm run typecheck
npm run lint
npm run test      # Vitest: 4 files, 16 tests (contrast 2, pipeline 5, logic 6, console flows 3)
npm run build     # emits into ../src/main/resources/public/
```

### Measured Bundle Sizes & Live Verification
- **Initial Operations Load (gzipped):** `152.41 kB` (`sim.js` `112.40 kB` + `OperationsPage` `8.21 kB` + `plain` `4.27 kB` + `motion` `27.53 kB`, `< 180 kB`).
- **Lazy Chunks (gzipped):** `map` (`maplibre-gl@4.7.1` + `pmtiles@4.5.0`) `225.57 kB` (`< 250 kB`), `codemirror` `114.79 kB`, `GuidedTour` `1.35 kB`.
- **Browser Self-Review (`http://127.0.0.1:8314/`):** Verified across `1440x900`, `1920x1080`, and `390x844` via headless Chromium browser subagent covering Operations (empty, Compound Plain/Engineer, confirmed location, approved unit, Units drawer, Guided Tour, Reset modal), Rulebook editor (`Unchanged`, `Edited`, `Has problems`, `Undo changes`), `/audit`, `/help`, `/settings` (Night theme + Urdu RTL with LTR map), `/styleguide`, `/privacy`, `/terms`, and `/nonexistent-route` (404) with `0` console/page errors, live offline PMTiles tile & glyph rendering, and `0` mobile horizontal overflow.
- **Note on Standalone Playwright CLI:** Smoke flows are executed via React Testing Library (`src/tests/components/console.test.tsx`) plus live Chromium browser-subagent inspection; `src/tests/e2e/smoke.spec.ts` is included for teams installing Playwright separately.

## Adding a Page

1. Create a lazy component under `src/features/<name>/`.
2. Register the route, `<title>`, and meta description in `src/app/routes.tsx`.
3. Add the route path to `SPA_ROUTES` in `semester/src/main/java/pk/edu/imdad/api/SimulationServer.java`.
