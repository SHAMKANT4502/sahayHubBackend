const { z } = require('zod');

const phone = z
  .string()
  .trim()
  .regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number');

const requestOtpSchema = z.object({ phone });

const verifyOtpSchema = z.object({
  phone,
  otp: z.string().trim().regex(/^\d{6}$/, 'OTP must be 6 digits'),
});

const refreshSchema = z.object({
  refreshToken: z.string().min(20).max(200),
});

module.exports = { requestOtpSchema, verifyOtpSchema, refreshSchema };