import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { defineConfig, loadEnv } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { keepScores } from './server/instability.js';
import { keepFresh } from './server/news.js';
import { routes } from './server/routes.js';

// The watchlist is saved in .data/ on this computer
const store = {
  async read() { try { return JSON.parse(await readFile('.data/watchlist.json', 'utf8')); } catch (e) { if (e.code === 'ENOENT') return null; throw e; } },
  async write(l) { await mkdir('.data', { recursive: true }); await writeFile('.data/watchlist.new', JSON.stringify(l, null, 1)); await rename('.data/watchlist.new', '.data/watchlist.json'); }
};

// Serves the app's data on this computer. Online, worker/index.js does it with the same code.
const api = keys => server => {
  const answer = routes(keys, store);
  server.middlewares.use('/api', async (req, res) => {
    const post = req.method === 'POST';
    const r = await answer(new Request('http://localhost' + req.originalUrl, { method: post ? 'POST' : 'GET', headers: { 'content-type': req.headers['content-type'] ?? '' }, ...(post && { body: req, duplex: 'half' }) }));
    res.writeHead(r.status, Object.fromEntries(r.headers)).end(await r.text());
  });
  keepFresh();
  keepScores();
};

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), ''), run = api({ finnhub: env.FINNHUB_KEY?.trim(), fred: env.FRED_KEY?.trim() });
  return { plugins: [svelte(), { name: 'api', configureServer: run, configurePreviewServer: run }], server: { watch: { ignored: ['**/.data/**', '**/.compare/**', '**/.wrangler/**'] } } };
});
