// Watchlist and sector prices from Finnhub's free plan (60 requests a minute)
import { keep } from './markets.js';

const DEFAULT = [['NVDA', 'NVIDIA'], ['TSLA', 'Tesla'], ['PLTR', 'Palantir'], ['AMD', 'AMD'], ['AAPL', 'Apple'], ['MSFT', 'Microsoft'], ['META', 'Meta'], ['GOOGL', 'Alphabet'], ['AMZN', 'Amazon'], ['AVGO', 'Broadcom'], ['MSTR', 'Strategy'], ['COIN', 'Coinbase'], ['JPM', 'JPMorgan Chase'], ['LLY', 'Eli Lilly'], ['WMT', 'Walmart'], ['XOM', 'ExxonMobil'], ['NFLX', 'Netflix'], ['ORCL', 'Oracle'], ['V', 'Visa']].map(([s, n]) => ({ s, n }));
// Each sector is followed through the fund that holds its S&P 500 companies
const SECTORS = ['XLK', 'XLF', 'XLV', 'XLY', 'XLC', 'XLI', 'XLP', 'XLE', 'XLU', 'XLRE', 'XLB'];
export const MOST = 25; // with the sectors, this stays inside the host's 50 requests at a time
const SYMBOL = /^[A-Z][A-Z0-9.\-]{0,9}$/;

// store: { read(): Promise<list | null>, write(list): Promise }
export function stocks(key, store) {
  const calls = [];
  const ask = async path => {
    // Never more than 55 requests in any minute
    for (;;) {
      const now = Date.now();
      while (calls.length && now - calls[0] > 60000) calls.shift();
      if (calls.length < 55) { calls.push(now); break; }
      await new Promise(r => setTimeout(r, calls[0] + 60050 - now));
    }
    const r = await fetch('https://finnhub.io/api/v1/' + path, { headers: { 'X-Finnhub-Token': key }, signal: AbortSignal.timeout(12000) });
    if (!r.ok) throw new Error(`Finnhub answered ${r.status}`);
    return r.json();
  };
  const list = async () => (await store.read()) ?? DEFAULT;
  const open = () => keep('market open', 60000, async () => ({ is: (await ask('stock/market-status?exchange=US')).isOpen === true }));
  const quote = (s, every) => keep('quote ' + s, every, async () => {
    const q = await ask('quote?symbol=' + encodeURIComponent(s));
    if (!(q.c > 0)) throw new Error('has no price');
    return { c: q.c, d: q.d, dp: q.dp, t: q.t * 1000 };
  });
  const spans = s => keep('spans ' + s, 36e5, async () => {
    const { metric: m = {} } = await ask(`stock/metric?symbol=${s}&metric=all`);
    if (m['5DayPriceReturnDaily'] == null) throw new Error('has no history');
    return [m['5DayPriceReturnDaily'], m.monthToDatePriceReturnDaily ?? null, m.yearToDatePriceReturnDaily ?? null];
  });

  const all = async () => {
    const mine = await list(), isOpen = (await open())?.is ?? false, every = isOpen ? 60000 : 15 * 60000;
    const [rows, sectors] = await Promise.all([
      Promise.all(mine.map(async x => ({ ...x, ...await quote(x.s, every) }))),
      Promise.all(SECTORS.map(async s => { const [q, m] = await Promise.all([quote(s, every), spans(s)]); return { s, t: q?.t, v: [q?.dp ?? null, ...(m ?? [null, null, null])] }; }))
    ]);
    return { open: isOpen, rows, sectors };
  };
  const refuse = (status, message) => Object.assign(new Error(message), { status });
  let turn = Promise.resolve();
  const change = edit => (turn = turn.catch(() => {}).then(async () => store.write(edit(await list()))));

  return {
    all,
    async add({ s, n }) {
      if (typeof s !== 'string' || !SYMBOL.test(s)) throw refuse(400, 'Unknown ticker');
      if (!await quote(s, 60000)) throw refuse(404, 'No price for ' + s);
      await change(l => {
        if (l.some(x => x.s === s)) return l;
        if (l.length >= MOST) throw refuse(409, `The list is full at ${MOST}`);
        return [...l, { s, n: String(n || s).slice(0, 60) }];
      });
      return all();
    },
    async remove({ s }) { await change(l => l.filter(x => x.s !== s)); return all(); },
    async search(q) {
      q = String(q ?? '').trim().slice(0, 40);
      if (!q) return [];
      const { result = [] } = await ask('search?exchange=US&q=' + encodeURIComponent(q));
      const up = q.toUpperCase();
      return result.filter(r => SYMBOL.test(r.symbol) && /^(Common Stock|ETP|ADR|REIT|Closed-End Fund|NY Reg Shrs|)$/.test(r.type ?? ''))
        .sort((a, b) => (b.symbol === up) - (a.symbol === up)).slice(0, 6).map(r => ({ s: r.symbol, n: tidy(r.description) }));
    }
  };
}
export const tidy = n => {
  const t = n === n.toUpperCase() ? n.toLowerCase().replace(/(^|[\s\-&.])(\w)/g, (_, a, b) => a + b.toUpperCase()) : n;
  return t.replace(/[,.]?\s+(Inc|Corp|Corporation|Co|Ltd|Plc|Company|Incorporated)\.?(?=\s|-|$).*$/i, '').replace(/\s*&$/, '').trim() || n;
};
