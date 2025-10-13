test('similarity worker module loads', async () => {
  const q = require('../../workers/similarityWorker');
  expect(q).toBeDefined();
});
