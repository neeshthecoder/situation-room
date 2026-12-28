// Runs inside the Mac app: serves the page and its data to this Mac only, and stops when the app does.
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';
import { loadEnvFile } from 'node:process';
import { keepScores } from './server/instability.js';
import { useDisk } from './server/memory.js';
import { keepFresh } from './server/news.js';
import { routes } from './server/routes.js';

const [home, port] = process.argv.slice(2), dist = join(import.meta.dirname, 'dist');
mkdirSync(home, { recursive: true });
const load = name => { try { return JSON.parse(readFileSync(join(home, name), 'utf8')); } catch (e) { if (e.code !== 'ENOENT') throw e; } };
const put = (name, v) => { const f = join(home, name); writeFileSync(f + '.new', JSON.stringify(v)); renameSync(f + '.new', f); };
try { loadEnvFile(join(home, '.env')); } catch (e) { console.warn('no keys:', e.message); }

// Last good answers, so a restart without a connection still has something to show
let kept = {}, later;
try { kept = load('last-good.json') ?? {}; } catch { console.warn('starting without the last good answers'); }
useDisk({ get: k => kept[k], put: (k, v) => { kept[k] = v; later ??= setTimeout(() => { later = undefined; try { put('last-good.json', kept); } catch (e) { console.warn(e.message); } }, 5000); } });

const answer = routes({ finnhub: process.env.FINNHUB_KEY?.trim(), fred: process.env.FRED_KEY?.trim() }, { read: async () => load('watchlist.json') ?? null, write: async l => put('watchlist.json', l) });
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };

createServer(async (req, res) => {
  // Only this app's own address, so no website can reach in through a borrowed name
  if (req.headers.host !== `localhost:${port}`) return res.writeHead(403).end();
  try {
    const { pathname } = new URL(req.url, 'http://localhost');
    if (pathname.startsWith('/api/')) {
      const post = req.method === 'POST';
      const r = await answer(new Request('http://localhost' + req.url, { method: post ? 'POST' : 'GET', headers: { 'content-type': req.headers['content-type'] ?? '' }, ...(post && { body: req, duplex: 'half' }) }));
      return res.writeHead(r.status, Object.fromEntries(r.headers)).end(await r.text());
    }
    // URL parsing has already removed any ".."
    const file = pathname === '/' ? '/index.html' : pathname, type = TYPES[extname(file)];
    if (!type || file.includes('%')) return res.writeHead(404).end();
    res.writeHead(200, { 'content-type': type, 'cache-control': 'no-cache' }).end(await readFile(join(dist, file)));
  } catch { if (!res.headersSent) res.writeHead(404); res.end(); }
}).on('error', e => { console.error(e.message); process.exit(1); }).listen(port, 'localhost', () => { console.log('ready'); keepFresh(); keepScores(); });

// The app holds this open; when it quits or crashes, the server goes too
process.stdin.on('end', () => process.exit()).resume();
