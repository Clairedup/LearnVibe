Embeddings & Similarity Progress
--------------------------------

Status: in-progress (core scaffolding added)

Recent updates:

- Similarity worker now upserts/deduplicates pairs and applies a configurable similarity threshold to avoid storing low-similarity pairs.
- `migrations/20251013130000-create-similarities.js` now has a reversible down migration (drops the table).
- Added npm script `test:embeddings` for CI to run embeddings & similarity tests (these tests use mocked embeddings so no OpenAI key required).
 - Added DB-level unique index on `(contentA, contentB)` via migration `20251013140000-add-unique-index-similarities.js` to prevent duplicates.
 - `bin/run-similarity.js` accepts `--threshold` to override the default similarity threshold at runtime.
 - `upsertSimilarity` now uses a DB-level upsert (`Sequelize.upsert`) for concurrency safety.
 - `processAll` supports optional batching (`batchSize`) to control memory and DB load for large datasets.

What to run locally:

- Create embeddings for unembedded content:
  node bin/run-embeddings.js

- Compute pairwise similarities:
  node bin/run-similarity.js

Notes:
- Unit tests mock `services/embeddings.embedText` so CI won't require OpenAI keys.
- Migration added for `Embeddings` and `Similarities` (non-destructive down migration for Similarities).

Uploads & Storage updates:

- Added server-side validation for uploads in `routes/uploads.js`: allowed MIME types (configurable via `ALLOWED_UPLOAD_MIME`), max upload size (`UPLOAD_MAX_BYTES`, default 250MB), and max part size (`UPLOAD_PART_MAX_BYTES`, default 50MB).
- `services/storage.completeMultipart` now validates the assembled file size against `maxSize` and throws if exceeded.
- Integration tests added: `tests/integration/uploads.validation.test.js` and `tests/integration/uploads.multipart.test.js` (multipart end-to-end simulation uses local fallback).

- Added status and parts endpoints with ownership/admin checks:
  - `GET /uploads/:uploadId/status` — returns upload metadata (owner or admin only)
  - `GET /uploads/:uploadId/parts` — lists declared parts and uploaded part files (local fallback)

Uploads -> Content linking:

- On single-file PUT (local fallback) the server now creates a `Content` record and links it to the `Upload` record (`Uploads.contentId`).
- On multipart completion (`/multipart/:uploadId/complete`) the server creates a `Content` record with the assembled file link and updates the `Upload` record with `contentId` and status `completed`.
