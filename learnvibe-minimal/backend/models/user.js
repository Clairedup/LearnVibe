const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const isPostgres = sequelize.getDialect && sequelize.getDialect() === 'postgres';
  const UUID_DEFAULT = isPostgres ? sequelize.literal('gen_random_uuid()') : DataTypes.UUIDV4;
  const ROLE_TYPE = isPostgres ? DataTypes.ENUM('student','tutor','admin') : DataTypes.STRING;
  const ROLE_VALIDATION = isPostgres ? {} : { validate: { isIn: [['student','tutor','admin']] } };

  const User = sequelize.define('User', {
    id: {
      type: DataTypes.UUID,
      defaultValue: UUID_DEFAULT,
      primaryKey: true
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      validate: { isEmail: true }
    },
    password_hash: {
      type: DataTypes.STRING,
      allowNull: false
    }
    ,
    role: Object.assign({
      // allow an 'admin' role for management endpoints in the minimal app
      type: ROLE_TYPE,
      allowNull: false,
      defaultValue: 'student'
    }, ROLE_VALIDATION),
    bio: {
      type: DataTypes.TEXT,
      allowNull: true
    }
    ,
    // timestamp set when a legacy SHA256 password was migrated to bcrypt
    migrated_at: {
      type: DataTypes.DATE,
      allowNull: true,
      defaultValue: null
    }
  }, {
    tableName: 'users',
    timestamps: true
  });

  return User;
};
