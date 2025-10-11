"use strict";

function tutorInvitation({ name, inviterName, referralCode, appUrl }){
  return {
    subject: `You're invited to join LearnVibe as a tutor`,
    text: `Hi ${name},\n\n${inviterName} has invited you to join LearnVibe as a tutor. Use referral code ${referralCode} to get started.\n\nSign up: ${appUrl}/auth/register?ref=${referralCode}\n\nThanks,\nThe LearnVibe team`
  }
}

function learnerWelcome({ name, appUrl }){
  return {
    subject: `Welcome to LearnVibe`,
    text: `Hi ${name},\n\nWelcome to LearnVibe! Get started by exploring your dashboard: ${appUrl}/dashboard\n\nIf you need help, reply to this email.\n\nBest,\nThe LearnVibe team`
  }
}

function verificationReminder({ name, appUrl }){
  return {
    subject: `Reminder: complete your tutor verification on LearnVibe`,
    text: `Hi ${name},\n\nWe noticed you started registering as a tutor but haven't completed verification yet. Please complete your profile and upload the required documents so you can start sharing resources and teaching.\n\nVerify: ${appUrl}/tutor/verify\n\nThanks,\nThe LearnVibe team`
  }
}

function profileCompletionReminder({ name, appUrl }){
  return {
    subject: `Complete your LearnVibe profile to get started`,
    text: `Hi ${name},\n\nYou're almost there! Complete your profile (bio, subjects, availability, payment details) to be discoverable by schools and learners.\n\nProfile: ${appUrl}/profile\n\nCheers,\nThe LearnVibe team`
  }
}

module.exports = { tutorInvitation, learnerWelcome, verificationReminder, profileCompletionReminder };

// Payout notice template
function payoutNotice({ name, amount, currency }){
  return { subject: `You've received a payout from LearnVibe`, text: `Hi ${name},\n\nA payout of ${amount} ${currency} has been sent to your account.\n\nThanks,\nThe LearnVibe team` };
}

function receipt({ name, amount, currency, paymentId }){
  return { subject: `Your LearnVibe payment receipt`, text: `Hi ${name},\n\nThank you for your payment of ${amount} ${currency}. Receipt ID: ${paymentId}.\n\nRegards,\nLearnVibe` };
}

module.exports.payoutNotice = payoutNotice;
module.exports.receipt = receipt;
