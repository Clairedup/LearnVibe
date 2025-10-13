const fs = require('fs');
const path = require('path');
const { PDFDocument, StandardFonts } = require('pdf-lib');
const watermark = require('../../services/watermark');
const duplicate = require('../../services/duplicate');

describe('watermark service', ()=>{
  const tmpDir = path.join(__dirname, '..', '..', 'uploads', 'test');
  beforeAll(()=>{ fs.mkdirSync(tmpDir, { recursive: true }); });

  test('applyPdfWatermark writes output and hash is computed', async ()=>{
    const input = path.join(tmpDir, 'in.pdf');
    const out = path.join(tmpDir, 'out.pdf');
    // create tiny pdf
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([200,200]);
    const helv = await pdfDoc.embedFont(StandardFonts.Helvetica);
    page.drawText('hi',{ x: 10, y: 100, size: 12, font: helv });
    const bytes = await pdfDoc.save();
    fs.writeFileSync(input, bytes);

    await watermark.applyPdfWatermark(input, out, 'TESTWM');
    expect(fs.existsSync(out)).toBe(true);
    const hash = await duplicate.computeHash(out);
    expect(hash).toMatch(/[0-9a-f]{64}/);
  });
});
