const usersController = require('../../controllers/usersController');

test('usersController.create returns 400 when email missing', async () => {
  const req = { body: { name: 'a' } };
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
  await usersController.create(req, res);
  expect(res.status).toHaveBeenCalledWith(400);
});
