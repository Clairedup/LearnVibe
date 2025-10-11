// Embeddings stub: in production, call OpenAI or similar to get vector embeddings for text or file content
const OPENAI_KEY = process.env.OPENAI_API_KEY || null;

async function embedText(text){
  if (OPENAI_KEY){
    try{
      const OpenAI = require('openai');
      const client = new OpenAI({ apiKey: OPENAI_KEY });
      const resp = await client.embeddings.create({ model: 'text-embedding-3-small', input: text });
      return resp.data[0].embedding;
    }catch(e){ console.warn('OpenAI embedding failed, falling back'); }
  }
  // fallback deterministic vector
  const hash = require('crypto').createHash('sha256').update(text).digest();
  const vec = [];
  for (let i=0;i<16;i++) vec.push(hash.readUInt16BE(i*2)/65535);
  return vec;
}

module.exports = { embedText };
