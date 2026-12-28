// The app's data, for both the local server and the hosted one
import { instability } from './instability.js';
import { liveChannels } from './live.js';
import { markets, useFred } from './markets.js';
import { headlines } from './news.js';
import { odds } from './polymarket.js';
import { stocks } from './stocks.js';

const refuse = (status, message) => Object.assign(new Error(message), { status });
const body = async req => {
  // Other websites cannot send this type here without the browser asking first
  if (req.method !== 'POST' || !req.headers.get('content-type')?.startsWith('application/json')) throw refuse(400, 'Send JSON');
  const t = await req.text();
  if (t.length > 2000) throw refuse(413, 'Too long');
  try { return JSON.parse(t) ?? {}; } catch { throw refuse(400, 'Send JSON'); }
};

export function routes({ finnhub, fred }, store) {
  useFred(fred);
  const list = stocks(finnhub, store);
  const paths = {
    '/api/live': liveChannels,
    '/api/news': headlines,
    '/api/markets': markets,
    '/api/odds': odds,
    '/api/instability': instability,
    '/api/stocks': list.all,
    '/api/stocks/add': async req => list.add(await body(req)),
    '/api/stocks/remove': async req => list.remove(await body(req)),
    '/api/stocks/search': req => list.search(new URL(req.url).searchParams.get('q'))
  };
  return async req => {
    const { pathname } = new URL(req.url), headers = { 'cache-control': 'no-store' };
    try {
      if (!Object.hasOwn(paths, pathname)) throw refuse(404, 'Not found');
      return Response.json(await paths[pathname](req), { headers });
    } catch (e) {
      if (!e.status) console.warn(pathname, e.message);
      return Response.json({ error: e.status ? e.message : 'Something went wrong' }, { status: e.status ?? 500, headers });
    }
  };
}
