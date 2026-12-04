// Builds the A3 launch poster: QR code → 300 dpi PNG (for sharing) → PDF of that image (for print).
// The PDF holds the image, not live text: some PDF viewers draw the Devanagari heading font wrongly.
// Needs macOS (sips), Google Chrome, and internet access for the Google Fonts. Set CHROME to use another Chrome binary.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import QRCode from 'qrcode';

const SITE = 'https://heritage.bihar.gov.in';
const NAME = 'Bihar-Heritage-Launch-A3';
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const dir = fileURLToPath(new URL('.', import.meta.url));
await QRCode.toFile(join(dir, 'qr.svg'), SITE, {
  type: 'svg',
  errorCorrectionLevel: 'Q',
  margin: 3,
  color: { dark: '#1f0c02', light: '#fff9ee' },
});

const png = join(dir, `${NAME}.png`);
const profile = mkdtempSync(join(tmpdir(), 'poster-'));
const chrome = (file, ...args) =>
  execFileSync(
    CHROME,
    ['--headless=new', `--user-data-dir=${profile}`, '--virtual-time-budget=20000', ...args, pathToFileURL(file).href],
    { stdio: 'ignore', timeout: 120000 },
  );

try {
  // 297 × 420 mm is 1123 × 1588 CSS px; ×3.125 gives about 300 dpi.
  chrome(join(dir, 'poster.html'), `--screenshot=${png}`, '--window-size=1123,1588', '--force-device-scale-factor=3.125', '--hide-scrollbars');

  const jpg = join(profile, 'sheet.jpg');
  execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '95', png, '--out', jpg], { stdio: 'ignore' });
  const sheet = join(profile, 'sheet.html');
  writeFileSync(
    sheet,
    '<!doctype html><style>@page{size:297mm 420mm;margin:0}html,body{margin:0;width:297mm;height:420mm;overflow:hidden}img{display:block;width:297mm;height:420mm}</style><img src="sheet.jpg">',
  );
  chrome(sheet, `--print-to-pdf=${join(dir, `${NAME}.pdf`)}`, '--no-pdf-header-footer');
} finally {
  rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
console.log(`QR → ${SITE}\nWrote poster/${NAME}.pdf and poster/${NAME}.png`);
