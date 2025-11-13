#!/usr/bin/env node
const path = require('path');
const fs = require('fs');
const logger = require('../lib/logger');
const { startWorker } = require('../workers/watermarkWorker');

// ensure logs dir exists
fs.mkdirSync(path.join(process.cwd(), 'logs'), { recursive: true });

logger.info('starting watermark worker (prod)');
startWorker();
