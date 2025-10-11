'use strict';

module.exports = (sequelize, DataTypes) => {
  const Notification = sequelize.define('Notification', {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    userId: { type: DataTypes.UUID, allowNull: true },
    type: { type: DataTypes.STRING, allowNull: false },
    message: { type: DataTypes.TEXT, allowNull: false },
    metadata: { type: DataTypes.JSON, allowNull: true },
    read: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false }
  }, { tableName: 'Notifications' });

  Notification.associate = function(models){
    Notification.belongsTo(models.User, { foreignKey: 'userId', as: 'user' });
  }

  return Notification;
};
