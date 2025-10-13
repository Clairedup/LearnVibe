const { gql } = require('apollo-server-express');
const { User, School, Subject, Content } = require('../models');

const typeDefs = gql`
  type User { id: ID!, name: String, email: String!, role: String!, verified: Boolean }
  input UserInput { name: String, email: String!, role: String }

  type School { id: ID!, name: String!, province: String, verified: Boolean }
  input SchoolInput { name: String!, province: String }

  type Subject { id: ID!, name: String!, grade: String, category: String }
  input SubjectInput { name: String!, grade: String, category: String }

  type Content { id: ID!, title: String!, contentType: String, link: String, status: String }
  input ContentInput { title: String!, contentType: String, link: String }

  type PageInfo { total: Int, limit: Int, offset: Int }

  type Query {
    users(limit: Int, offset: Int): [User]
    schools(limit: Int, offset: Int): [School]
    subjects(limit: Int, offset: Int): [Subject]
    contents(limit: Int, offset: Int): [Content]
    user(id: ID!): User
    content(id: ID!): Content
  }

  type Mutation {
    createUser(input: UserInput!): User
    updateUser(id: ID!, input: UserInput!): User
    createSchool(input: SchoolInput!): School
    createSubject(input: SubjectInput!): Subject
    createContent(input: ContentInput!): Content
  }
`;

const resolvers = {
  Query: {
    users: (_, { limit=25, offset=0 }) => User.findAll({ limit, offset }),
    schools: (_, { limit=25, offset=0 }) => School.findAll({ limit, offset }),
    subjects: (_, { limit=25, offset=0 }) => Subject.findAll({ limit, offset }),
    contents: (_, { limit=25, offset=0 }) => Content.findAll({ limit, offset }),
    user: (_, { id }) => User.findByPk(id),
    content: (_, { id }) => Content.findByPk(id)
  },
  Mutation: {
    createUser: (_, { input }) => User.create(input),
    updateUser: async (_, { id, input }) => { const u = await User.findByPk(id); if (!u) throw new Error('not_found'); return await u.update(input); },
    createSchool: (_, { input }) => School.create(input),
    createSubject: (_, { input }) => Subject.create(input),
    createContent: (_, { input }) => Content.create(Object.assign({ status: 'pending' }, input))
  }
};

module.exports = { typeDefs, resolvers };
