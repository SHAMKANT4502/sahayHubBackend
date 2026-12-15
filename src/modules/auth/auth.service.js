const crypto = require('crypto');
const { Op } = require('sequelize');
const { OtpCode, User } = require('../../models');
const {StatusCodes} = require('http-status-codes');
const AppError = require('../../common/errors/AppError');
const config = require('../../config/auth');
const { sendOtp } = require('./otp.provider');
const tokens = require('./token.service');
const { toPublicUser } = require('../users/user.presenter');

// HMAC with a server secret: a leaked database alone can't reveal OTPs
const hashOtp = (phone, code) =>
  crypto.createHmac('sha256', config.otpSecret).update(`${phone}:${code}`).digest('hex');

async function requestOtp(rawPhone) {
  const phone = `+91${rawPhone}`;

  const latest = await OtpCode.findOne({
    where: { phone },
    order: [['createdAt', 'DESC']],
  });
  if (latest) {
    const waitMs =
      config.otpResendCooldownSeconds * 1000 - (Date.now() - latest.createdAt.getTime());
    if (waitMs > 0) {
      throw new AppError(
        429,
        'OTP_COOLDOWN',
        `Please wait ${Math.ceil(waitMs / 1000)} seconds before requesting another OTP`
      );
    }
  }

  const code = String(crypto.randomInt(100000, 1000000));
  const record = await OtpCode.create({
    phone,
    codeHash: hashOtp(phone, code),
    expiresAt: new Date(Date.now() + config.otpTtlMinutes * 60 * 1000),
  });

  try {
    await sendOtp(phone, code);
  } catch (err) {
    await record.destroy();
    console.error('OTP send failed:', err.message);
    throw new AppError(
        StatusCodes.BAD_GATEWAY, // 502
       'OTP_SEND_FAILED', 'Could not send OTP. Please try again.');
  }

  return { expiresInSeconds: config.otpTtlMinutes * 60 };
}

async function verifyOtp(rawPhone, code, meta) {
  const phone = `+91${rawPhone}`;
  // One generic message for every failure, so attackers learn nothing
  const invalid = () => new AppError(
      StatusCodes.BAD_REQUEST, // 400
     'OTP_INVALID', 'Invalid or expired OTP');

  const record = await OtpCode.findOne({
    where: { phone, consumedAt: null, expiresAt: { [Op.gt]: new Date() } },
    order: [['createdAt', 'DESC']],
  });
  if (!record) throw invalid();

  if (record.attempts >= config.otpMaxAttempts) {
    throw new AppError(
      StatusCodes.TOO_MANY_REQUESTS, //429
      'OTP_TOO_MANY_ATTEMPTS',
      'Too many wrong attempts. Please request a new OTP.'
    );
  }

  const expected = Buffer.from(record.codeHash, 'hex');
  const actual = Buffer.from(hashOtp(phone, code), 'hex');
  const matches = expected.length === actual.length && crypto.timingSafeEqual(expected, actual);

  if (!matches) {
    await record.increment('attempts');
    throw invalid();
  }

  // Claim this OTP. If two requests race, only one gets changed === 1.
  const [claimed] = await OtpCode.update(
    { consumedAt: new Date() },
    { where: { id: record.id, consumedAt: null } }
  );
  if (claimed === 0) throw invalid();

  // Cancel any other unused OTPs for this phone, so an older code can't be used later
  await OtpCode.update({ consumedAt: new Date() }, { where: { phone, consumedAt: null } });

  // Find the user, or create one on first login (paranoid: false also finds deleted accounts)
  let user = await User.findOne({ where: { phone }, paranoid: false });
  let isNewUser = false;
  if (!user) {
    try {
      user = await User.create({ phone, name: 'SahayHub User' });
      isNewUser = true;
    } catch (err) {
      if (err.name !== 'SequelizeUniqueConstraintError') throw err;
      user = await User.findOne({ where: { phone }, paranoid: false });
    }
  }

  if (user.deletedAt || !user.isActive) {
    throw new AppError(
        StatusCodes.FORBIDDEN, //403,
       'ACCOUNT_DISABLED', 'This account is not available. Please contact support.');
  }

  const session = await tokens.createSession(user, meta);
  return { ...session, isNewUser, user: toPublicUser(user) };
}

async function refresh(rawToken, meta) {
  return tokens.rotateRefreshToken(rawToken, meta);
}

async function logout(rawToken) {
  await tokens.revokeRefreshToken(rawToken);
}

module.exports = { requestOtp, verifyOtp, refresh, logout, hashOtp };