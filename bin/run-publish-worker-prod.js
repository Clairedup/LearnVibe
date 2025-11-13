#!/usr/bin/env node
const path = require('path');
const fs = require('fs');
const logger = require('../lib/logger');
const publishWorker = require('../workers/publishWorker');

fs.mkdirSync(path.join(process.cwd(), 'logs'), { recursive: true });

logger.info('starting publish worker (prod)');
if (publishWorker && publishWorker.startWorker) publishWorker.startWorker();
