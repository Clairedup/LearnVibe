Postgres migration and compatibility notes
======================================

What this change does
---------------------
- Adds a non-destructive compatibility migration: `migrations/20251112-postgres-compatibility.js`.
  - When run against Postgres it:
    - Ensures `pgcrypto` extension exists (for `gen_random_uuid()`).
    - Sets `gen_random_uuid()` as the DEFAULT for many `id` UUID columns if present.
    - Creates common ENUM types (users.role, payments.type, payments.status, bookings.status, contents.moderation) if missing and converts text/string columns to use those enums.
  - The migration is a no-op on non-Postgres dialects (safe for SQLite/test runs).

- Model improvements for the `learnvibe-minimal` backend (`learnvibe-minimal/backend/models/*`):
  - Models now detect the Sequelize dialect at runtime and:
    - Use `sequelize.literal('gen_random_uuid()')` as the DB default when running on Postgres, otherwise fall back to `UUIDV4` (client-side generation).
    - Use native `ENUM` fields on Postgres, and a validated `STRING` fallback on SQLite.

Why this approach
------------------
- We prefer a non-destructive post-migration step rather than changing older migration files (which could cause out-of-order differences in existing installations).
- The migration only runs the Postgres-specific ALTER / CREATE TYPE commands when the database dialect is Postgres.
- Models are made dialect-aware so the runtime behavior matches the DB (DB default on Postgres, client/Sequelize default on SQLite).

How to verify locally (PowerShell)
---------------------------------
Prerequisites:
- Docker installed (optional) OR a local Postgres instance.
- `npx sequelize-cli` available (it's in devDependencies).

1) (Optional) Start Postgres in Docker-compose

   docker-compose up -d

   If Docker isn't available, run Postgres locally and note host/port/user/password.

2) Create a temporary database for testing (example using Docker container):

   docker exec -u postgres learnvibe-postgres psql -U postgres -c "CREATE DATABASE learnvibe_postgres_test;"

   Or with local psql:

   $env:PGPASSWORD='yourpassword'
   psql -U postgres -h localhost -c "CREATE DATABASE learnvibe_postgres_test;"

3) Run migrations against the new DB (PowerShell):

   $env:DATABASE_URL='postgres://postgres:postgres@localhost:5432/learnvibe_postgres_test'
   npx sequelize-cli db:migrate --url $env:DATABASE_URL

   Notes: The repository defines `npm run db:migrate:postgres` which executes
   `npx sequelize-cli db:migrate --url $DATABASE_URL` — you can use that too after
   setting `DATABASE_URL`.

4) Run the minimal seeder for phases/admin (so admin user and academic data exist):

   $env:DATABASE_URL='postgres://postgres:postgres@localhost:5432/learnvibe_postgres_test'
   node learnvibe-minimal/scripts/seed-admin-and-phases.js

5) Verify pgcrypto extension and enum types exist:

   docker exec -u postgres learnvibe-postgres psql -U postgres -d learnvibe_postgres_test -c "SELECT extname FROM pg_extension;"
   docker exec -u postgres learnvibe-postgres psql -U postgres -d learnvibe_postgres_test -c "SELECT typname FROM pg_type WHERE typname LIKE 'enum_%';"

   Or with psql locally:

   psql -U postgres -d learnvibe_postgres_test -c "SELECT extname FROM pg_extension;"
   psql -U postgres -d learnvibe_postgres_test -c "SELECT typname FROM pg_type WHERE typname LIKE 'enum_%';"

6) Optional: inspect a payments table definition to confirm enum and default:

   docker exec -u postgres learnvibe-postgres psql -U postgres -d learnvibe_postgres_test -c "\d payments"

Troubleshooting
---------------
- If `gen_random_uuid()` is not available, ensure Postgres extension `pgcrypto` is installed and the migration ran the `CREATE EXTENSION` command.
- If you have existing SQLite data to migrate:
  1. Dump data from SQLite (e.g., using `sqlite3 my.db .dump > dump.sql`).
  2. Convert CREATE TABLE statements and types (SQLite has no ENUMs) to Postgres equivalents — the compatibility migration provides the ENUMs/defaults but you still must transform schema when importing.
  3. Import into Postgres and run the compatibility migration. For many projects a small ETL or using `pgloader` is usually simplest:

     pgloader sqlite:///path/to/sqlite.db postgres://postgres:postgres@localhost:5432/target_db

Follow-ups I recommend
----------------------
- Add `json2csv` to dependencies so the CSV export uses the library in production instead of the lightweight fallback.
- Optionally add a migration that creates the `uuid-ossp` or `pgcrypto` extension explicitly for production DBs (the compatibility migration already attempts to create `pgcrypto`).
- If you want, I can attempt to run the Postgres verification here — I tried to start Docker but it isn't available in this environment. If you run the commands above on your machine (or allow me to use Docker here), I can re-run and report results.

If you'd like, I can now:
- Attempt the verification steps on your machine (I'll run docker-compose then the migration/seeder commands). Or,
- Create a dedicated migration per-enum (if you prefer granular changes that can be rolled back). 
