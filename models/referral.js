"use strict";

module.exports = (sequelize, DataTypes) => {
  const Referral = sequelize.define('Referral', {
    code: { type: DataTypes.STRING, allowNull: false, unique: true },
    referrerId: { type: DataTypes.INTEGER, allowNull: false },
    referredEmail: { type: DataTypes.STRING, allowNull: true },
    redeemedById: { type: DataTypes.INTEGER, allowNull: true },
    rewardGiven: { type: DataTypes.BOOLEAN, defaultValue: false }
  }, {});

  Referral.associate = function(models){
    Referral.belongsTo(models.User, { foreignKey: 'referrerId', as: 'referrer' });
    Referral.belongsTo(models.User, { foreignKey: 'redeemedById', as: 'redeemedBy' });
  }

  return Referral;
};
