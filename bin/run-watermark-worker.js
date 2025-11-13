#!/usr/bin/env node
const { startWorker } = require('../workers/watermarkWorker');
startWorker();
console.log('Watermark worker started');
