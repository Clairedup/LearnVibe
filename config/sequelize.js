const { Sequelize } = require('sequelize');
const path = require('path');
require('dotenv').config();

const DATABASE_URL = process.env.DATABASE_URL;

function createSequelize() {
  if (DATABASE_URL) {
    // Create instance immediately; attempt auth in background (don't block require-time)
    const sequelize = new Sequelize(DATABASE_URL, { logging: false, dialectOptions: { maxPreparedStatements: 200 } });
    sequelize.authenticate()
      .then(() => console.log('Connected to database via DATABASE_URL'))
      .catch(err => console.warn('DATABASE_URL unreachable (non-blocking):', err.message || err));
    return sequelize;
  }

  // Fallback to SQLite file for local development when DATABASE_URL is not set
  const storage = path.join(__dirname, '..', 'learnvibe.db');
  const sqliteSequelize = new Sequelize({ dialect: 'sqlite', storage, logging: false });
  sqliteSequelize.authenticate()
    .then(() => console.log('Using SQLite fallback at', storage))
    .catch(e => console.warn('SQLite fallback failed (non-blocking):', e.message || e));
  return sqliteSequelize;
}

module.exports = { createSequelize };
