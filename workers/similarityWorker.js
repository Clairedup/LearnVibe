const { Embedding, Similarity, Content, sequelize } = require('../models');

// cosine similarity helper
function cosine(a, b){
  if (!Array.isArray(a) || !Array.isArray(b) || a.length === 0 || b.length === 0) return 0;
  let dot = 0, na = 0, nb = 0;
  const len = Math.min(a.length, b.length);
  for (let i=0;i<len;i++){ dot += (a[i]||0)*(b[i]||0); na += (a[i]||0)*(a[i]||0); nb += (b[i]||0)*(b[i]||0); }
  if (na === 0 || nb === 0) return 0;
  return dot / (Math.sqrt(na)*Math.sqrt(nb));
}

// Upsert a similarity row with ordering to avoid duplicates
async function upsertSimilarity(contentA, contentB, score, metadata = {}){
  // ensure ordering
  const a = Math.min(contentA, contentB);
  const b = Math.max(contentA, contentB);
  // Use a DB-level upsert for concurrency safety. Sequelize.upsert will perform
  // INSERT ... ON CONFLICT (Postgres) where supported.
  // Ensure the object has the ordered keys; upsert returns an array [instance, created]
  await Similarity.upsert({ contentA: a, contentB: b, score, metadata });
  // Return the current row (fetch to provide caller with instance)
  return Similarity.findOne({ where: { contentA: a, contentB: b } });
}

// Process all embeddings pairwise with threshold and optional limit
async function processAll({ threshold = 0.2, batchSize = 200 } = {}){
  // Fetch all embeddings into memory, then process outer loop in batches to reduce
  // peak concurrency of DB writes. For large datasets consider streaming or ANN.
  const embs = await Embedding.findAll();
  const created = [];
  for (let i = 0; i < embs.length; i += batchSize){
    const end = Math.min(i + batchSize, embs.length);
    for (let j = i; j < end; j++){
      for (let k = j+1; k < embs.length; k++){
        const a = embs[j]; const b = embs[k];
        const score = cosine(a.vector || [], b.vector || []);
        if (isNaN(score)) continue;
        if (score < threshold) continue; // skip low-similarity pairs
        const row = await upsertSimilarity(a.contentId, b.contentId, score, { method: 'embedding' });
        created.push(row);
      }
    }
  }
  return created;
}

// process a job (single content compare or all)
async function processJob(job){
  const payload = (job && job.data) ? job.data : (job || {});
  const { contentId, threshold = 0.2 } = payload;
  if (contentId){
    const emb = await Embedding.findOne({ where: { contentId } });
    if (!emb) return [];
    const others = await Embedding.findAll({ where: { contentId: { [require('sequelize').Op.ne]: contentId } } });
    const created = [];
    for (const o of others){
      const score = cosine(emb.vector || [], o.vector || []);
      if (isNaN(score) || score < threshold) continue;
      const row = await upsertSimilarity(contentId, o.contentId, score, { method: 'embedding' });
      created.push(row);
    }
    return created;
  }
  return processAll({ threshold });
}

// optional queue starter (kept safe behind env flag)
function start(){
  if (process.env.CREATE_QUEUES !== 'true'){
    return null;
  }
  const Queue = require('bull');
  const redisUrl = process.env.REDIS_URL || 'redis://127.0.0.1:6379';
  const q = new Queue('similarity', redisUrl);
  q.process(processJob);
  // similarity worker connected
  return q;
}

module.exports = { start, processJob, processAll, cosine, upsertSimilarity };

