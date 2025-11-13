"use strict";
module.exports = (sequelize, DataTypes) => {
  const FlaggedUpload = sequelize.define('FlaggedUpload', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    file_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    user_id: {
      type: DataTypes.STRING,
      allowNull: true
    },
    similarity_score: {
      type: DataTypes.FLOAT,
      allowNull: false
    },
    reviewed: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false
    },
    removed: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false
    },
    created_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    }
  }, {
    tableName: 'FlaggedUploads',
    timestamps: false
  });

  FlaggedUpload.associate = function(models){
    // associations
  };

  return FlaggedUpload;
};
