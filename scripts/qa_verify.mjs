import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const URL = process.env.TEST_URL || 'http://127.0.0.1:4173';
const VIEWPORTS = [
  { name: 'desktop-1440', width: 1440, height: 900 },
  { name: 'mobile-430', width: 430, height: 932 },
  { name: 'mobile-414', width: 414, height: 896 },
  { name: 'mobile-390', width: 390, height: 844 },
  { name: 'mobile-375', width: 375, height: 812 },
  { name: 'mobile-360', width: 360, height: 780 },
];

async function createValidTestPng(page, filePath) {
  const base64 = await page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 240;
    c.height = 320;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 240, 320);
    g.addColorStop(0, '#f472b6');
    g.addColorStop(1, '#f5c26b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 240, 320);
    return c.toDataURL('image/png').split(',')[1];
  });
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

  const sampleImgPath = path.join(outDir, 'sample-test.png');

  const errors = [];

  try {
    for (const vp of VIEWPORTS) {
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const page = await ctx.newPage();
      page.on('pageerror', (err) => errors.push(`[${vp.name}] pageerror: ${err.message}`));
      page.on('console', (msg) => {
        if (msg.type() === 'error') errors.push(`[${vp.name}] console.error: ${msg.text()}`);
      });

      await page.goto(URL, { waitUntil: 'networkidle', timeout: 45000 });
      await page.waitForTimeout(1600);

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      if (overflow) {
        throw new Error(`Horizontal overflow detected at ${vp.name}`);
      }

      const rithiBtn = page.getByRole('button', { name: /^RITHI/i });
      const krithiBtn = page.getByRole('button', { name: /^KRITHI/i });
      await rithiBtn.waitFor({ state: 'visible', timeout: 10000 });
      await krithiBtn.waitFor({ state: 'visible', timeout: 10000 });

      if (vp.name === 'desktop-1440' || vp.name === 'mobile-390' || vp.name === 'mobile-360') {
        await page.screenshot({ path: path.join(outDir, `01-opening-${vp.name}.png`) });
      }
      await ctx.close();
      console.log(`PASS viewport opening: ${vp.name}`);
    }

    {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const page = await ctx.newPage();
      page.on('pageerror', (err) => errors.push(`[e2e] pageerror: ${err.message}`));
      page.on('console', (msg) => {
        if (msg.type() === 'error') errors.push(`[e2e] console.error: ${msg.text()}`);
      });

      await page.goto(URL, { waitUntil: 'networkidle', timeout: 45000 });
      await createValidTestPng(page, sampleImgPath);
      await page.waitForTimeout(1200);
      await page.getByRole('button', { name: /^RITHI/i }).click();
      await page.waitForSelector("text=LET'S FILL THIS LITTLE UNIVERSE WITH YOUR MEMORIES.", {
        timeout: 12000,
      });

      const fileInput = page.locator('input[type="file"]').first();
      await fileInput.setInputFiles([sampleImgPath, sampleImgPath, sampleImgPath]);
      await page.waitForSelector('text=Selected Memories (3)', { timeout: 10000 });
      await page.locator('button[aria-label="Remove photograph"]').first().click();
      await page.waitForSelector('text=Selected Memories (2)', { timeout: 10000 });
      await page.screenshot({ path: path.join(outDir, '02-photo-studio-mobile.png') });

      await page.getByRole('button', { name: /Enter Rithi's Universe/i }).click();
      await page.waitForSelector('text=Hey Rithiiii!', { timeout: 15000 });
      await page.waitForTimeout(1500);
      await page.screenshot({ path: path.join(outDir, '03-rithi-level01-mobile.png') });

      await page.getByRole('button', { name: 'Crystal Rose Orb' }).click();
      await page.waitForSelector('text=Warmth & Brightness', { timeout: 8000 });
      await page.getByRole('button', { name: 'Close' }).click();

      await page.getByRole('button', { name: /Open Secret Palace Door/i }).click();
      await page.waitForSelector('text=A Special Note for Rithi', { timeout: 8000 });
      await page.getByRole('button', { name: /Continue Journey/i }).click();

      await page.getByRole('button', { name: /Unlock Treasure Chest/i }).click();
      await page.waitForSelector('text=Golden Treasure Revealed', { timeout: 10000 });
      await page.getByRole('button', { name: /Continue Journey/i }).click();

      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight * 0.55));
      await page.waitForTimeout(900);
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight * 0.25));
      await page.waitForTimeout(600);
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await page.waitForTimeout(1200);

      await page.getByRole('button', { name: /Make a Wish/i }).click();
      await page.getByRole('button', { name: /Relight Candles/i }).waitFor({ state: 'visible' });

      await page.getByRole('button', { name: /Enter Level 07: Our Memories/i }).click();
      await page.waitForSelector('text=A LITTLE COLLECTION OF OUR BEAUTIFUL MEMORIES.', {
        timeout: 12000,
      });
      await page.waitForTimeout(1200);
      await page.screenshot({ path: path.join(outDir, '04-level07-gallery-mobile.png') });

      await page.getByRole('button', { name: /Start Automatic Slideshow/i }).click();
      await page.waitForSelector('button[aria-label="Pause slideshow"]', { timeout: 10000 });
      await page.waitForTimeout(900);
      await page.screenshot({ path: path.join(outDir, '05-slideshow-mobile.png') });

      await page.getByRole('button', { name: /Exit slideshow/i }).click();
      await page.getByRole('button', { name: /View 3D Heart Reveal/i }).click();
      await page.waitForSelector('text=THESE MEMORIES WILL ALWAYS BE SPECIAL.', { timeout: 10000 });
      await page.waitForTimeout(1400);
      await page.screenshot({ path: path.join(outDir, '06-heart-finale-mobile.png') });

      await page.getByRole('button', { name: /Visit Krithi's Universe/i }).click();
      await page.waitForSelector('text=KRITHIIII!', { timeout: 15000 });
      await page.waitForTimeout(1600);
      await page.screenshot({ path: path.join(outDir, '07-krithi-level01-mobile.png') });

      await page.getByRole('button', { name: /Open Enchanted Book/i }).click();
      await page.waitForSelector('text=Secret Library Chapter', { timeout: 10000 });
      await page.getByRole('button', { name: /Continue Journey/i }).click();

      await page.getByRole('button', { name: /Unfold Magical Letter/i }).click();
      await page.waitForSelector('text=Sealed Chamber Letter', { timeout: 10000 });
      await page.getByRole('button', { name: /Continue Journey/i }).click();

      const overflowKrithi = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      if (overflowKrithi) throw new Error('Horizontal overflow in Krithi universe');

      await ctx.close();
      console.log('PASS E2E Rithi + Krithi + Level 07 + Slideshow + Heart Finale');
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
