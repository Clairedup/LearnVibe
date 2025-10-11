const { Notification, User } = require('../models');
const mailer = require('../lib/mailer');

async function sendInApp(userId, type, message, metadata = {}){
  try{
    return await Notification.create({ userId, type, message, metadata });
  }catch(e){ console.warn('In-app notification failed', e); }
}

async function sendEmail(toEmail, subject, html){
  try{
    await mailer.sendMail({ to: toEmail, subject, html });
  }catch(e){ console.warn('Email send failed', e.message || e); }
}

async function notifyUserById(userId, type, message, metadata = {}){
  try{
    const n = await sendInApp(userId, type, message, metadata);
    const user = await User.findByPk(userId);
    if (user && user.email){
      await sendEmail(user.email, `[LearnVibe] ${type}`, `<p>${message}</p>`);
    }
    return n;
  }catch(e){ console.warn('notifyUserById failed', e); }
}

module.exports = { sendInApp, sendEmail, notifyUserById };
