# Imdad Simulation UI (`semester/ui`)

Offline, symbolic, rule-based emergency dispatch **support simulation** frontend for SE314 ("Calm Command").

> **Simulation Notice:** Imdad is an educational simulation. It uses fictional unit rosters, a synthetic 6-zone Rawalpindi/Islamabad graph, and offline symbolic IDRL rules. It is not approved by Rescue 1122 and never connects to live dispatch systems.

## Audit & Contract Inventory

### Preserved HTTP Endpoints (`http://127.0.0.1:8314`)
- `GET /sim/v1/health` -> simulation status, `runId`, `now`, `seq`, `policyHash`, `workerCount`
- `GET /sim/v1/state` -> `WorldView` polled single-in-flight every `500 ms` with sequence guard & exponential error backoff
- `GET /sim/v1/policy` -> `{ source, hash, rules[] }`
- `GET /sim/v1/journal` -> `application/x-ndjson` download (`imdad-sim-journal.jsonl`)
- `POST /sim/v1/scenario` (`X-Imdad-Simulation: 1`) -> load `"compound"`, `"threshold"`, or `"contention"`
- `POST /sim/v1/events` -> `"tick"`, `"pin"`, `"approve"`, `"retry"`, `"close"`, `"availability"`
- `POST /sim/v1/policy/validate` -> `{ valid, diagnostics[], candidateHash, rules[] }`
- `POST /sim/v1/policy/activate` -> `{ runId, eventId, source, expectedHash }` (handles `STALE_POLICY_HASH`)
- `POST /sim/v1/reset` -> `{ currentRunId, newRunId, fixture }`

## Development & Build

```powershell
cd semester/ui
npm install
npm run typecheck
npm run test
npm run build     # emits into ../src/main/resources/public/
```

When developing locally alongside the Java server (`127.0.0.1:8314`):

```powershell
npm run dev       # Vite dev server on :5173 proxying /sim -> 127.0.0.1:8314
```

## Architecture

- `src/styles/tokens.css` — Light and Night Shift tokens, Cabinet Grotesk / Atkinson Hyperlegible Next / JetBrains Mono / Noto Nastaliq Urdu font stacks, scale, radii, layered shadows.
- `src/lib/` — Zod schemas, typed `/sim/v1/*` client, single-in-flight polling store, Diff-Lite comparator, i18n (English + Urdu RTL), Web Audio tone helper.
- `src/components/` — Duotone 24px `1.75px` SVG icon set, shield-droplet logo, accessible primitives (`Select`, `Modal`, `Toast`, `UrgencyChip`, `StatusChip`, `CommandPalette`).
- `src/features/` — Lazy-loaded route features: `operations`, `policy` (CodeMirror 6), `audit`, `settings`, `help`, `legal`, `styleguide`, `notfound`.

## Adding a Route

1. Add a lazy page component under `src/features/<name>/<Name>Page.tsx`.
2. Register the route metadata (`path`, `title`, `description`) in `src/app/routes.tsx`.
3. Add the route path to `SPA_ROUTES` in `semester/src/main/java/pk/edu/imdad/api/SimulationServer.java` so direct browser refreshes return HTTP `200` with `/public/index.html`.
