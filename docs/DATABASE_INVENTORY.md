# Database Inventory

MongoDB is accessed through Mongoose models in `backend/src/models/`. All listed schemas use Mongoose timestamps (`createdAt`, `updatedAt`). The User email field has a unique constraint; no explicit compound owner/project indexes were found in the inspected schema definitions. MongoDB's standard `_id` index applies.

## Existing collections and relationships

| Model | Important fields | References / relationship |
|---|---|---|
| `User` | `email` (required, unique, lowercase), `password`, `name`, `role`, `avatar`, `organization`, `bio`, `status`, `lastActive` | Identity; password is hashed in a pre-save hook |
| `Project` | `name`, `description`, `ownerId`, `status` | `ownerId -> User`; one owner per project |
| `Dataset` | `projectId`, `ownerId`, `name`, `filePath`, `rowCount`, `columns`, `qualityScore`, `validated` | `projectId -> Project`, `ownerId -> User`; file artifact is path-based |
| `Model` | `projectId`, `ownerId`, `name`, `algorithm`, `type`, `filePath`, `metrics`, `trainingRunId`, `version`, `status`, `deploymentUrl`, `monitoring` | `projectId -> Project`, `ownerId -> User`, optional `trainingRunId -> TrainingRun`; artifact is path-based |
| `TrainingRun` | `projectId`, `ownerId`, `datasetId`, `config`, `status`, `progress`, `modelId`, `metrics`, `error` | `projectId -> Project`, `ownerId -> User`, `datasetId -> Dataset`, optional `modelId -> Model` |
| `BackgroundJob` | `ownerId`, `projectId`, `type`, private `payload`, `status`, `progress`, current step, result/error, attempts, retry policy, schedule and lease timestamps | `ownerId -> User`, `projectId -> Project`; queued work is claimed atomically by the Node worker |
| `SyntheticDataRun` | `ownerId`, `projectId`, `sourceDatasetId`, operation/configuration, profile/distribution summary, output columns/rows for generated runs | Owner-scoped result record; generated output is bounded to 500 rows and 30 columns |
| `StressTest` | `ownerId`, `projectId`, `modelId`, `datasetId`, target/configuration, baseline and per-scenario metrics, warnings | Owner-scoped measured results with deterministic seed and bounded scenario/repeat configuration |
| `FairnessReport` | `ownerId`, `projectId`, `modelId`, `datasetId`, target/group columns, minimum group size, optional positive-label/threshold config, group metrics and warnings | Owner-scoped descriptive group outcomes; small groups are suppressed and threshold comparisons are what-if only |
| `ResearchSession` | `ownerId`, `projectId`, `datasetId`, `modelId`, question, immutable evidence snapshot, heuristic suggestions | Owner-scoped research record citing the source Dataset and Model IDs |
| `ResearchExperiment` | `ownerId`, `projectId`, `researchSessionId`, `modelId`, `datasetId`, approved plan, lifecycle status, `jobId`, optional `stressTestId`, error summary | Owner-scoped approval-gated experiment; execution is persisted through `BackgroundJob` and measured output is linked to an owner-scoped `StressTest` |
| `DigitalTwinScenario` | `ownerId`, `projectId`, `modelId`, `datasetId`, named perturbation config, seed/repeats, lifecycle status, `jobId`, optional `stressTestId`, measured result summary/error | Owner-scoped reproducible model simulation; references the measured StressTest result and records its assumptions; not a physical-system model |
| `MarketplaceListing` | `ownerId`, `projectId`, `modelId`, description, algorithm/task/version metadata, artifact SHA-256 and size, integrity status, private/public visibility, publish timestamp | Private by default; public responses and metadata export omit source paths and model binaries; imported executable artifacts are not supported; integrity is checked by the internal ML service without deserialization |
| `Evaluation` | `projectId`, `ownerId`, `modelId`, `datasetId`, `metrics`, `plots` | Project, User, Model and Dataset references |
| `Prediction` | `projectId`, `ownerId`, `modelId`, `inputData`, `outputData`, `type` | Project, User and Model references |
| `PreprocessingHistory` | `projectId`, `ownerId`, `datasetId`, `config`, `resultDatasetId`, `status` | Project, User, Dataset and optional result Dataset references |
| `Report` | optional `projectId`, `ownerId`, `name`, `type`, `filePath` | User and optional Project reference; report file is path-based |
| `Workflow` | `projectId`, `ownerId`, `name`, `nodes`, `edges` | Project and User references; graph-like workflow data is embedded |
| `PythonScript` | `projectId`, `ownerId`, `name`, `code`, `history[]` | Project and User references; history embeds execution time, output and status |
| `AssistantLog` | optional `projectId`, `ownerId`, `message`, `response`, `context` | User and optional Project references |
| `Activity` | optional `projectId`, `ownerId`, `action`, `details` | User and optional Project references |
| `LeadCapture` | `email`, `source`, `data` | Public lead/contact capture; no User reference |

## Existing index and access patterns

- `User.email` is explicitly unique. All schemas receive the default `_id` index.
- Most pre-existing schemas do not declare explicit indexes for `ownerId`, `projectId`, `datasetId`, or `modelId`, though repositories frequently query those fields and sort by `createdAt`. New module schemas declare selected owner/project/history indexes; production rollout and query plans still require verification.
- Existing ownership is represented by `ownerId` on most user-controlled records. Project membership, organization-level access, and share grants are not represented in these schemas.
- `Workflow.nodes` and `Workflow.edges`, metrics/configuration fields, assistant context and activity details are embedded flexible objects. They are not normalized typed entities.
- Dataset, Model, and Report artifacts are referred to by `filePath`; the bytes are not stored in MongoDB.

## Added module data model implementation notes

The labs reuse existing records where possible. Graph nodes/edges are derived at request time instead of stored as fabricated facts; synthetic output remains attached to its bounded `SyntheticDataRun`; model marketplace records store metadata and integrity values, not executable binaries.

New records keep owner and project references, explicit lifecycle/configuration, provenance, and bounded results. Long-running Research Scientist and Digital Twin tasks use the persistent `BackgroundJob` worker. Marketplace visibility is private by default and public metadata is restricted to verified listings.

Indexes are declared for the new list/detail access patterns, but production index rollout and query-plan validation remain deployment work. No migration framework or migration scripts were found in the repository.

Stage 2 has added a `BackgroundJob` collection and an optional `TrainingRun.jobId -> BackgroundJob` reference. Its indexes support owner history, project/status history, queue claims and training-run progress lookup. Mongoose creates these indexes through the current model/index behavior; production index rollout still needs monitoring.

## Data integrity and migration considerations

- Existing project ownership is single-owner, so shared/team visibility needs a deliberate authorization model rather than implicit access based on `organization`.
- Cross-resource IDs must be checked together: a caller-owned project must not be combined with a foreign user's dataset or model ID.
- Existing file paths can point to service-local storage. A new module record should reference a Dataset/Model record and use a controlled artifact service rather than accepting arbitrary paths from the browser.
- Do not delete/replace current collections or rename existing fields for the upgrade. Preserve old API behavior while adding optional fields and new collections.
- Index creation should be planned against current Atlas data and deploy order. Since no migrations are present, deployment instructions need a reversible, idempotent migration approach before schema-dependent UI ships.
