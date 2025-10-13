exports.createIntent = async (req, res) => {
  // Stub: return a fake client secret and amount for testing
  const { amount = 1000, currency = 'usd' } = req.body;
  return res.json({ ok: true, clientSecret: `test_cs_${Date.now()}`, amount, currency });
};

exports.webhook = async (req, res) => {
  // TODO: verify signature with STRIPE_WEBHOOK_SECRET when wiring up
  res.json({ received: true });
};
