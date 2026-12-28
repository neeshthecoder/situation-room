// Compares the running app with design/ at 1440 and 390 px.
// Usage: npm run dev, then npm run compare. Images go to .compare/
// The clock is frozen here only, at the moment the design screenshots were taken.
import { chromium } from 'playwright-core';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { CH } from '../src/design.js';
import { instability, news, odds, prices, stocks } from './design-news.js';

const app = process.argv.slice(2).find(a => a.startsWith('http')) || 'http://localhost:5173/';
const reference = pathToFileURL(resolve('design/reference.html')).href;
// The design's stand-in for each channel's live picture
const DRAWING = { aje: 'studio', nbc: 'capitol', dw: 'kyiv', bbc: 'desk2', bbg: 'markets', f24: 'street', sky: 'strait', eur: 'hemicycle', cna: 'taipei' };
mkdirSync('.compare', { recursive: true });

const browser = await chromium.launch({ channel: 'chrome' });
const shot = async (name, url, width, css = '') => {
  const context = await browser.newContext({ viewport: { width, height: 900 }, timezoneId: 'America/New_York', locale: 'en-US' });
  const page = await context.newPage();
  page.on('pageerror', e => { console.log('page error', name, e.message); process.exitCode = 1; });
  page.on('console', m => { if (m.type() === 'error') { console.log('console error', name, m.text()); process.exitCode = 1; } });
  await page.clock.setFixedTime(new Date('2026-12-28T02:36:00-05:00'));
  // The drawings stand in for the live pictures, and the sound button for the old YouTube link
  await context.addInitScript(() => localStorage.setItem('place', JSON.stringify({ name: 'Ashburn', lat: 39.04, lon: -77.49, f: true })));
  await page.route('https://api.open-meteo.com/**', r => r.fulfill({ json: { current: { temperature_2m: 38, weather_code: 61 } } }));
  await page.route('**/api/stocks', r => r.fulfill({ json: stocks }));
  await page.route('**/api/markets', r => r.fulfill({ json: prices }));
  await page.route('**/api/odds', r => r.fulfill({ json: odds }));
  await page.route('**/api/instability', r => r.fulfill({ json: instability }));
  await page.route('**/api/news', r => r.fulfill({ json: news }));
  await page.route('**/api/live', r => r.fulfill({ json: Object.fromEntries(CH.map(c => [c.id, { status: 'live', video: c.id }])) }));
  await page.route('https://www.youtube.com/**', r => r.fulfill({ contentType: 'text/javascript', body: '' }));
  await page.route('https://i.ytimg.com/**', r => r.fulfill({ path: `design/assets/${DRAWING[new URL(r.request().url()).pathname.split('/')[2]]}.svg` }));
  await page.goto(url, { waitUntil: 'load' });
  if (name !== 'reference') await page.waitForFunction(() => document.querySelectorAll('section[aria-label="Live channels"] img').length >= 9 && document.querySelectorAll('section[aria-label=Headlines] a').length === 30 && document.querySelector('header').textContent.includes('38°') && document.querySelectorAll('.mk tr').length === 9 && document.querySelectorAll('.wl tbody tr').length === 19 && document.querySelectorAll('path[data-code]').length === 31 && document.querySelectorAll('a[href*="polymarket.com/event"]').length === 10);
  await page.addStyleTag({ content: '.track{animation:none!important}' + css });
  await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map(i => i.decode())]));
  const file = `.compare/${name}-${width}.png`;
  await page.screenshot({ path: file, fullPage: true });
  await context.close();
  return file;
};
const diff = (label, a, b, out) => {
  const [x, y] = [a, b].map(f => PNG.sync.read(readFileSync(f)));
  if (x.width !== y.width || x.height !== y.height) {
    console.log(`${label}: size differs, ${x.width}x${x.height} against ${y.width}x${y.height}`);
    process.exitCode = 1;
    return;
  }
  const d = new PNG({ width: x.width, height: x.height });
  const n = pixelmatch(x.data, y.data, d.data, x.width, x.height, { threshold: 0, includeAA: true });
  let top = y.height, bottom = -1, left = y.width, right = -1, worst = 0;
  for (let p = 0; p < x.data.length; p += 4) {
    const delta = Math.max(...[0, 1, 2].map(k => Math.abs(x.data[p + k] - y.data[p + k])));
    if (!delta) continue;
    const px = p / 4 % x.width, py = Math.floor(p / 4 / x.width);
    top = Math.min(top, py); bottom = Math.max(bottom, py); left = Math.min(left, px); right = Math.max(right, px); worst = Math.max(worst, delta);
  }
  writeFileSync(out, PNG.sync.write(d));
  console.log(`${label}: ${x.width}x${x.height}, ${n} pixels differ` + (n ? `, x ${left}-${right}, y ${top}-${bottom}, largest channel difference ${worst}` : ''));
  if (n) process.exitCode = 1;
};
// "npm run compare -- --save" also makes new design screenshots from the reference
await Promise.all([[1440, 'design/desktop-1440.png'], [390, 'design/phone-390.png']].map(async ([width, saved]) => {
  const [a, r] = await Promise.all([shot('app', app, width), shot('reference', reference, width)]);
  diff(`${width} app against reference`, a, r, `.compare/diff-${width}.png`);
  if (process.argv.includes('--save')) copyFileSync(r, saved);
}));
await browser.close();
