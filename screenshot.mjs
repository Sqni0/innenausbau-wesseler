import { writeFile, mkdir } from 'fs/promises';
import { existsSync, readdirSync } from 'fs';
import { join } from 'path';
import { fileURLToPath } from 'url';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const OUT  = join(ROOT, 'temporary screenshots');

const url   = process.argv[2] ?? 'http://localhost:3000';
const label = process.argv[3] ?? '';

// Locate puppeteer — try several common locations
async function loadPuppeteer() {
  const candidates = [
    'puppeteer',
    join(ROOT, 'node_modules', 'puppeteer'),
    'C:/Users/nateh/AppData/Local/Temp/puppeteer-test/node_modules/puppeteer',
    'C:/Users/santi/AppData/Local/Temp/puppeteer-test/node_modules/puppeteer',
    join(process.env.APPDATA ?? '', '../Local/Temp/puppeteer-test/node_modules/puppeteer'),
  ];
  for (const c of candidates) {
    try {
      const mod = await import(c);
      return mod.default ?? mod;
    } catch {}
  }
  throw new Error('Could not find puppeteer. Run: npm install puppeteer');
}

async function nextFilename() {
  await mkdir(OUT, { recursive: true });
  const files = existsSync(OUT)
    ? readdirSync(OUT).filter(f => f.startsWith('screenshot-') && f.endsWith('.png'))
    : [];
  const nums = files
    .map(f => parseInt(f.match(/screenshot-(\d+)/)?.[1] ?? '0', 10))
    .filter(n => !isNaN(n));
  const next = nums.length ? Math.max(...nums) + 1 : 1;
  const suffix = label ? `-${label}` : '';
  return join(OUT, `screenshot-${next}${suffix}.png`);
}

(async () => {
  const puppeteer = await loadPuppeteer();
  const browser = await puppeteer.launch({ headless: 'new' });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 2 });
  await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });

  const filepath = await nextFilename();
  await page.screenshot({ path: filepath, fullPage: true });
  await browser.close();

  console.log(`Screenshot saved: ${filepath}`);
})();
