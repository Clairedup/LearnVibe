const fs = require('fs');
const path = require('path');
const base = require('./logger');

function workerLogger(name){
  const logsDir = path.join(__dirname, '..', 'logs');
  if (!fs.existsSync(logsDir)) fs.mkdirSync(logsDir, { recursive: true });
  const stream = fs.createWriteStream(path.join(logsDir, `${name}.log`), { flags: 'a' });
  return {
    info: (...args) => { stream.write(`[INFO] ${new Date().toISOString()} ${args.join(' ')}\n`); base.info(`[${name}]`, ...args); },
    error: (...args) => { stream.write(`[ERROR] ${new Date().toISOString()} ${args.join(' ')}\n`); base.error(`[${name}]`, ...args); }
  };
}

module.exports = workerLogger;
