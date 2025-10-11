"use strict";

const { SupportTicket } = require('../models');
const mailer = require('../lib/mailer');

exports.create = async (req, res) => {
  try{
    const { email, subject, message } = req.body;
    if (!email || !subject || !message) return res.status(400).json({ error: 'Missing fields' });
    const ticket = await SupportTicket.create({ userId: req.user && req.user.id, email, subject, message });
    // notify ops email
  try{ await mailer.sendMail({ to: process.env.SUPPORT_EMAIL || 'support@example.com', subject: `Support ticket: ${subject}`, text: `${message}\n\nFrom: ${email}` }); }catch(e){ /* ignore */ }
  try{ const { sendInApp } = require('../services/notification'); await sendInApp(null, 'support_ticket', `New support ticket: ${subject}`, { ticketId: ticket.id, email }); }catch(e){}
    return res.status(201).json(ticket);
  }catch(err){ console.error(err); return res.status(500).json({ error: 'Internal error' }); }
}

exports.list = async (req, res) => {
  try{
    const tickets = await SupportTicket.findAll({ order: [['createdAt','DESC']] });
    return res.json(tickets);
  }catch(err){ console.error(err); return res.status(500).json({ error: 'Internal error' }); }
}

exports.update = async (req, res) => {
  try{
    const { id } = req.params;
    const { status } = req.body;
    const ticket = await SupportTicket.findByPk(id);
    if (!ticket) return res.status(404).json({ error: 'Ticket not found' });
    ticket.status = status || ticket.status;
    await ticket.save();
    return res.json(ticket);
  }catch(err){ console.error(err); return res.status(500).json({ error: 'Internal error' }); }
}
