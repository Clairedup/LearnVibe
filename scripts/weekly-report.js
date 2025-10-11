#!/usr/bin/env node
require('dotenv').config();
const { sequelize, Content, User, Payment } = require('../models');
const mailer = require('../lib/mailer');

async function run(){
  try{
    // last 7 days
    const uploads = await sequelize.query(`SELECT DATE("createdAt") as day, COUNT(*) as uploads FROM "Contents" WHERE "createdAt" > NOW() - INTERVAL '7 days' GROUP BY DATE("createdAt") ORDER BY day ASC;`, { type: sequelize.QueryTypes.SELECT });
    const newUsers = await sequelize.query(`SELECT DATE("createdAt") as day, COUNT(*) as users FROM "Users" WHERE "createdAt" > NOW() - INTERVAL '7 days' GROUP BY DATE("createdAt") ORDER BY day ASC;`, { type: sequelize.QueryTypes.SELECT });
    const revenue = await sequelize.query(`SELECT DATE("createdAt") as day, SUM("amount") as revenue FROM "Payments" WHERE "status" = 'succeeded' AND "createdAt" > NOW() - INTERVAL '7 days' GROUP BY DATE("createdAt") ORDER BY day ASC;`, { type: sequelize.QueryTypes.SELECT });

    const html = `<h3>Weekly Report</h3><h4>Uploads</h4><pre>${JSON.stringify(uploads,null,2)}</pre><h4>New Users</h4><pre>${JSON.stringify(newUsers,null,2)}</pre><h4>Revenue</h4><pre>${JSON.stringify(revenue,null,2)}</pre>`;

    const admins = (process.env.ADMIN_EMAILS || '').split(',').map(s=>s.trim()).filter(Boolean);
    for (const a of admins){
      try{ await mailer.sendMail({ to: a, subject: 'LearnVibe Weekly Report', html }); }catch(e){ console.warn('Failed to email admin', a, e); }
    }
    console.log('Weekly report sent');
  }catch(e){ console.error('Weekly report failed', e); process.exit(1); }
}

run();
