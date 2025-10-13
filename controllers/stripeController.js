exports.webhook = async (req, res) => {
  try{
    const event = req.body;
  // stripe webhook received - handled
    // record minimal info to Transactions table if present
    try{ const { Transaction } = require('../models'); if (Transaction && event.data && event.data.object){ await Transaction.create({ userId: null, amountCents: Math.round((event.data.object.amount||0)), currency: event.data.object.currency || 'usd', stripeId: event.id }); } }catch(e){}
    res.json({ received: true });
  }catch(e){ console.error(e); res.status(400).json({ error: 'invalid' }); }
};
