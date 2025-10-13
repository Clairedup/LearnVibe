exports.createOneTime = async (userId, amountCents, currency='usd') => {
  // stub: create a record in Transactions table if exists
  try{ const { Transaction } = require('../models'); if (Transaction) return await Transaction.create({ userId, amountCents, currency }); }catch(e){}
  return { ok: true };
};

exports.createSubscription = async (userId, planId) => {
  return { ok: true, planId };
};
