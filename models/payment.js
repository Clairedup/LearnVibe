'use strict';

module.exports = (sequelize, DataTypes) => {
  const Payment = sequelize.define('Payment', {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    userId: { type: DataTypes.UUID, allowNull: false },
    amount: { type: DataTypes.INTEGER, allowNull: false },
    currency: { type: DataTypes.STRING, allowNull: false, defaultValue: 'ZAR' },
    provider: { type: DataTypes.STRING, allowNull: true },
    providerPaymentId: { type: DataTypes.STRING, allowNull: true },
    status: { type: DataTypes.ENUM('pending','succeeded','failed'), allowNull: false, defaultValue: 'pending' }
  }, { tableName: 'Payments' });

  Payment.associate = function(models){
    Payment.belongsTo(models.User, { foreignKey: 'userId', as: 'user' });
  }

  return Payment;
};
