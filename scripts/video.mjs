// Plays the real streams: start, swap, sound, hover, and how hard the page works.
// Usage: npm run dev, then npm run video
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';

mkdirSync('.compare', { recursive: true });
const url = process.argv[2] || 'http://localhost:5173/';
const browser = await chromium.launch({ channel: 'chrome' });
const open = async (width, height = 900) => {
  const page = await browser.newPage({ viewport: { width, height } });
  page.setDefaultTimeout(20000);
  await page.goto(url);
  await page.waitForSelector('section[aria-label="Live channels"] button img');
  return page;
};
const playing = p => p.waitForSelector('.player.shown');
const state = p => p.frames().find(f => /youtube(-nocookie)?\.com\/embed/.test(f.url())).evaluate(() => { const v = document.querySelector('video'); return { t: v.currentTime, muted: v.muted, paused: v.paused }; });
const snap = (p, name) => p.locator('section[aria-label="Live channels"]').screenshot({ path: `.compare/video-${name}.png` });
const results = await Promise.allSettled([
  async () => {
    const start = Date.now(), p = await open(1440, 1000);
    await playing(p);
    console.log(`desktop: picture showing after ${((Date.now() - start) / 1000).toFixed(1)} s`);
    assert.equal(await p.locator('iframe').count(), 1);
    assert.ok((await state(p)).muted);
    await p.waitForTimeout(1000);
    await snap(p, 'start');
    await p.mouse.move(1150, 250); await p.mouse.click(1150, 250); await p.waitForTimeout(800);
    assert.ok(!(await state(p)).paused, 'a click on the picture must not pause it');
    await snap(p, 'hover');
    await p.getByRole('button', { name: 'Turn sound on' }).click(); await p.waitForTimeout(1500);
    let s = await state(p); assert.ok(!s.muted && !s.paused, 'sound on');
    // Time from click to moving picture, measured inside the page
    for (const name of ['BBC News', 'Sky News', 'CNA', 'DW News']) {
      const ms = await p.evaluate(n => new Promise(done => {
        const box = document.querySelector('.player'), t = performance.now(); let hid = false;
        new MutationObserver((_, o) => { const on = box.classList.contains('shown'); if (!on) hid = true; else if (hid) { o.disconnect(); done(Math.round(performance.now() - t)); } }).observe(box, { attributes: true });
        [...document.querySelectorAll('section[aria-label="Live channels"] button')].find(b => b.ariaLabel === 'Show ' + n).click();
      }), name);
      console.log(`swap to ${name}: ${ms} ms`);
      assert.ok(ms < 2000, 'swap is quick');
      await p.waitForTimeout(1200);
    }
    s = await state(p); assert.ok(!s.muted && !s.paused, 'sound stays on after a swap');
    await snap(p, 'swap');
    await p.getByRole('button', { name: 'Turn sound off' }).click(); await p.waitForTimeout(500);
    assert.ok((await state(p)).muted, 'sound off');
  },
  async () => { const p = await open(390, 1300); await playing(p); await p.waitForTimeout(800); await snap(p, 'phone'); }
].map(f => f()));
for (const r of results) if (r.status === 'rejected') { console.log('FAILED', r.reason.message); process.exitCode = 1; }
if (!process.exitCode) console.log('all video checks passed');
await browser.close();
