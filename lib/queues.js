const Queue = require('bull');
const logger = require('./logger');

const redisUrl = process.env.REDIS_URL || 'redis://127.0.0.1:6379';

function createQueue(name){
  logger.info('queue: creating', name);
  return new Queue(name, redisUrl);
}

module.exports = { createQueue };
