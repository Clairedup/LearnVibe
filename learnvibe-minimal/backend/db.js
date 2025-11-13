const { Sequelize } = require('sequelize');
const path = require('path');

// Minimal DB initialization supporting SQLite by default.
// To use Postgres/MySQL set DATABASE_URL to a valid connection string and
// ensure you install the appropriate driver (pg/pg-hstore or mysql2) and set
// the DIALECT environment variable accordingly.

const databaseUrl = process.env.DATABASE_URL || null;
const dialect = process.env.DB_DIALECT || (databaseUrl ? undefined : 'sqlite');

let sequelize;
if (databaseUrl) {
  // If DATABASE_URL is provided, let Sequelize parse it.
  sequelize = new Sequelize(databaseUrl, { logging: false });
} else {
  // Default to a file-based SQLite DB located inside the project
  const storage = process.env.DB_STORAGE || path.join(__dirname, '..', 'data', 'learnvibe.sqlite');
  sequelize = new Sequelize({ dialect: 'sqlite', storage, logging: false });
}

module.exports = sequelize;
