"use strict";

module.exports = (sequelize, DataTypes) => {
  const Payout = sequelize.define('Payout', {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    tutorId: { type: DataTypes.UUID, allowNull: false },
    amount: { type: DataTypes.INTEGER, allowNull: false },
    currency: { type: DataTypes.STRING, allowNull: false, defaultValue: 'ZAR' },
    status: { type: DataTypes.ENUM('pending','paid','failed'), allowNull: false, defaultValue: 'pending' },
    providerPayoutId: { type: DataTypes.STRING, allowNull: true }
  }, { tableName: 'Payouts' });

  Payout.associate = function(models){
    Payout.belongsTo(models.User, { foreignKey: 'tutorId', as: 'tutor' });
  };

  return Payout;
};
