'use strict';

module.exports = (sequelize, DataTypes) => {
  const ChatMessage = sequelize.define('ChatMessage', {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    userId: { type: DataTypes.UUID, allowNull: true },
    role: { type: DataTypes.ENUM('user','assistant','system'), allowNull: false },
    content: { type: DataTypes.TEXT, allowNull: false },
    metadata: { type: DataTypes.JSON, allowNull: true }
  }, { tableName: 'ChatMessages' });

  ChatMessage.associate = function(models) {
    ChatMessage.belongsTo(models.User, { foreignKey: 'userId', as: 'user' });
  };

  return ChatMessage;
};
