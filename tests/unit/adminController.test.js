const adminController = require('../../controllers/adminController');

describe('adminController approve/reject', ()=>{
  test('approveContent returns 404 for missing', async ()=>{
    // mock Content.findByPk to return null
    const req = { params: { id: 'nonexistent' }, user: { id: 'u1' } };
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    const orig = require('../../models').Content.findByPk;
    require('../../models').Content.findByPk = async () => null;
    await adminController.approveContent(req, res);
    expect(res.status).toHaveBeenCalledWith(404);
    // restore
    require('../../models').Content.findByPk = orig;
  });
});
