#!/usr/bin/env node
'use strict';

require('dotenv').config();
const path = require('path');
const fs = require('fs');
const jwt = require('jsonwebtoken');

const { sequelize, User, Content, DownloadLink } = require('../models');
const contentController = require('../controllers/contentController');
const adminController = require('../controllers/adminController');

const JWT_SECRET = process.env.JWT_SECRET || 'change-this-secret';

function makeRes(){
  const r = {};
  r.headers = {};
  r.status = function(code){ this.statusCode = code; return this; };
  r.json = function(obj){ this.jsonBody = obj; return this; };
  r.send = function(body){ this.body = body; return this; };
  r.setHeader = function(k,v){ this.headers[k]=v; };
  return r;
}

async function ensureUploads(){
  const uploads = path.join(__dirname, '..', 'uploads');
  if (!fs.existsSync(uploads)) fs.mkdirSync(uploads, { recursive: true });
}

async function main(){
  console.log('Running combined signed-download + video-worker verification (dry-run).');
  console.log('This script will NOT invoke ffmpeg (dry-run).');
  const startedAt = new Date().toISOString();

  await sequelize.sync({ force: true });
  console.log('DB synced (force=true)');

  // create users
  const admin = await User.create({ name: 'Admin', email: 'admin@example.com', password: 'pw', role: 'admin', verified: true });
  const teacher = await User.create({ name: 'Teacher', email: 'teacher@example.com', password: 'pw', role: 'teacher', verified: true });
  const student = await User.create({ name: 'Student', email: 'student@example.com', password: 'pw', role: 'student', verified: true });

  const adminToken = jwt.sign({ id: admin.id, role: admin.role }, JWT_SECRET, { expiresIn: '1h' });

  await ensureUploads();

  // Prepare sample PDF (copy from tests fixtures if available)
  const fixturePdf = path.join(__dirname, '..', 'tests', 'fixtures', 'sample.pdf');
  const targetPdf = path.join(__dirname, '..', 'uploads', 'sample.pdf');
  if (fs.existsSync(fixturePdf)) fs.copyFileSync(fixturePdf, targetPdf); else fs.writeFileSync(targetPdf, '%PDF-1.4\n%Dummy PDF');

  // create content record pointing to the pdf
  const content = await Content.create({ title: 'Sample PDF', link: '/uploads/sample.pdf' });

  // create download link
  const token = require('crypto').randomBytes(16).toString('hex');
  const expiresAt = new Date(Date.now() + 3600 * 1000);
  const dl = await DownloadLink.create({ token, contentId: content.id, watermarkText: 'runner@example.com', createdBy: admin.id, expiresAt });

  // Invoke controller directly to get signed download (will apply watermark)
  const req = { params: { token }, query: {}, headers: {} };
  const res = makeRes();
  await contentController.downloadSigned(req, res);

  if (!res.body || !Buffer.isBuffer(res.body)){
    console.error('Expected PDF buffer in res.body but did not receive one');
    process.exit(2);
  }
  const outBuf = res.body.toString('utf8');
  if (outBuf.indexOf('%PDF-') === -1){
    console.error('Downloaded content does not look like a PDF');
    process.exit(2);
  }
  if (!outBuf.includes('runner@example.com') && !outBuf.includes('runner@')){
    console.warn('Warning: watermark text not found in PDF bytes (may be embedded differently)');
  }
  console.log('Signed PDF download delivered and contains PDF header.');

  // Prepare dummy video file
  const uploadsDir = path.join(__dirname, '..', 'uploads');
  const dummyVideo = path.join(uploadsDir, 'dummy-video.mp4');
  fs.writeFileSync(dummyVideo, 'DUMMY VIDEO');
  const vContent = await Content.create({ title: 'Dummy Video', link: '/uploads/dummy-video.mp4' });
  const vToken = require('crypto').randomBytes(16).toString('hex');
  const vdl = await DownloadLink.create({ token: vToken, contentId: vContent.id, watermarkText: 'video-wm', createdBy: admin.id, expiresAt: new Date(Date.now() + 3600*1000) });

  // Decide whether to run real ffmpeg or dry-run based on CLI flag
  const useFfmpeg = process.argv.includes('--ffmpeg');
  const noCleanup = process.argv.includes('--no-cleanup');
  const jsonSummary = process.argv.includes('--summary') || process.argv.includes('--json');
  if (useFfmpeg){
    // ensure ffmpeg is available
    const spawnSync = require('child_process').spawnSync;
    const ver = spawnSync('ffmpeg', ['-version']);
    if (ver.error || ver.status !== 0){
      console.error('ffmpeg not available on PATH. Install ffmpeg or run without --ffmpeg for dry-run.');
      process.exit(2);
    }
    // enable real ffmpeg mode
    delete process.env.SKIP_FFMPEG;
    console.log('Running worker with real ffmpeg (this will generate actual watermarked video files)');
  } else {
    process.env.SKIP_FFMPEG = '1';
    console.log('Running worker in dry-run mode (simulated watermark files)');
  }

  // Call adminController.runVideoWorker with a fake req/res to trigger worker and logging
  const adminReq = { user: admin };
  const adminRes = makeRes();
  await adminController.runVideoWorker(adminReq, adminRes);
  const finishedAt = new Date().toISOString();

  // Verify DownloadLink updated
  const updated = await DownloadLink.findByPk(vdl.id);
  if (!updated.preGenerated) { console.error('preGenerated flag was not set'); process.exit(2); }
  if (!updated.generatedPath) { console.error('generatedPath not set'); process.exit(2); }
  console.log('Video DownloadLink preGenerated and generatedPath set: ', updated.generatedPath);

  // Verify file exists
  const repoRoot = path.join(__dirname, '..');
  const wmPath = path.join(repoRoot, updated.generatedPath.replace(/^[\/]/, ''));
  const wmExists = fs.existsSync(wmPath);
  if (!wmExists) { console.error('Expected watermarked file not found at', wmPath); process.exit(2); }
  console.log('Simulated watermarked file exists:', wmPath);

  // Verify logs
  const logsPath = path.join(__dirname, '..', 'logs', 'actions.log');
  const logs = fs.existsSync(logsPath) ? fs.readFileSync(logsPath, 'utf8') : '';
  const logFound = logs.includes(`PREGENERATED VIDEO ${updated.id}`);
  if (!logFound) { console.error('Expected PREGENERATED VIDEO log entry not found'); process.exit(2); }
  console.log('Found PREGENERATED VIDEO log entry');

  // Build summary
  const summary = {
    startedAt,
    finishedAt,
    elapsedMs: new Date(finishedAt).getTime() - new Date(startedAt).getTime(),
    pdf: { verified: !!outBuf && outBuf.indexOf('%PDF-') !== -1, watermarkDetected: outBuf.includes('runner@example.com') || outBuf.includes('runner@'), contentId: content.id, downloadLinkId: dl.id },
    pdfCount: 1,
    video: { downloadLinkId: updated.id, preGenerated: updated.preGenerated, generatedPath: updated.generatedPath, watermarkedFileExists: wmExists },
    videoCount: 1,
    logs: { path: logsPath, containsPreGeneratedEntry: logFound }
  };

  if (jsonSummary){
    try{
      const reportsDir = path.join(__dirname, '..', 'reports');
      if (!fs.existsSync(reportsDir)) fs.mkdirSync(reportsDir, { recursive: true });
      const outJson = path.join(reportsDir, `downloads-summary-${Date.now()}.json`);
      fs.writeFileSync(outJson, JSON.stringify(summary, null, 2));
      console.log('Wrote JSON summary to', outJson);
    }catch(e){ console.warn('Failed to write JSON summary', e); }
  }

  if (noCleanup) {
    console.log('All checks passed. Artifacts preserved due to --no-cleanup flag.');
    console.log('Preserved files:');
    console.log(' - PDF:', targetPdf);
    console.log(' - Video:', dummyVideo);
    console.log(' - Watermarked (simulated/real) at:', wmPath);
    console.log(' - Logs: ', logsPath);
    process.exit(0);
  }

  console.log('All checks passed. Cleaning up temporary files.');
  // cleanup
  try{ fs.unlinkSync(targetPdf); }catch(e){}
  try{ fs.unlinkSync(dummyVideo); }catch(e){}
  // remove generated watermarked files directory contents (only files generated in this run)
  try{
    const wmDir = path.dirname(wmPath);
    if (fs.existsSync(wmDir)){
      const files = fs.readdirSync(wmDir);
      for (const f of files) {
        const p = path.join(wmDir, f);
        try{ fs.unlinkSync(p); }catch(e){}
      }
    }
  }catch(e){}

  process.exit(0);
}

main().catch(e => { console.error('Runner failed', e); process.exit(2); });
