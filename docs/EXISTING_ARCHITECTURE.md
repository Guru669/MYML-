# Existing Architecture Audit

## Scope and summary

This audit records the repository as inspected before implementing the Advanced AI Labs. MyML Studio is an existing three-part application: a React/Vite client, an Express/Mongoose API, and a FastAPI ML service. MongoDB stores application records; uploaded files and model artifacts are stored on local service filesystems. The current platform already has authentication, projects, datasets, preprocessing, training, AutoML, evaluation, prediction, reports, an assistant, and a model registry.

The main integration path is:

1. The React client calls the Express API with a bearer JWT.
2. Express authenticates protected API groups, checks ownership in services/repositories, and calls FastAPI for ML work.
3. FastAPI reads files and model artifacts from service paths, performs ML work, and returns results.
4. Express stores records in MongoDB and notifies connected clients over Socket.IO.

The existing Python Lab is not an execution environment: its FastAPI endpoint explicitly returns HTTP 503 until an isolated sandbox exists. The training flow is asynchronous from the requester's perspective, but uses an in-process promise rather than a durable queue. The monitoring endpoint currently returns generated demonstration values, not measured production metrics.

## Repository map

| Area | Location | Responsibility |
|---|---|---|
| React application | `frontend/src/` | Pages, routing, authentication context, layouts, shared UI, API and socket clients |
| Frontend routing | `frontend/src/routes/AppRoutes.tsx` | Public/authenticated routes, lazy-loaded pages |
| Navigation | `frontend/src/constants/index.ts`, `frontend/src/components/layout/Sidebar.tsx` | Existing application menu and sidebar |
| Express startup and API | `backend/server.js`, `backend/src/app.js` | HTTP server, Mongo connection, Socket.IO, middleware and route mounting |
| Express business logic | `backend/src/controllers/`, `backend/src/services/`, `backend/src/repositories/` | Request handling, application behavior, Mongo access |
| Mongo schemas | `backend/src/models/` | Mongoose record definitions |
| FastAPI service | `python-service/main.py`, `python-service/api/` | ML HTTP endpoints and request schemas |
| Python ML functions | `python-service/core/` | Dataset analysis, preprocessing, training, evaluation, predictions, reports and visualizations |
| Model artifact storage | `python-service/services/model_storage.py` | Saving/loading model artifacts and metadata |
| Deployment | `render.yaml` | Render Python and Express services; no Worker-specific config was found in the repository root |
| Current tests | `python-service/test_workflow.py` | Manually runnable end-to-end ML workflow checks |

The root `package.json` supplies the Vite scripts and frontend dependencies. Frontend source is under `frontend/src`; Express has its own `backend/package.json`; Python dependencies are in `python-service/requirements.txt`.

## Existing capabilities and reusable components

- **Authentication:** signup, login, refresh, logout, JWT middleware and user profile APIs are implemented in Express. Access tokens expire after 15 minutes; refresh tokens after 7 days.
- **Projects and ownership:** projects have a single `ownerId`. Project, dataset, and model service/repository methods commonly scope access by owner.
- **Dataset workflows:** upload, metadata/quality analysis, listing, preview and delete are present. Data validation and ML operations are delegated to Python.
- **ML workflows:** training, algorithm analysis/comparison, AutoML, preprocessing, evaluation, single/batch prediction, reports, visualization and model registry routes exist.
- **Assistant:** Express relays assistant/recommendation requests to FastAPI; the Groq key is read server-side from environment configuration.
- **Background-style training:** Express creates a `TrainingRun`, starts an unawaited in-process promise, persists completion/failure, and emits completion/failure events.
- **Frontend components:** existing authenticated `DashboardLayout`, `Sidebar`, `Navbar`, UI primitives, toast notifications, Axios client, Socket.IO client and lazy route loading can be reused.
- **Persistence:** existing Project, Dataset, Model, TrainingRun, Evaluation, Prediction, PreprocessingHistory and Report records provide useful references for new module records.

## Authentication, authorization and data access

- Express mounts `/api/auth` and public landing routes before the authenticated route groups. The rest of the application API groups are mounted with `requireAuth`.
- `requireAuth` verifies the access JWT, loads the user, and attaches it to `req.user`.
- Ownership checks are implemented in services/repositories for major resources, but should be verified at every new read, update, delete, export, and job-result endpoint. Project membership/sharing is not represented; ownership is single-user.
- The internal Express `/internal/training-progress` route is mounted without `requireAuth`. Socket.IO clients identify themselves by a query-string `userId`; the server joins that room without validating a JWT.
- Express CORS currently accepts any origin in its callback, even when the origin is not in the configured allowlist. FastAPI CORS allows all origins, methods, and headers.
- Dataset uploads use Multer disk storage without an explicit file-size limit or file filter in the route configuration. Uploaded files are served from `/uploads` as static files.
- Dataset preview accepts a client-supplied `file_path`; the Python dataset endpoints also accept paths. This makes resource authorization and path handling an area to tighten before reusing them for new modules.
- Express-to-Python requests do not add a service credential in the inspected client. Do not expose new module routes or sensitive artifacts through the Python service without a deliberate service-auth design.
- Existing error middleware logs stack traces and returns the error message. New APIs should follow established response shapes while avoiding leaking internal details.

These are audit findings to address or explicitly accept during implementation; this document does not modify existing security behavior.

## Stage 2 implementation updates

- `BackgroundJob` now persists queued/running/completed/failed/cancelled states in MongoDB. The backend worker atomically claims queued jobs, maintains leases, and recovers expired work on startup. Existing training runs use this queue; owner-scoped job listing/status and queued-only cancellation are exposed under `/api/jobs`.
- FastAPI `/api/v1/*` endpoints require `X-ML-Service-Token`, except public model prediction. Express uses the same server-side token for ML-service calls and the internal progress callback. Configure the identical high-entropy secret in both Render services. Set Python's `NODE_SERVICE_URL` manually in Render to the backend URL to avoid a circular service reference.
- Express CORS now applies its configured origin allowlist. Socket.IO connections require an access JWT and join rooms using the verified user ID rather than a caller-supplied ID.
- `artifactService` resolves Dataset and Model IDs through owner-scoped repository lookups before exposing stored paths to backend ML services. Dataset preview, preprocessing preview, algorithm comparison, and batch prediction now take resource IDs rather than browser-supplied filesystem paths. This is an authorization boundary over existing filesystem/URL storage, not a shared object-storage implementation.
- An isolated live-Mongo end-to-end test verified authenticated signup/login, project and dataset upload, training queue execution/progress/completion, model results, non-owner access denial, queued cancellation, and expired-lease recovery. Deployment verification with the configured Render service token remains outstanding.
- Quotas, hard execution time limits, and object-storage integration are not implemented. Only approved handlers registered in the backend can run; arbitrary user code is not accepted. The Python Lab remains disabled.

## Job execution, progress and monitoring

- `TrainingRun` persists `pending`, `training`, `completed`, and `failed` states, but the main flow starts work inside the Express process. A process restart can interrupt work, and there is no shared durable queue, retry policy, cancellation, quota, or generalized job record.
- Socket.IO rooms are keyed by user ID and the existing training service emits completion/failure events. The internal progress route accepts progress events but is unauthenticated.
- Python training requests are synchronous HTTP calls from the Express process, with a five-minute client timeout and limited retries for network/cold-start failures.
- FastAPI `/api/v1/model/{modelId}/monitoring` returns random values. The React monitoring page also contains fixed demonstration content (including P95, resource bars, version history and optimization advice); it must not be used as evidence of actual deployment health.
- There is no shared artifact-management abstraction in the inspected code. Uploads and model files use local filesystem paths, with helper logic to resolve paths between local and Render deployments.

## Persistence and artifact storage

MongoDB records carry `createdAt`/`updatedAt` timestamps through Mongoose timestamps. Core project resources generally record `ownerId` and `projectId`; details and references are listed in [DATABASE_INVENTORY.md](./DATABASE_INVENTORY.md). No explicit compound indexes for owner/project lookup fields were found in the inspected schemas; the User email is unique.

The Express upload route stores files on disk. Render declares a persistent disk for `backend/uploads`. The Python service stores model artifacts on its own filesystem; no shared object store was found. New work should reference existing Dataset/Model IDs and keep artifact paths out of public responses unless the caller is authorized.

## Deployment and configuration

- `render.yaml` defines `myml-python-service` (Python 3.11, FastAPI/Uvicorn, `/health`) and `myml-backend` (Node, persistent upload disk). The backend gets `MONGO_URI` and refresh/access signing secrets from Render configuration; Python service URL is linked from the Python service.
- The root Vite project expects `VITE_API_URL` and `VITE_BACKEND_URL`. These are browser-visible configuration values, not secrets.
- At the audit baseline, Express read `PORT`, `MONGO_URI`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, `FRONTEND_URL`, `PYTHON_SERVICE_URL`, and `GROQ_API_KEY`. Stage 2 adds `PYTHON_SERVICE_TOKEN`. `resolvePath.js` also checks `RENDER_EXTERNAL_URL` or `BACKEND_URL`.
- FastAPI uses the Python service root at `python-service/`; Render sets `PYTHON_VERSION=3.11.0`.
- The root `.env.example` is a placeholder for frontend/backend variables. `backend/src/config/env.js` resolves `.env` from `backend/`, consistent with the README setup instructions and `backend/.env.example`.
- No Cloudflare Workers configuration or deployment command was found in the repository root. Frontend deployment configuration therefore remains external/unverified.

## Verified gaps at the audit baseline

1. No reusable durable background-job service, worker, cancellation, retry/quota policy, or generalized progress schema exists.
2. New module collections, module-specific APIs, and frontend workspaces do not exist yet.
3. Python Lab execution is intentionally disabled pending an isolated sandbox; it must not be enabled as a shortcut for module computation.
4. Monitoring output is generated demonstration data; don't label it as live/real or build reliability decisions on it.
5. Access control is built around individual ownership, not teams or shared projects. Every cross-resource operation must check the caller's ownership of the project and referenced dataset/model.
6. File storage is local and path-oriented. Cross-service artifact transport and secure export/download need a supported design before advanced workflows rely on them.
7. Test coverage is sparse: the root package defines build/lint/typecheck but no frontend test script; the backend package defines start/dev only; Python has a single manually runnable workflow file.

Stage 2 has since added an Atlas-backed queue for model training and a `BackgroundJob` API. These audit findings describe the code as inspected before that implementation.

## Recommended implementation constraints

- Preserve existing route prefixes, record formats and login behavior; add module code alongside the existing architecture.
- Reuse authenticated Express services and owner-scoped repository patterns. Do not trust caller-supplied owner IDs.
- Persist job state before work begins and use a durable execution mechanism before representing long tasks as production jobs.
- Keep FastAPI internal to the trusted service boundary and validate every request/schema; never accept arbitrary user code.
- Use existing Dataset/Model/Project references instead of copying source data or artifacts into module records.
- Keep ML measurements distinct from generated recommendations and persist the configuration and provenance for each result.
- Implement module navigation as additive entries while preserving current routes and navigation.
