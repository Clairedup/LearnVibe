LearnVibe - Minimal backend

This minimal project contains only the essential pieces to run a backend API with a `users` table.

Structure

- backend/
  - app.js         -- Express server and DB bootstrap
  - db.js          -- Sequelize initialization (defaults to SQLite)
  - models/user.js -- User model (id, name, email, password_hash)
- frontend/        -- placeholder for front-end code

Dependencies

This minimal project uses only the packages required to run the server and DB:
- express
- sequelize
- sqlite3

No optional analytics or extra libraries included.

Quick start

1. From the `learnvibe-minimal` folder install dependencies:

   npm install

2. Start the server (it will create a SQLite DB at `data/learnvibe.sqlite`):

   npm start

Notes
-----

- The backend now serves the frontend statically. You only need to run `npm start` from the `learnvibe-minimal` folder and then open http://localhost:3001/ in your browser.
- If you prefer the browser to open automatically when starting, use the optional script:

   npm run start:open

- To verify the server is ready after startup run:

   npm run check

   This will probe `/health` a few times and print the health response.

3. API endpoints:

   GET /            health
   POST /users      create a user (body: { name, email, password })
   GET /users       list users (id, name, email, createdAt)

Notes on production DBs

- The server defaults to SQLite for simplicity. To use Postgres or MySQL set `DATABASE_URL` to your connection string and install the appropriate driver (`pg` + `pg-hstore` for Postgres, or `mysql2` for MySQL).
- This minimal implementation uses a SHA256 password hash helper for brevity. Replace with a proper password hashing algorithm (bcrypt/argon2) in production.

If you want I can extend this with migrations, auth endpoints, or a CI workflow.
