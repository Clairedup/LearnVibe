"use strict";

module.exports = {
  async up(queryInterface, Sequelize){
    const exists = async (name) => { try{ await queryInterface.describeTable(name); return true; }catch(e){ return false; } };
    if (await exists('resources')){
      const desc = await queryInterface.describeTable('resources');
      if (!desc.price){
        await queryInterface.addColumn('resources', 'price', { type: Sequelize.DECIMAL(10,2), allowNull: true, defaultValue: 0 });
      }
    }
  },
  async down(queryInterface, Sequelize){
    const exists = async (name) => { try{ await queryInterface.describeTable(name); return true; }catch(e){ return false; } };
    if (await exists('resources')){
      const desc = await queryInterface.describeTable('resources');
      if (desc.price) await queryInterface.removeColumn('resources', 'price');
    }
  }
};
