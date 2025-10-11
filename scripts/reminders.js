"use strict";

require('dotenv').config();
const { sequelize, User } = require('../models');
const mailer = require('../lib/mailer');
const { verificationReminder, profileCompletionReminder } = require('../lib/emailTemplates');

async function run(){
  await sequelize.authenticate();

  // Unverified tutors reminder
  const unverifiedTutors = await User.findAll({ where: { role: 'teacher', verified: false } });
  for (const t of unverifiedTutors){
    const mail = verificationReminder({ name: t.name || t.email, appUrl: process.env.APP_URL || 'http://localhost:3000' });
    try{ await mailer.sendMail({ to: t.email, subject: mail.subject, text: mail.text }); console.log('Sent verification reminder to', t.email) }catch(e){ console.error('Mail failed for', t.email, e) }
  }

  // Profile completion: tutors with missing bio/subjects - naive check
  const incomplete = await User.findAll({ where: { role: 'teacher' } });
  for (const t of incomplete){
    // naive: assume users with no bio/shortName need completion - adapt to your schema
    const needs = (!t.bio || t.bio.length < 20) || (!t.profileComplete);
    if (needs){
      const mail = profileCompletionReminder({ name: t.name || t.email, appUrl: process.env.APP_URL || 'http://localhost:3000' });
      try{ await mailer.sendMail({ to: t.email, subject: mail.subject, text: mail.text }); console.log('Sent profile reminder to', t.email) }catch(e){ console.error('Mail failed for', t.email, e) }
    }
  }

  await sequelize.close();
}

if (require.main === module){
  run().catch(err => { console.error(err); process.exit(1); });
}
