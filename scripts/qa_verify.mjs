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

  const errors = [];

  try {
    // 1. Check all viewports on Opening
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

    // 2. Test Admin Portal -> Sync -> Public Desktop Experience (Rithi + Krithi + Level 07)
    {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      const page = await ctx.newPage();
      page.on('pageerror', (err) => errors.push(`[admin-e2e] pageerror: ${err.message}`));

      const adminUrl = BASE_URL.endsWith('/') ? `${BASE_URL}admin.html` : `${BASE_URL}/admin.html`;
      await page.goto(adminUrl, { waitUntil: 'domcontentloaded', timeout: 45000 });
      await createValidTestPng(page, rithiPhotoPath, '#f472b6', '#f5c26b');
      await createValidTestPng(page, krithiPhotoPath, '#2dd4bf', '#6366f1');

      // Enter Local Preview Mode in Admin Portal
      await page.getByRole('button', { name: /Local Preview Mode/i }).click();
      await page.waitForSelector('text=Two Souls · Admin Studio', { timeout: 10000 });

      // RITHI TAB — Step 1 Hero Photo
      await page.locator('input[type="file"]').nth(0).setInputFiles(rithiPhotoPath);
      await page.waitForSelector('text=Displayed on Level 01 3D Pedestal', { timeout: 20000 });
      await page.screenshot({ path: path.join(outDir, 'admin-rithi-step1.png') });

      // RITHI TAB — Step 2 Level 02 Photo + Custom Message
      await page.getByRole('button', { name: /Level 02 · Memories/i }).click();
      await page.locator('textarea').first().fill('Custom Rithi Level 2 Memory Note!');
      await page.locator('input[type="file"]').nth(1).setInputFiles([rithiPhotoPath, rithiPhotoPath]);
      await page.waitForSelector('text=Photo #1', { timeout: 20000 });

      // RITHI TAB — Step 7 Dedicated Song Title
      await page.getByRole('button', { name: /Level 07 · Gallery & Song/i }).click();
      await page.locator('input[type="text"]').first().fill("Rithi's Custom Birthday Song");
      await page.screenshot({ path: path.join(outDir, 'admin-rithi-step7.png') });

      // KRITHI TAB — Separate Tab & Different Song Title
      await page.getByRole('button', { name: /KRITHI 🌸 Tab/i }).click();
      await page.getByRole('button', { name: /Level 07 · Gallery & Song/i }).click();
      await page.locator('input[type="text"]').first().fill("Krithi's Moonlight Melody");
      await page.screenshot({ path: path.join(outDir, 'admin-krithi-step7.png') });

      // Navigate to Public Site inside same origin context so synced local + cloud content loads
      await page.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 45000 });
      await page.waitForTimeout(1200);

      // Click RITHI portal -> MUST enter Level 01 directly (NO upload screen!)
      await page.getByRole('button', { name: /^RITHI/i }).click();
      await page.waitForSelector('text=Hey Rithiiii!', { timeout: 15000 });
      await page.waitForTimeout(1600);
      await page.screenshot({ path: path.join(outDir, 'desktop-rithi-level01.png') });

      // Verify NO edit clutter on recipient screen
      const editManageCount = await page.locator('text=Manage Photographs').count();
      if (editManageCount > 0) throw new Error('Recipient screen still shows Manage Photographs button!');

      // Scroll to Level 02 & verify creator's typed Level 2 message appears
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight * 0.2));
      await page.waitForTimeout(1400);
      await page.waitForSelector('text=Custom Rithi Level 2 Memory Note!', { timeout: 8000 });
      await page.screenshot({ path: path.join(outDir, 'desktop-rithi-level02.png') });

      // Jump to Level 04 (Memory Palace) & verify no overlap with side nav rail
      await page.locator('nav[aria-label="Universe levels"] button', { hasText: '04' }).click();
      await page.waitForTimeout(1500);
      await page.screenshot({ path: path.join(outDir, 'desktop-rithi-level04.png') });

      // Jump to Level 06 (Grand Celebration) & verify unobstructed cake!
      await page.locator('nav[aria-label="Universe levels"] button', { hasText: '06' }).click();
      await page.waitForTimeout(1600);
      await page.screenshot({ path: path.join(outDir, 'desktop-rithi-level06-cake.png') });

      // Enter Level 07 & verify Rithi's custom song title appears!
      await page.getByRole('button', { name: /Enter Level 07: Our Memories/i }).click();
      await page.waitForSelector("text=Rithi's Custom Birthday Song", { timeout: 12000 });
      await page.waitForTimeout(1600);
      await page.screenshot({ path: path.join(outDir, 'desktop-rithi-level07-pavilion.png') });

      // Switch to Krithi's Universe & verify Krithi's different song in Level 07
      await page.getByRole('button', { name: /View 3D Heart Reveal/i }).click();
      await page.waitForTimeout(1200);
      await page.getByRole('button', { name: /Visit Krithi's Universe/i }).click();
      await page.waitForSelector('text=KRITHIIII!', { timeout: 15000 });
      await page.waitForTimeout(1500);
      await page.screenshot({ path: path.join(outDir, 'desktop-krithi-level01.png') });

      await page.locator('nav[aria-label="Universe levels"] button', { hasText: '07' }).click();
      await page.waitForSelector("text=Krithi's Moonlight Melody", { timeout: 12000 });

      await ctx.close();
      console.log('PASS Admin Sync + Desktop Rithi + Krithi + Level 07 Song Separation');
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
