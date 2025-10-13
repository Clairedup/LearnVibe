Scheduling the multipart cleanup job

The project includes a CLI to run the multipart cleanup job which deletes stale multipart parts and marks Uploads as expired.

Run manually:

```bash
# from project root
node bin/run-cleanup-multipart.js
# or via npm script
npm run cleanup:multipart
```

Cron example (runs daily at 03:00):

```
0 3 * * * cd /path/to/learnvibe && /usr/bin/node bin/run-cleanup-multipart.js >> /var/log/learnvibe/cleanup.log 2>&1
```

systemd timer example

Create `/etc/systemd/system/learnvibe-cleanup.service`:

```
[Unit]
Description=LearnVibe multipart cleanup

[Service]
Type=oneshot
WorkingDirectory=/path/to/learnvibe
ExecStart=/usr/bin/node bin/run-cleanup-multipart.js
User=learnvibe
Group=learnvibe
```

Create `/etc/systemd/system/learnvibe-cleanup.timer`:

```
[Unit]
Description=Run LearnVibe multipart cleanup daily

[Timer]
OnCalendar=*-*-* 03:00:00
Persistent=true

[Install]
WantedBy=timers.target
```

Enable and start:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now learnvibe-cleanup.timer
```

GitHub Actions example

```yaml
name: Cleanup multipart uploads
on:
  schedule:
    - cron: '0 3 * * *' # daily at 03:00 UTC
jobs:
  cleanup:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
+      - name: Setup Node
+        uses: actions/setup-node@v4
+        with:
+          node-version: '18'
+      - name: Install
+        run: npm ci
+      - name: Run cleanup
+        run: npm run cleanup:multipart
```

Notes

- The cleanup job is CI/test-safe: by default it operates on the local filesystem and DB used by tests. In production, ensure proper environment variables and permissions are set.
- The TTL can be configured via `UPLOADS_MULTIPART_TTL_HOURS` environment variable (default 24 hours).
