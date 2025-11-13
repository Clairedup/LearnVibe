const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const isPostgres = sequelize.getDialect && sequelize.getDialect() === 'postgres';
  const UUID_DEFAULT = isPostgres ? sequelize.literal('gen_random_uuid()') : DataTypes.UUIDV4;
  const Purchase = sequelize.define('Purchase', {
    id: {
      type: DataTypes.UUID,
      defaultValue: UUID_DEFAULT,
      primaryKey: true
    },
    resource_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    buyer_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    payment_id: {
      type: DataTypes.UUID,
      allowNull: false
    }
  }, {
    tableName: 'purchases',
    timestamps: true
  });

  return Purchase;
};
