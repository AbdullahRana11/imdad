# Release Manifest & Verification Checklist

- **Project:** Imdad SE314 — IDRL Closed-Loop Emergency Dispatch Simulation (Educational Only)
- **Pinned Inherited Baseline:** `6cc848c913cef36017c2db85f04410fd93ba9022`
- **Integration Branch:** `semester/integration`
- **Toolchain Versions:**
  - Java Target: `--release 21` (compiled & verified on portable Eclipse Temurin JDK `21.0.13.1+2-LTS`)
  - Apache Maven Wrapper: `3.9.9`
  - ANTLR4: `4.13.2` | JUnit Jupiter: `5.11.4` | Surefire: `3.5.2` | Jackson Databind: `2.18.3` | Shade: `3.6.0` | Javadoc: `3.11.1` | JaCoCo: `0.8.14`
  - Python: `3.13.5` (`.venv` with `fastapi==0.168.0`, `uvicorn==0.56.0`, `httpx==0.29.0`, `pytest==9.2.0`)
  - Node.js: `v24.20.0`

## Scope of Inherited Modifications (Rule 5 Compliance)
1. `backend/assess.py` — extracted `_normalize_facts(raw, caller_turns)` (Part 4.1) and fixed boolean-as-int bugs B01 (`affected`) and B02 (`evidence[].seq`) (Part 5.3).
2. `web/js/views/shell.js` — added one minimal footer link (`IDRL Simulation` -> `http://127.0.0.1:8314/`).
Zero other inherited files, routes, DB tables, stylesheets, or check scripts were altered.

## Checklist Status
- [x] One-command verification (`.\scripts\verify.ps1`, `.\scripts\verify.ps1 -Offline`) and offline launch (`.\scripts\start.ps1 -Port 8314`).
- [x] Original IDRL 1.0 retained (`assignment2.idrl`); IDRL 1.1 (`default.idrl`) verified with independent `ExecutionGate`.
- [x] All 12 rules covered, reconstructed golden cases 1–10 and negative tests pass; live policy reload tested end-to-end.
- [x] Four agent roles, 4-worker concurrent overlap (`CyclicBarrier`), deadlines (120s expiry / 60s shortage), serial reduction, recursive routing, idempotent retries.
- [x] ADT `checkRep()`, contracts, rep-exposure tests, assertions-on/off verification, and B01/B02 bug records.
- [x] No real operational writes, live LLM/OSRM calls, secrets, deployment workflows, or personal data.
- [ ] **Pending Human Actions:** Peer review & PR approvals on `semester/integration`, dated Idea/Brainstorming submission evidence (10%), and live viva presentation.

## Measured Check Results & Artifact Checksums

### Verification & Test Counts
- **Offline verification script (`semester/scripts/verify.ps1 -Offline`):** Passed (`ALL VERIFICATIONS PASSED (offline)`).
  - **Maven (`-ea` + JaCoCo 0.8.14 + Shade 3.6.0):** `37` run, `0` failures, `0` errors, `0` skipped.
  - **Javadoc (`doclint=all`):** Built with 0 errors.
  - **Pytest (`semester/bridge` + bug sprint):** `7` passed (`test_bug_sprint.py`: 2, `test_produce.py`: 5).
  - **Inherited Python offline checks:** `checks/smoke.py`, `checks/location.py` (100 places), `checks/next_release.py`, `backend/verify.py` (all 8 stages) — all passed. `backend/benchmark_live.py` excluded (requires live Groq API key & network).
  - **Inherited Frontend tests (`web/tests/run_tests.mjs`):** `9` passed, `0` failed, `0` skipped.
  - **Live JAR + Python Urdu bridge + headless replay smoke:** Passed (port `18314`, sha256=`93b767b308faafe683ee8dfe07264986898b70097b62a3b444050ee9eda82359` across 1 cycle).
- **JaCoCo Code Coverage (`semester/target/site/jacoco/jacoco.csv`):**
  - Instructions: `14301 / 17913` (**79.84%**)
  - Branches: `1268 / 1976` (**64.17%**)
  - Lines: `2744 / 3308` (**82.95%**)
  - Methods: `329 / 356` (**92.42%**)
- **Concurrency & Stress Benchmark (`semester/scripts/stress.ps1 -Workers 4 -Seed 314`):**
  - `1` worker × 20 reps: `1143 ms`, maxParallel `1`, `0` invariant failures
  - `2` workers × 20 reps: `372 ms`, maxParallel `2`, `0` invariant failures
  - `4` workers × 20 reps: `369 ms`, maxParallel `4`, `0` invariant failures
  - `8` workers × 20 reps: `289 ms`, maxParallel `8`, `0` invariant failures
- **Demo Journal Replay (`semester/scripts/replay.ps1 -Journal .\evidence\demo\run.jsonl`):**
  - Captured `8`-cycle deterministic journal (`23` lines: Urdu bridge -> RWP pin -> `RWP-A1` failover to `SAD-A2` -> approve -> close -> C2 threshold + hot policy reload `>= 3` to `>= 2`), replayed with matching state digest `sha256=055560ad6ffad42b0527bd9be352f7a772db69695d69423a950e52f681e9c08f`.
- **Frontend Regression & Browser Verification:**
  - `50` of `51` baseline `web/` files are byte-identical to `semester/evidence/baseline/frontend/hashes.json`; only `web/js/views/shell.js` changed (minimal footer link to `http://127.0.0.1:8314/`).
  - Normalized HTML comparison (`semester/evidence/baseline/frontend/index.html` vs live `semester/evidence/demo/existing-after-index.html`): exact match.
  - Browser inspection on `http://127.0.0.1:8000/` and `http://127.0.0.1:8314/` confirmed zero console/HTTP errors, zero horizontal overflow/clipping at `1366x768`, `1920x1080`, and `390x844`, plus interactive policy editing/syntax-error/stress-contention verification (`semester/evidence/demo/sim-stress-contention.png`).

### Artifact SHA-256 Checksums
| Artifact | Size (bytes) | SHA-256 |
|---|---:|---|
| `semester/target/imdad-sim.jar` *(latest clean build; varies by JAR timestamp)* | 3535596 | `e8e6364b270dccceb84b9995ee88001d139fc16c70ea8e27d152e1d4709aba4a` |
| `semester/src/main/resources/policies/default.idrl` | 3036 | `7e5d0e548565b114379d8b43c9f57e5164c7596e42b44c2bcf98a034c5e57d62` |
| `semester/src/test/resources/assignment2.idrl` | 2762 | `24b28e4243f6bf36788a7ca84d0325bdb32053cdd631133d8a0d515e21e37a32` |
| `semester/src/main/antlr4/Idrl.g4` | 1114 | `e3dd627e0eff2b2b9b8973e97a9bb9439723a3a380f80a272e45dd42a34b0003` |
| `semester/evidence/demo/run.jsonl` | 17017 | `0835441be79143a394418d3b9e467c2afdd0b3cccc61cde49de28407d5aed0bf` |
| `semester/evidence/demo/sim-stress-contention.png` | 16744 | `da7a6824ed7623edb8db81f26fb6f192e4f39939f32a9b1e2d1280e9d2dbeaa8` |
| `semester/evidence/demo/existing-after-index.html` | 1125 | `09f26812ef70c19184cb8ab19587f74b389a105f8516285210c4b4fc2ffd3079` |
