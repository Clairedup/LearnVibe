#!/usr/bin/env node
const { runBatchEmbed } = require('../jobs/batchEmbeddings');

(async ()=>{
  try{
    const res = await runBatchEmbed({ batchSize: 100 });
    console.log('Embeddings created:', res.length);
    process.exit(0);
  }catch(err){
    console.error(err);
    process.exit(2);
  }
})();
