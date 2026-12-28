// Indexes, oil, yield, currencies, bitcoin and the economic calendar, from sources that need no key
import { recall, save } from './memory.js';

export const get = async (url, as = 'json') => {
  const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; personal dashboard)' }, signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(`answered ${r.status}`);
  const t = (await r.text()).replace(/^\uFEFF/, '');
  return as === 'json' ? JSON.parse(t) : t;
};

// Keeps the last good answer, and asks again only when it is older than `every`
const kept = new Map();
export async function keep(name, every, ask) {
  const k = kept.get(name) ?? { ...recall('keep ' + name) };
  kept.set(name, k);
  if (Date.now() - (k.tried ?? 0) < (k.failed ? 60000 : every)) return k.value;
  k.asking ??= ask().then(v => { k.value = v; k.failed = false; }, e => { k.failed = true; console.warn(`${name}: ${e.message}`); })
    .finally(() => { k.tried = Date.now(); k.asking = undefined; save('keep ' + name, { value: k.value, failed: k.failed, tried: k.tried }); });
  // Nothing yet, or left over from a long sleep: wait for the new one
  if (k.value === undefined || Date.now() - k.tried > 2 * every + 60000) await k.asking;
  return k.value;
}

const day = (d, n = 0) => new Date(d.getTime() + n * 864e5).toISOString().slice(0, 10);
const HOUR = 36e5;

// The last two published values of a FRED series
export const lastTwo = csv => csv.trim().split('\n').slice(1).map(l => l.trim().split(',')).filter(([, v]) => v && !isNaN(v)).slice(-2).map(([date, v]) => ({ date, v: +v }));
// FRED's official service needs a free key. Without one, its public download page is used, which refuses some computers.
let fredKey;
export const useFred = key => { fredKey = key; };
const askFred = (path, q) => get(`https://api.stlouisfed.org/fred/${path}?${new URLSearchParams({ ...q, api_key: fredKey, file_type: 'json' })}`);
const fred = id => keep(id, HOUR, async () => {
  const l = fredKey
    ? (await askFred('series/observations', { series_id: id, observation_start: day(new Date(), -21) })).observations.filter(o => o.value !== '' && !isNaN(o.value)).slice(-2).map(o => ({ date: o.date, v: +o.value }))
    : lastTwo(await get(`https://fred.stlouisfed.org/graph/fredgraph.csv?id=${id}&cosd=${day(new Date(), -21)}`, 'text'));
  if (l.length < 2) throw new Error('had too few values');
  return l;
});
const currencies = () => keep('currencies', HOUR, async () => {
  const { rates } = await get(`https://api.frankfurter.dev/v1/${day(new Date(), -10)}..?base=EUR&symbols=USD,JPY`);
  const l = Object.entries(rates).sort().slice(-2);
  if (l.length < 2) throw new Error('had too few values');
  return l.map(([date, r]) => ({ date, eur: r.USD, yen: r.JPY / r.USD }));
});
const bitcoin = () => keep('bitcoin', 60000, async () => {
  const s = await get('https://api.exchange.coinbase.com/products/BTC-USD/stats');
  if (!(+s.last > 0 && +s.open > 0)) throw new Error('had no price');
  return { v: +s.last, open: +s.open, at: Date.now() };
});

// Rows are [name, value, percent, text shown instead of the percent]
const num = (v, n = 2) => v.toLocaleString('en-US', { minimumFractionDigits: n, maximumFractionDigits: n });
const change = (a, b) => (b / a - 1) * 100;
const none = n => [n, '', null, 'unavailable'];
const row = (n, l, show = num) => l ? [n, show(l[1].v), change(l[0].v, l[1].v)] : none(n);
const yields = l => {
  if (!l) return none('10-year yield');
  const d = Math.round((l[1].v - l[0].v) * 100) / 100;
  return ['10-year yield', num(l[1].v) + '%', d || null, d ? (d > 0 ? '+' : '−') + num(Math.abs(d)) : 'flat'];
};

// Economic calendar
const MONTHS = 'January February March April May June July August September October November December'.split(' ');
const NAMES = [
  [/^FOMC Meeting/i, 'Fed rate decision'], [/^FOMC Minutes/i, 'Fed meeting minutes'], [/^Beige Book/i, 'Fed Beige Book'], [/G\.19/, 'Consumer credit'], [/^Holiday/i, 'US markets closed'],
  [/^Gross Domestic Product$/i, 'GDP'], [/^Personal Income and Outlays/i, 'Consumer spending and PCE inflation'], [/^U\.S\. International Trade in Goods and Services/i, 'Trade balance'],
  [/^Advance Economic Indicators/i, 'Goods trade'], [/^Advance Monthly Sales for Retail/i, 'Retail sales'], [/^New Residential Construction/i, 'Housing starts'], [/^New Residential Sales/i, 'New home sales'],
  [/^Advance Report on Durable Goods/i, 'Durable goods orders'], [/^Full Report - Manufacturers/i, 'Factory orders'], [/^Construction Spending/i, 'Construction spending']];
const short = t => NAMES.find(([r]) => r.test(t))?.[1];
// Days the stock market closes that the Fed's own holiday list also has; Good Friday is not a Fed holiday
const OPEN = /Columbus|Indigenous|Veterans/i;
export const goodFriday = y => {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, h = (19 * a + b - (b >> 2) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30, l = (32 + 2 * (b % 4) + 2 * (c >> 2) - h - c % 4) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
  return day(new Date(Date.UTC(y, Math.floor(n / 31) - 1, n % 31 + 1)), -2);
};
const events = () => keep('calendar', 6 * HOUR, async () => {
  const eastern = iso => new Date(iso).toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
  const parts = await Promise.allSettled([
    (async () => (await get('https://www.federalreserve.gov/json/calendar.json')).events.flatMap(e => {
      const t = (e.title ?? '').replace(/&#39;/g, "'"), n = short(t);
      if (!n || OPEN.test(t)) return [];
      // A two-day Fed meeting announces its decision on the last day
      const days = (e.days ?? '').split(/[,-]/).map(d => d.trim()).filter(Boolean);
      return (n === 'Fed rate decision' ? days.slice(-1) : days).map(d => [`${e.month}-${d.padStart(2, '0')}`, n]);
    }))(),
    (async () => Object.entries(await get('https://apps.bea.gov/API/signup/release_dates.json')).flatMap(([t, v]) => short(t) ? (v.release_dates ?? []).map(d => [eastern(d), short(t)]) : []))(),
    (async () => ((await get('https://www.census.gov/economic-indicators/calendar-listview.html', 'text')).match(/<tr[\s\S]*?<\/tr>/g) ?? []).flatMap(r => {
      const [t, d] = (r.match(/<td[\s\S]*?<\/td>/g) ?? []).map(c => c.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim());
      const m = d?.match(/^(\w+) (\d+), (\d{4})$/);
      return m && short(t) ? [[`${m[3]}-${String(MONTHS.indexOf(m[1]) + 1).padStart(2, '0')}-${m[2].padStart(2, '0')}`, short(t)]] : [];
    }))(),
    (async () => {
      const l = (await get('https://www.treasurydirect.gov/TA_WS/securities/upcoming?format=json')).filter(a => /Note|Bond/.test(a.securityType) && a.competitiveAuctionCloseDate);
      const by = {};
      for (const a of l) (by[a.competitiveAuctionCloseDate.slice(0, 10)] ??= []).push(parseInt(a.securityTerm));
      return Object.entries(by).map(([d, y]) => [d, `${[...new Set(y)].sort((a, b) => a - b).join(' and ')}-year ${y.length > 1 ? 'auctions' : 'auction'}`]);
    })(),
    // The Labor Department refuses automated requests, but FRED lists its dates
    ...(fredKey ? [[50, 'Jobs report'], [10, 'Consumer prices']] : []).map(async ([release_id, n]) =>
      (await askFred('release/dates', { release_id, include_release_dates_with_no_data: 'true', sort_order: 'desc', limit: 40 })).release_dates.map(d => [d.date, n]))
  ]);
  const ok = parts.filter(p => p.status === 'fulfilled');
  parts.forEach((p, i) => p.status === 'rejected' && console.warn(`calendar ${['Fed', 'BEA', 'Census', 'Treasury', 'jobs', 'prices'][i]}: ${p.reason.message}`));
  if (!ok.length) throw new Error('no calendar answered');
  return ok.flatMap(p => p.value);
});
// Monday to Friday of this week, or of the next one at the weekend
export function week(list, now) {
  const t = new Date(now.toLocaleDateString('en-CA', { timeZone: 'America/New_York' }) + 'T00:00:00Z'), w = t.getUTCDay();
  const monday = w === 6 ? 2 : 1 - w;
  return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((d, i) => {
    const date = day(t, monday + i);
    const l = [...new Set([...(goodFriday(+date.slice(0, 4)) === date ? ['US markets closed'] : []), ...(list ?? []).filter(e => e[0] === date).map(e => e[1])])].slice(0, 3).join(', ');
    return { d, t: !list && !l ? 'unavailable' : l ? l[0].toUpperCase() + l.slice(1) : 'Nothing major listed' };
  });
}

export async function markets() {
  const [sp, nq, dj, y, br, wt, fx, btc, ev] = await Promise.all([...['SP500', 'NASDAQCOM', 'DJIA', 'DGS10', 'DCOILBRENTEU', 'DCOILWTICO'].map(fred), currencies(), bitcoin(), events()]);
  const usd = v => '$' + num(v);
  return {
    us: [row('S&P 500', sp), row('Nasdaq', nq), row('Dow', dj), yields(y)],
    comm: [row('Brent crude', br, usd), row('US crude', wt, usd),
      fx ? ['Yen per dollar', num(fx[1].yen), change(fx[0].yen, fx[1].yen)] : none('Yen per dollar'),
      fx ? ['Dollars per euro', num(fx[1].eur, 4), change(fx[0].eur, fx[1].eur)] : none('Dollars per euro'),
      btc ? ['Bitcoin', '$' + num(btc.v, 0), change(btc.open, btc.v)] : none('Bitcoin')],
    week: week(ev, new Date()),
    asOf: [['S&P 500', sp], ['Nasdaq', nq], ['Dow', dj], ['10-year yield', y], ['Brent', br], ['US crude', wt], ['currencies', fx]].filter(([, l]) => l).map(([n, l]) => [n, l[1].date]),
    bitcoinAt: btc?.at
  };
}
