# MyML Studio Advanced AI Labs Upgrade Plan

## Objective

Extend the existing MyML Studio application with seven integrated AI/ML workspaces without replacing its React, Express, MongoDB, FastAPI, authentication, dataset, project or model-registry foundations. New operations must use actual authorized resources, persist configurations/results, and distinguish measured results from AI-generated suggestions.

## Stage 1 - audit and baseline

**Status: audit documents created; no feature implementation in this stage.**

- [x] Inspect the existing frontend, Express API, Mongoose models, FastAPI routes/core, authentication, ownership patterns, Socket.IO and Render config.
- [x] Record current architecture, API routes, and database records.
- [x] Identify integration constraints and verified gaps.
- [x] Run and record existing frontend build/typecheck/lint and Python workflow baseline before module code is changed.
- [x] Work on a separate development branch: `feature/advanced-ai-labs-audit`.

Deliverables: [EXISTING_ARCHITECTURE.md](./EXISTING_ARCHITECTURE.md), [API_INVENTORY.md](./API_INVENTORY.md), [DATABASE_INVENTORY.md](./DATABASE_INVENTORY.md), and this plan.

### Stage 1 validation baseline

- `npm run build`: passed. Existing dependency annotation and large-chunk warnings were emitted.
- `npm run typecheck`: failed on the existing `socket.io-client` declaration resolution error in `frontend/src/services/socket.ts`.
- `npm run lint`: failed with 125 errors and 4 warnings across existing source files, including explicit `any` and unused-variable errors.
- `python-service/test_workflow.py`: passed classification, regression, single/batch prediction, and metadata checks using an isolated temporary directory. It logged failed progress callbacks because no local Express service was listening on port 5001; the ML assertions completed successfully.

## Stage 2 - shared platform foundations

**Status: locally implemented; production configuration remains unverified.** The selected queue is MongoDB-backed, using the existing Atlas deployment.

1. [x] Add an Express-to-FastAPI shared service token; keep FastAPI API operations private except intentionally public model prediction.
2. [x] Add persistent MongoDB job records, atomic job claims, worker leases/recovery, safe retries only for explicitly retryable work, queue/status listing, and cancellation before execution.
3. [x] Add an owner-scoped artifact access boundary compatible with current Render disk paths. Browser APIs now reference dataset/model IDs; filesystem paths are resolved from authorized database records.
4. [x] Route existing model training through the worker; add authenticated Socket.IO user rooms and service-authenticated progress callbacks.
5. [x] Add a focused backend service-auth test; run baseline and targeted checks without replacing existing tests.

The shared queue runs training, approved Research Scientist experiments, and Digital Twin simulations through registered server-side handlers; arbitrary handler names or user-supplied code are not supported. Queued jobs can be cancelled; a running job returns a conflict rather than claiming cancellation it cannot guarantee.

Stage 2 checks: backend service-auth and artifact-access tests, Python service-auth tests (4 tests), Python syntax compilation, targeted backend lint, and the frontend production build passed. An isolated live-Mongo end-to-end run verified signup/login, project and dataset upload, training enqueue/execution/progress/completion, model results, cross-user access denial, queued cancellation, and expired-lease recovery. The artifact boundary uses owner-scoped Dataset/Model lookups; preview, preprocessing preview, algorithm comparison, and batch prediction now accept resource IDs instead of browser-supplied paths. Full frontend typecheck still fails on the pre-existing `socket.io-client` declaration-resolution error, and full-repository lint still reports the pre-existing 125 errors and 4 warnings.

**Remaining exit criteria:** verify deployment with the same high-entropy `PYTHON_SERVICE_TOKEN` configured for both Render services and `NODE_SERVICE_URL` set to the backend URL in Render. The artifact layer currently resolves authorized records to existing filesystem/URL paths; an object-storage adapter, quotas, and hard execution time limits remain future platform work.

## Stage 3 - Synthetic Data Lab, Stress Testing Lab, Fairness & Bias Lab

Implement Python computation functions with validated request/response schemas and deterministic configuration where applicable, then Express job/resource APIs, Mongo records, and React pages:

- [x] **Synthetic Data Lab:** schema/statistical analysis, deterministic bounded independent-marginal generation, per-column real-vs-synthetic distribution comparisons, explicit privacy-risk limitations, persisted owner-scoped runs, and CSV/Excel export. This does not claim differential privacy or preserve feature correlations.
- [x] **Stress Testing Lab:** owner-authorized model/dataset selection, bounded Gaussian-noise and feature-shuffle scenarios, repeatable seeds/repeats, measured classification/regression metrics and degradation results, persisted history, and limitations warning against treating selected-dataset metrics as holdout estimates.
- [x] **Fairness & Bias Lab:** owner-authorized binary-classification/regression group metrics, target/group validation, suppressed small groups, approximate classification intervals and explicit regression uncertainty limitations, optional classification threshold what-if results; no mitigation is automatically deployed.

**Status: locally implemented; targeted backend/Python tests and frontend builds pass; end-to-end integration verification remains outstanding.**

**Exit criteria:** results come from actual model/data operations; configs/results/history persist; access checks cover all referenced resources; test edge cases include invalid columns, unsupported task types, empty groups and deterministic reruns.

## Stage 4 - AI Research Scientist, ML Knowledge Graph, ML Digital Twin

- [x] **Research Scientist:** owner-scoped evidence snapshots, locally generated heuristic suggestions, approval-gated experiment plans run through the durable job queue, and actual owner-scoped stress-test result summaries.
- [x] **Knowledge Graph:** owner-scoped nodes and edges derived from persisted records/lineage, with record details, type/search filters and JSON export; no fabricated relationships.
- [x] **Digital Twin:** queued, reproducible what-if model simulations on authorized dataset/model pairs with validated perturbations and measured sensitivity; explicitly not a physical-system model.

**Status: all three Stage 4 modules are locally implemented; targeted backend tests and frontend builds pass; end-to-end integration verification remains outstanding.**

**Exit criteria:** approvals precede execution, source/result provenance is visible, scenarios can be replayed, graph data respects ownership, and no report asserts unsupported conclusions. Full integration verification remains outstanding.

## Stage 5 - Model Marketplace

**Status: locally implemented; targeted backend/Python tests and frontend builds pass; storage persistence and deployment verification remain outstanding.**

- [x] Add owner-scoped, private-by-default listings; only the listing owner can publish or make a listing private.
- [x] Verify local model artifact SHA-256 and size; mismatches automatically make published listings private.
- [x] Export metadata only; do not download, import, or automatically execute pickle/joblib files.
- [x] Verify artifacts in FastAPI's model storage through a service-token-protected, storage-root-bounded hash endpoint; do not fetch arbitrary URLs or deserialize models.
- [ ] Configure persistent storage for model artifacts in production and validate the Render service's storage lifecycle.

**Exit criteria:** focused ownership, visibility, integrity, and no-execution tests pass; production storage access is validated before marketplace publishing is exposed.

## Stage 6 - integration and release readiness

- Add all module navigation as additive routes and preserve existing pages.
- Verify loading, empty, validation, error, progress, completion, history, report and export experiences.
- Run existing and new frontend checks, backend tests, Python tests and integration workflows.
- Verify non-owner access is denied across every module and every artifact path.
- Document required environment variable names, migration commands, Render deployment order, rollback steps, and health checks.
- Do not deploy without explicit approval.

## Cross-cutting requirements

- Reuse existing UI patterns, Axios client, notification and socket conventions, and existing project/dataset/model IDs.
- Make no claims of success based on placeholders, random data, static values, or AI-generated output.
- Do not enable the disabled Python code-execution route. Any future code execution requires a separately reviewed, isolated sandbox design.
- Do not weaken existing auth, expose secrets to Vite, or return internal stack traces from new APIs.
- Tests must target introduced behavior and include ownership, invalid-input and error paths.
- Keep all stages incremental and report changed files, actual completed functionality, test outcomes and remaining work after each stage.

## Current blockers and decisions to resolve during implementation

- The project still has no shared artifact store. Model artifacts remain in service-local storage; add and validate persistent/shared storage before relying on them across service restarts.
- Express/FastAPI API CORS and Socket.IO identity have been tightened in code; configure the shared service token in both Render services before deployment.
- Per-user job quotas and hard execution time limits are not implemented yet; add them before exposing expensive module operations.
- Keep browser-facing module APIs on resource IDs; only Express should resolve internal Python paths after owner checks.
- The current monitoring API and Monitoring page display demonstration values. Replace only with real telemetry when a source exists; otherwise label the lack of telemetry and remove misleading claims.
- The actual Cloudflare Workers frontend deployment configuration is outside or absent from this repository; verify it before any production config change.
