// Watches the real streams and fails if YouTube shows captions. Needs the app running.
import { chromium } from 'playwright-core';
const b = await chromium.launch({ channel: 'chrome' }), url = process.argv[2] || 'http://localhost:5173/';
let bad = 0;
const names = ['Al Jazeera', 'BBC News', 'Sky News', 'NBC News', 'CNA', 'DW News'];
const watch = async (list, strip) => {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  if (strip) await p.route('**/Player.svelte*', async r => { const a = await r.fetch(); await r.fulfill({ response: a, body: (await a.text()).replace(/player\.unloadModule\(.captions.\)/, '0').replace(/player\.setOption\(.captions.[^;]*;/, '0;') }); });
  await p.goto(url); await p.waitForSelector('.player.shown', { timeout: 20000 });
  const seen = async s => { let n = 0; for (let i = 0; i < s * 4; i++) { const f = p.frames().find(f => /youtube.*embed/.test(f.url())); if (await f?.evaluate(() => [...document.querySelectorAll('.ytp-caption-segment')].some(e => e.textContent.trim() && e.getClientRects().length)).catch(() => false)) n++; await p.waitForTimeout(250); } return n; };
  for (const name of list) {
    await p.getByRole('button', { name: 'Show ' + name }).first().click(); await p.waitForTimeout(1500);
    const off = await seen(9);
    await p.locator('[data-sound]').click(); const on = await seen(5); await p.locator('[data-sound]').click(); const again = await seen(4);
    console.log(strip ? 'without the fix:' : 'with it:', name, `captions seen ${off} of 36 muted, ${on} of 20 with sound, ${again} of 16 muted again`);
    if (!strip) bad += off + on + again;
  }
  await p.close();
};
const extra = process.argv.includes('--before') ? [watch(names.slice(0, 2), true)] : [];
await Promise.all([watch(names.slice(0, 3)), watch(names.slice(3)), ...extra]);
await b.close();
console.log(bad ? 'FAILED captions showed' : 'no captions'); process.exit(bad ? 1 : 0);
