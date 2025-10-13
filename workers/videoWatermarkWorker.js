const path = require('path');
const fs = require('fs');
const { DownloadLink, Content, sequelize } = require('../models');
const { spawn } = require('child_process');

const storageDir = path.join(__dirname, '..', 'storage');
const watermarkedDir = path.join(storageDir, 'watermarked');
if (!fs.existsSync(watermarkedDir)) fs.mkdirSync(watermarkedDir, { recursive: true });

// Exported for tests to mock ffmpeg or stub behavior
async function runOnce({ dryRun = false } = {}){
  const links = await DownloadLink.findAll({ include: [{ model: Content, as: 'content' }], where: { preGenerated: false } });
  const processed = [];

  for (const l of links){
    try{
      const content = l.content;
      if (!content || !content.link) continue;
      const linkLower = content.link.toLowerCase();
      if (!(linkLower.endsWith('.mp4') || linkLower.endsWith('.webm') || linkLower.endsWith('.mov'))) continue;

      const origPath = path.join(__dirname, '..', content.link.startsWith('/uploads/') ? content.link.replace(/^\//,'') : content.link);
      if (!fs.existsSync(origPath)) {
        // skip missing files
        continue;
      }

      const outName = `${l.id}-${path.basename(origPath)}`;
      const outPath = path.join(watermarkedDir, outName);

      if (dryRun) {
        // create a tiny marker file to simulate generation
        fs.writeFileSync(outPath, `SIMULATED WATERMARK ${l.id} ${l.watermarkText || ''}`);
      } else {
        // run ffmpeg to overlay watermark text
        const watermarkText = (l.watermarkText || `User:${l.createdBy || 'guest'}`).replace(/"/g, '\\"');
        // Build ffmpeg args: overlay text using drawtext
        const args = ['-i', origPath, '-vf', `drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf:text='${watermarkText}':fontcolor=white@0.8:fontsize=24:x=10:y=H-th-10`, '-c:v', 'libx264', '-preset', 'fast', '-crf', '28', outPath];
        await new Promise((resolve, reject) => {
          const proc = spawn('ffmpeg', args, { stdio: 'inherit' });
          proc.on('exit', code => code === 0 ? resolve() : reject(new Error('ffmpeg_failed')));
          proc.on('error', err => reject(err));
        });
      }

      // Update DB record
      l.preGenerated = true;
      l.generatedPath = `/storage/watermarked/${outName}`;
      await l.save();

      processed.push({ id: l.id, contentId: l.contentId, outPath: l.generatedPath });
    }catch(e){
      console.error('Failed to process link', l && l.id, e);
    }
  }

  return processed;
}

module.exports = { runOnce };
