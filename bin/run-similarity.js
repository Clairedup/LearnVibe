#!/usr/bin/env node
const { processAll } = require('../workers/similarityWorker');

function parseArgs(){
  const args = {};
  for (let i=2;i<process.argv.length;i++){
    const a = process.argv[i];
    if (a.startsWith('--threshold=')) args.threshold = parseFloat(a.split('=')[1]);
    if (a === '--threshold' && process.argv[i+1]){ args.threshold = parseFloat(process.argv[i+1]); i++; }
  }
  return args;
}

(async ()=>{
  try{
    const opts = parseArgs();
    const res = await processAll({ threshold: typeof opts.threshold === 'number' ? opts.threshold : undefined });
    console.log('Similarity rows created:', res.length);
    process.exit(0);
  }catch(err){
    console.error(err);
    process.exit(2);
  }
})();
