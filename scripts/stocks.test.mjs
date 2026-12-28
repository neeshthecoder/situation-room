// Tests the watchlist rules without the network
import assert from 'node:assert/strict';
import { stocks, tidy, MOST } from '../server/stocks.js';
let saved = null, asked = 0;
const store = { read: async () => saved, write: async l => { await new Promise(r => setTimeout(r, 5)); saved = l; } };
globalThis.fetch = async (u, o) => {
  asked++;
  assert.ok(!u.includes('secret') && o.headers['X-Finnhub-Token'] === 'secret');
  const s = new URL(u).searchParams.get('symbol');
  const j = u.includes('status') ? { isOpen: true } : u.includes('metric') ? { metric: { '5DayPriceReturnDaily': 1, monthToDatePriceReturnDaily: 2, yearToDatePriceReturnDaily: 3 } }
    : u.includes('search') ? { result: [{ symbol: 'FORD', description: 'FORWARD INDUSTRIES INC', type: 'Common Stock' }, { symbol: 'F', description: 'Ford Motor Co', type: 'Common Stock' }, { symbol: 'F.MX', description: 'x', type: 'Warrant' }] }
    : s === 'NOPE' ? { c: 0 } : { c: 10, d: 1, dp: 11, t: 1798146000 };
  return new Response(JSON.stringify(j));
};
console.warn = () => {};
const l = stocks('secret', store);
let r = await l.all();
assert.equal(r.rows.length, 19); assert.deepEqual(r.sectors[0].v, [11, 1, 2, 3]);
const n = asked; await l.all(); assert.equal(asked, n, 'a second look inside a minute asks nothing');
await Promise.all([l.add({ s: 'F', n: 'Ford' }), l.add({ s: 'GM', n: 'GM' }), l.remove({ s: 'TSLA' })]);
assert.deepEqual([saved.length, saved.at(-2).s, saved.some(x => x.s === 'TSLA')], [20, 'F', false], 'edits at the same moment all count');
await l.add({ s: 'F', n: 'Ford' }); assert.equal(saved.length, 20);
await assert.rejects(l.add({ s: 'NOPE' }), /No price/);
await assert.rejects(l.add({ s: '../x' }), /Unknown ticker/);
await assert.rejects(l.add({ s: { a: 1 } }), /Unknown ticker/);
assert.deepEqual(await l.search('f'), [{ s: 'F', n: 'Ford Motor' }, { s: 'FORD', n: 'Forward Industries' }]);
saved = Array.from({ length: MOST }, () => ({ s: 'F', n: 'Ford' }));
await assert.rejects(l.add({ s: 'GM' }), /full/);
assert.equal(tidy('SPDR S&P 500 ETF Trust'), 'SPDR S&P 500 ETF Trust');
console.log('all watchlist rules passed');
