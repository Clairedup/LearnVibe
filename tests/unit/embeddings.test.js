const { deterministicEmbed, embedText } = require('../../services/embeddings');

test('deterministicEmbed returns vector of expected length', () => {
  const v = deterministicEmbed('hello world', 32);
  expect(Array.isArray(v)).toBe(true);
  expect(v.length).toBe(32);
});

test('embedText fallback returns vector', async () => {
  const v = await embedText('some text for embedding');
  expect(Array.isArray(v)).toBe(true);
  expect(v.length).toBeGreaterThan(0);
});
const { describe, it, expect } = require('@jest/globals');

// A tiny pure function that chooses embedding provider (mocked)
function chooseEmbeddingProvider(config){
  if (config.OPENAI_API_KEY) return 'openai';
  if (config.FALLBACK_EMBEDDINGS) return 'local';
  return 'none';
}

describe('embeddings provider selection', ()=>{
  it('chooses openai when key present', ()=>{
    expect(chooseEmbeddingProvider({ OPENAI_API_KEY: 'x' })).toBe('openai');
  });
  it('falls back to local when requested', ()=>{
    expect(chooseEmbeddingProvider({ FALLBACK_EMBEDDINGS: true })).toBe('local');
  });
  it('returns none when nothing available', ()=>{
    expect(chooseEmbeddingProvider({})).toBe('none');
  });
});
