const storage = require('../../services/storage');

test('createMultipart and presignPart local fallback', async () => {
  const key = 'large-file.dat';
  const uploadId = await storage.createMultipart(key);
  expect(uploadId).toBeDefined();
  const partUrl = await storage.presignPart(key, uploadId, 1);
  expect(partUrl).toBeDefined();
});

test('completeMultipart assembles parts (throws if missing)', async () => {
  const key = 'assemble-test.dat';
  const uploadId = await storage.createMultipart(key);
  // no parts exist, should throw
  await expect(storage.completeMultipart(key, uploadId, [{ partNumber: 1 }])).rejects.toThrow();
});
