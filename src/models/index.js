const { Sequelize } = require('sequelize');
const config = require('../config/database');

const env = process.env.NODE_ENV || 'development';
const { database, username, password, ...options } = config[env];

// 1. Create the connection FIRST
const sequelize = new Sequelize(database, username, password, options);

// 2. THEN load every model
const User = require('./user')(sequelize);
const Organization = require('./organization')(sequelize);
const OtpCode = require('./otp-code')(sequelize);
const RefreshToken = require('./refresh-token')(sequelize);

const models = { User, Organization, OtpCode, RefreshToken };

// 3. Link relationships
Object.values(models).forEach((model) => {
  if (typeof model.associate === 'function') model.associate(models);
});

module.exports = { sequelize, Sequelize, ...models };