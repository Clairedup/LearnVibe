const schoolsController = require('../../controllers/schoolsController');
const enrollmentsController = require('../../controllers/enrollmentsController');

test('schoolsController.create returns 400 when name missing', async () => {
  const req = { body: {} };
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
  await schoolsController.create(req, res);
  expect(res.status).toHaveBeenCalledWith(400);
});

test('enrollmentsController.create returns 400 when missing fields', async () => {
  const req = { body: {} };
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
  await enrollmentsController.create(req, res);
  expect(res.status).toHaveBeenCalledWith(400);
});
