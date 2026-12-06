async function sendOtp(phone, code) {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('No SMS provider configured');
  }
  console.log(`[DEV OTP] ${phone}: ${code}`);
}

module.exports = { sendOtp };