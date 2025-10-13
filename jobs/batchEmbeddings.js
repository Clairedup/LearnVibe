const { Embedding, Content, sequelize } = require('../models');
const embeddingsService = require('../services/embeddings');

async function runBatchEmbed({ batchSize = 50 } = {}){
  // fetch contents that don't have embeddings
  const [results] = await sequelize.query(
    `SELECT c.* FROM "Contents" c LEFT JOIN "Embeddings" e ON e."contentId"=c.id WHERE e.id IS NULL LIMIT ${batchSize}`
  );
  const created = [];
  for (const row of results){
    const text = row.title || row.description || '';
    try{
      const vector = await embeddingsService.embedText(text);
      const emb = await Embedding.create({ contentId: row.id, vector });
      created.push(emb);
    }catch(err){
      console.error('embed_failed', row.id, err.message);
    }
  }
  return created;
}

module.exports = { runBatchEmbed };
