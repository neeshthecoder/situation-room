// Fills every headline with very long text and checks that the layout holds at six widths.
// Usage: npm run dev, then npm run stress
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { instability, news, odds, prices, stocks } from './design-news.js';

mkdirSync('.compare', { recursive: true });
const url = process.argv[2] || 'http://localhost:5173/';
const long = 'Lawmakers from both parties warn against military action as talks stall, allies object and thousands of travellers wait at closed airports for a third day running, officials said on Monday';
const fill = h => ({ at: 0, desks: news.desks.map(d => ({ ...d, items: d.items.map(s => ({ ...s, h })) })) });
const cases = { normal: news, long: fill(long), unbroken: fill('Donaudampfschifffahrt'.repeat(8)) };
const browser = await chromium.launch({ channel: 'chrome' });
const jobs = Object.keys(cases).flatMap(name => [1920, 1440, 1200, 1024, 768, 390, 320].map(width => ({ name, width }))), seen = {};
await Promise.all([1, 2, 3, 4].map(async () => {
  for (let j; (j = jobs.shift());) {
    const page = await browser.newPage({ viewport: { width: j.width, height: 900 } });
    await page.route('**/api/stocks', r => r.fulfill({ json: stocks }));
    await page.route('**/api/markets', r => r.fulfill({ json: prices }));
    await page.route('**/api/odds', r => r.fulfill({ json: odds }));
    await page.route('**/api/instability', r => r.fulfill({ json: instability }));
    await page.route('**/api/news', r => r.fulfill({ json: cases[j.name] }));
    await page.route('**/api/live', r => r.fulfill({ json: {} }));
    await page.goto(url);
    await page.waitForSelector('section[aria-label=Headlines] a');
    await page.evaluate(() => document.fonts.ready);
    seen[j.name + j.width] = await page.evaluate(() => ({
      sideways: document.documentElement.scrollWidth - innerWidth,
      wall: Math.round(document.querySelector('section[aria-label="Live channels"]').getBoundingClientRect().height),
      spill: [...document.querySelectorAll('section[aria-label="Live channels"] article, section[aria-label=Headlines] a')].filter(e => e.scrollWidth > e.clientWidth + 1).length
    }));
    if (j.name === 'long') await page.screenshot({ path: `.compare/long-${j.width}.png`, fullPage: true });
    await page.close();
  }
}));
await browser.close();
for (const w of [1920, 1440, 1200, 1024, 768, 390, 320]) {
  const [n, l, u] = ['normal', 'long', 'unbroken'].map(k => seen[k + w]);
  const ok = [n, l, u].every(s => s.sideways <= n.sideways && !s.spill) && (w <= 1179 || (n.wall === l.wall && n.wall === u.wall));
  if (!ok) process.exitCode = 1;
  if (n.sideways > 0) console.log(`${w} note: ${n.sideways} px too wide even with normal text`);
  console.log(w, ok ? 'holds' : 'BREAKS', JSON.stringify({ n, l, u }));
}
