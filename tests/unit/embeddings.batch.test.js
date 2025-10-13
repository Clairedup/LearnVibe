const { sequelize, Content, Embedding, Similarity } = require('../../models');
const batch = require('../../jobs/batchEmbeddings');
const similarityWorker = require('../../workers/similarityWorker');

jest.mock('../../services/embeddings', () => ({
  embedText: jest.fn((text)=>{
    // deterministic simple embedding: char codes normalized
    const v = Array.from({length:8}).map((_,i)=> ((text.charCodeAt(i%text.length)||0) % 10) / 10 );
    return Promise.resolve(v);
  })
}));

describe('Embeddings batch job and similarity worker', ()=>{
  beforeAll(async ()=>{
    await sequelize.sync({ force: true });
    // create some content rows
    await Content.create({ title: 'Alpha', description: 'First' });
    await Content.create({ title: 'Beta', description: 'Second' });
    await Content.create({ title: 'Gamma', description: 'Third' });
  });

  test('batch embeds unembedded content', async ()=>{
    const created = await batch.runBatchEmbed({ batchSize: 10 });
    const all = await Embedding.findAll();
    expect(all.length).toBe(3);
    for (const e of all){ expect(Array.isArray(e.vector)).toBe(true); }
  });

  test('similarity worker computes pairwise similarities', async ()=>{
    // clear similarities
    await Similarity.destroy({ where: {} });
    const rows = await similarityWorker.processAll();
    // for 3 items, expect 3 pairs
    expect(rows.length).toBe(3);
    // scores should be numbers between -1 and 1
    for (const r of rows){ expect(typeof r.score).toBe('number'); expect(r.score <= 1 && r.score >= -1).toBe(true); }
  });
});
