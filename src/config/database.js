require('dotenv').config();

const base = {
  username: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  dialect: 'mysql',
  logging: false,
  define: {
    underscored: true, // createdAt in code becomes created_at in MySQL
    timestamps: true,
  },
};

module.exports = {
  development: { ...base, logging: console.log },
  test: { ...base, database: process.env.DB_NAME_TEST || 'sahayhub_test', logging: false },
  production: { ...base },
};