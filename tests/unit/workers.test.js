const watermarkWorker = require('../../workers/watermarkWorker');
const similarityWorker = require('../../workers/similarityWorker');

test('watermark processJob throws for missing file', async () => {
  await expect(watermarkWorker.processJob({ contentId: 'x', filePath: 'nonexistent.pdf' })).rejects.toThrow('file_missing');
});

test('similarity processJob handles empty dataset', async () => {
  // mock Content.findAll to return empty
  const models = require('../../models');
  const origFindAll = models.Content.findAll;
  models.Content.findAll = async () => [];
  await expect(similarityWorker.processJob({})).resolves.toBeUndefined();
  models.Content.findAll = origFindAll;
});
