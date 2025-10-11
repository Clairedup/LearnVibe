"use strict";

module.exports = (sequelize, DataTypes) => {
  const Similarity = sequelize.define('Similarity', {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    contentAId: { type: DataTypes.UUID, allowNull: false },
    contentBId: { type: DataTypes.UUID, allowNull: false },
    score: { type: DataTypes.FLOAT, allowNull: false },
    method: { type: DataTypes.STRING, allowNull: false }
  }, { tableName: 'Similarities' });

  Similarity.associate = function(models){
    Similarity.belongsTo(models.Content, { foreignKey: 'contentAId', as: 'contentA' });
    Similarity.belongsTo(models.Content, { foreignKey: 'contentBId', as: 'contentB' });
  }

  return Similarity;
};
