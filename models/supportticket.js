"use strict";

module.exports = (sequelize, DataTypes) => {
  const SupportTicket = sequelize.define('SupportTicket', {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    userId: { type: DataTypes.UUID, allowNull: true },
    email: { type: DataTypes.STRING, allowNull: false },
    subject: { type: DataTypes.STRING, allowNull: false },
    message: { type: DataTypes.TEXT, allowNull: false },
    status: { type: DataTypes.ENUM('open','closed','in-progress'), defaultValue: 'open' }
  }, { tableName: 'SupportTickets' });

  SupportTicket.associate = function(models){
    SupportTicket.belongsTo(models.User, { foreignKey: 'userId', as: 'user' });
  }

  return SupportTicket;
};
