"use strict";

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const table = 'Audits';
    const exists = await queryInterface.describeTable(table).catch(()=>null);
    if (exists) return Promise.resolve();
    return queryInterface.createTable(table, {
      id: { type: Sequelize.INTEGER, autoIncrement: true, primaryKey: true },
      action: { type: Sequelize.STRING, allowNull: false },
      objectType: { type: Sequelize.STRING, allowNull: false },
      objectId: { type: Sequelize.STRING, allowNull: false },
      actorId: { type: Sequelize.UUID, allowNull: true },
      metadata: { type: Sequelize.JSON, allowNull: true },
      createdAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW
        // Postgres (reference): defaultValue: Sequelize.fn('NOW')
      }
    });
  },
  down: async (queryInterface, Sequelize) => { return Promise.resolve(); }
};
