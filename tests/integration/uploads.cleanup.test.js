const { Upload, sequelize } = require('../../models');
const fs = require('fs');
const path = require('path');
const { cleanupMultipart } = require('../../jobs/cleanupMultipart');

describe('multipart cleanup job', () => {
  beforeAll(async () => { await sequelize.sync({ force: true }); });
  afterAll(async () => { await sequelize.close(); });

  test('expires stale multipart uploads and deletes parts', async () => {
    const uploadId = `cleanup-test-${Date.now()}`;
    const partDir = path.join(__dirname, '..', '..', 'uploads', 'multipart', uploadId);
    fs.mkdirSync(partDir, { recursive: true });
    fs.writeFileSync(path.join(partDir, '1'), 'p');

    // Create Upload with old updatedAt
    const old = await Upload.create({ uploadId, key: 'c.txt', userId: '1', filename: 'c.txt', status: 'initiated', parts: [] });
    // manually tweak updatedAt to 2 days ago
    const twoDays = new Date(Date.now() - 2 * 24 * 3600 * 1000);
    old.updatedAt = twoDays; old.createdAt = twoDays; await old.save();

    const res = await cleanupMultipart({ ttlHours: 24 });
    expect(res.cleaned).toBeGreaterThanOrEqual(1);

    const up = await Upload.findOne({ where: { uploadId } });
    expect(up.status).toBe('expired');
    expect(fs.existsSync(partDir)).toBe(false);
  });
});
