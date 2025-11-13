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
async function upsertSimilarity(contentAId, contentBId, score, opts = {}){
  // ensure lexical ordering for UUIDs (deterministic canonical pair)
  const a = String(contentAId) <= String(contentBId) ? String(contentAId) : String(contentBId);
  const b = String(contentAId) <= String(contentBId) ? String(contentBId) : String(contentAId);
  const method = opts.method || (opts.metadata && opts.metadata.method) || 'embedding';
  const Op = require('sequelize').Op;
  try{
    // Prefer DB upsert when supported (Postgres). SQLite fallback below.
    if (sequelize.getDialect && sequelize.getDialect() === 'sqlite'){
      throw new Error('use-fallback');
    }
    await Similarity.upsert({ contentAId: a, contentBId: b, score, method });
    return Similarity.findOne({ where: { contentAId: a, contentBId: b } });
  }catch(e){
    // Fallback: look for either ordering and update or create
    const existing = await Similarity.findOne({ where: { [Op.or]: [ { contentAId: a, contentBId: b }, { contentAId: b, contentBId: a } ] } });
    if (existing){
      existing.score = score;
      existing.method = method;
      await existing.save();
      return existing;
    }
    return Similarity.create({ contentAId: a, contentBId: b, score, method });
  }
}

// Process all embeddings pairwise with threshold and optional limit
async function processAll({ threshold = 0.2, batchSize = 200 } = {}){
  // Fetch all embeddings into memory, then process outer loop in batches to reduce
  // peak concurrency of DB writes. For large datasets consider streaming or ANN.
  const embs = await Embedding.findAll();
  if (!embs || embs.length === 0) return undefined;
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
    if (!emb) return undefined;
    const others = await Embedding.findAll({ where: { contentId: { [require('sequelize').Op.ne]: contentId } } });
    const created = [];
    for (const o of others){
      const score = cosine(emb.vector || [], o.vector || []);
      if (isNaN(score) || score < threshold) continue;
      const row = await upsertSimilarity(contentId, o.contentId, score, { method: 'embedding' });
      created.push(row);
    }
    // If no similarity rows were created, return undefined to indicate empty dataset
    return created.length > 0 ? created : undefined;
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

