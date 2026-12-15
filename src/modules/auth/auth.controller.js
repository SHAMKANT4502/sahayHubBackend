const authService = require('./auth.service');
const {StatusCodes} = require('http-status-codes');

const meta = (req) => ({ ip: req.ip, userAgent: req.get('user-agent') });

async function requestOtp(req, res) {
  const result = await authService.requestOtp(req.body.phone);
  res.status(StatusCodes.OK).json({ message: 'OTP sent', ...result });
}

async function verifyOtp(req, res) {
  const result = await authService.verifyOtp(req.body.phone, req.body.otp, meta(req));
  res.status(StatusCodes.OK).json(result);
}

async function refresh(req, res) {
  const result = await authService.refresh(req.body.refreshToken, meta(req));
  res.status(StatusCodes.OK).json(result);
}

async function logout(req, res) {
  await authService.logout(req.body.refreshToken);
  res.status(StatusCodes.OK).json({ message: 'Logged out' });
}

module.exports = { requestOtp, verifyOtp, refresh, logout };