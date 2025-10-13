const crypto = require('crypto');
// Try to use OpenAI if API key present, otherwise fallback to deterministic hashing-based vector
const OPENAI_KEY = process.env.OPENAI_API_KEY || null;
let OpenAIClient = null;
if (OPENAI_KEY){
  try{ const OpenAI = require('openai'); OpenAIClient = new OpenAI({ apiKey: OPENAI_KEY }); }catch(e){ OpenAIClient = null; }
}

function deterministicEmbed(text, dim = 64){
  const hash = crypto.createHash('sha256').update(text || '').digest();
  const vec = [];
  for (let i=0;i<dim;i++) vec.push((hash[i % hash.length] || 0)/255);
  return vec;
}

async function embedText(text){
  if (!text) return [];
  if (OpenAIClient){
    try{
      const res = await OpenAIClient.embeddings.create({ model: 'text-embedding-3-small', input: text });
      if (res && res.data && res.data[0] && res.data[0].embedding) return res.data[0].embedding;
    }catch(e){ /* fallback */ }
  }
  return deterministicEmbed(text, 128);
}

module.exports = { embedText, deterministicEmbed };

