"use strict";

// Lightweight cache service: prefer Redis if REDIS_URL provided; otherwise use LRU cache
const LRU = require('lru-cache');
let client = null;
let usingRedis = false;

if (process.env.REDIS_URL){
  try{
    const Redis = require('ioredis');
    client = new Redis(process.env.REDIS_URL);
    usingRedis = true;
  }catch(e){ console.warn('ioredis not installed or failed to connect, falling back to LRU') }
}

const lru = new LRU({ max: 500, ttl: 1000 * 60 * 5 });

async function get(key){
  if (usingRedis && client) return client.get(key).then(r => r ? JSON.parse(r) : null);
  return lru.get(key) || null;
}

async function set(key, value, ttlSeconds = 300){
  if (usingRedis && client) return client.set(key, JSON.stringify(value), 'EX', ttlSeconds);
  return lru.set(key, value, { ttl: ttlSeconds * 1000 });
}

async function del(key){
  if (usingRedis && client) return client.del(key);
  return lru.delete(key);
}

module.exports = { get, set, del, usingRedis };
