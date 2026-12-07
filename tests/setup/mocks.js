// Never send or print real OTPs in tests. Tests read the code from this fake.
jest.mock('../../src/modules/auth/otp.provider', () => ({
  sendOtp: jest.fn().mockResolvedValue(undefined),
}));