try{
  const cron = require('node-cron');
  const verify = require('./verifyUploads');

  // run verification daily at 2:30am by default (cron expression can be from env)
  const expr = process.env.VERIFY_CRON || '30 2 * * *';
  cron.schedule(expr, async () => {
    try{ await verify.runOnce(); }catch(e){ console.error('verify cron failed', e); }
  });

  // sample scheduled cleanup job
  // cron.schedule('0 4 * * *', async () => { /* cleanup */ });
}catch(e){ console.warn('node-cron not installed or scheduler disabled', e.message || e); }
