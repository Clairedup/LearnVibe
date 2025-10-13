const rolesController = require('../../controllers/rolesController');
const models = require('../../models');

describe('rolesController', ()=>{
  test('requestRole returns 400 when no role', async ()=>{
    const req = { body: {}, user: { id: 'u1' } };
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    await rolesController.requestRole(req, res);
    expect(res.status).toHaveBeenCalledWith(400);
  });

  test('assignRole returns 400 when missing fields', async ()=>{
    const req = { body: {} };
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    await rolesController.assignRole(req, res);
    expect(res.status).toHaveBeenCalledWith(400);
  });
});
