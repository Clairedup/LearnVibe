const fs = require('fs');
const path = require('path');
const watermark = require('../../services/watermark');

describe('video watermarking', () => {
  const tmpDir = path.join(__dirname, '..', '..', 'uploads', 'test-video');
  beforeAll(()=>{ fs.mkdirSync(tmpDir, { recursive: true }); });

  test('applyVideoWatermark produces output file (ffmpeg optional)', async () => {
    const input = path.join(tmpDir, 'input.bin');
    const out = path.join(tmpDir, 'out.bin');
    // create a small dummy file to act as input
    fs.writeFileSync(input, 'dummy-video-bytes');

    const result = await watermark.applyVideoWatermark(input, out);
    expect(result).toBeDefined();
    expect(fs.existsSync(out)).toBe(true);
    // output should be non-empty
    const stat = fs.statSync(out);
    expect(stat.size).toBeGreaterThan(0);
  });
});
