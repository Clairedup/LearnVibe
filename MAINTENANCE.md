# Maintenance Runbook

Monthly maintenance tasks:

- Update system packages and Node.js dependencies and run tests.
- Run `npx sequelize-cli db:migrate` on staging then production if needed.
- Run backup script and verify encrypted backup: `powershell scripts/backup-db.ps1`
- Run `powershell scripts/check-storage.ps1` and review disk usage.
- Review Sentry and error dashboards, resolve high severity alerts.
- Review payment webhooks and reconcile transactions.

Contacts:
- Ops: support@example.com
