"use strict";

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const t1 = 'Transactions';
    const t2 = 'Payouts';
    const hasT1 = await queryInterface.describeTable(t1).catch(()=>null);
    if (!hasT1){
      await queryInterface.createTable(t1, {
        id: { type: Sequelize.INTEGER, autoIncrement: true, primaryKey: true },
        userId: { type: Sequelize.UUID, allowNull: false },
        amountCents: { type: Sequelize.INTEGER, allowNull: false },
        currency: { type: Sequelize.STRING, allowNull: false, defaultValue: 'usd' },
        stripeId: { type: Sequelize.STRING, allowNull: true },
        createdAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') }
      });
    }
    const hasT2 = await queryInterface.describeTable(t2).catch(()=>null);
    if (!hasT2){
      await queryInterface.createTable(t2, {
        id: { type: Sequelize.INTEGER, autoIncrement: true, primaryKey: true },
        payeeId: { type: Sequelize.UUID, allowNull: false },
        amountCents: { type: Sequelize.INTEGER, allowNull: false },
        processedAt: { type: Sequelize.DATE, allowNull: true },
        metadata: { type: Sequelize.JSON, allowNull: true }
      });
    }
  },
  down: async () => { return Promise.resolve(); }
};
