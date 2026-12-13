# Imdad (امداد) Simulation UI — "Field Instrument" (`semester/ui`)

Offline, symbolic, rule-based emergency dispatch **support simulation** console for SE314.

> **Simulation Notice:** Imdad is an educational simulation. It uses fictional rosters, synthetic ETAs on a 6-zone Rawalpindi/Islamabad graph, and an offline symbolic IDRL engine. It is not Rescue 1122 approved and never connects to live dispatch.

## Design System: Field Instrument

- **Elevated Plates (2 max per screen):**
  1. `SituationStage`: dark Pine (`#071A14`–`#0B2A21`) plate hosting the cartographic/transit zone network, capability arc gauges, unit markers, confirmed pin ripple, and real-graph hop rings.
  2. `DecisionSlip`: white (`#FFFFFF`) sheet overlapping the Stage bottom by `48px`, presenting the IDRL suggestion (`pending operator review`) and inline 5-step `PipelineTrack`.
- **Flat Structural Rails:** `--page` (`#F5F7F4`) and `--rail` (`#EEF2EE`) with `2%` paper grain and `1px` hairlines (`#D7DFD8`) replacing generic stacked cards.
- **Role-Mixed Radii:** `2px` rectangular urgency tags (sole chip style), `4px` buttons/inputs/Brass simulation stamp, `14px` elevated plates, `full` status lamps.
- **Typography & Self-Hosted OFL Fonts (`public/fonts/`):**
  - Display & Case Titles: **Mona Sans** (SIL OFL 1.1, variable `wght 200..900`, `wdth 75..125`).
  - Readouts, Unit Codes & Eyebrows: **Martian Mono** (SIL OFL 1.1, variable).
  - Policy Source & Journal: **JetBrains Mono** (SIL OFL 1.1).
  - Urdu / RTL: **Noto Nastaliq Urdu** (SIL OFL 1.1).

## Pipeline Step Derivation (`src/lib/pipeline.ts`)

1. `Facts read`: `done` when `revision >= 1`.
2. `Pin confirmed`: `done` when `pin.confirmed === true`; `blocked` (`UNCONFIRMED_PIN`) when `phase === 'needs_pin'` or `suggest_dispatch` requests resources without a confirmed pin — hosts inline zone selector + `Confirm simulated pin`.
3. `Routing computed`: `done` when `Object.keys(candidates).length > 0`; `blocked` on `manual_review` (`POLICY_CONFLICT`) or confirmed-pin shortage; `pending` for non-dispatch actions.
4. `Suggestion ready`: `done` when active bindings exist or non-dispatch decision requires no hold; `blocked` on `paused` (`HOLD_EXPIRED`), `manual_review`, or unmet `missingCapabilities` (`SHORTAGE`).
5. `Operator review`: `done` when `closed` or all bindings are `assigned`; `active` when any binding is `held` (inline hold countdown + `Approve suggested unit`) or `review` / `manual_review`.

## Development & Build

```powershell
cd semester/ui
npm install
npm run typecheck
npm run lint
npm run test
npm run build     # emits into ../src/main/resources/public/
```

When adding a route: register lazy component + metadata in `src/app/routes.tsx` and allowlist the path in `SPA_ROUTES` inside `semester/src/main/java/pk/edu/imdad/api/SimulationServer.java`.
