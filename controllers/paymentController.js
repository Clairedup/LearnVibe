"use strict";

const { Payment, Commission, User, Transaction, Payout } = require('../models');

const STRIPE_SECRET = process.env.STRIPE_SECRET || null;
let stripe = null;
if (STRIPE_SECRET){
  try{ stripe = require('stripe')(STRIPE_SECRET); }catch(e){ console.warn('stripe package missing or failed to init') }
}

// create payment intent: we support Stripe if configured, otherwise stub
exports.createPaymentIntent = async (req, res) => {
  try{
    const { amount, currency = 'ZAR', provider = 'stripe', tutorId } = req.body;
    if (!amount) return res.status(400).json({ error: 'Missing amount' });

    const payment = await Payment.create({ userId: req.user.id, amount, currency, provider, status: 'pending' });

    if (provider === 'stripe' && stripe){
      const intent = await stripe.paymentIntents.create({ amount, currency: currency.toLowerCase(), metadata: { paymentId: payment.id, tutorId } });
      return res.json({ paymentId: payment.id, clientSecret: intent.client_secret });
    }

    // fallback: return test client secret
    return res.json({ paymentId: payment.id, clientSecret: 'test_client_secret' });
  }catch(err){ console.error(err); return res.status(500).json({ error: 'Internal error' }); }
}

// webhook endpoint (Stripe or generic)
exports.webhook = async (req, res) => {
  try{
    const event = req.body;

    // Stripe signature verification if running with stripe and stripe webhook secret configured
    if (stripe && process.env.STRIPE_WEBHOOK_SECRET){
      const sig = req.headers['stripe-signature'];
      try{
        const raw = req.rawBody || req.body; // note: ensure raw body middleware
        const stripeEvent = stripe.webhooks.constructEvent(raw, sig, process.env.STRIPE_WEBHOOK_SECRET);
        // handle payment_intent.succeeded
        if (stripeEvent.type === 'payment_intent.succeeded'){
          const pi = stripeEvent.data.object;
          const paymentId = pi.metadata && pi.metadata.paymentId;
          const tutorId = pi.metadata && pi.metadata.tutorId;
          if (paymentId){
            const payment = await Payment.findByPk(paymentId);
            if (payment){
              payment.status = 'succeeded'; await payment.save();
              // transaction log for payer
              await Transaction.create({ userId: payment.userId, type: 'payment', amount: payment.amount, currency: payment.currency, metadata: { provider: 'stripe', providerPaymentId: pi.id } });
              // compute tutor commission (80% to tutor by default)
              if (tutorId){
                const tutorAmount = Math.round(payment.amount * 0.8);
                await Commission.create({ tutorId, paymentId: payment.id, amount: tutorAmount, currency: payment.currency });
              }
            }
          }
        }
      }catch(e){ console.error('Stripe webhook signature failed', e); return res.status(400).send('Invalid signature'); }
    }else{
      // Generic webhook handling (legacy)
      if (event && event.type === 'payment.succeeded' && event.data && event.data.paymentId){
        const payment = await Payment.findByPk(event.data.paymentId);
        if (payment){
          payment.status = 'succeeded'; await payment.save();
          await Transaction.create({ userId: payment.userId, type: 'payment', amount: payment.amount, currency: payment.currency, metadata: { provider: payment.provider } });
          const tutorId = event.data.tutorId;
          if (tutorId) await Commission.create({ tutorId, paymentId: payment.id, amount: Math.round(payment.amount * 0.8), currency: payment.currency });
        }
      }
    }

    return res.json({ ok: true });
  }catch(err){ console.error(err); return res.status(500).json({ error: 'Internal error' }); }
}

// Admin: create payout for a tutor (requires admin auth)
exports.createPayout = async (req, res) => {
  try{
    const { tutorId, amount, currency = 'ZAR' } = req.body;
    if (!tutorId || !amount) return res.status(400).json({ error: 'Missing fields' });
    const tutor = await User.findByPk(tutorId);
    if (!tutor) return res.status(404).json({ error: 'Tutor not found' });

    const payout = await Payout.create({ tutorId, amount, currency, status: 'pending' });

    // If Stripe and tutor has connected account, perform transfer/payout via Stripe Connect
    if (stripe && tutor.providerAccountId){
      try{
        // Create transfer to connected account (Stripe Connect) - note: requires configured platform account
        const transfer = await stripe.transfers.create({ amount, currency: currency.toLowerCase(), destination: tutor.providerAccountId });
        payout.status = 'paid'; payout.providerPayoutId = transfer.id; await payout.save();
        await Transaction.create({ userId: tutorId, type: 'payout', amount, currency, metadata: { provider: 'stripe', providerPayoutId: transfer.id } });
        // send payout email (best-effort)
        const mailer = require('../lib/mailer');
        const { subject, text } = require('../lib/emailTemplates').payoutNotice ? require('../lib/emailTemplates').payoutNotice({ name: tutor.name || tutor.getEmail(), amount, currency }) : { subject: 'Payout', text: `You were paid ${amount} ${currency}` };
        mailer.sendMail({ to: tutor.getEmail ? tutor.getEmail() : tutor.email, subject, text }).catch(()=>{});
      }catch(e){ console.error('Stripe transfer failed', e); payout.status = 'failed'; await payout.save(); }
    }

    return res.json(payout);
  }catch(err){ console.error(err); return res.status(500).json({ error: 'Internal error' }); }
}
