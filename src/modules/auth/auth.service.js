const crypto = require('crypto');
const { OtpCode } = require('../../models');
const AppError = require('../../common/errors/AppError');
const config = require('../../config/auth');
const { sendOtp } = require('./otp.provider');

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

  const code = String(crypto.randomInt(100000, 1000000)); // cryptographically random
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
    throw new AppError(502, 'OTP_SEND_FAILED', 'Could not send OTP. Please try again.');
  }

  return { expiresInSeconds: config.otpTtlMinutes * 60 };
}

module.exports = { requestOtp, hashOtp };