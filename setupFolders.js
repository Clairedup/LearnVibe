#!/usr/bin/env node
// setupFolders.js
// Create required folders for LearnVibe if they don't exist.
// Works on Windows and macOS.

const fs = require('fs');
const path = require('path');

const folders = [
  './uploads',
  './storage',
  './storage/watermarked',
];

async function ensureFolders() {
  for (const rel of folders) {
    const dir = path.resolve(__dirname, rel);
    try {
      await fs.promises.access(dir, fs.constants.F_OK);
      console.log(`Already exists: ${dir}`);
    } catch (err) {
      // Not exists -> create
      try {
        await fs.promises.mkdir(dir, { recursive: true });
        console.log(`Created folder: ${dir}`);
      } catch (mkdirErr) {
        console.error(`Failed to create folder ${dir}:`, mkdirErr.message || mkdirErr);
        process.exitCode = 1;
      }
    }
  }
}

ensureFolders()
  .then(() => {
    console.log('setupFolders.js completed.');
  })
  .catch((err) => {
    console.error('setupFolders.js encountered an error:', err);
    process.exit(1);
  });
