# SE314 Presentation Speaking Script — Imdad (امداد)

**Deck:** `SE314_Imdad_Presentation.pptx` (11 slides, ~7 minutes speaking + optional live demo)  
**Team Split (Equal 3-Way Ownership):**
- **Annan Khan (506644):** Slides 1–5 (~3 min 10 sec) — Opening, Evolution, IDRL Grammar, ANTLR4 Compiler, Sealed AST, Evaluator & Safety Gate
- **Abdullah Rana (508388):** Slides 6–8 (~2 min 10 sec) — Formal ADTs (`checkRep()`), Recursive Routing & Single-Writer Concurrency
- **Huzaifa Sohail (508652):** Slides 9–11 (~2 min 05 sec) — Python Urdu Bridge, Bug Sprint (`B01`/`B02`), Closed-Loop Failover, Replay & Wrap-up

*(Every slide's exact script below is also embedded in PowerPoint **Speaker Notes**.)*

---

## Annan Khan (506644) — Slides 1 to 5

### Slide 1 — Cover (~25 sec)
> Assalam-o-Alaikum Dr. Sidra and everyone. We are Annan Khan, Abdullah Rana, and Huzaifa Sohail, presenting **Imdad** — our SE314 Software Construction semester project in the Smart Health and Telemedicine domain.  
> Imdad is a closed-loop, IDRL-driven emergency dispatch simulation for Rawalpindi and Islamabad. All rosters, zones, and travel times are strictly educational fixtures — no real emergency lines or autonomous dispatch.  
> Our repo is live on GitHub, and both the original prototype and the SE314 simulator are deployed on Vercel and Hugging Face.

### Slide 2 — Project Evolution, Architecture & 3-Way Split (~40 sec)
> For context: our initial proposal was **ClassroomTwin** — an AI classroom simulator. After evaluating it alongside our exploratory notes, we pivoted to extending our existing hackathon prototype, **Imdad**, because it directly continued Assignment 2's IDRL rule language and gave us concrete, deterministic invariants instead of relying on LLM outputs.  
> Crucially, we kept our Baseline v1 app completely intact on port `8000`, and built the new SE314 v2 engine separately in Java 21 on port `8314`.  
> Data flows in a 5-step closed loop: Urdu bridge to ANTLR4 IDRL, through our `ExecutionGate`, into the single-writer coordinator, and out to our 3-column UI and replay journal.  
> We split the work equally into three tracks: I own the IDRL language, compiler, evaluator, and safety gate; Abdullah owns the formal ADTs, recursive routing, and concurrency; and Huzaifa owns the Python bridge, bug sprint, API, UI, and deterministic replay.

### Slide 3 — IDRL Grammar & ANTLR4 Compiler Pipeline (~45 sec)
> Starting with my part — the language and compiler.  
> **IDRL** is a small external domain-specific language stored in plain text `.idrl` files, not hardcoded `if/else` statements. A rule like `crash_with_injury` has a name, a priority from `0` to `1000`, a `WHEN` condition, and `1` to `16` `THEN` effects.  
> **ANTLR 4.13.2** is not built into Java — we integrate it via Maven (`antlr4-maven-plugin` at build time and `antlr4-runtime` at runtime) to generate our lexer, parser, and visitor from `Idrl.g4`.  
> Notice how precedence is built straight into the grammar: `orExpr` wraps `andExpr`, which wraps `notExpr`, so **NOT** binds tightest, then **AND**, then **OR**.  
> Before recursive parsing even runs, `IdrlCompiler` enforces hard defensive bounds: `64 KiB` max, `8,192` tokens, parenthesis depth at most `32`, and `1` to `128` rules. We also remove ANTLR's default error listeners and replace them with our `BoundedErrorListener`. If there is even one syntax or semantic error, we discard the entire candidate policy — an **all-or-nothing** guarantee so the active policy is never corrupted.

### Slide 4 — Sealed AST, Stateless Evaluator & Safety Gate (~45 sec)
> Instead of executing the noisy ANTLR parse tree directly, our custom `AstBuilder` visitor converts it into a clean, immutable Java 21 AST using **sealed interfaces and records**. `Expr` has 9 sealed variants and `Effect` has 4 — so the Java compiler forces exhaustive pattern matching, and every collection is defensively copied with `List.copyOf`.  
> At compile time, rules are pre-sorted by descending priority, with ties broken by file order — so the **AST itself stores the exact execution order**.  
> `IdrlEvaluator` is pure and stateless, meaning four worker threads can run it concurrently with zero locks. Unlike `if/elif`, every matching rule fires: capabilities are deduplicated in priority order, `ACTION` and `URGENCY` are independent first-writer-wins, and all notes are collected. One subtle edge case: if `affected` is `null` (unknown count), all six relational comparisons return `false` — even `!=` — so unknown never triggers a threshold rule.  
> Finally, our independent **`ExecutionGate`** acts as the seatbelt after evaluation. Even if a user edits the policy, the gate blocks `FIRE` without evidenced reported fire, rejects conflicting non-dispatch actions with `POLICY_CONFLICT`, and blocks any unit hold until a human confirms the pin.

### Slide 5 — Live Policy Hot-Reload & Golden Trace Verification (~35 sec)
> Two quick highlights on policy evolution and testing.  
> First, we kept Assignment 2's IDRL 1.0 as a regression fixture and upgraded runtime to IDRL 1.1. In 1.0, Rule 65 checked `TAG "fire" AND HAZARD fire IS "denied"`, which could never fire because normalization deletes the fire tag. IDRL 1.1 checks the explicit `FLAG "fire_tag_suppressed"`, preserving a clear audit note.  
> Second, policy hot-reload uses optimistic concurrency via SHA-256 `expectedHash` — two tabs cannot silently overwrite each other.  
> On the right you can see the Policy Editor showing live AST ordering and validation diagnostics. All 10 golden traces pass, and `pk.edu.imdad.idrl` has `94.0%` JaCoCo line coverage.  
> *→ Handoff:* **"I'll now hand over to Abdullah for the ADTs, recursive routing, and concurrency engine."**

---

## Abdullah Rana (508388) — Slides 6 to 8

### Slide 6 — Formal ADTs, Representation Invariants & Exposure (~45 sec)
> Thanks, Annan. Moving to my track: formal data abstraction, recursive routing, and thread-safe concurrency.  
> At the core of the simulator are four Abstract Data Types — **`ZoneGraph`**, **`DispatchState`**, **`PolicyCatalog`**, and **`EventJournal`**. Each has a documented Abstraction Function and Representation Invariant, shown in the table on the left.  
> For example, `DispatchState` guarantees that every binding points to an open case and serviceable unit, with at most one binding per unit and per `(case, capability)` pair — and every hold has a confirmed pin and future deadline.  
> Every public ADT method calls `assert checkRep()` on entry and again inside a `finally` block on exit. Our `AdtInvariantsAndRepExposureTest` mutates caller inputs, mutates returned collections, and even corrupts private fields via reflection to prove zero representation exposure and confirm `checkRep()` catches invariant violations when `-ea` is enabled.  
> All public APIs also have strict declarative Javadoc checked with `doclint=all` — zero errors.

### Slide 7 — Recursive Connected-Component Routing (~40 sec)
> Because our SE314 sandbox runs completely offline without OSRM, we implemented **`RecursiveRouter.visit`** to search a synthetic 6-zone graph: `RWP`, `SAD`, `SAT`, `CHK`, `ISB`, and an intentionally disconnected zone `ISO`.  
> The base case immediately returns if a zone is already in `seen`. Each recursive step adds the current zone to `seen`, strictly reducing the number of unvisited vertices. Since the graph is finite, termination is mathematically guaranteed with recursion depth at most `V + 1` and total traversal cost `O(V + E + U)`.  
> Unlike a naive greedy neighbor lookup, it explores the entire connected component and sorts eligible free units by `(etaSeconds, unitId)`. That means a farther unit with a shorter ETA can beat a local unit, while `ISO` cleanly returns zero candidates because it has no valid route or ETA.

### Slide 8 — Single-Writer Concurrency & Contention Proof (~45 sec)
> For concurrency, we used the **single-writer message-passing model** shown in our Agent UML diagram.  
> All incoming requests enter a bounded `ArrayBlockingQueue` of capacity `512` — if saturated, we reject cleanly with `503`. One coordinator thread owns all mutations. On each cycle, it takes an immutable snapshot and fans out per-case triage and routing across a 4-worker `ThreadPoolExecutor` with a 5-second barrier timeout.  
> Then the coordinator reduces allocations serially in deterministic priority order, validates `checkRep()`, logs to `EventJournal`, and atomically swaps one immutable `WorldView` via `AtomicReference.set()`. Linearization happens at that single atomic reference swap — readers never see half-updated state, and there are zero locks held across workers.  
> In our stress sweep — 1, 2, 4, and 8 workers, 20 repetitions each — we recorded zero invariant failures and confirmed real multi-worker overlap with a `CyclicBarrier`. In the 100-case contention test below, 10 ambulances hold `C001` through `C010`, 90 wait, and closing `C001` promotes `C011` immediately with zero duplicate claims.  
> *→ Handoff:* **"I'll now pass it to Huzaifa for the Python bridge, bug sprint, closed-loop lifecycle, and live demo."**

---

## Huzaifa Sohail (508652) — Slides 9 to 11

### Slide 9 — Python Urdu Bridge & Bug Fix Sprint (B01 / B02) (~45 sec)
> Thanks, Abdullah. My track connects the original Python intake app to the Java engine, documents our bug-fix sprint, and delivers the API, UI, and deterministic replay.  
> On the left, our Python bridge (`semester/bridge/produce.py`) reads Urdu caller turns and calls `_normalize_facts`, extracted from `backend/assess.py`. It enforces verbatim quote checks so no hallucinated fact passes through, saves `fire_tag_suppressed` before deleting denied fire tags, and sends strict JSON events to `/sim/v1/events` with `X-Imdad-Simulation: 1`.  
> During our test-first bug sprint, we caught two real baseline bugs in `backend/assess.py` — **B01** and **B02**. In Python, `bool` is a subclass of `int`, so `isinstance(True, int)` returns true! That allowed `affected=True` (B01) and `evidence[].seq=True` (B02, matching turn 1!) to slip past validation and falsely trigger `reported_collision`. We locked both down with exact `type(x) is int`, captured failing-first and passing pytest logs, and verified zero regression across all inherited checks. Both share the same Python bool-as-int root-cause pattern, supplemented by our IDRL 1.0/1.1 fire-suppression compatibility finding.

### Slide 10 — Closed-Loop Failover, Deadlines & Replay (~45 sec)
> On the closed-loop side, four cooperating agent responsibilities keep the simulation reactive without external LLMs.  
> In the screenshot on the right, you see a compound crash with fire and entrapment. When we confirm the `RWP` pin, the engine holds `RWP-A1`, `SAT-F1`, and `CHK-R1`. The moment we take `RWP-A1` offline, `MonitorAgent` logs `UNIT_LOST:RWP-A1` and automatically holds backup ambulance `SAD-A2` — requiring fresh human approval before dispatch.  
> On our logical integer clock, unapproved holds expire at `120 s` (pausing the case until `RETRY`), and continuous shortages emit one alert at `60 s`. Stale approvals are rejected with HTTP `409` without mutating state.  
> Finally, every committed command is recorded in `EventJournal` and exported as JSONL. `ReplayRunner` re-executes the entire 8-cycle demo headlessly and verifies an exact SHA-256 digest match.

### Slide 11 — Verification Summary, Live Links & Demo Flow (~35 sec)
> To wrap up with our verification numbers: running `.\scripts\verify.ps1 -Offline` passes `37` of `37` Java tests with assertions enabled, `82.95%` overall line coverage (`94.0%` in `idrl`), all `7` bridge and bug-sprint tests plus every inherited Python and Node check, and zero data races across all stress runs.  
> For the live demo, we'll walk through six quick steps: Urdu intake showing `NEEDS_PIN`, pin confirmation and `RWP-A1` failover, live Rule 100 threshold edit, invalid syntax rejection, the compound 3-unit hold, and the 100-case contention replay.  
> Both the original Imdad app and the SE314 simulation console are deployed together on Vercel and Hugging Face, and the full source and evidence are on GitHub.  
> Thank you — we are ready for your questions and the live demo.

---

## Quick Viva Q&A Cheat Sheet (Per Member)

### Annan Khan (IDRL & Safety Gate)
- **Why can't a `NOTE` suppress a `DISPATCH`?** Because `IdrlEvaluator` runs all matching rules and collects notes independently of capabilities; only `ExecutionGate` blocks unsafe allocations.
- **Why can't invalid syntax partially activate?** `IdrlCompiler` collects errors with `BoundedErrorListener` and returns `Compilation.Failure` if `diagnostics` is non-empty — the recovered parse tree is discarded.
- **What happens if `affected` is `null`?** All 6 relational operators (`==`, `!=`, `>=`, `<=`, `>`, `<`) return `false` (`evalCount`), so `NOT (AFFECTED >= 3)` becomes `true`.
- **Does the AST store execution order?** Yes — `PolicyNode` stores rules pre-sorted by descending priority then `sourceIndex`; `Or`/`And` preserve left-to-right order.

### Abdullah Rana (ADTs, Routing & Concurrency)
- **How does `RecursiveRouter` terminate?** Base case returns immediately if `zone in seen`; each step strictly reduces `|V \ seen|`; finite graph bounds depth `≤ V + 1`.
- **Where do state updates become visible to readers?** At `AtomicReference<WorldView>.set()` after serial reduction and `checkRep()` succeed.
- **Why do stale approvals return `409`?** Every material case change increments `generation`; approving with an outdated `expectedGeneration` or expired hold fails without mutating state.
- **How is zero rep exposure proved?** `AdtInvariantsAndRepExposureTest` mutates constructor inputs, accessor outputs, and private fields via reflection (`assert checkRep()` fails under `-ea`).

### Huzaifa Sohail (Bridge, Bugs, API & Replay)
- **Why did the `fire` tag disappear on denial?** Normalization removes `"fire"` when `hazards.fire == "denied"` so fire trucks aren't sent; `fire_tag_suppressed` preserves the audit trail for IDRL 1.1 Rule 65.
- **Root cause of `B01` and `B02`?** Python's `bool` subclasses `int`, so `isinstance(True, int)` is `True` and `True == 1` matched turn 1. Fixed with `type(x) is int`.
- **How does `ReplayRunner` prove determinism?** It replays only external committed inputs over the logical clock and compares canonical JSON SHA-256 digests after every cycle (excluding wall-clock time and thread names).
