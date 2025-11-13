const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const isPostgres = sequelize.getDialect && sequelize.getDialect() === 'postgres';
  const UUID_DEFAULT = isPostgres ? sequelize.literal('gen_random_uuid()') : DataTypes.UUIDV4;
  const TYPE_FIELD = isPostgres ? DataTypes.ENUM('booking','resource') : DataTypes.STRING;
  const TYPE_VALIDATION = isPostgres ? {} : { validate: { isIn: [['booking','resource']] } };
  const STATUS_FIELD = isPostgres ? DataTypes.ENUM('pending','completed','failed') : DataTypes.STRING;
  const STATUS_VALIDATION = isPostgres ? {} : { validate: { isIn: [['pending','completed','failed']] } };

  const Payment = sequelize.define('Payment', {
    id: {
      type: DataTypes.UUID,
      defaultValue: UUID_DEFAULT,
      primaryKey: true
    },
    booking_id: {
      type: DataTypes.UUID,
      allowNull: true
    },
    // optional resource purchase linkage
    resource_id: {
      type: DataTypes.UUID,
      allowNull: true
    },
    // buyer for resource purchases or student for bookings
    buyer_id: {
      type: DataTypes.UUID,
      allowNull: true
    },
    // payment type: booking or resource
    type: Object.assign({ type: TYPE_FIELD, allowNull: false, defaultValue: 'booking' }, TYPE_VALIDATION),
    tutor_amount: {
      type: DataTypes.DECIMAL(10,2),
      allowNull: false
    },
    platform_amount: {
      type: DataTypes.DECIMAL(10,2),
      allowNull: false
    },
    total_amount: {
      type: DataTypes.DECIMAL(10,2),
      allowNull: false
    },
    status: Object.assign({ type: STATUS_FIELD, allowNull: false, defaultValue: 'pending' }, STATUS_VALIDATION),
    timestamp: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    }
  }, {
    tableName: 'payments',
    timestamps: true
  });

  return Payment;
};
