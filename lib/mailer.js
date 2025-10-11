'use strict';

const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.example.com',
  port: process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT) : 587,
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || ''
  }
});

module.exports = {
  sendMail: async (opts) => {
    if (!process.env.SMTP_USER) {
      // no SMTP configured, skip sending
      return Promise.resolve();
    }
    return transporter.sendMail(Object.assign({ from: process.env.SMTP_FROM || 'no-reply@learnvibe.com' }, opts));
  }
};
