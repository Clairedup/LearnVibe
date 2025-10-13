"use strict";
module.exports = (sequelize, DataTypes) => {
  const Similarity = sequelize.define('Similarity', {
    contentA: { type: DataTypes.INTEGER, allowNull: false },
    contentB: { type: DataTypes.INTEGER, allowNull: false },
    score: { type: DataTypes.FLOAT, allowNull: false },
    metadata: { type: DataTypes.JSON, allowNull: true }
  }, {});
  Similarity.associate = function(models){
    // optional associations
  };
  return Similarity;
};
"use strict";

module.exports = (sequelize, DataTypes) => {
  const Similarity = sequelize.define('Similarity', {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    contentAId: { type: DataTypes.UUID, allowNull: false },
    contentBId: { type: DataTypes.UUID, allowNull: false },
    // canonical fields ensure unordered pairs are normalized for uniqueness
    canonicalAId: { type: DataTypes.UUID, allowNull: false },
    canonicalBId: { type: DataTypes.UUID, allowNull: false },
    score: { type: DataTypes.FLOAT, allowNull: false },
    method: { type: DataTypes.STRING, allowNull: false }
  }, { tableName: 'Similarities' });

  // Normalize canonical pair before validation to ensure uniqueness regardless of input order
  Similarity.addHook('beforeValidate', (sim, options) => {
    try{
      const a = sim.contentAId;
      const b = sim.contentBId;
      if (!a || !b) return;
      // simple lexical ordering of UUIDs ensures deterministic canonical pair
      if (String(a) <= String(b)){
        sim.canonicalAId = a;
        sim.canonicalBId = b;
      } else {
        sim.canonicalAId = b;
        sim.canonicalBId = a;
      }
    }catch(e){ /* best effort */ }
  });

  Similarity.associate = function(models){
    Similarity.belongsTo(models.Content, { foreignKey: 'contentAId', as: 'contentA' });
    Similarity.belongsTo(models.Content, { foreignKey: 'contentBId', as: 'contentB' });
  }

  return Similarity;
};
