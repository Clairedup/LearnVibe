"use strict";

const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');

router.get('/privacy', (req, res) => {
  const p = path.join(__dirname, '..', 'docs', 'PRIVACY.md');
  if (fs.existsSync(p)) return res.type('text/markdown').send(fs.readFileSync(p, 'utf8'));
  return res.status(404).send('Not found');
});

router.get('/terms', (req, res) => {
  const p = path.join(__dirname, '..', 'docs', 'TERMS.md');
  if (fs.existsSync(p)) return res.type('text/markdown').send(fs.readFileSync(p, 'utf8'));
  return res.status(404).send('Not found');
});

module.exports = router;
