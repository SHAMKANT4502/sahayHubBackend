const jwt = require('jsonwebtoken');
const config = require('../src/config/auth');
const { api, resetDb, closeDb, login, User } = require('./helpers');

beforeAll(resetDb);
afterAll(closeDb);

const ME = '/api/v1/users/me';

describe('GET /users/me', () => {
  test('returns 401 UNAUTHENTICATED with no token', async () => {
    const res = await api().get(ME).expect(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });

  test('returns 401 for a garbage token', async () => {
    const res = await api().get(ME).set('Authorization', 'Bearer not.a.token').expect(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });

  test('returns 401 TOKEN_EXPIRED for an expired token', async () => {
    const expired = jwt.sign(
      { role: 'CITIZEN', exp: Math.floor(Date.now() / 1000) - 10 },
      config.jwtAccessSecret,
      { subject: '1' }
    );
    const res = await api().get(ME).set('Authorization', `Bearer ${expired}`).expect(401);
    expect(res.body.error.code).toBe('TOKEN_EXPIRED');
  });

  test('returns the user, with only safe fields', async () => {
    const { accessToken, phone } = await login();
    const res = await api().get(ME).set('Authorization', `Bearer ${accessToken}`).expect(200);

    expect(res.body.user.phone).toBe(`+91${phone}`);
    expect(Object.keys(res.body.user).sort()).toEqual(['id', 'name', 'phone', 'role']);
  });

  test('a disabled user loses access immediately', async () => {
    const { accessToken, phone } = await login();
    await User.update({ isActive: false }, { where: { phone: `+91${phone}` } });

    await api().get(ME).set('Authorization', `Bearer ${accessToken}`).expect(401);
  });
});