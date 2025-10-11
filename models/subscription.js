'use strict';

module.exports = (sequelize, DataTypes) => {
  const Subscription = sequelize.define('Subscription', {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    userId: { type: DataTypes.UUID, allowNull: false },
    plan: { type: DataTypes.STRING, allowNull: false },
    status: { type: DataTypes.ENUM('active','past_due','cancelled'), allowNull: false, defaultValue: 'active' },
    startsAt: { type: DataTypes.DATE, allowNull: true },
    endsAt: { type: DataTypes.DATE, allowNull: true }
  }, { tableName: 'Subscriptions' });

  Subscription.associate = function(models){
    Subscription.belongsTo(models.User, { foreignKey: 'userId', as: 'user' });
  }

  return Subscription;
};
