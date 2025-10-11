'use strict';

const app = require('./app');
const { sequelize } = require('./models');
const { ApolloServer } = require('apollo-server-express');
const { typeDefs, resolvers } = require('./graphql/schema');

async function start() {
  const server = new ApolloServer({ typeDefs, resolvers });
  await server.start();
  server.applyMiddleware({ app, path: '/graphql' });

  const PORT = process.env.PORT || 3000;
  app.listen(PORT, async () => {
    console.log(`Server listening on port ${PORT}`);
    console.log(`GraphQL available at /graphql`);
    try {
      await sequelize.authenticate();
      console.log('Database connected');
    } catch (err) {
      console.error('Unable to connect to DB:', err.message || err);
    }
  });
}

start();
