const crypto = require('crypto');
const request = require('supertest');
const app = require('../src/app');
const { sequelize, User, Organization, OtpCode, RefreshToken } = require('../src/models');
const { sendOtp } = require('../src/modules/auth/otp.provider');

const api = () => request(app);

// A valid random Indian mobile number: first digit 6-9, then 9 more digits
const randomPhone = () =>
  String(crypto.randomInt(6, 10)) + String(crypto.randomInt(0, 1e9)).padStart(9, '0');

// The OTP code from the most recent (fake) send
const lastOtp = () => sendOtp.mock.calls[sendOtp.mock.calls.length - 1][1];

// SAFETY: never wipe a database that isn't a test database
async function resetDb() {
  const name = sequelize.config.database;
  if (!name.endsWith('_test')) {
    throw new Error(`Refusing to run tests against database "${name}"`);
  }
  // Children first, because of foreign keys
  await RefreshToken.destroy({ where: {}, force: true });
  await Organization.destroy({ where: {}, force: true });
  await OtpCode.destroy({ where: {}, force: true });
  await User.destroy({ where: {}, force: true });
}

const closeDb = () => sequelize.close();

// Pretend the last OTP was requested 2 minutes ago, so we can request another one
const skipCooldown = (phone) =>
  sequelize.query(
    'UPDATE otp_codes SET created_at = created_at - INTERVAL 2 MINUTE WHERE phone = ?',
    { replacements: [`+91${phone}`] }
  );

// Pretend the last OTP expired an hour ago
const expireOtp = (phone) =>
  sequelize.query(
    'UPDATE otp_codes SET expires_at = expires_at - INTERVAL 1 HOUR WHERE phone = ?',
    { replacements: [`+91${phone}`] }
  );

// Full login: request OTP, read it from the fake, verify it
async function login(phone = randomPhone()) {
  await api().post('/api/v1/auth/request-otp').send({ phone }).expect(200);
  const res = await api()
    .post('/api/v1/auth/verify-otp')
    .send({ phone, otp: lastOtp() })
    .expect(200);
  return { phone, ...res.body };
}

module.exports = {
  api, randomPhone, lastOtp, resetDb, closeDb, skipCooldown, expireOtp, login,
  sendOtp, User, OtpCode, RefreshToken,
};