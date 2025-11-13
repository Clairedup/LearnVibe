"use strict";

module.exports = {
  async up(queryInterface, Sequelize){
    const exists = async (name) => { try{ await queryInterface.describeTable(name); return true; }catch(e){ return false; } };
    if (!await exists('payments')) return;
    const desc = await queryInterface.describeTable('payments');
    if (!desc.resource_id) await queryInterface.addColumn('payments','resource_id',{ type: Sequelize.UUID, allowNull: true });
    if (!desc.buyer_id) await queryInterface.addColumn('payments','buyer_id',{ type: Sequelize.UUID, allowNull: true });
    // add type enum column
    if (!desc.type) await queryInterface.addColumn('payments','type',{ type: Sequelize.ENUM('booking','resource'), allowNull: false, defaultValue: 'booking' });
    // add foreign keys if possible
    try{ await queryInterface.addConstraint('payments',{ fields:['resource_id'], type:'foreign key', name:'payments_resource_id_fkey', references:{ table:'resources', field:'id' }, onDelete:'SET NULL', onUpdate:'CASCADE' }); }catch(e){}
    try{ await queryInterface.addConstraint('payments',{ fields:['buyer_id'], type:'foreign key', name:'payments_buyer_id_fkey', references:{ table:'users', field:'id' }, onDelete:'CASCADE', onUpdate:'CASCADE' }); }catch(e){}
  },

  async down(queryInterface, Sequelize){
    const exists = async (name) => { try{ await queryInterface.describeTable(name); return true; }catch(e){ return false; } };
    if (!await exists('payments')) return;
    const desc = await queryInterface.describeTable('payments');
    if (desc.type){ try{ await queryInterface.removeColumn('payments','type'); }catch(e){} }
    if (desc.buyer_id){ try{ await queryInterface.removeColumn('payments','buyer_id'); }catch(e){} }
    if (desc.resource_id){ try{ await queryInterface.removeColumn('payments','resource_id'); }catch(e){} }
  }
};
