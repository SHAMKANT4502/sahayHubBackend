const {
  api, randomPhone, lastOtp, resetDb, closeDb, skipCooldown, expireOtp, login,
  sendOtp, User, OtpCode, RefreshToken,
} = require('./helpers');

beforeAll(resetDb);
afterAll(closeDb);

const REQUEST = '/api/v1/auth/request-otp';
const VERIFY = '/api/v1/auth/verify-otp';
const REFRESH = '/api/v1/auth/refresh';
const LOGOUT = '/api/v1/auth/logout';

describe('POST /request-otp', () => {
  test('sends a 6-digit OTP for a valid phone', async () => {
    const phone = randomPhone();
    const res = await api().post(REQUEST).send({ phone }).expect(200);

    expect(res.body.expiresInSeconds).toBe(300);
    expect(sendOtp).toHaveBeenCalledWith(`+91${phone}`, expect.stringMatching(/^\d{6}$/));
    expect(JSON.stringify(res.body)).not.toContain(lastOtp()); // the code never appears in the response
  });

  test('rejects an invalid phone with 400', async () => {
    const res = await api().post(REQUEST).send({ phone: '123' }).expect(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(sendOtp).not.toHaveBeenCalled();
  });

  test('blocks a second request within the cooldown (429)', async () => {
    const phone = randomPhone();
    await api().post(REQUEST).send({ phone }).expect(200);
    const res = await api().post(REQUEST).send({ phone }).expect(429);
    expect(res.body.error.code).toBe('OTP_COOLDOWN');
  });

  test('stores a hash, never the OTP itself', async () => {
    const phone = randomPhone();
    await api().post(REQUEST).send({ phone }).expect(200);
    const row = await OtpCode.findOne({ where: { phone: `+91${phone}` } });

    expect(row.codeHash).toHaveLength(64);
    expect(row.codeHash).not.toBe(lastOtp());
  });

  test('returns 502 and removes the OTP when sending fails', async () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    sendOtp.mockRejectedValueOnce(new Error('sms provider down'));
    const phone = randomPhone();

    const res = await api().post(REQUEST).send({ phone }).expect(502);
    expect(res.body.error.code).toBe('OTP_SEND_FAILED');
    expect(await OtpCode.count({ where: { phone: `+91${phone}` } })).toBe(0);
    spy.mockRestore();
  });
});

describe('POST /verify-otp', () => {
  test('creates a new user and returns tokens on first login', async () => {
    const result = await login();

    expect(result.isNewUser).toBe(true);
    expect(result.accessToken).toEqual(expect.any(String));
    expect(result.refreshToken).toEqual(expect.any(String));
    expect(result.tokenType).toBe('Bearer');
    expect(result.user.role).toBe('CITIZEN');
    expect(result.user).not.toHaveProperty('passwordHash');
  });

  test('a returning user is not marked new, and keeps the same id', async () => {
    const first = await login();
    await skipCooldown(first.phone);

    await api().post(REQUEST).send({ phone: first.phone }).expect(200);
    const res = await api()
      .post(VERIFY)
      .send({ phone: first.phone, otp: lastOtp() })
      .expect(200);

    expect(res.body.isNewUser).toBe(false);
    expect(res.body.user.id).toBe(first.user.id);
  });

  test('a wrong OTP is rejected and the attempt is counted', async () => {
    const phone = randomPhone();
    await api().post(REQUEST).send({ phone }).expect(200);

    const res = await api().post(VERIFY).send({ phone, otp: '000000' }).expect(400);
    expect(res.body.error.code).toBe('OTP_INVALID');

    const row = await OtpCode.findOne({ where: { phone: `+91${phone}` } });
    expect(row.attempts).toBe(1);
  });

  test('an OTP cannot be used twice', async () => {
    const { phone } = await login();
    const res = await api().post(VERIFY).send({ phone, otp: lastOtp() }).expect(400);
    expect(res.body.error.code).toBe('OTP_INVALID');
  });

  test('an expired OTP is rejected', async () => {
    const phone = randomPhone();
    await api().post(REQUEST).send({ phone }).expect(200);
    await expireOtp(phone);

    const res = await api().post(VERIFY).send({ phone, otp: lastOtp() }).expect(400);
    expect(res.body.error.code).toBe('OTP_INVALID');
  });

  test('after 5 wrong attempts even the correct OTP is locked out (429)', async () => {
    const phone = randomPhone();
    await api().post(REQUEST).send({ phone }).expect(200);
    const correct = lastOtp();

    for (let i = 0; i < 5; i += 1) {
      await api().post(VERIFY).send({ phone, otp: '000000' }).expect(400);
    }

    const res = await api().post(VERIFY).send({ phone, otp: correct }).expect(429);
    expect(res.body.error.code).toBe('OTP_TOO_MANY_ATTEMPTS');
  });

  test('rejects an OTP that is not 6 digits', async () => {
    const res = await api()
      .post(VERIFY)
      .send({ phone: randomPhone(), otp: '12' })
      .expect(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  test('a disabled account cannot log in (403)', async () => {
    const { phone } = await login();
    await User.update({ isActive: false }, { where: { phone: `+91${phone}` } });
    await skipCooldown(phone);

    await api().post(REQUEST).send({ phone }).expect(200);
    const res = await api().post(VERIFY).send({ phone, otp: lastOtp() }).expect(403);
    expect(res.body.error.code).toBe('ACCOUNT_DISABLED');
  });
});

describe('POST /refresh and /logout', () => {
  test('refresh returns a new pair of tokens', async () => {
    const { refreshToken } = await login();
    const res = await api().post(REFRESH).send({ refreshToken }).expect(200);

    expect(res.body.accessToken).toEqual(expect.any(String));
    expect(res.body.refreshToken).not.toBe(refreshToken); // rotation
  });

  test('reusing an old refresh token ends all sessions', async () => {
    const { refreshToken } = await login();
    const first = await api().post(REFRESH).send({ refreshToken }).expect(200);

    const replay = await api().post(REFRESH).send({ refreshToken }).expect(401);
    expect(replay.body.error.code).toBe('REFRESH_TOKEN_REUSED');

    // the newest token must be dead too
    await api().post(REFRESH).send({ refreshToken: first.body.refreshToken }).expect(401);
  });

  test('logout revokes the refresh token', async () => {
    const { refreshToken } = await login();
    await api().post(LOGOUT).send({ refreshToken }).expect(200);
    await api().post(REFRESH).send({ refreshToken }).expect(401);
  });

  test('a made-up refresh token is rejected', async () => {
    const res = await api()
      .post(REFRESH)
      .send({ refreshToken: 'x'.repeat(40) })
      .expect(401);
    expect(res.body.error.code).toBe('INVALID_REFRESH_TOKEN');
  });

  test('only a hash of the refresh token is stored', async () => {
    const { refreshToken, user } = await login();
    const row = await RefreshToken.findOne({ where: { userId: user.id } });

    expect(row.tokenHash).toHaveLength(64);
    expect(row.tokenHash).not.toBe(refreshToken);
  });
});