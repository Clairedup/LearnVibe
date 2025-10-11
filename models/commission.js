'use strict';

module.exports = (sequelize, DataTypes) => {
  const Commission = sequelize.define('Commission', {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    tutorId: { type: DataTypes.UUID, allowNull: false },
    paymentId: { type: DataTypes.UUID, allowNull: false },
    amount: { type: DataTypes.INTEGER, allowNull: false },
    currency: { type: DataTypes.STRING, allowNull: false, defaultValue: 'ZAR' }
  }, { tableName: 'Commissions' });

  Commission.associate = function(models){
    Commission.belongsTo(models.User, { foreignKey: 'tutorId', as: 'tutor' });
    Commission.belongsTo(models.Payment, { foreignKey: 'paymentId', as: 'payment' });
  }

  return Commission;
};
