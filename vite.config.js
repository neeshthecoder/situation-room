import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { defineConfig, loadEnv } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { liveChannels } from './server/live.js';
import { markets } from './server/markets.js';
import { headlines, keepFresh } from './server/news.js';
import { stocks } from './server/stocks.js';

// The watchlist is saved in .data/ on this computer
const store = {
  async read() { try { return JSON.parse(await readFile('.data/watchlist.json', 'utf8')); } catch (e) { if (e.code === 'ENOENT') return null; throw e; } },
  async write(l) { await mkdir('.data', { recursive: true }); await writeFile('.data/watchlist.new', JSON.stringify(l, null, 1)); await rename('.data/watchlist.new', '.data/watchlist.json'); }
};
const body = async req => {
  // Other websites cannot send this type here without the browser asking first
  if (req.method !== 'POST' || !req.headers['content-type']?.startsWith('application/json')) throw Object.assign(new Error('Send JSON'), { status: 400 });
  let t = '';
  for await (const c of req) if ((t += c).length > 2000) throw Object.assign(new Error('Too long'), { status: 413 });
  try { return JSON.parse(t); } catch { throw Object.assign(new Error('Send JSON'), { status: 400 }); }
};

// Serves the app's data on this computer. A Cloudflare Worker takes this over in milestone 6.
const api = key => server => {
  const list = stocks(key, store);
  const serve = (path, get) => server.middlewares.use(path, async (req, res) => {
    res.setHeader('content-type', 'application/json');
    try { res.end(JSON.stringify(await get(req))); }
    catch (e) {
      if (!e.status) console.warn(path, e.message);
      res.statusCode = e.status ?? 500;
      res.end(JSON.stringify({ error: e.status ? e.message : 'Something went wrong' }));
    }
  });
  serve('/api/live', liveChannels);
  serve('/api/news', headlines);
  serve('/api/markets', markets);
  serve('/api/stocks/add', async req => list.add(await body(req)));
  serve('/api/stocks/remove', async req => list.remove(await body(req)));
  serve('/api/stocks/search', req => list.search(new URL(req.url, 'http://x').searchParams.get('q')));
  serve('/api/stocks', list.all);
  keepFresh();
};

export default defineConfig(({ mode }) => {
  const run = api(loadEnv(mode, process.cwd(), '').FINNHUB_KEY?.trim());
  return { plugins: [svelte(), { name: 'api', configureServer: run, configurePreviewServer: run }], server: { watch: { ignored: ['**/.data/**', '**/.compare/**'] } } };
});
