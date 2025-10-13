'use strict';

const bcrypt = require('bcrypt');

module.exports = (sequelize, DataTypes) => {
  const User = sequelize.define('User', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    name: {
      type: DataTypes.STRING,
      allowNull: true
    },
    email: {
      // encrypted at rest
      type: DataTypes.TEXT,
      allowNull: false,
      unique: true,
      validate: { notEmpty: true }
    },
    emailHash: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true
    },
    password: {
      type: DataTypes.STRING,
      allowNull: false
    },
    role: {
      type: DataTypes.ENUM('admin','teacher','student'),
      allowNull: false,
      defaultValue: 'student'
    },
    verified: {
      type: DataTypes.BOOLEAN,
      defaultValue: false
    }
    ,
    tosAcceptedAt: {
      type: DataTypes.DATE,
      allowNull: true
    }
  }, {
    tableName: 'Users',
    hooks: {
      // Run before validation so we can populate emailHash (required) before
      // Sequelize performs its not-null validation.
      beforeValidate: async (user) => {
        if (user.password) {
          const salt = await bcrypt.genSalt(10);
          user.password = await bcrypt.hash(user.password, salt);
        }
        // encrypt email if provided
        try{
          const { encrypt } = require('../lib/cryptoUtil');
          const crypto = require('crypto');
          if (user.email){
            const lower = user.email.toLowerCase();
            user.emailHash = crypto.createHash('sha256').update(lower).digest('hex');
            user.email = encrypt(lower);
          }
        }catch(e){ console.warn('Email encryption skipped', e.message || e) }
      }
    }
  });

  User.associate = function(models) {
  User.belongsToMany(models.Subject, { through: models.EnrollmentSubject, foreignKey: 'userId', otherKey: 'subjectId', as: 'subjects' });
    User.belongsToMany(models.School, { through: models.Enrollment, foreignKey: 'userId', as: 'schools' });
  };

  User.prototype.validPassword = async function(password) {
    return bcrypt.compare(password, this.password);
  };

  // helper to get decrypted email
  User.prototype.getEmail = function(){
    try{ const { decrypt } = require('../lib/cryptoUtil'); return decrypt(this.email); }catch(e){ return null }
  }

  return User;
};
