// Checks the clock and every control. Usage: npm run dev, then npm run check.
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { CH } from '../src/design.js';
import { instability, news, odds, prices, stocks } from './design-news.js';

const url = process.argv[2] || 'http://localhost:5173/';
const browser = await chromium.launch({ channel: 'chrome' });
const open = async (iso, opts = {}) => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: 'America/New_York', ...opts });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  // Fixed answer about who is live; scripts/video.mjs tests real streams
  await context.addInitScript(() => localStorage.setItem('place', JSON.stringify({ name: 'Ashburn', lat: 39.04, lon: -77.49, f: true })));
  await page.route('https://api.open-meteo.com/**', r => r.fulfill({ json: { current: { temperature_2m: 38, weather_code: 61 } } }));
  await page.route('**/api/stocks', r => r.fulfill({ json: stocks }));
  await page.route('**/api/markets', r => r.fulfill({ json: prices }));
  await page.route('**/api/odds', r => r.fulfill({ json: odds }));
  await page.route('**/api/instability', r => r.fulfill({ json: instability }));
  await page.route('**/api/news', r => r.fulfill({ json: news }));
  await page.route('**/api/live', r => r.fulfill({ json: Object.fromEntries(CH.map(c => [c.id, c.id === 'cna' ? { status: 'offline' } : { status: 'live', video: c.id }])) }));
  await page.route(/youtube\.com|ytimg\.com/, r => r.abort());
  page.on('pageerror', e => { throw e; });
  if (iso) await page.clock.install({ time: new Date(iso) });
  await page.goto(url);
  return page;
};
const head = p => p.locator('header').evaluate(h => [h.querySelector('h1').textContent, h.querySelector('span').textContent]);

const x = p => p.locator('.track').evaluate(e => e.getBoundingClientRect().x);
// The short wait lets a pause take effect before measuring
const moved = async p => { await p.waitForTimeout(100); const a = await x(p); await p.waitForTimeout(400); return (await x(p)) !== a; };

// Each group has its own page, so they run at the same time
await Promise.all([
  // The real, unfrozen clock
  async () => {
    const p = await open();
    const real = new Date().toLocaleString('en-US', { timeZone: 'America/New_York', weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' });
    console.log('real clock shows:', await head(p), '| system:', real);
  },
  // Greeting boundaries, crossed while the page stays open
  async () => {
    for (const [iso, before, after] of [
      ['2026-12-28T04:59:35-05:00', 'night', 'morning'], ['2026-12-28T11:59:35-05:00', 'morning', 'afternoon'],
      ['2026-12-28T16:59:35-05:00', 'afternoon', 'evening'], ['2026-12-28T20:59:35-05:00', 'evening', 'night']]) {
      const p = await open(iso);
      assert.equal((await head(p))[0], `Good ${before}, Avaneesh`);
      await p.clock.runFor(27000);
      assert.equal((await head(p))[0], `Good ${after}, Avaneesh`);
    }
  },
  // Midnight on New Year's Eve: date and channel clocks move too
  async () => {
    const p = await open('2026-12-31T23:59:35-05:00');
    assert.equal((await head(p))[1], 'Thursday 31 December, 11:59 pm');
    await p.clock.runFor(27000);
    assert.equal((await head(p))[1], 'Friday 1 January, 12:00 am');
    assert.match(await p.locator('.screen').first().innerText(), /Doha 8:00 am/);
  },
  // Watchlist and sectors
  async () => {
    const p = await open();
    // Watchlist: sort, remove, add back
    await p.waitForSelector('.wl tbody tr');
    const first = () => p.locator('.wl tbody td').first().innerText();
    const count = () => p.locator('.wl tbody tr').count();
    await p.getByRole('button', { name: 'Name', exact: true }).click(); assert.equal(await first(), 'Alphabet');
    await p.getByRole('button', { name: 'Percent' }).click(); assert.equal(await first(), 'Strategy');
    await p.getByRole('button', { name: 'Percent' }).click(); assert.equal(await first(), 'NVIDIA');
    let mine = stocks.rows;
    const sent = [];
    await p.route('**/api/stocks/*', async r => {
      const u = r.request().url();
      if (u.includes('search')) return r.fulfill({ json: u.includes('zzz') ? [] : [{ s: 'TSLA', n: 'Tesla' }, { s: 'TSLL', n: 'Tesla Fund' }] });
      const x = r.request().postDataJSON(); sent.push([u.split('/').pop(), x.s]);
      if (x.s === 'TSLL') return r.fulfill({ status: 409, json: { error: 'The list is full at 40' } });
      mine = u.endsWith('remove') ? mine.filter(w => w.s !== x.s) : [...mine, { ...x, c: 393.52, d: -.5, dp: -.13, t: 0 }];
      return r.fulfill({ json: { ...stocks, rows: mine } });
    });
    await p.getByRole('button', { name: 'Remove Tesla' }).click();
    await p.waitForFunction(() => document.querySelectorAll('.wl tbody tr').length === 18);
    const box = p.getByLabel('Add a stock');
    await box.fill('zzz'); await p.getByText('Nothing found').waitFor();
    await box.fill('tesla'); await p.getByRole('option').first().waitFor(); await box.press('Enter');
    await p.waitForFunction(() => document.querySelectorAll('.wl tbody tr').length === 19);
    assert.equal(await box.inputValue(), '');
    await box.fill('tesla'); await p.getByRole('option', { name: 'Tesla Fund' }).click();
    await p.getByText('The list is full at 40').waitFor();
    assert.deepEqual(sent, [['remove', 'Tesla'], ['add', 'TSLA'], ['add', 'TSLL']]);

    // Sectors
    await p.getByRole('button', { name: 'Year' }).click();
    assert.match(await p.locator('.tiles').innerText(), /\+38\.85%/);
    assert.equal(await p.getByRole('button', { name: 'Year' }).getAttribute('aria-pressed'), 'true');
  },
  // Ticker: moves, pauses on hover and focus, jumps to markets
  async () => {
    const p = await open();
    assert.ok(await moved(p));
    await p.locator('.tape').hover(); assert.ok(!await moved(p));
    await p.mouse.move(700, 600); assert.ok(await moved(p));
    await p.locator('.tape').focus(); assert.ok(!await moved(p));
    await p.locator('.tape').click(); assert.ok(await p.evaluate(() => scrollY) > 300);
  },
  // A new list replaces the old one while the page is open
  async () => {
    const p = await open('2026-12-28T10:00:00-05:00');
    await p.waitForSelector('section[aria-label=Headlines] a');
    await p.unroute('**/api/news');
    await p.route('**/api/news', r => r.fulfill({ json: { desks: news.desks.map(d => ({ ...d, items: d.items.map(s => ({ ...s, h: 'New story' })) })) } }));
    const got = p.waitForResponse('**/api/news');
    await p.clock.runFor(121000); await got;
    await p.locator('section[aria-label=Headlines] a', { hasText: 'New story' }).first().waitFor();
    assert.equal(await p.getByRole('button', { name: 'Read the headlines' }).count(), 0);
  },
  // No answer at all: the page says so
  async () => {
    const context = await browser.newContext(), p = await context.newPage();
    await p.route('**/api/**', r => r.abort());
    await p.goto(url);
    await p.getByText('No headlines available right now').first().waitFor({ timeout: 8000 });
    assert.equal(await p.getByText('No headlines available right now').count(), 6);
  },
  // The top bar stays in view while scrolling
  async () => {
    const p = await open();
    await p.waitForSelector('section[aria-label=Headlines] a');
    for (const [width, height, seen] of [[1440, 900, 50], [390, 844, 40], [390, 845, 40]]) {
      await p.setViewportSize({ width, height });
      // Without a city the bar is one row shorter; the ticker must still show
      if (height === 845) { await p.evaluate(() => { localStorage.removeItem('place'); localStorage.setItem('asked', 'true'); }); await p.context().addInitScript(() => localStorage.removeItem('place')); await p.reload(); await p.getByText('Set your city').waitFor(); }
      for (const y of [600, 1500, 1e6]) {
        await p.evaluate(v => scrollTo(0, v), y);
        await p.waitForTimeout(100);
        const b = await p.locator('.tape').boundingBox();
        assert.ok(b.y >= -1 && b.y + b.height <= 60, `${width}: ticker at ${b.y}`);
        const bottom = await p.locator('header').evaluate(e => e.getBoundingClientRect().bottom);
        assert.ok(Math.abs(bottom - seen) <= 6, `${width}: bar shows ${bottom} px`);
        assert.ok(await p.evaluate(() => { const r = document.querySelector('.tape').getBoundingClientRect(); return document.elementFromPoint(r.x + 5, r.y + 5).closest('header') !== null; }));
      }
      await p.screenshot({ path: `.compare/scrolled-${width}.png` });
    }
  },
  // Weather: remembered place, typed city, unknown city
  async () => {
    const p = await open();
    await p.getByRole('button', { name: 'Ashburn 38°, rain' }).click();
    await p.route('https://geocoding-api.open-meteo.com/**', r => r.fulfill({ json: r.request().url().includes('Nowhere') ? {} : { results: [{ name: 'London', latitude: 42.98, longitude: -81.23, country_code: 'CA', country: 'Canada', population: 400000 }, { name: 'London', latitude: 51.51, longitude: -.13, country_code: 'GB', country: 'United Kingdom', population: 9000000 }] } }));
    await p.getByLabel('City').fill('Nowhere'); await p.keyboard.press('Enter');
    await p.getByText('City not found').waitFor();
    await p.getByLabel('City').fill('London, Canada'); await p.keyboard.press('Enter');
    await p.getByRole('button', { name: 'London 38°, rain' }).waitFor();
    assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('place')).lat), 42.98);
  },
  // First visit: uses the device's location, and a refusal leaves a way to type a city
  async () => {
    for (const allow of [true, false]) {
      const context = await browser.newContext(allow ? { geolocation: { latitude: 39.0437, longitude: -77.4874 }, permissions: ['geolocation'] } : {});
      const p = await context.newPage(); p.setDefaultTimeout(8000);
      await p.route('**/api/**', r => r.abort());
      await p.route(/open-meteo|bigdatacloud/, r => r.fulfill({ json: r.request().url().includes('bigdata') ? { locality: 'Ashburn', countryCode: 'US' } : { current: { temperature_2m: 38.4, weather_code: 3 } } }));
      if (!allow) await p.addInitScript(() => { navigator.geolocation.getCurrentPosition = (_, no) => no({ code: 1 }); });
      await p.goto(url);
      await p.getByRole('button', { name: allow ? 'Ashburn 38°, cloudy' : 'Set your city' }).waitFor();
      await context.close();
    }
  },
  // The map: channels, story dots and what is remembered
  async () => {
    const p = await open(), side = p.locator('section[aria-label="Live channels"]'), text = () => side.innerText();
    await p.waitForSelector('.dot');
    assert.equal(await p.getByText('Open on YouTube').count(), 0);
    const n = await p.locator('.dot').count(); assert.ok(n >= 8 && n <= 16, n + ' dots');
    await p.getByRole('button', { name: 'Show DW News' }).click();
    assert.match(await text(), /DW News\s+Berlin[\s\S]*Ukraine reported to hit/);
    assert.equal(await p.getByRole('button', { name: 'Show DW News' }).getAttribute('aria-pressed'), 'true');
    assert.equal(await p.locator('section svg path[stroke="#FF5A4E"]').count(), 1);
    assert.equal(await side.locator('article a').count(), 3);
    // Off the air: says so
    await p.getByRole('button', { name: 'Show CNA' }).click();
    assert.match(await text(), /CNA is not live right now\s+Check YouTube/);
    // A dot shows its story and a channel for the region that is live
    const dot = p.getByRole('button', { name: 'Houthis hit a power substation in Jeddah' });
    await dot.click();
    assert.match(await text(), /Al Jazeera English\s+Doha[\s\S]*Houthis hit a power substation/);
    assert.equal(await dot.getAttribute('aria-pressed'), 'true');
    await p.getByRole('button', { name: 'Show BBC News' }).click();
    assert.equal(await dot.getAttribute('aria-pressed'), 'false');
    assert.ok(!(await text()).includes('Houthis'));
    // Remembered: the channel at once, the sound at the first click
    await p.getByRole('button', { name: 'Turn sound on' }).click();
    await p.reload(); await p.waitForSelector('.dot');
    assert.match(await text(), /BBC News\s+London[\s\S]*Turn sound on/);
    await p.getByRole('button', { name: 'Name', exact: true }).click();
    await p.getByRole('button', { name: 'Turn sound off' }).click();
    await p.reload(); await p.waitForSelector('.dot');
    await p.getByRole('button', { name: 'Name', exact: true }).click(); await p.waitForTimeout(100);
    assert.match(await text(), /Turn sound on/);
  },
  // Scores: the card opens from the map and from above the headlines, by pointer, keyboard and click
  async () => {
    const p = await open(), card = p.locator('[role=status]'), row = n => p.getByRole('button', { name: new RegExp(`^${n}, instability`) });
    await p.locator('path[data-code=UA]').waitFor();
    assert.equal(await p.locator('path[data-code]').count(), 31); assert.equal(await card.count(), 0);
    assert.equal(await p.locator('section[aria-label=Headlines] button').count(), 12);
    await p.locator('path[data-code=IN]').hover(); assert.match(await card.innerText(), /India\s+50[\s\S]*No change in 24 hours[\s\S]*No data/);
    await row('Ukraine').hover(); assert.match(await card.innerText(), /Ukraine\s+93\s+Critical\s+Up 2 in 24 hours[\s\S]*Usual risk 20, today’s events 15, boosts and minimums 58/);
    await p.mouse.move(700, 890); assert.equal(await card.count(), 0);
    await row('Yemen').focus(); assert.match(await card.innerText(), /Yemen/);
    await row('Russia').click(); await p.mouse.move(1300, 890); assert.match(await card.innerText(), /Russia/, 'a click keeps it open');
    // Thumbnails and dots still work on top of the countries
    await p.getByRole('button', { name: 'Show NBC News Now' }).click(); assert.match(await p.locator('.screen').first().innerText(), /NBC News Now/);
    // On a phone, a tap on a score brings the map and the card into view
    await p.setViewportSize({ width: 390, height: 844 }); await row('China').click(); await p.waitForTimeout(900);
    const b = await card.boundingBox(); assert.ok(b.x >= 0 && b.x + b.width <= 390 && b.y >= 0 && b.y + b.height <= 844, JSON.stringify(b));
  },
  // No scores: a plain map, and headlines as before
  async () => {
    const p = await open();
    await p.route('**/api/instability', r => r.fulfill({ json: { at: 0, countries: {} } })); await p.reload(); await p.waitForSelector('.dot');
    assert.equal(await p.locator('path[data-code]').count(), 0); assert.equal(await p.getByText('Stable').count(), 0); assert.equal(await p.locator('section[aria-label=Headlines] button').count(), 0);
  },
  // No headlines: no dots and no legend
  async () => {
    const p = await open();
    await p.route('**/api/news', r => r.abort()); await p.reload();
    await p.getByText('No headlines available right now').first().waitFor();
    assert.equal(await p.locator('.dot').count(), 0); assert.equal(await p.getByText('Today’s stories').count(), 0);
  },
  // Reduced motion
  async () => {
    const p = await open(null, { reducedMotion: 'reduce' });
    assert.ok(!await moved(p));
    assert.equal(await p.locator('.tape').evaluate(e => getComputedStyle(e).overflowX), 'auto');
  }
].map(f => f()));
console.log('all behaviour checks passed');
await browser.close();
