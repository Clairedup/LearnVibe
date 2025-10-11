"use strict";

module.exports = (sequelize, DataTypes) => {
  const AnalyticsEvent = sequelize.define('AnalyticsEvent', {
    eventType: { type: DataTypes.STRING, allowNull: false },
    userId: { type: DataTypes.INTEGER, allowNull: true },
    metadata: { type: DataTypes.JSON, allowNull: true }
  }, {});

  AnalyticsEvent.associate = function(models){
    AnalyticsEvent.belongsTo(models.User, { foreignKey: 'userId' });
  }

  return AnalyticsEvent;
};
