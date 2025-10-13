This file documents quick local run steps for LearnVibe.

SQLite quick smoke (fast)

1. Install deps (once):

```powershell
npm install
```

2. Run migrations against local test sqlite DB:

```powershell
$env:NODE_ENV = "test"
npm run db:migrate:test
```

3. Start the server and capture logs:

```powershell
node index.js 2>&1 | Tee-Object -FilePath server.log
```

4. In another terminal, run the smoke test:

```powershell
npm run smoke
```


Postgres + Redis via Docker Compose (production-like)

1. Ensure Docker Desktop is running. Then:

```powershell
docker-compose up -d
```

2. Wait for Postgres to be ready. You can follow logs:

```powershell
docker logs -f learnvibe-postgres
```

3. Set DATABASE_URL in your session and run migrations:

```powershell
$env:DATABASE_URL = "postgres://postgres:postgres@localhost:5432/learnvibe"
npm run db:migrate:postgres
```

4. Start the server and capture logs:

```powershell
node index.js 2>&1 | Tee-Object -FilePath server.log
```

5. Run smoke test in another terminal:

```powershell
npm run smoke
```


Helpful commands

Tail logs live:

```powershell
Get-Content server.log -Tail 200 -Wait
```

Stop Docker Compose:

```powershell
docker-compose down
```

If any step fails, copy the last ~200 lines of `server.log` and the smoke test output and paste them here; I'll diagnose and provide a fix.

Worker process (optional)

1. Ensure Redis is running (via docker-compose above) or set $env:REDIS_URL.

2. Start the similarity worker in a separate terminal:

```powershell
node workers/similarityWorker.js 2>&1 | Tee-Object -FilePath worker.log

Watermark worker

1. Ensure Redis is running (via docker-compose above) or set $env:REDIS_URL.

2. Start the watermark worker:

```powershell
node workers/watermarkWorker.js 2>&1 | Tee-Object -FilePath watermark-worker.log
```

3. Enqueue a job (example Node snippet) to process a content item after uploading the file:

```powershell
node -e "const Queue=require('bull');const q=new Queue('watermark',process.env.REDIS_URL||'redis://127.0.0.1:6379');q.add({contentId:'<CONTENT_ID>', filePath:'uploads/yourfile.pdf'});console.log('enqueued');"
```

Notes:
- The watermark worker will generate a watermarked copy at `uploads/watermarked/<filename>` and update the Content record's `link` and `fileHash`.
- Video watermarking currently uses a safe copy-stub; install ffmpeg and we can add an ffmpeg-based implementation.
```

Run tests (Jest)

1. Install dev dependencies (if not done):

```powershell
npm install
```

2. Run Jest tests:

```powershell
npm test

Multipart uploads (local dev)

1. To initiate a multipart upload in S3 use the `services/storage.createMultipart` and `services/storage.presignPart` helpers. In local dev the storage service will return local endpoints under `/uploads/multipart/<uploadId>/<partNumber>` and the server will assemble parts when `completeMultipart` is called.

Stripe webhooks

1. The repo includes a stubbed Stripe webhook endpoint at `/webhooks/stripe`. When running locally behind ngrok or localhost tunnelling, configure Stripe to send events to this endpoint. The handler is non-destructive and records minimal transaction info.

```

