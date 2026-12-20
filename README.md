# Imdad (امداد)

**From an AI-assisted emergency intake prototype (v1) to a closed-loop, multi-agent, rule-based emergency dispatch simulation (v2).**

Imdad models bilingual Urdu/English emergency incident coordination across Rawalpindi and Islamabad while keeping a **human dispatcher firmly in the loop** at every decision point. The current repository preserves the full **Baseline v1** prototype (`backend/`, `web/`) untouched alongside the upgraded **SE314 v2 Agentic Simulation** (`semester/`), powered by a Java 21 ANTLR4 **IDRL 1.1** symbolic rule engine, four collaborating agent roles, single-writer concurrency, recursive connected-component routing, an offline Python-to-Java facts bridge, and deterministic journal replay.

> [!IMPORTANT]
> **Educational Simulation Notice:** The SE314 v2 subsystem (`semester/`) uses fictional rosters (`RWP-A1`, `SAD-A2`, `ISB-A3`, `SAT-F1`, `CHK-R1`), synthetic zones (`RWP`, `SAD`, `SAT`, `CHK`, `ISB`, `ISO`), synthetic travel ETAs, and illustrative IDRL rules strictly for university coursework (**SE314**). It is **not approved by Rescue 1122**, makes **no claim of clinical validity**, and is **not connected to live emergency dispatch**. Units are never dispatched autonomously—every suggestion requires explicit human review and approval.

---

## What Changed: Baseline v1 vs. Upgraded Agentic v2

| Area | Baseline v1 *(Earlier Prototype — `backend/`, `web/`)* | Upgraded v2 *(SE314 Agentic System — `semester/`)* |
|---|---|---|
| **Core Purpose** | Multimodal Urdu/English call intake, AI triage, OSRM route lookup, and live role views (Caller / Dispatcher / Crew / Tracker). | Adds an isolated, deterministic, closed-loop multi-agent simulation desk with live policy editing, failover, and replayable audit trails. |
| **Runtime & Port** | Python 3.13 FastAPI + Uvicorn (`run.py`) on `http://127.0.0.1:8000/`. | Java 21 embedded `HttpServer` (`imdad-sim.jar`) on `http://127.0.0.1:8314/` (`/sim/v1/*`). |
| **Triage Reasoning** | One-shot Groq Whisper ASR + LLM extraction (`qwen/qwen3.8-27b` / `openai/gpt-oss-120b`) or mock fixtures. | Offline deterministic **ANTLR4 IDRL 1.1** symbolic rule engine (12 rules) + independent Java `ExecutionGate` + live policy hot-reload (all-or-nothing validation). |
| **Agency & Closed Loop** | Manual single-step dispatcher selection; no automatic failover, expiry, or shortage escalation loop. | **Four named agent roles** (`TriageAgent`, `AllocationAgent`, `MonitorAgent`, `EscalationAgent`) continuously re-evaluating cases on fact updates, pin confirmations, unit loss, clock ticks, and policy swaps. |
| **Routing & Graph** | External OSRM driving-time API + demo route cache. | Fully offline `RecursiveRouter` performing full connected-component DFS over a synthetic 6-zone graph (isolated `ISO` handled cleanly; remote faster units beat local units). |
| **Concurrency & State** | FastAPI request handlers + SQLite (`backend/db.py`) or in-memory mock (`mock/api.py`). | Single-writer `SimulationCoordinator` (`ArrayBlockingQueue<>(512)`), 4-worker parallel immutable snapshot pool (`5s` barrier), atomic `AtomicReference<WorldView>` swap, and `checkRep()`-guarded ADTs. Zero SQLite writes. |
| **Safety & Determinism** | Dependent on wall-clock time and live API responses. | Logical integer clock (`120 s` hold expiry -> `PAUSED`/`RETRY`, `60 s` shortage alert), optimistic `409` stale-generation/hash rejection, idempotent receipts, and byte-exact JSONL journal replay. |
| **Bug Fixes & Non-Regression** | Inherited `backend/assess.py` accepted Python `bool` (`True`/`False`) as `int` for `affected` and evidence `seq`. | Fixed **B01** (`affected`) and **B02** (`evidence[].seq`) via `type(x) is int`, extracted shared `_normalize_facts`, kept **50/51** `web/` files byte-identical, and added only one footer link in `web/js/views/shell.js`. |

---

## How We Made Imdad Agentic (Closed-Loop Architecture)

Instead of a single prompt returning a static suggestion, v2 turns Imdad into a **continuous sense -> reason -> gate -> allocate -> monitor -> escalate loop** controlled by a single-writer coordinator:

1. **Offline Facts Bridge (Sense):** [`semester/bridge/produce.py`](semester/bridge/produce.py) reads synthetic Urdu/English caller turns, reuses the normalized prefix extracted from [`backend/assess.py`](backend/assess.py) (`_normalize_facts`) and [`location_support.py`](location_support.py), records suppressed denied-fire flags (`fire_tag_suppressed`), and submits strict Draft 2020-12 `EventEnvelope` payloads over loopback HTTP (`X-Imdad-Simulation: 1`).
2. **`TriageAgent` (Reason):** Evaluates each open case in parallel across a bounded 4-worker pool (`imdad-eval-worker-*`) against an immutable snapshot of the active **IDRL 1.1** policy (`default.idrl`, compiled via ANTLR 4.13.2 from [`Idrl.g4`](semester/src/main/antlr4/Idrl.g4)). Every rule runs in descending priority order (`100` -> `10`), merging capabilities and audit notes deterministically.
3. **Independent `ExecutionGate` (Safety Guard):** Enforces non-negotiable rules outside policy text—a `NOTE` can never suppress a `DISPATCH`, missing confirmed pins block holds (`NEEDS_PIN` / `UNCONFIRMED_PIN`), stale facts block allocation (`STALE_FACTS`), and denied fire or conflicting review+dispatch rules cannot claim units (`POLICY_CONFLICT`).
4. **`AllocationAgent` & `RecursiveRouter` (Plan & Reserve):** Searches the entire connected component of `ZoneGraph` recursively (`O(V+E+U)`), excludes disconnected zones (e.g., `ISO`), ranks eligible free units by ascending synthetic ETA (lexical `unitId` tie-break), and acquires exclusive `HELD` bindings serially in deterministic priority order on the coordinator thread.
5. **`MonitorAgent` (Self-Heal & Deadlines):** Watches unit availability and the logical clock. If a held unit goes offline (`UNIT_LOST`), it immediately releases the unit and triggers re-evaluation so a backup unit (e.g., `SAD-A2` replacing `RWP-A1`) is held automatically. Unapproved holds expire at `120 s`, transitioning the case to `PAUSED` until manual `RETRY` or new facts arrive.
6. **`EscalationAgent` (Escalate & Audit):** Emits a single `SHORTAGE_ALERT` when required capabilities stay unfilled for `>= 60 s`. Every decision, hold, block, release, and policy swap is recorded in `EventJournal` and published atomically via `AtomicReference<WorldView>`.
7. **Live Policy Hot-Reload:** The Policy Editor validates candidate IDRL whole (rejecting syntax, bounds, or dead-branch semantic errors without touching the running world) and atomically swaps active policies on matching `expectedHash`, re-evaluating all open cases immediately without restarting the server.

### Agent & Concurrency Architecture

![Imdad SE314 Single-Writer Coordinator and Four Agent Roles](semester/docs/uml/02-agent.svg)

### End-to-End Closed-Loop Sequence (Failover & Stale Approval Guard)

![Imdad SE314 Closed-Loop Sequence Diagram](semester/docs/uml/04-sequence.svg)

*(Additional UML diagrams: [Domain Model](semester/docs/uml/01-domain.svg) • [IDRL Language & AST](semester/docs/uml/03-language.svg) • [Case & Unit State Machine](semester/docs/uml/05-state.svg))*

---

## Screenshots (v2 Agentic Simulation Console)

### 1. Offline Urdu Facts Bridge & Safety-Gated Triage (`NEEDS_PIN`)
Normalized Urdu landmark (`مری روڈ`), `crash` tag, and `hazards.injury=reported` match `crash_with_injury` and request an `ambulance`, while `ExecutionGate` blocks any premature hold (`blocked: UNCONFIRMED_PIN`) until a human confirms the pin.

![Urdu Bridge Triage and Unconfirmed Pin Gate](semester/evidence/demo/se314-01-urdu-bridge-triage.png)

### 2. Compound Incident, Confirmed Pin & Automatic `MonitorAgent` Failover
After confirming `RWP [73.0600, 33.6100]` on a compound crash (fire + entrapment), taking `RWP-A1` offline logs `UNIT_LOST:RWP-A1` and automatically holds backup ambulance `SAD-A2` alongside `SAT-F1` (fire) and `CHK-R1` (rescue).

![Compound Holds and Automatic Failover to SAD-A2](semester/evidence/demo/se314-02-compound-holds-failover.png)

### 3. Live IDRL 1.1 Policy Editor & 12-Rule AST Precedence Outline
Full whole-policy validation (`hash: 7e5d0e548565`), syntax/semantic diagnostics, and ordered precedence table (`100` `mass_casualty_triage` down to `10` `insufficient_detail`) with hash-locked hot activation.

![IDRL Policy Editor and Ordered Rule Precedence](semester/evidence/demo/se314-03-policy-editor-ast.png)

### 4. High-Contention Stress Scenario (100 Cases vs. 10 Ambulances)
The `stress-100` contention fixture pits 100 concurrent cases (`C001`–`C100`) against 10 units (`A01`–`A10`): exactly 10 exclusive holds are granted with zero duplicate claims, while `C011`–`C100` cleanly queue with `blocked: NO_AVAILABLE_UNIT:ambulance`.

![100-Case Contention Scenario and Exclusive Holds](semester/evidence/demo/se314-04-contention-100-cases.png)

---

## Quick Start

### A. Run & Verify v2 Agentic Simulation (`http://127.0.0.1:8314/`)

From `semester/` on Windows PowerShell:

```powershell
# 1. Full offline verification (Maven -ea, Javadoc, JaCoCo, pytest, inherited checks, replay smoke)
.\scripts\verify.ps1 -Offline

# 2. Start the standalone Java 21 simulation server & 3-column dispatcher UI
.\scripts\start.ps1 -Port 8314
```

In a second terminal from the repository root, feed the offline Urdu scenario into the running simulator:

```powershell
.\.venv\Scripts\python.exe -m semester.bridge.produce --scenario urdu --base http://127.0.0.1:8314
```

Run the concurrency stress benchmark and deterministic journal replay from `semester/`:

```powershell
.\scripts\stress.ps1 -Workers 4 -Seed 314
.\scripts\replay.ps1 -Journal .\evidence\demo\run.jsonl
```

### B. Run & Verify Baseline v1 Prototype (`http://127.0.0.1:8000/`)

Using Python 3.11+ from the repository root:

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe run.py
```

Open `http://127.0.0.1:8000/` and choose **Run the 60-second demo** (passcode: `imdad`). For live SQLite + Groq AI mode, copy `.env.example` to `.env`, configure `IMDAD_PASSCODE` and `GROQ_API_KEY`, and run `.\.venv\Scripts\python.exe run.py --live --port 8001`.

**Public v1 Demo Deployment:**
- **Web Application (Vercel):** https://imdad-dispatch.vercel.app
- **Backend API & WebSocket (Hugging Face Space):** https://hank47-imdad.hf.space

Inherited checks from the repository root:

```powershell
.\.venv\Scripts\python.exe checks/smoke.py
.\.venv\Scripts\python.exe backend/verify.py
.\.venv\Scripts\python.exe checks/location.py
node --test web/tests/run_tests.mjs
```

---

## Measured Verification Snapshot

| Check / Metric | Observed Result | Source |
|---|---|---|
| **Java JUnit 5 (`-ea`)** | `37` run, `0` failures, `0` errors, `0` skipped (`36/36` without `-ea`) | [`submission.md`](semester/docs/submission.md) |
| **Javadoc (`doclint=all`)** | `0` errors | [`submission.md`](semester/docs/submission.md) |
| **JaCoCo 0.8.14 Coverage** | Instructions `79.17%` • Branches `62.70%` • Lines `82.25%` • Methods `92.44%` | [`submission.md`](semester/docs/submission.md) |
| **Python Bridge & Bug Sprint (`pytest`)** | `7 / 7` passed (`test_produce.py`: 5, `test_bug_sprint.py`: 2 for B01 & B02) | [`testing.md`](semester/docs/testing.md) |
| **Inherited Checks & Web Tests** | `checks/smoke.py`, `location.py` (100 places), `next_release.py`, `backend/verify.py` (8 stages), `web/tests/run_tests.mjs` (`9/9`) passed | [`submission.md`](semester/docs/submission.md) |
| **Stress Sweep (`seed=314`, 20 reps)** | `1w`: `4655 ms`, `2w`: `1891 ms`, `4w`: `1456 ms`, `8w`: `1377 ms` — `0` invariant failures | [`stress-summary.md`](semester/evidence/tests/stress-summary.md) |
| **Journal Replay (`run.jsonl`, 8 cycles)** | Matching state digest `sha256=055560ad6ffad42b0527bd9be352f7a772db69695d69423a950e52f681e9c08f` | [`submission.md`](semester/docs/submission.md) |

*(Excluded from offline runs: `backend/benchmark_live.py`, which requires external internet access and a live Groq API key.)*

---

## Documentation Index

### SE314 v2 Agentic Simulation (`semester/`)
- [Module Quick Start](semester/README.md) & [Upgrade Plan](semester/docs/upgrade-plan.md)
- [Architecture, ADT AF/RI Register & Threat Model](semester/docs/architecture.md) & [ADRs (`ADR-01`–`ADR-08`)](semester/docs/decisions.md)
- [IDRL 1.0 vs. 1.1 Language Reference](semester/docs/idrl.md) & [Wire Contracts (`/sim/v1/*`)](semester/docs/contracts.md)
- [Concurrency Proof & Stress Evidence](semester/docs/concurrency.md) & [Testing Matrix](semester/docs/testing.md)
- [Bug Reports: B01](semester/docs/bugs/B01.md) • [B02](semester/docs/bugs/B02.md) • [Fire-Suppression Compatibility](semester/docs/bugs/compatibility-fire-suppression.md)
- [Idea & Brainstorming Record](semester/evidence/reviews/idea-proposal.md) • [Peer Review Log](semester/evidence/reviews/peer-reviews.md)
- [6-Minute Demo Walkthrough & Viva Guide](semester/docs/demo.md) • [Rubric Evidence Index](semester/docs/rubric.md) • [Release Manifest](semester/docs/submission.md)

### Inherited v1 Prototype (`docs/`, `contracts/`)
- [System Architecture](docs/ARCHITECTURE.md) • [Architecture Decisions](docs/DECISIONS.md) • [Integration Contract (`v1`)](contracts/v1.md)
- [Walkthrough Guide](web/DEMO.md) • [Benchmarks](backend/BENCHMARK_RESULTS.md) • [Original SRS](docs/Imdad%20SRS.docx)

---

## External Libraries & Attributions

- **SE314 v2 Core:** Java 21 (`--release 21`), Apache Maven Wrapper `3.9.9`, ANTLR `4.13.2`, JUnit Jupiter `5.11.4`, Jackson Databind `2.18.3`, JaCoCo `0.8.14`, self-hosted SIL OFL fonts (`Barlow`, `Courier Prime`, `Noto Nastaliq Urdu`).
- **Inherited v1 Stack:** FastAPI, Uvicorn, SQLite, Groq (`whisper-large-v3`, `whisper-large-v3-turbo`, `qwen/qwen3.8-27b`, `openai/gpt-oss-120b`), Piper TTS (`ur_PK-fasih-medium`), OSRM, Leaflet, MapLibre GL JS, OpenStreetMap. See [frontend attributions](web/ATTRIBUTIONS.md).
