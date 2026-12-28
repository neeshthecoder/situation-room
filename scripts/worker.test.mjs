// Runs the hosted app on this computer behind a stand-in for Cloudflare Access, and checks who gets in.
// Needs a fresh "npm run build" first.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SignJWT, exportJWK, generateKeyPair } from 'jose';

const good = await generateKeyPair('RS256', { extractable: true }), bad = await generateKeyPair('RS256');
const certs = createServer(async (_, res) => res.setHeader('content-type', 'application/json').end(JSON.stringify({ keys: [{ ...await exportJWK(good.publicKey), kid: 'k', alg: 'RS256' }] })));
await new Promise(r => certs.listen(0, '127.0.0.1', r));
const team = `http://127.0.0.1:${certs.address().port}`;
const pass = (over = {}, k = good.privateKey) => { const o = { iss: team, aud: 'app', exp: '5m', ...over }; return new SignJWT({}).setProtectedHeader({ alg: 'RS256', kid: 'k' }).setIssuer(o.iss).setAudience(o.aud).setIssuedAt().setExpirationTime(o.exp).sign(k); };

const running = [];
let on, off;
async function start(port, vars) {
  const dir = mkdtempSync(join(tmpdir(), 'news-wall-'));
  const p = spawn('npx', ['wrangler', 'dev', '--port', port, '--ip', '127.0.0.1', '--inspector-port', port + 100, '--persist-to', dir, ...vars.flatMap(v => ['--var', v])], { detached: true, env: { ...process.env, WRANGLER_SEND_METRICS: 'false', CI: '1' } });
  let log = ''; p.stdout.on('data', d => log += d); p.stderr.on('data', d => log += d);
  running.push({ p, dir });
  for (let n = 0; n < 60; n++) { try { await fetch(`http://127.0.0.1:${port}/`); return { url: `http://127.0.0.1:${port}`, log: () => log }; } catch { await new Promise(r => setTimeout(r, 500)); } }
  throw new Error('did not start:\n' + log);
}
try {
  const list = [{ s: 'AAPL', n: 'Apple' }, { s: 'SPOT', n: 'Spotify' }];
  [on, off] = await Promise.all([start(8791, [`TEAM_DOMAIN:${team}`, 'POLICY_AUD:app', `FIRST_WATCHLIST:${JSON.stringify(list)}`]), start(8792, ['TEAM_DOMAIN:', 'POLICY_AUD:'])]);
  const ask = async (token, path, o = {}, base = on.url) => fetch(base + path, { ...o, headers: { ...o.headers, ...(token && { 'cf-access-jwt-assertion': token }) } });
  const file = '/' + readFileSync('dist/index.html', 'utf8').match(/assets\/index-[\w-]+\.js/)[0];
  // Nobody without a valid pass, for the page, its files or its data
  for (const [name, t] of [['no pass', null], ['nonsense', 'abc'], ['another signer', await pass({}, bad.privateKey)], ['another app', await pass({ aud: 'other' })], ['another team', await pass({ iss: 'https://x.cloudflareaccess.com' })], ['expired', await pass({ exp: Math.floor(Date.now() / 1000) - 600 })]])
    for (const path of ['/', file, '/api/news', '/api/stocks']) assert.equal((await ask(t, path)).status, 403, `${name} at ${path}`);
  // Login not set up: nobody at all
  for (const path of ['/', '/api/news']) assert.equal((await ask(await pass(), path, {}, off.url)).status, 403);
  const t = await pass();
  assert.match(await (await ask(t, '/')).text(), /<div id="app">|<title>/);
  assert.equal((await ask(t, file)).status, 200);
  assert.equal((await ask(t, '/api/nothing')).status, 404);
  const [news, markets, live, stocks] = await Promise.all(['news', 'markets', 'live', 'stocks'].map(async p => { const s = Date.now(), r = await ask(t, '/api/' + p); assert.equal(r.status, 200, p); const j = await r.json(); console.log(p, Date.now() - s, 'ms'); return j; }));
  assert.ok(news.desks.every(d => d.items.length >= 3), 'headlines'); assert.ok(markets.comm[4][1], 'bitcoin');
  console.log('indexes:', markets.us[0][1] || 'unavailable; FRED needs a key here', '| calendar:', markets.week.map(w => w.d + ' ' + w.t).join('; '));
  console.log('live channels:', Object.values(live).filter(x => x.status === 'live').length);
  assert.deepEqual(stocks.rows.map(r => r.s), ['AAPL', 'SPOT']); assert.ok(stocks.rows[0].c > 0);
  const json = { method: 'POST', headers: { 'content-type': 'application/json' } };
  assert.equal((await ask(t, '/api/stocks/remove', { method: 'POST', headers: { 'content-type': 'text/plain' }, body: '{"s":"SPOT"}' })).status, 400);
  assert.deepEqual((await (await ask(t, '/api/stocks/remove', { ...json, body: '{"s":"SPOT"}' })).json()).rows.map(r => r.s), ['AAPL']);
  assert.deepEqual((await (await ask(t, '/api/stocks')).json()).rows.map(r => r.s), ['AAPL']);
  const problems = on.log().split('\n').filter(l => /could not save|Uncaught|exceeded/i.test(l)); assert.deepEqual(problems, []);
  console.log('all hosted checks passed');
} catch (e) { console.log(on?.log().split('\n').filter(l => !/GET|POST/.test(l)).slice(-25).join('\n')); throw e; } finally {
  certs.close();
  for (const { p, dir } of running) { try { process.kill(-p.pid); } catch {} await new Promise(r => setTimeout(r, 500)); rmSync(dir, { recursive: true, force: true }); }
}
