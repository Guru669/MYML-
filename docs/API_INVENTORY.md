# API Inventory

This inventory records routes mounted by the current Express API and FastAPI ML service. It is based on the route modules and application mounts in the repository; it is not a guarantee that every route has complete validation or authorization.

## Express API

Protected groups below are mounted with `requireAuth` in `backend/src/app.js`, except where marked public/internal.

| Base path | Methods and route paths | Purpose / notes |
|---|---|---|
| `/api/public` | `POST /lead`, `POST /contact`, `GET /health` | Public landing/contact; lead/contact use the shared rate limiter |
| `/api/auth` | `POST /signup`, `POST /login`, `POST /refresh-token`, `POST /logout` | Authentication; public |
| `/internal` | `POST /training-progress` | Internal progress callback authenticated with the shared service token |
| `/api/users` | `GET /`, `GET /me`, `PUT /profile`, `PATCH /:id/status` | User profile and administrative user operations |
| `/api/dashboard` | `GET /stats` | Dashboard statistics |
| `/api/projects` | `POST /`, `GET /`, `GET /:id`, `PUT /:id`, `DELETE /:id` | Project CRUD |
| `/api/datasets` | `POST /upload`, `GET /project/all`, `GET /project/:projectId`, `GET /preview` (`datasetId`), `DELETE /:id` | Dataset upload, list, owner-scoped preview and delete |
| `/api/preprocessing` | `POST /apply` (`datasetId`), `GET /preview` (`datasetId`), `GET /history/:projectId` | Dataset preprocessing |
| `/api/training` | `GET /algorithms`, `POST /analyze` (`datasetId`), `POST /start` (`datasetId`), `POST /compare` (`datasetId`), `GET /:id`, `GET /project/:projectId` | Training run lifecycle, analysis and comparison |
| `/api/evaluation` | `POST /`, `GET /model/:modelId` | Model evaluation |
| `/api/prediction` | `POST /single`, `POST /batch` (`datasetId`), `GET /history` | Single/batch inference and history |
| `/api/visualization` | `GET /data/:datasetId` | Dataset visualization data |
| `/api/automl` | `POST /run` | AutoML workflow |
| `/api/models` | `GET /`, `GET /project/:projectId`, `GET /:id`, `POST /:id/deploy`, `GET /:id/monitoring`, `DELETE /:id` | Model registry, deployment and monitoring |
| `/api/workflows` | `POST /`, `GET /project/:projectId`, `GET /:id`, `DELETE /:id` | Workflow persistence |
| `/api/python-lab` | `POST /`, `POST /run-direct`, `POST /:id/run`, `GET /project/:projectId` | Python script persistence and execution delegation; the FastAPI execution implementation returns 503 |
| `/api/assistant` | `POST /ask`, `POST /recommend`, `GET /history/:projectId` | Assistant and recommendation |
| `/api/reports` | `POST /generate`, `GET /`, `GET /project/:projectId`, `GET /:id/download`, `DELETE /:id` | Report generation and access |
| `/api/jobs` | `GET /`, `GET /:id`, `POST /:id/cancel` | Owner-scoped job listing/status and cancellation while queued; creation is performed by approved backend workflows |
| `/api/synthetic-data` | `POST /analyze`, `POST /generate`, `GET /`, `GET /:id`, `GET /:id/export.csv`, `GET /:id/export.xlsx` | Owner-scoped, bounded dataset profiling/synthesis with persisted runs and sanitized exports |
| `/api/stress-testing` | `POST /run`, `GET /`, `GET /:id` | Owner-scoped deterministic model perturbation tests with measured baseline/degradation metrics |
| `/api/fairness` | `POST /evaluate`, `GET /`, `GET /:id` | Owner-scoped group outcome metrics, suppressed small groups, uncertainty notes, and optional threshold what-if comparison |
| `/api/research` | `POST /sessions`, `GET /sessions`, `GET /sessions/:id`, `POST /sessions/:id/experiments`, `POST /experiments/:id/approve` | Owner-scoped evidence snapshots, heuristic suggestions, approval-gated experiment plans, and durable queued execution |
| `/api/knowledge-graph` | `GET /` (`type`, `search`), `GET /export` (`type`, `search`) | Owner-scoped graph derived from persisted project/data/model/run/lab lineage; bounded JSON export |
| `/api/digital-twin` | `POST /scenarios`, `GET /scenarios`, `GET /scenarios/:id` | Owner-scoped, queued model simulations with validated feature perturbations, reproducible seeds, measured results, and explicit simulation assumptions |
| `/api/marketplace` | `POST /`, `GET /`, `GET /:id`, `PATCH /:id/visibility`, `POST /:id/verify`, `GET /:id/export` | Private-by-default model metadata listings; owner-controlled visibility and SHA-256 verification; export contains metadata only, never executable artifacts |

## FastAPI ML service

All paths below are prefixed with `/api/v1` and mounted in `python-service/main.py`.

| Prefix | Methods and route paths | Purpose / notes |
|---|---|---|
| `/dataset` | `POST /upload`, `GET /preview` | Dataset analysis/preview; supports file paths in addition to uploads |
| `/preprocessing` | `GET /preview`, `POST /apply` | Preview and apply preprocessing |
| `/training` | `GET /algorithms`, `POST /analyze`, `POST /compare`, `POST /train` | Algorithm metadata, analysis and training |
| `/evaluation` | `POST /run` | Model evaluation |
| `/prediction` | `POST /single`, `POST /batch`, `POST /metadata` | Inference and model metadata |
| `/automl` | `POST /run` | AutoML |
| `/visualization` | `GET /data` | Visualization data |
| `/report` | `POST /generate` | Report generation |
| `/assistant` | `POST /chat`, `POST /recommend` | LLM assistant/recommendation |
| `/model` | `POST /deploy`, `POST /public/predict/{modelId}`, `GET /{modelId}/monitoring` | In-memory deployment registry, public inference and demo monitoring data |
| `/synthetic-data` | `POST /analyze`, `POST /generate`, `POST /export-xlsx` | Bounded statistical profiling and reproducible marginal synthetic sampling; internal service-token access |
| `/stress-testing` | `POST /run` | Repeated prediction metrics for allowlisted, bounded feature-corruption scenarios |
| `/fairness` | `POST /evaluate` | Binary-classification/regression group metrics with validated target/group columns and no model deployment |
| `/marketplace` | `POST /verify-artifact` | Service-token-only SHA-256 and size verification within the model storage directory; reads bytes without loading/deserializing the model |
| `/lab` | `POST /execute` | Explicitly returns HTTP 503; code execution is disabled |
| Root | `GET /health` | Health response |

## Existing integration and authorization notes

- The frontend Axios client uses `VITE_API_URL` (fallback `/api`) and attaches `myml-token` as a bearer token. A `401` clears local auth state and redirects to login.
- The frontend Socket.IO client connects to `VITE_BACKEND_URL`. Stage 2 authenticates the connection using the JWT handshake token and derives the room ID from the verified token.
- Express calls FastAPI through `backend/src/clients/pythonClient.js`; its base URL is `PYTHON_SERVICE_URL`, timeout is five minutes, and selected network/5xx failures are retried.
- The Express API applies `requireAuth` to most product routes, then resource-specific ownership is enforced in selected services/repositories. Confirm checks for each new endpoint and every referenced ID.
- Stage 2 requires `X-ML-Service-Token` for FastAPI `/api/v1/*` routes except the intentionally public `/api/v1/model/public/predict/{modelId}` route. The configured token is shared with Express and the API's CORS allowlist is configured using `FRONTEND_URL`.
- Stage 2 requires `X-ML-Service-Token` for `POST /internal/training-progress`, validates the referenced owner's training run, updates the matching background job stage, and broadcasts only to that verified owner room. The Python emitter reports non-success HTTP responses instead of silently treating them as successful.
- Frontend artifact operations reference Dataset/Model IDs. The Express `artifactService` resolves these through owner-scoped repositories before passing stored filesystem/URL paths to FastAPI. FastAPI's path-oriented APIs are internal and require the shared service token.
- `GET /api/models/:id/monitoring` is owner-scoped in Express, but the FastAPI source generates random monitoring values. This endpoint is not a source of real operational telemetry.

Long-running module operations use registered backend job handlers. Express enforces resource ownership before invoking the internal FastAPI service; FastAPI receives validated, service-authenticated requests and does not own user authorization. Marketplace model artifacts are intentionally not imported, downloaded, or executed.
