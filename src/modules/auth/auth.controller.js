const authService = require('./auth.service');

async function requestOtp(req, res) {
  const result = await authService.requestOtp(req.body.phone);
  res.status(200).json({ message: 'OTP sent', ...result });
}

module.exports = { requestOtp };