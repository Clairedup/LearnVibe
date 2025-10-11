const crypto = require('crypto');

// simple trigram-based Jaccard similarity for filenames/titles
function trigrams(s){
  s = s.toLowerCase();
  const t = new Set();
  for (let i=0;i<s.length-2;i++) t.add(s.slice(i,i+3));
  return t;
}

function jaccard(a,b){
  const A = trigrams(a);
  const B = trigrams(b);
  const inter = [...A].filter(x => B.has(x)).length;
  const union = new Set([...A, ...B]).size;
  return union === 0 ? 0 : inter/union;
}

module.exports = { jaccard };
