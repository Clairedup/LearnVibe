const { sequelize, Content, Embedding, Similarity } = require('../../models');
const similarityWorker = require('../../workers/similarityWorker');

describe('similarity upsert integration', ()=>{
  beforeAll(async ()=>{
    await sequelize.sync({ force: true });
    // create two content rows
    await Content.create({ title: 'One' });
    await Content.create({ title: 'Two' });
  });

  test('upsert updates existing similarity row', async ()=>{
    const c = await Content.findAll();
    // create initial embeddings
    await Embedding.create({ contentId: c[0].id, vector: [1,0,0,0] });
    await Embedding.create({ contentId: c[1].id, vector: [1,0,0,0] });

    // run full process
    const created = await similarityWorker.processAll({ threshold: 0 });
    expect(created.length).toBe(1);
    let s = await Similarity.findOne();
    const firstScore = s.score;

    // update second embedding to make it less similar
    const emb2 = await Embedding.findOne({ where: { contentId: c[1].id } });
    emb2.vector = [0,1,0,0];
    await emb2.save();

    // run processJob for content 1 to trigger upsert
    const updated = await similarityWorker.processJob({ data: { contentId: c[0].id, threshold: 0 } });
    // there should be at least one update
    s = await Similarity.findOne();
    expect(s.score).not.toBe(firstScore);
  });
});
