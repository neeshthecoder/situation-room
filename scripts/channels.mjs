// Tests whether each channel's current live stream plays embedded in a page.
// Usage: npm run dev, then npm run channels
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { CHANNELS, findLive } from '../server/live.js';

mkdirSync('.compare', { recursive: true });

const list = [...Object.entries(CHANNELS), ['backup-abc', 'UCBi2mrWuNuyYy4gbM6fU18Q'], ['backup-cbs', 'UC8p1vwvWtl6T73JiExfWs1g'], ['backup-twp', 'UCCJBSLNtozkO-NqjpPZujiQ']];
const page1 = process.argv[2] || 'http://localhost:5173/';
const browser = await chromium.launch({ channel: 'chrome' });
const context = await browser.newContext({ viewport: { width: 1000, height: 700 } });
const test = async ([id, channel]) => {
  try {
    const f = await findLive(channel);
    if (!f.video) return { id, ...f, result: 'not tested' };
    const page = await context.newPage();
    await page.route(page1 + 'embed-test', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><div id="p"></div><script src="https://www.youtube.com/iframe_api"></script>' }));
    await page.goto(page1 + 'embed-test');
    const result = await page.evaluate(v => new Promise(done => {
      const limit = setTimeout(() => done('no playback within 12 s'), 12000);
      const go = () => new YT.Player('p', { width: 640, height: 360, videoId: v, playerVars: { autoplay: 1, mute: 1, playsinline: 1, controls: 0 }, events: {
        onError: e => { clearTimeout(limit); done('error ' + e.data); },
        onStateChange: e => { if (e.data === 1) { const s = e.target.getCurrentTime(); setTimeout(() => { clearTimeout(limit); const m = e.target.getCurrentTime() - s; done(m > 1 ? 'plays' : 'stalled'); }, 4000); } }
      } });
      if (window.YT?.Player) go(); else window.onYouTubeIframeAPIReady = go;
    }), f.video);
    await page.screenshot({ path: `.compare/channel-${id}.png`, clip: { x: 0, y: 0, width: 656, height: 376 } });
    await page.close();
    return { id, ...f, result };
  } catch (e) { return { id, result: 'test failed: ' + e.message.split('\n')[0] }; }
};
const queue = list.slice(), out = [];
await Promise.all([1, 2, 3, 4, 5].map(async () => { while (queue.length) out.push(await test(queue.shift())); }));
for (const [id] of list) console.log(JSON.stringify(out.find(o => o.id === id)));
await browser.close();
