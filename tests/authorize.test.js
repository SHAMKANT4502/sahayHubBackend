const authorize = require('../src/common/middleware/authorize');

describe('authorize middleware', () => {
  test('lets a matching role through', () => {
    const next = jest.fn();
    authorize('ADMIN', 'NGO')({ user: { role: 'NGO' } }, {}, next);
    expect(next).toHaveBeenCalledWith(); // called with no error
  });

  test('blocks a different role with 403', () => {
    const next = jest.fn();
    authorize('ADMIN')({ user: { role: 'CITIZEN' } }, {}, next);
    expect(next.mock.calls[0][0].statusCode).toBe(403);
  });

  test('blocks when there is no user', () => {
    const next = jest.fn();
    authorize('ADMIN')({}, {}, next);
    expect(next.mock.calls[0][0].statusCode).toBe(403);
  });
});