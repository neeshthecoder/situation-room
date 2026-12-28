// How instability scores are shown: levels, colours, the three above each desk, and where the card goes
import { COUNTRIES } from '../server/countries.js';
export { COUNTRIES };
export const NAMES = Object.fromEntries(COUNTRIES.map(c => [c.code, c.name]));
// Name, colour of bars, colour on the map
export const level = n => n > 80 ? ['Critical', '#F0453A', '#BE2F24'] : n > 65 ? ['High', '#EE8A35', '#92501F'] : n > 50 ? ['Elevated', '#C9A06A', '#66503A'] : n > 30 ? ['Normal', '#9A9A9A', '#4C4844'] : ['Low', '#6E6E6E', '#3C3C3C'];
export const KEY = [0, 31, 51, 66, 81].map(n => level(n)[2]);
export const DESKS = {
  'Washington': ['US', 'MX', 'CU', 'VE', 'BR'],
  'Middle East': ['YE', 'SY', 'LB', 'IL', 'IR', 'IQ', 'SA', 'AE', 'QA', 'EG'],
  'Europe': ['UA', 'RU', 'TR', 'PL', 'DE', 'FR', 'GB'],
  'Asia': ['AF', 'PK', 'CN', 'IN', 'MM', 'KP', 'KR', 'TW', 'JP']
};
// The two highest, then the biggest change of 3 or more among the rest, or else the third highest. Highest first.
export function three(desk, countries) {
  const high = (a, b) => b.score - a.score || b.usual + b.events - a.usual - a.events; // many share a minimum
  const l = (DESKS[desk] ?? []).filter(k => countries[k]).map(code => ({ code, ...countries[code] })).sort(high), rest = l.slice(2);
  const moved = rest.filter(c => Math.abs(c.change ?? 0) >= 3).sort((a, b) => Math.abs(b.change) - Math.abs(a.change))[0];
  return [...l.slice(0, 2), ...[moved ?? rest[0]].filter(Boolean)].sort(high);
}

// The card's corner in pixels, on a map of W by H: right of the country, else left, else below. Russia's goes below when it fits.
export const CARD = 268;
// A country's edges, with nearby islands such as Corsica that the saved edges leave out
const EDGE = Object.fromEntries(COUNTRIES.map(c => {
  const xs = c.path.match(/[ML][\d.]+/g).map(n => +n.slice(1)), ys = c.path.match(/,[\d.]+/g).map(n => +n.slice(1));
  return [c.code, { left: Math.min(...xs.filter(x => x > c.left - 15)), right: Math.max(...xs.filter(x => x < c.right + 15)), bottom: Math.max(...ys) }];
}));
export function beside(code, W, H, h) {
  const c = COUNTRIES.find(x => x.code === code), x = W / 840, y = H / 517.5, e = EDGE[code], right = e.right * x + 10, left = e.left * x - 10 - CARD;
  const under = e.bottom * y + 8, top = Math.max(8, Math.min(c.middle * y - 60, H - h - 8));
  const below = { x: Math.max(8, Math.min((c.left + c.right) / 2 * x - CARD / 2, W - CARD - 8)), y: under };
  if (code === 'RU' && under + h <= H) return below;
  if (right + CARD <= W) return { x: right, y: top };
  return left >= 0 ? { x: left, y: top } : below;
}
