exports.sendEmail = async (to, subject, text) => {
  // stubbed mailer: log and return
  // sendEmail stub - no-op in test environment
  return true;
};

exports.sendInApp = async (userId, type, message, payload) => {
  // create an in-app notification record in DB if Notification model exists
  try{ const { Notification } = require('../models'); if (Notification) await Notification.create({ userId, type, message, payload }); }catch(e){}
  return true;
};

exports.notifyUserById = async (userId, type, message, payload) => { return exports.sendInApp(userId,type,message,payload); };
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
