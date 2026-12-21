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

const bearer = (token) => ({ Authorization: `Bearer ${token}` });

describe('PATCH /users/me', () => {
  test('requires login (401)', async () => {
    const res = await api().patch(ME).send({ name: 'Asha Patel' }).expect(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });

  test('a brand-new user starts with an incomplete profile', async () => {
    const { accessToken } = await login();
    const res = await api().get(ME).set(bearer(accessToken)).expect(200);
    expect(res.body.user.profileComplete).toBe(false);
  });

  test('saves the name, cleans the spaces and completes the profile', async () => {
    const { accessToken } = await login();
    const res = await api()
      .patch(ME)
      .set(bearer(accessToken))
      .send({ name: '  Asha    Patel ' })
      .expect(200);

    expect(res.body.user.name).toBe('Asha Patel');
    expect(res.body.user.profileComplete).toBe(true);

    const again = await api().get(ME).set(bearer(accessToken)).expect(200);
    expect(again.body.user.name).toBe('Asha Patel');
  });

  test.each([
    ['Hindi', 'शमकांत पाटिल'],
    ['Gujarati', 'શમકાંત પટેલ'],
    ['apostrophe and hyphen', "Mary-Anne O'Neil"],
  ])('accepts a %s name', async (_label, name) => {
    const { accessToken } = await login();
    const res = await api().patch(ME).set(bearer(accessToken)).send({ name }).expect(200);
    expect(res.body.user.name).toBe(name);
  });

  test.each([
    ['empty', ''],
    ['one character', 'A'],
    ['61 characters', 'x'.repeat(61)],
    ['digits', 'Asha123'],
    ['HTML', '<b>Asha</b>'],
    ['only spaces', '    '],
  ])('rejects a name that is %s', async (_label, name) => {
    const { accessToken } = await login();
    const res = await api().patch(ME).set(bearer(accessToken)).send({ name }).expect(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  test('requires a name', async () => {
    const { accessToken } = await login();
    const res = await api().patch(ME).set(bearer(accessToken)).send({}).expect(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  test('rejects fields the user must not change (role, phone)', async () => {
    const { accessToken, phone } = await login();

    await api()
      .patch(ME).set(bearer(accessToken))
      .send({ name: 'Asha Patel', role: 'ADMIN' })
      .expect(400);
    await api()
      .patch(ME).set(bearer(accessToken))
      .send({ name: 'Asha Patel', phone: '9999999999' })
      .expect(400);

    const row = await User.findOne({ where: { phone: `+91${phone}` } });
    expect(row.role).toBe('CITIZEN');
    expect(row.name).toBe('SahayHub User'); // nothing was saved
  });

  test('a later name change keeps the original completion time', async () => {
    const { accessToken, user } = await login();
    await api().patch(ME).set(bearer(accessToken)).send({ name: 'Asha Patel' }).expect(200);

    const fixed = new Date('2026-01-01T00:00:00Z');
    await User.update({ profileCompletedAt: fixed }, { where: { id: user.id } });

    await api().patch(ME).set(bearer(accessToken)).send({ name: 'Asha P Patel' }).expect(200);
    const row = await User.findByPk(user.id);

    expect(row.name).toBe('Asha P Patel');
    expect(row.profileCompletedAt.getTime()).toBe(fixed.getTime());
  });
});