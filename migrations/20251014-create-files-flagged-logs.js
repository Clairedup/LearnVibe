"use strict";

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('Files', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      user_id: { type: Sequelize.STRING, allowNull: true },
      filename: { type: Sequelize.STRING, allowNull: false },
      original_name: { type: Sequelize.STRING, allowNull: false },
      file_path: { type: Sequelize.STRING, allowNull: false },
      file_hash: { type: Sequelize.STRING, allowNull: true, unique: true },
      upload_time: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW }
    });

    await queryInterface.createTable('FlaggedUploads', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      file_id: { type: Sequelize.UUID, allowNull: false },
      user_id: { type: Sequelize.STRING, allowNull: true },
      similarity_score: { type: Sequelize.FLOAT, allowNull: false },
      reviewed: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      removed: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW }
    });

    await queryInterface.createTable('UploadLogs', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      file_id: { type: Sequelize.UUID, allowNull: true },
      user_id: { type: Sequelize.STRING, allowNull: true },
      action: { type: Sequelize.STRING, allowNull: false },
      details: { type: Sequelize.JSON, allowNull: true },
      timestamp: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW }
    });

    // Add suspended column to Users if not exists
    const tableNames = await queryInterface.showAllTables();
    if (tableNames.includes('Users')){
      const tableDesc = await queryInterface.describeTable('Users');
      if (!tableDesc.suspended){
        await queryInterface.addColumn('Users', 'suspended', { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false });
      }
      if (!tableDesc.tosAcceptedAt){
        // already exists in model but ensure column present
        try{ await queryInterface.addColumn('Users', 'tosAcceptedAt', { type: Sequelize.DATE, allowNull: true }); }catch(e){}
      }
    }
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('UploadLogs');
    await queryInterface.dropTable('FlaggedUploads');
    await queryInterface.dropTable('Files');
    // remove suspended column if present
    try{ await queryInterface.removeColumn('Users', 'suspended'); }catch(e){}
  }
};
