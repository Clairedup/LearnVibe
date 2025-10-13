#!/usr/bin/env node
const { runBatchEmbed } = require('../jobs/batchEmbeddings');

(async ()=>{
  try{
    const res = await runBatchEmbed({ batchSize: 100 });
  // Embeddings created (log removed)
    process.exit(0);
  }catch(err){
    console.error(err);
    process.exit(2);
  }
})();
