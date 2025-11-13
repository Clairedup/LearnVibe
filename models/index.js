'use strict';

const fs = require('fs');
const path = require('path');
const SequelizeLib = require('sequelize');
const basename = path.basename(__filename);
const db = {};

// Initialize Sequelize instance (try DATABASE_URL first, fallback to SQLite file)
const { createSequelize } = require('../config/sequelize');
const sequelize = createSequelize();

// Provide dialect-aware DataTypes to model factories so tests using sqlite
// don't break on Postgres-specific types like ENUM or ARRAY.
function createDialectAwareDataTypes() {
  let DataTypes = SequelizeLib.DataTypes;
  try{
    if (sequelize && typeof sequelize.getDialect === 'function' && sequelize.getDialect() === 'sqlite'){
      // shallow copy and override problematic types
  DataTypes = Object.assign({}, SequelizeLib.DataTypes);
  // When model code calls DataTypes.ENUM('a','b'), return a STRING type (ignore enum args)
  DataTypes.ENUM = (..._args) => SequelizeLib.DataTypes.STRING;
  // For ARRAY(subtype) return TEXT for sqlite (store as JSON/text)
  DataTypes.ARRAY = (_subtype) => SequelizeLib.DataTypes.TEXT;
  // JSONB -> JSON
  DataTypes.JSONB = SequelizeLib.DataTypes.JSON;
    }
  }catch(e){ /* ignore and fall back */ }
  return DataTypes;
}

fs
  .readdirSync(__dirname)
  .filter(file => {
    return (file.indexOf('.') !== 0) && (file !== basename) && (file.slice(-3) === '.js');
  })
  .forEach(file => {
    const DataTypes = createDialectAwareDataTypes();
    const model = require(path.join(__dirname, file))(sequelize, DataTypes);
    db[model.name] = model;
  });

Object.keys(db).forEach(modelName => {
  if (db[modelName].associate) {
    db[modelName].associate(db);
  }
});

db.sequelize = sequelize;
db.Sequelize = SequelizeLib;

// Make sequelize.close idempotent/safe for test teardown (sqlite can error if closed twice)
// Gate this behavior behind NODE_ENV==='test' so production uses default behavior.
if (process.env.NODE_ENV === 'test'){
  try{
    const origClose = sequelize.close.bind(sequelize);
    let _closed = false;
    sequelize.close = async function(){
      if (_closed) return;
      try{ await origClose(); }catch(e){}
      _closed = true;
    };
  }catch(e){}
}

module.exports = db;
