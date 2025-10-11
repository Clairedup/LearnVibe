"use strict";

const { AnalyticsEvent } = require('../models');

async function record(eventType, userId = null, metadata = {}){
  try{
    await AnalyticsEvent.create({ eventType, userId, metadata });
  }catch(e){ console.warn('Analytics record failed', e.message || e) }
  // Optionally forward to Google Analytics / Plausible via server-side API here
}

module.exports = { record };
