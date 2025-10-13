"use strict";
module.exports = (sequelize, DataTypes) => {
  const Embedding = sequelize.define('Embedding', {
    contentId: { type: DataTypes.INTEGER, allowNull: false },
    vector: { type: DataTypes.JSON, allowNull: false }
  }, {});
  Embedding.associate = function(models){
    Embedding.belongsTo(models.Content, { foreignKey: 'contentId' });
  };
  return Embedding;
};
