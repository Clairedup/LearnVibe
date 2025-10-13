'use strict';

const app = require('./app');
const { sequelize } = require('./models');
const fs = require('fs');
const path = require('path');
// Force all console output to also append to server.log for reliable capture
const serverLogPath = path.join(__dirname, 'server.log');
try {
  const origLog = console.log.bind(console);
  const origErr = console.error.bind(console);
  console.log = (...args) => {
    try { fs.appendFileSync(serverLogPath, new Date().toISOString() + ' LOG ' + args.map(a => (typeof a === 'string'? a : JSON.stringify(a))).join(' ') + '\n'); } catch (e) {}
    origLog(...args);
  };
  console.error = (...args) => {
    try { fs.appendFileSync(serverLogPath, new Date().toISOString() + ' ERROR ' + args.map(a => (typeof a === 'string'? a : JSON.stringify(a))).join(' ') + '\n'); } catch (e) {}
    origErr(...args);
  };
} catch (e) { /* best-effort logging only */ }
const { ApolloServer } = require('apollo-server-express');
const { typeDefs, resolvers } = require('./graphql/schema');

// Startup logs removed for test cleanliness

// Basic environment validation: require JWT_SECRET in non-test environments
if (process.env.NODE_ENV !== 'test' && !process.env.JWT_SECRET) {
  console.error('FATAL: JWT_SECRET is not set. Set JWT_SECRET in your environment or .env file');
  // fail-fast to avoid running with insecure defaults
  process.exit(1);
}

async function start() {
  try {
  // Initializing ApolloServer
    const server = new ApolloServer({ typeDefs, resolvers });
    await server.start();
    server.applyMiddleware({ app, path: '/graphql' });

    const PORT = process.env.PORT || 3000;
  // Calling app.listen on port
    app.listen(PORT, async () => {
  // Server listening on port
  // GraphQL available at /graphql
      try {
        await sequelize.authenticate();
  // Database connected
      } catch (err) {
        console.error('Unable to connect to DB:', err.message || err);
      }
    });
  } catch (err) {
    console.error('Startup failed:', err && err.stack ? err.stack : err);
    process.exit(1);
  }
}

start();
