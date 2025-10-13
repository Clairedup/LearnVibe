const { describe, it, expect } = require('@jest/globals');

// canonical ordering util (same logic as model hook)
function canonicalPair(a,b){
  if (String(a) <= String(b)) return [a,b];
  return [b,a];
}

describe('similarity canonical pairs', ()=>{
  it('orders canonical pair predictably', ()=>{
    const a = 'b'.repeat(8);
    const b = 'a'.repeat(8);
    const [cA, cB] = canonicalPair(a,b);
    expect(cA).toBe(b);
    expect(cB).toBe(a);
  });
  it('preserves order when already canonical', ()=>{
    const a = '1'; const b = '2';
    const [cA, cB] = canonicalPair(a,b);
    expect(cA).toBe(a);
    expect(cB).toBe(b);
  });
});
