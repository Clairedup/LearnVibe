# LearnVibe

Local setup notes:

1. copy `.env.example` to `.env` and fill in DB and SMTP values.
2. ensure Postgres is running and create the DB from `.env` (e.g., `learnvibe_dev`).
3. enable `pgcrypto` extension in Postgres (required for gen_random_uuid() used in migrations):

   -- connect to DB and run:
   CREATE EXTENSION IF NOT EXISTS pgcrypto;

4. install deps and run migrations:

```powershell
npm install
npx sequelize-cli db:migrate
npm run dev
```

Testing
-------
Run unit/integration tests (uses sqlite in-memory):

```powershell
npm test
```

Quick verification (signed-download + pre-generated video dry-run)
---------------------------------------------------------------
If you want a quick end-to-end verification that doesn't use Jest (helpful on Windows with restricted PowerShell execution policies), run the node-runner provided:

```powershell
# apply migrations first if you haven't already
npm run db:migrate

# run the combined signed-download + pre-generated-video dry-run verification
npm run verify:downloads
```

This script:
- syncs the DB (force=true)
- creates test users and content
- verifies signed PDF downloads include PDF header and (where detectable) watermark text
- runs the video worker in dry-run (simulated watermark files) and verifies DownloadLink updates and admin logs

Environment variables:
- `JWT_SECRET` (optional) — used when generating tokens inside the script
- `SKIP_FFMPEG` — the script forces dry-run mode; to test real ffmpeg runs, unset this and ensure `ffmpeg` is installed and on PATH.

Optional: run real ffmpeg watermarking locally
------------------------------------------------
If you want the node-runner to perform real ffmpeg watermarking (this will generate actual watermarked video files), run it with the `--ffmpeg` flag. Examples:

```powershell
# direct node invocation
node scripts/run-all-downloadlinks.js --ffmpeg

# or pass flag through npm script
npm run verify:downloads -- --ffmpeg
```

Before running with `--ffmpeg`, make sure ffmpeg is installed and available on your PATH:

```powershell
ffmpeg -version
```

The script will abort with a helpful message if `ffmpeg` is not found.

Preserve generated artifacts with --no-cleanup
------------------------------------------------
If you want to keep the generated PDF/video artifacts and log entries after the run for inspection, pass the `--no-cleanup` flag. Examples:

```powershell
# preserve artifacts in dry-run mode
node scripts/run-all-downloadlinks.js --no-cleanup

# preserve artifacts when using real ffmpeg
node scripts/run-all-downloadlinks.js --ffmpeg --no-cleanup

# via npm (pass flags after --)
npm run verify:downloads -- --ffmpeg --no-cleanup
```

When `--no-cleanup` is provided the script will print the paths of preserved files and exit without removing them.


Deployment notes
----------------
- Build and run on a Node-compatible host (AWS Elastic Beanstalk, Azure App Service, Render, or Vercel for serverless).
- Set environment vars (DB_*, JWT_SECRET, SMTP_*).
- Use a managed Postgres instance (RDS, Azure Database for PostgreSQL) in production.
- Backups: enable automated backups on managed DB; create periodic dumps (pg_dump) to object storage.
- Logging: stream logs to a central service (CloudWatch, Azure Monitor, Papertrail). Consider adding Winston for structured logs.

Front-end integration
---------------------
- REST API is versioned under `/api/v1/*` (e.g., `/api/v1/auth`, `/api/v1/content`). That's ready to be consumed by React/Next.js/Vue apps.
- GraphQL is exposed at `/graphql` for flexible queries. A basic schema is available in `graphql/schema.js` and can be extended.
- Enable CORS via environment or reverse proxy where needed; server already uses `cors()` to allow browser clients.

Front-end deployment (Vercel / Netlify)
-------------------------------------
- Build and deploy the `frontend` folder as a separate site on Vercel or Netlify.
- Set environment variable `NEXT_PUBLIC_API_BASE` to point to your backend (e.g., `https://api.learnvibe.com/api/v1`).
- Optionally set `NEXT_PUBLIC_ANALYTICS_ID` for Google Analytics.

Example Vercel quick steps:
1. Import the repo into Vercel and set the root to `frontend`.
2. Add the environment variables in the Project Settings.
3. Deploy.

Backend deployment (Render / AWS / Azure)
----------------------------------------
- Use environment variables for secrets and DB connection (example):
   - `DATABASE_URL` (Postgres connection)
   - `JWT_SECRET`
   - `SENTRY_DSN` (optional, for error tracking)
   - `SMTP_*` (for email)
- Render: use `render.yaml` or the dashboard; set build/start commands and env vars.
- Docker: a `Dockerfile` is included for container deployment.

Infrastructure & autoscaling
----------------------------
- Object storage: use AWS S3 / Azure Blob / Google Cloud Storage for uploads instead of local disk. Set environment variables for S3 (example AWS):
   - `AWS_S3_BUCKET`, `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`
   The backend will automatically switch to S3 when these are set and return signed URLs for secure downloads.
- CDN: front video and PDF assets behind a CDN (CloudFront, Azure CDN, Cloudflare) using S3 as origin. Use signed URLs or signed cookies for private content.
- Auto-scaling: deploy the backend on a platform that supports auto-scaling (AWS ECS/Fargate, EKS, Azure App Service, Render autoscale, or Kubernetes). Configure horizontal autoscaling policies based on CPU, memory or request latency. Keep file processing (ffmpeg, heavy tasks) in background workers to avoid scaling web nodes for CPU-bound jobs.
- Logging & metrics: Prometheus metrics are exposed at `/metrics` (if `prom-client` installed) and include upload/download counters and processing histograms. Forward logs/metrics to a central service (CloudWatch, Prometheus + Grafana, Datadog).
- Cost tracking: log storage usage and bandwidth (S3 provides metrics); add periodic job to summarize costs and send to `ADMIN_EMAILS` or billing dashboards.

Database backups and monitoring
-------------------------------
- For managed Postgres (RDS, DigitalOcean, Render), enable automated backups and point-in-time recovery.
- A simple backup helper `scripts/backup-db.ps1` is included to perform pg_dump using `DATABASE_URL`. Use a scheduler (cron/Render cron) to run and upload dumps to object storage.
- For uptime monitoring, add a probe hitting `/health` and alert on failures.

Security and production notes
-----------------------------
- Ensure `pgcrypto` extension is enabled on Postgres for UUID generation: `CREATE EXTENSION IF NOT EXISTS pgcrypto;`
- Secure webhook endpoints and payment provider secrets; validate payload signatures.

API contract & CORS
-------------------
- All REST endpoints under `/api/v1` return JSON by default. Binary content endpoints (e.g., `/api/v1/content/:id/download` and `/api/v1/content/:id/view`) will return file streams.
- Configure CORS allowed origins via `CORS_ORIGIN` (comma-separated list) in your environment. In development this allows all origins.

Monetization & scaling features (Step 19)
-----------------------------------------
- Subscriptions & Payments: new models `Subscription` and `Payment` are added. A payment controller stub (`/api/v1/payments`) is included to create payment intents and handle webhooks. Integrate with Stripe/PayFast in production and secure webhooks.
- Commissions: a `Commission` model records tutor commissions tied to payments. When you integrate a payment provider, compute the commission per payment and persist a Commission record.
- Multiple tutors per subject: subjects can have multiple tutors via the `TeacherSubject` join table. `GET /api/v1/subjects` now includes assigned teachers in the response.
- Duplicate & similarity detection: content now stores `fileHash`, `fingerprint`, and `embedding`. A simple trigram Jaccard fuzzy matcher and an embeddings stub are included (`services/fuzzy.js`, `services/embeddings.js`). For production, replace embeddings stub with an external embedding service (OpenAI, Cohere) and use approximate nearest neighbours (Annoy, Faiss) for fast similarity search.
- Bilingual support: frontend supports English and Afrikaans via `frontend/locales/{en,af}.json` and an `I18nContext`. Use `EN`/`AF` switcher in the header.


Auth endpoints:
- POST /auth/signup { name, email, password, role }
- POST /auth/login { email, password }
- GET /auth/verify?token=... (from verification email)
