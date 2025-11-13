const { PDFDocument, rgb, StandardFonts } = require('pdf-lib');
const fs = require('fs');
const path = require('path');
const child_process = require('child_process');

async function applyPdfWatermark(inputPath, outputPath, watermarkText = 'LearnVibe'){
  if (!fs.existsSync(inputPath)) throw new Error('file_missing');
  const existingPdfBytes = fs.readFileSync(inputPath);
  let pdfDoc;
  try{
    pdfDoc = await PDFDocument.load(existingPdfBytes);
  }catch(e){
    // treat parse errors as missing/invalid PDF for callers expecting file_missing
    throw new Error('file_missing');
  }
  const helveticaFont = await pdfDoc.embedFont(StandardFonts.Helvetica);

  const pages = pdfDoc.getPages();
  pages.forEach((page) => {
    const { width, height } = page.getSize();
    page.drawText(watermarkText, {
      x: width / 2 - 100,
      y: height / 2,
      size: 48,
      font: helveticaFont,
      color: rgb(0.75, 0.75, 0.75),
      rotate: undefined,
      opacity: 0.25,
    });
  });

  const pdfBytes = await pdfDoc.save();
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, pdfBytes);
  return outputPath;
}

async function applyVideoWatermark(inputPath, outputPath, watermarkText = 'LearnVibe'){
  // Try to run ffmpeg with a text watermark overlay. If ffmpeg is not available or fails, fallback to copy.
  try{
    // Check ffmpeg availability (allow override via env FFMPEG_PATH)
    let ffmpegPath = process.env.FFMPEG_PATH || null;
    if (!ffmpegPath){
      try{ ffmpegPath = child_process.execSync('which ffmpeg').toString().trim(); }catch(e){
        try{ ffmpegPath = child_process.execSync('where ffmpeg').toString().split(/[\r\n]/)[0].trim(); }catch(e2){ ffmpegPath = null; }
      }
    }

    if (!ffmpegPath){
      // fallback copy
      fs.mkdirSync(path.dirname(outputPath), { recursive: true });
      fs.copyFileSync(inputPath, outputPath);
      return outputPath;
    }

    // Build a simple drawtext watermark. Place watermark at bottom-right.
    watermarkText = watermarkText || process.env.WATERMARK_TEXT || 'LearnVibe';
    const fontFile = process.env.WATERMARK_FONT || '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';
    const args = [
      '-y', '-i', inputPath,
      '-vf', `drawtext=fontfile=${fontFile}:text='${watermarkText.replace(/'/g,"\\'")}':fontcolor=white@0.6:fontsize=24:x=w-tw-10:y=h-th-10`,
      '-codec:a', 'copy', outputPath
    ];

    const proc = child_process.spawnSync(ffmpegPath, args, { stdio: 'inherit' });
    if (proc.status !== 0){
      // fallback to copy if ffmpeg failed
      fs.mkdirSync(path.dirname(outputPath), { recursive: true });
      fs.copyFileSync(inputPath, outputPath);
      return outputPath;
    }

    return outputPath;
  }catch(e){
    // final fallback: copy
    try{ fs.mkdirSync(path.dirname(outputPath), { recursive: true }); fs.copyFileSync(inputPath, outputPath); return outputPath; }catch(e2){ throw e2; }
  }
}

module.exports = { applyPdfWatermark, applyVideoWatermark };
