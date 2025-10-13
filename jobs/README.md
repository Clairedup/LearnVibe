# Jobs: scheduler & verifyUploads

This directory contains scheduled job scaffolding used by LearnVibe.

Files:
- `verifyUploads.js` - scans `Contents` records and verifies file presence and SHA256 checksum; writes a JSON-like entry to `logs/actions.log`.
- `scheduler.js` - `node-cron` scaffold that schedules `verifyUploads.runOnce()` on a cron schedule. The default CRON expression is `30 2 * * *` (2:30am daily). Configure via `VERIFY_CRON` env var.

How to run locally:

1. Install dependencies (from repo root):

```powershell
# On Windows PowerShell, you may need to allow script execution for npm scripts in this session:
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass -Force; npm install
```

2. Run the scheduler (this will schedule tasks in-process):

```powershell
# start the scheduler (keep process running)
node jobs/scheduler.js
```

3. Run the verification job manually (one-off):

```powershell
node -e "require('./jobs/verifyUploads').runOnce().then(r=>console.log('done', r)).catch(e=>console.error(e))"
```

Logs and reports:
- `logs/actions.log` will receive appended entries about verifyUploads runs.

Notes:
- `node-cron` must be installed (`npm install node-cron`) and scheduler should be run in a background service manager (pm2, systemd) in production.
- The verification job uses local filesystem paths stored in `Content.link` so ensure `uploads/` is accessible to the process.