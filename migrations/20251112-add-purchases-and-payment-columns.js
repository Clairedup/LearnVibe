"use strict";

module.exports = {
  async up(queryInterface, Sequelize){
    const exists = async (name) => { try{ await queryInterface.describeTable(name); return true; }catch(e){ return false; } };

    // Add missing columns to payments table non-destructively
    if (await exists('payments')){
      const desc = await queryInterface.describeTable('payments');
      if (!desc.resource_id){
        await queryInterface.addColumn('payments', 'resource_id', { type: Sequelize.UUID, allowNull: true });
      }
      if (!desc.buyer_id){
        await queryInterface.addColumn('payments', 'buyer_id', { type: Sequelize.UUID, allowNull: true });
      }
      if (!desc.type){
        // On Postgres enums are trickier; use simple string if ENUM not supported here
        try{
          await queryInterface.addColumn('payments', 'type', { type: Sequelize.ENUM('booking','resource'), allowNull: false, defaultValue: 'booking' });
        }catch(e){
          await queryInterface.addColumn('payments', 'type', { type: Sequelize.STRING, allowNull: false, defaultValue: 'booking' });
        }
      }
      // ensure tutor_amount/platform_amount/total_amount exist
      if (!desc.tutor_amount) await queryInterface.addColumn('payments', 'tutor_amount', { type: Sequelize.DECIMAL(10,2), allowNull: false, defaultValue: 0 });
      if (!desc.platform_amount) await queryInterface.addColumn('payments', 'platform_amount', { type: Sequelize.DECIMAL(10,2), allowNull: false, defaultValue: 0 });
      if (!desc.total_amount) await queryInterface.addColumn('payments', 'total_amount', { type: Sequelize.DECIMAL(10,2), allowNull: false, defaultValue: 0 });
    }

    // Create purchases table if missing
    if (!await exists('purchases')){
      await queryInterface.createTable('purchases', {
        id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
        resource_id: { type: Sequelize.UUID, allowNull: false },
        buyer_id: { type: Sequelize.UUID, allowNull: false },
        payment_id: { type: Sequelize.UUID, allowNull: false },
        createdAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
        updatedAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') }
      });
      try{ await queryInterface.addConstraint('purchases',{ fields:['resource_id'], type:'foreign key', name:'purchases_resource_id_fkey', references:{ table:'resources', field:'id' }, onDelete:'CASCADE', onUpdate:'CASCADE' }); }catch(e){}
      try{ await queryInterface.addConstraint('purchases',{ fields:['buyer_id'], type:'foreign key', name:'purchases_buyer_id_fkey', references:{ table:'users', field:'id' }, onDelete:'CASCADE', onUpdate:'CASCADE' }); }catch(e){}
      try{ await queryInterface.addConstraint('purchases',{ fields:['payment_id'], type:'foreign key', name:'purchases_payment_id_fkey', references:{ table:'payments', field:'id' }, onDelete:'CASCADE', onUpdate:'CASCADE' }); }catch(e){}
    }
  },

  async down(queryInterface, Sequelize){
    const exists = async (name) => { try{ await queryInterface.describeTable(name); return true; }catch(e){ return false; } };
    if (await exists('purchases')) await queryInterface.dropTable('purchases');
    // Do not remove columns from payments in down to avoid accidental data loss
  }
};
