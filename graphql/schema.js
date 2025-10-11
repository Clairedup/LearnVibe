const { gql } = require('apollo-server-express');
const { User, School, Subject, Content } = require('../models');

const typeDefs = gql`
  type User { id: ID!, name: String!, email: String!, role: String!, verified: Boolean }
  type School { id: ID!, name: String!, province: String, verified: Boolean }
  type Subject { id: ID!, name: String!, grade: String, category: String }
  type Content { id: ID!, title: String!, contentType: String, link: String }

  type Query {
    users(limit: Int): [User]
    schools(limit: Int): [School]
    subjects(limit: Int): [Subject]
    contents(limit: Int): [Content]
  }
`;

const resolvers = {
  Query: {
    users: (_, { limit=10 }) => User.findAll({ limit }),
    schools: (_, { limit=10 }) => School.findAll({ limit }),
    subjects: (_, { limit=10 }) => Subject.findAll({ limit }),
    contents: (_, { limit=10 }) => Content.findAll({ limit })
  }
};

module.exports = { typeDefs, resolvers };
