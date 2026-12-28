// Compares the running app with design/ at 1440 and 390 px.
// Usage: npm run dev, then npm run compare. Images go to .compare/
// The clock is frozen here only, at the moment the design screenshots were taken.
import { chromium } from 'playwright-core';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { CH } from '../src/design.js';
import { news, prices, stocks } from './design-news.js';
import { use } from './mode.js';

const app = process.argv[2] || 'http://localhost:5173/';
// The map section was rearranged on request after its reference was drawn, so by default only the
// rest of the page is compared, with the old wall showing.
const designs = {
  wall: { folder: 'design', page: 'design/reference.html', 1440: 'design/desktop-1440.png', 390: 'design/phone-390.png' },
  map: { folder: 'map-update', page: 'map-update/reference-map.html', 1440: 'map-update/map-desktop-1440.png', 390: 'map-update/map-phone-390.png' }
};
mkdirSync('.compare', { recursive: true });

const browser = await chromium.launch({ channel: 'chrome' });
// The design screenshots came from another machine, whose text is smoothed differently
// and where one headline line fits that is 1/32 px too wide here. "fitted" gives that
// line the room, in this test only, so the rest of the page can be compared in place.
const fit = 'section[aria-label=Headlines] a{margin-right:-8.05px!important}';
const shot = async (mode, name, url, width, css = '') => {
  const context = await browser.newContext({ viewport: { width, height: 900 }, timezoneId: 'America/New_York', locale: 'en-US' });
  const page = await context.newPage();
  page.on('pageerror', e => { console.log('page error', name, e.message); process.exitCode = 1; });
  page.on('console', m => { if (m.type() === 'error') { console.log('console error', name, m.text()); process.exitCode = 1; } });
  await page.clock.setFixedTime(new Date(mode === 'map' ? '2026-12-28T02:36:00-05:00' : '2026-12-28T01:52:00-05:00'));
  if (name !== 'reference') await use(page, mode);
  // The drawings stand in for the live pictures, and the sound button for the old YouTube link
  await context.addInitScript(() => localStorage.setItem('place', JSON.stringify({ name: 'Ashburn', lat: 39.04, lon: -77.49, f: true })));
  await page.route('https://api.open-meteo.com/**', r => r.fulfill({ json: { current: { temperature_2m: 38, weather_code: 61 } } }));
  await page.route('**/api/stocks', r => r.fulfill({ json: stocks }));
  await page.route('**/api/markets', r => r.fulfill({ json: prices }));
  await page.route('**/api/news', r => r.fulfill({ json: news }));
  await page.route('**/api/live', r => r.fulfill({ json: Object.fromEntries(CH.map(c => [c.id, { status: 'live', video: c.id }])) }));
  await page.route('https://www.youtube.com/**', r => r.fulfill({ contentType: 'text/javascript', body: '' }));
  await page.route('https://i.ytimg.com/**', r => r.fulfill({ path: 'design/' + CH.find(c => c.id === new URL(r.request().url()).pathname.split('/')[2]).img.slice(1) }));
  await page.goto(url, { waitUntil: 'load' });
  if (name === 'reference') await page.evaluate(() => { [...document.querySelectorAll('article a')].find(a => a.textContent === 'Open on YouTube').textContent = 'Turn sound on'; [...document.querySelectorAll('h2')].find(h => h.textContent === 'Asia, trading now').textContent = 'Asia';
    // The menu became a search box, and Month was added
    const m = document.querySelector('select[aria-label="Add a stock"]'), i = document.createElement('input'); i.placeholder = 'Add stock'; i.style.cssText = m.style.cssText + ';box-sizing:border-box;font:inherit;color:#fff'; m.replaceWith(i);
    const w = [...document.querySelectorAll('button')].find(b => b.textContent === 'Week'), n = w.cloneNode(true); n.textContent = 'Month'; w.after(n); const t = document.querySelector('.wall')?.lastElementChild;
    if (!t) {
      // CNA took TaiwanPlus's place, with its line going to Singapore
      const b = [...document.querySelectorAll('button')].find(b => b.textContent.includes('TaiwanPlus')); b.style.left = 724 / 8.4 + '%'; b.querySelector('b').textContent = 'CNA';
      document.querySelector('path[d^="M748"]').setAttribute('d', 'M724 287L695 287'); const m = document.querySelector('circle[cx="748"]'); m.setAttribute('cx', 695); m.setAttribute('cy', 287);
      return;
    }
    t.querySelector('b').textContent = 'CNA'; const s = t.querySelector('b + span'); s.textContent = s.textContent.replace('Taipei', 'Singapore'); });
  else await page.waitForFunction(() => document.querySelectorAll('section[aria-label="Live channels"] img').length >= 9 && document.querySelectorAll('section[aria-label=Headlines] a').length === 30 && document.querySelector('header').textContent.includes('38°') && document.querySelectorAll('.mk tr').length === 15 && document.querySelectorAll('.wl tbody tr').length === 19);
  await page.addStyleTag({ content: '.track{animation:none!important}' + (mode === 'map' ? 'section[aria-label="Live channels"] button[title]{visibility:hidden}' : '') + css });
  await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map(i => i.decode())]));
  const file = `.compare/${mode}-${name}-${width}.png`;
  await page.screenshot({ path: file, fullPage: true });
  await context.close();
  return file;
};
// Splits the page into tiles and finds the shift at which each one best matches the design.
const layout = (label, a, b) => {
  const [x, y] = [a, b].map(f => PNG.sync.read(readFileSync(f)));
  if (x.width !== y.width || x.height !== y.height) {
    console.log(`${label}: size differs, ${x.width}x${x.height} against ${y.width}x${y.height}`);
    process.exitCode = 1;
    return;
  }
  const T = 30, R = 3, W = x.width, at = (i, px, py, k) => i.data[(py * W + px) * 4 + k];
  let tiles = 0, colour = 0;
  const moved = [];
  for (let ty = R; ty + T + R <= x.height; ty += T) for (let tx = R; tx + T + R <= W; tx += T) {
    const score = (dx, dy) => { let s = 0; for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) s += (at(x, tx + i, ty + j, 1) - at(y, tx + i + dx, ty + j + dy, 1)) ** 2; return s; };
    const here = score(0, 0);
    tiles++;
    for (let k = 0; k < 3; k++) { let m = 0; for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) m += at(x, tx + i, ty + j, k) - at(y, tx + i, ty + j, k); colour = Math.max(colour, Math.abs(m / T / T)); }
    if (here < 20000) continue;
    let best = here, to = [0, 0];
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { const s = score(dx, dy); if (s < best) { best = s; to = [dx, dy]; } }
    if ((to[0] || to[1]) && best < here * .7) moved.push(`${tx},${ty} by ${to}`);
  }
  console.log(`${label}: ${W}x${x.height}, ${moved.length} of ${tiles} tiles sit in a different place, largest average colour difference in a tile ${colour.toFixed(1)} of 255`);
  if (moved.length) { console.log('  ' + moved.slice(0, 20).join(' | ')); process.exitCode = 1; }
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
for (const mode of (process.env.MODE || 'wall').split(',')) await Promise.all([1440, 390].map(async width => {
  const d = designs[mode], ref = pathToFileURL(resolve(d.page)).href;
  const [a, r, f] = await Promise.all([shot(mode, 'app', app, width), shot(mode, 'reference', ref, width), shot(mode, 'fitted', app, width, fit)]);
  diff(`${mode} ${width} app against reference`, a, r, `.compare/diff-${mode}-${width}.png`);
  layout(`${mode} ${width} app against design screenshot`, f, d[width]);
}));
await browser.close();
