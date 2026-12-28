// The hosted app. Cloudflare Access asks for the login; this checks its signed pass on every request,
// for the page as well as the data. Without the two Access settings, nobody gets in.
import { DurableObject } from 'cloudflare:workers';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { fewerFiles } from '../server/instability.js';
import { useDisk } from '../server/memory.js';
import { routes } from '../server/routes.js';

let keys;
async function allowed(request, env) {
  const pass = request.headers.get('cf-access-jwt-assertion');
  if (!env.TEAM_DOMAIN || !env.POLICY_AUD || !pass) return false;
  try {
    keys ??= createRemoteJWKSet(new URL(env.TEAM_DOMAIN + '/cdn-cgi/access/certs'));
    await jwtVerify(pass, keys, { issuer: env.TEAM_DOMAIN, audience: env.POLICY_AUD });
    return true;
  } catch (e) { console.warn('login refused:', e.code ?? e.message); return false; }
}

export default {
  async fetch(request, env) {
    if (!await allowed(request, env)) return new Response('Not signed in', { status: 403 });
    if (new URL(request.url).pathname.startsWith('/api/')) return env.DESK.getByName('desk').fetch(request);
    return env.ASSETS.fetch(request);
  }
};

// One small server with its own database: fetches the news and prices, and keeps the watchlist
export class Desk extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    const { kv } = ctx.storage;
    useDisk({ get: k => kv.get(k), put: (k, v) => kv.put(k, v) });
    fewerFiles(20); // the free plan allows 50 requests at a time
    this.answer = routes({ finnhub: env.FINNHUB_KEY, fred: env.FRED_KEY }, {
      // Until it is first changed, the list is the one brought over from the computer
      read: async () => kv.get('watchlist') ?? JSON.parse(env.FIRST_WATCHLIST ?? 'null'),
      write: async l => kv.put('watchlist', l)
    });
  }
  fetch(request) { return this.answer(request); }
}
