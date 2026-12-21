const { DataTypes, Model } = require('sequelize');

module.exports = (sequelize) => {
  class User extends Model {
    static associate(models) {
      User.hasMany(models.Organization, { foreignKey: 'ownerId', as: 'ownedOrgs' });
    }
  }

  User.init(
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        autoIncrement: true,
        primaryKey: true,
      },
      name: { type: DataTypes.STRING(100), allowNull: false },
      email: { type: DataTypes.STRING(255), allowNull: true, unique: true },
      phone: { type: DataTypes.STRING(20), allowNull: false, unique: true },
      passwordHash: { type: DataTypes.STRING(255), allowNull: true },
      role: {
        type: DataTypes.ENUM('CITIZEN', 'NGO', 'VOLUNTEER', 'ADMIN'),
        allowNull: false,
        defaultValue: 'CITIZEN',
      },
      isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      profileCompletedAt: { type: DataTypes.DATE, allowNull: true },
      lat: { type: DataTypes.DECIMAL(9, 6), allowNull: true },
      lng: { type: DataTypes.DECIMAL(9, 6), allowNull: true },
    },
    {
      sequelize,
      modelName: 'User',
      tableName: 'users',
      paranoid: true,
      defaultScope: {
        attributes: { exclude: ['passwordHash'] },
      },
    }
  );

  return User;
};