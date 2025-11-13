const fs = require('fs');
const path = require('path');
const logsDir = path.join(__dirname, '..', 'logs');
if (!fs.existsSync(logsDir)) fs.mkdirSync(logsDir, { recursive: true });
const stream = fs.createWriteStream(path.join(logsDir, 'app.log'), { flags: 'a' });
module.exports = {
  info: (...args) => { stream.write(`[INFO] ${new Date().toISOString()} ${args.join(' ')}\n`); console.log(...args); },
  error: (...args) => { stream.write(`[ERROR] ${new Date().toISOString()} ${args.join(' ')}\n`); console.error(...args); }
};
