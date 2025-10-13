"use strict";

module.exports = (sequelize, DataTypes) => {
  const DownloadLink = sequelize.define('DownloadLink', {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    token: { type: DataTypes.STRING, allowNull: false, unique: true },
    contentId: { type: DataTypes.UUID, allowNull: false },
    watermarkText: { type: DataTypes.STRING },
    createdBy: { type: DataTypes.UUID },
    revoked: { type: DataTypes.BOOLEAN, defaultValue: false },
    expiresAt: { type: DataTypes.DATE, allowNull: false },
    preGenerated: { type: DataTypes.BOOLEAN, defaultValue: false },
    generatedPath: { type: DataTypes.STRING }
  }, { tableName: 'DownloadLinks' });

  DownloadLink.associate = function(models){
    DownloadLink.belongsTo(models.Content, { foreignKey: 'contentId', as: 'content' });
  };

  return DownloadLink;
};
