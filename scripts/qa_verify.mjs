import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const BASE_URL = process.env.TEST_URL || 'http://127.0.0.1:4173';
const VIEWPORTS = [
  { name: 'desktop-1440', width: 1440, height: 900 },
  { name: 'mobile-430', width: 430, height: 932 },
  { name: 'mobile-414', width: 414, height: 896 },
  { name: 'mobile-390', width: 390, height: 844 },
  { name: 'mobile-375', width: 375, height: 812 },
  { name: 'mobile-360', width: 360, height: 780 },
];

async function createValidTestPng(page, filePath, c1, c2) {
  const base64 = await page.evaluate(
    ({ a, b }) => {
      const c = document.createElement('canvas');
      c.width = 320;
      c.height = 400;
      const ctx = c.getContext('2d');
      const g = ctx.createLinearGradient(0, 0, 320, 400);
      g.addColorStop(0, a);
      g.addColorStop(1, b);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 320, 400);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = 'bold 26px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('Memory Photo', 160, 200);
      return c.toDataURL('image/png').split(',')[1];
    },
    { a: c1, b: c2 },
  );
  fs.writeFileSync(filePath, Buffer.from(base64, 'base64'));
}

function createValidTestWav(filePath) {
  const sampleRate = 8000;
  const samples = 1600; // 0.2s
  const buf = Buffer.alloc(44 + samples * 2);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + samples * 2, 4);
  buf.write('WAVEfmt ', 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(samples * 2, 40);
  for (let i = 0; i < samples; i++) {
    const val = Math.round(Math.sin((i / sampleRate) * 440 * Math.PI * 2) * 8000);
    buf.writeInt16LE(val, 44 + i * 2);
  }
  fs.writeFileSync(filePath, buf);
}

async function run() {
  const browser = await chromium.launch({
    channel: 'msedge',
    headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl'],
  });

  const outDir = path.resolve('qa-screenshots');
  fs.mkdirSync(outDir, { recursive: true });
  const rithiPhotoPath = path.join(outDir, 'test-rithi.png');
  const krithiPhotoPath = path.join(outDir, 'test-krithi.png');
  const testWavPath = path.join(outDir, 'test-song.wav');
  createValidTestWav(testWavPath);

  const errors = [];

  try {
    for (const vp of VIEWPORTS) {
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const page = await ctx.newPage();
      page.on('pageerror', (err) => errors.push(`[${vp.name}] pageerror: ${err.message}`));
      page.on('console', (msg) => {
        if (msg.type() === 'error') errors.push(`[${vp.name}] console.error: ${msg.text()}`);
      });

      await page.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 45000 });
      await page.waitForTimeout(1200);

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      if (overflow) throw new Error(`Horizontal overflow detected at ${vp.name}`);

      await page.getByRole('button', { name: /^RITHI/i }).waitFor({ state: 'visible' });
      await page.getByRole('button', { name: /^KRITHI/i }).waitFor({ state: 'visible' });
      await ctx.close();
      console.log(`PASS viewport opening: ${vp.name}`);
    }

    // 2. Test Admin Panel Cloudinary Photo + Audio Upload -> Public Experience
    {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      const page = await ctx.newPage();
      page.on('pageerror', (err) => errors.push(`[admin-cloudinary] pageerror: ${err.message}`));

      const adminUrl = BASE_URL.endsWith('/') ? `${BASE_URL}admin.html` : `${BASE_URL}/admin.html`;
      await page.goto(adminUrl, { waitUntil: 'domcontentloaded', timeout: 45000 });
      await createValidTestPng(page, rithiPhotoPath, '#f472b6', '#f5c26b');
      await createValidTestPng(page, krithiPhotoPath, '#2dd4bf', '#6366f1');

      await page.getByRole('button', { name: /Local Preview Mode/i }).click();
      await page.waitForSelector('text=Two Souls · Admin Studio', { timeout: 10000 });

      // RITHI TAB — Step 1 Hero Photo upload via Cloudinary (asddty0u / secret-garden)
      await page.locator('input[type="file"]').nth(0).setInputFiles(rithiPhotoPath);
      await page.waitForSelector('a[href*="res.cloudinary.com/asddty0u"]', { timeout: 25000 });

      // RITHI TAB — Step 2 Level 02 Photo + Custom Message
      await page.getByRole('button', { name: /Level 02 · Memories/i }).click();
      await page.locator('textarea').first().fill('Custom Rithi Level 2 Memory Note!');
      await page.locator('input[type="file"]').nth(1).setInputFiles([rithiPhotoPath, rithiPhotoPath]);
      await page.waitForSelector('text=Photo #2', { timeout: 25000 });

      // RITHI TAB — Step 7 Dedicated Song Upload via Cloudinary
      await page.getByRole('button', { name: /Level 07 · Gallery & Song/i }).click();
      await page.locator('input[type="file"]').nth(5).setInputFiles(testWavPath);
      await page.waitForSelector('audio[src*="res.cloudinary.com/asddty0u"]', { timeout: 25000 });
      await page.locator('input[type="text"]').first().fill("Rithi's Cloudinary Song");

      // KRITHI TAB — Separate Tab & Different Song
      await page.getByRole('button', { name: /KRITHI 🌸 Tab/i }).click();
      await page.getByRole('button', { name: /Level 07 · Gallery & Song/i }).click();
      await page.locator('input[type="file"]').nth(5).setInputFiles(testWavPath);
      await page.waitForSelector('audio[src*="res.cloudinary.com/asddty0u"]', { timeout: 25000 });
      await page.locator('input[type="text"]').first().fill("Krithi's Cloudinary Song");

      // Verify Public Experience receives synced Cloudinary assets & texts
      await page.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 45000 });
      await page.waitForTimeout(1200);
      await page.getByRole('button', { name: /^RITHI/i }).click();
      await page.waitForSelector('text=Hey Rithiiii!', { timeout: 15000 });

      await page.locator('nav[aria-label="Universe levels"] button', { hasText: '02' }).click();
      await page.waitForSelector('text=Custom Rithi Level 2 Memory Note!', { timeout: 10000 });

      await page.locator('nav[aria-label="Universe levels"] button', { hasText: '07' }).click();
      await page.waitForSelector("text=Rithi's Cloudinary Song", { timeout: 12000 });

      await page.getByRole('button', { name: /View 3D Heart Reveal/i }).click();
      await page.getByRole('button', { name: /Visit Krithi's Universe/i }).click();
      await page.waitForSelector('text=KRITHIIII!', { timeout: 15000 });

      await page.locator('nav[aria-label="Universe levels"] button', { hasText: '07' }).click();
      await page.waitForSelector("text=Krithi's Cloudinary Song", { timeout: 12000 });

      await ctx.close();
      console.log('PASS Cloudinary Photo + Audio Upload + Cross-Tab Sync + Live Verification');
    }

    if (errors.length > 0) {
      console.error('Console/page errors detected:', errors);
      process.exitCode = 1;
    } else {
      console.log('ZERO runtime console/page errors!');
    }
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
