"use strict";

const crypto = require('crypto');

const ALGORITHM = 'aes-256-gcm';

// Read the encryption key at call time instead of module-load time.
// This lets tests or runtime set the environment variable before calling
// encrypt/decrypt and avoids a stale null KEY captured when the module is
// imported earlier.
function ensureKey(){
  const KEY = process.env.DATA_ENCRYPTION_KEY || null; // must be 32 bytes base64
  if (!KEY) throw new Error('DATA_ENCRYPTION_KEY not set');
  return Buffer.from(KEY, 'base64');
}

function encrypt(text){
  const key = ensureKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString('base64');
}

function decrypt(enc){
  const key = ensureKey();
  const data = Buffer.from(enc, 'base64');
  const iv = data.slice(0,12);
  const tag = data.slice(12,28);
  const ciphertext = data.slice(28);
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(tag);
  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return decrypted.toString('utf8');
}

module.exports = { encrypt, decrypt };
