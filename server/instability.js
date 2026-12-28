// Instability scores for 31 countries, worked out every 15 minutes. All the numbers are in instability.config.js.
import { place } from '../src/places.js';
import { COUNTRIES } from './countries.js';
import CONFIG from './instability.config.js';
import { get, keep } from './markets.js';
import { recall, save } from './memory.js';
import { headlines, stories } from './news.js';

const MINUTE = 60000, HOUR = 60 * MINUTE, DAY = 24 * HOUR;
const CODES = COUNTRIES.map(c => c.code), limit = (v, most) => Math.min(most, Math.max(0, v));

// ---- The sum ----

// parts: { unrest, conflict, security, information }, each 0 to 100, or null when its source is down
export function score(baseline, parts, { advice = 0, news = 0, hotspot = false, deaths = 0 } = {}) {
  const w = CONFIG.weights, m = CONFIG.minimums;
  const usual = baseline * w.baseline;
  const events = w.events * ['unrest', 'conflict', 'security', 'information'].reduce((s, k) => s + (parts[k] ?? 0) * w[k], 0);
  const boosts = (CONFIG.boosts.advice[advice] ?? 0) + limit(news, CONFIG.boosts.news.most) + (hotspot ? CONFIG.boosts.hotspot : 0);
  const minimum = Math.max(m.advice[advice] ?? 0, deaths >= CONFIG.deaths.war ? m.war : deaths >= CONFIG.deaths.conflict ? m.conflict : 0);
  const total = Math.round(limit(Math.max(usual + events + boosts, minimum), 100));
  // Whole numbers that add up to the score
  const u = Math.round(usual), e = Math.min(Math.round(events), total - u);
  return { score: total, usual: u, events: e, extra: total - u - e };
}
export const unrest = (articles, multiplier) => limit(articles * multiplier * CONFIG.unrest.perArticle, CONFIG.unrest.most);
export const conflict = (articles, multiplier) => limit(Math.log1p(articles * multiplier) / Math.log1p(CONFIG.conflict.full) * CONFIG.conflict.most, CONFIG.conflict.most);

// ---- GDELT: articles that report protests (code 14) and assault or fighting (18, 19, 20) ----

const FROM = Object.fromEntries(CODES.flatMap(k => CONFIG.countries[k].gdelt.map(g => [g, k])));
// The one file inside a zip archive
export async function unzip(buffer) {
  const v = new DataView(buffer);
  let end = buffer.byteLength - 22;
  while (end >= 0 && v.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error('not a zip file');
  const dir = v.getUint32(end + 16, true), size = v.getUint32(dir + 20, true), at = v.getUint32(dir + 42, true);
  const start = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true);
  return new Response(new Blob([buffer.slice(start, start + size)]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
}
// { country: [protest articles, fighting articles] }. One article often gives many rows, so each address counts once
export function count(file) {
  const seen = {};
  for (const line of file.split('\n')) {
    const f = line.split('\t'), k = FROM[f[53]], kind = f[28] === '14' ? 0 : ['18', '19', '20'].includes(f[28]) ? 1 : -1;
    if (k && kind >= 0) (seen[k] ??= [new Set(), new Set()])[kind].add(f[60]);
  }
  return Object.fromEntries(Object.entries(seen).map(([k, l]) => [k, l.map(s => s.size)]));
}
let files; // time of each 15-minute file: its counts
const stamp = t => new Date(t).toISOString().replace(/\D/g, '').slice(0, 14);
async function events(most) {
  files ??= recall('gdelt files') ?? {};
  const last = (await get('http://data.gdeltproject.org/gdeltv2/lastupdate.txt', 'text')).match(/(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)00\.export/);
  if (!last) throw new Error('GDELT sent an unexpected answer');
  const [, y, mo, d, h, mi] = last.map(Number), newest = Date.UTC(y, mo - 1, d, h, mi);
  if (Date.now() - newest > 3 * HOUR) throw new Error('GDELT has stopped updating');
  const want = Array.from({ length: 96 }, (_, k) => stamp(newest - k * 15 * MINUTE)), missing = want.filter(s => !files[s]).slice(0, most);
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let s; (s = missing.shift());) try {
      const r = await fetch(`http://data.gdeltproject.org/gdeltv2/${s}.export.CSV.zip`, { signal: AbortSignal.timeout(20000) });
      if (r.ok) files[s] = count(await unzip(await r.arrayBuffer()));
    } catch {}
  }));
  files = Object.fromEntries(want.filter(s => files[s]).map(s => [s, files[s]]));
  save('gdelt files', files);
  const l = Object.values(files);
  if (l.length < 80) throw new Error(`only ${l.length} of 96 files so far`);
  return { at: newest, by: Object.fromEntries(CODES.map(k => [k, [0, 1].map(n => l.reduce((s, f) => s + (f[k]?.[n] ?? 0), 0))])) };
}

// ---- adsb.lol: military aircraft in the air now, by the country below them ----

const RINGS = Object.fromEntries(COUNTRIES.map(c => [c.code, c.path.split('M').filter(Boolean).map(r => r.replace('Z', '').split('L').map(p => p.split(',').map(Number)))]));
export function over({ lat, lon }) {
  const x = (lon + 128) * 3, y = (78 - lat) * 3.75; // the outlines' scale
  return CODES.find(k => RINGS[k].reduce((inside, r) => {
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) inside = !inside;
    return inside;
  }, false));
}
const RANGE = Object.fromEntries(CODES.map(k => [k, CONFIG.countries[k].aircraft.map(h => parseInt(h, 16))]));
export function foreign(aircraft) {
  const by = Object.fromEntries(CODES.map(k => [k, 0]));
  for (const a of aircraft) {
    if (typeof a.lat !== 'number' || typeof a.lon !== 'number' || a.alt_baro === 'ground' || !/^[\da-f]{6}$/i.test(a.hex)) continue;
    const k = over(a), id = parseInt(a.hex, 16);
    if (k && !(id >= RANGE[k][0] && id <= RANGE[k][1])) by[k]++;
  }
  return by;
}
async function flights() {
  const { ac } = await get('https://api.adsb.lol/v2/mil');
  if (!ac?.length) throw new Error('adsb.lol listed no aircraft');
  return { at: Date.now(), by: foreign(ac) };
}

// ---- State Department travel advice ----

export const advice = titles => Object.fromEntries(CODES.map(k => {
  const is = new RegExp(`^(${COUNTRIES.find(c => c.code === k).name}${CONFIG.countries[k].advice ? '|' + CONFIG.countries[k].advice : ''})\\b.*Level (\\d)`, 'i');
  return [k, Number(titles.map(t => t.match(is)?.[2]).find(Boolean) ?? 0)];
}));
async function advisories() {
  const by = advice((await get('https://cadataapi.state.gov/api/TravelAdvisories')).map(a => a.Title ?? ''));
  if (Object.values(by).filter(Boolean).length < 20) throw new Error('the travel advice was incomplete');
  return { at: Date.now(), by };
}

// ---- UCDP: deaths over 12 months in fighting that involves a government ----

export function* rows(csv) {
  let row = [], cell = '', quoted = false;
  for (let i = 0; i < csv.length; i++) {
    const ch = csv[i];
    if (quoted) { if (ch !== '"') cell += ch; else if (csv[i + 1] === '"') { cell += ch; i++; } else quoted = false; }
    else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n') { row.push(cell.replace(/\r$/, '')); yield row; row = []; cell = ''; }
    else cell += ch;
  }
  if (cell || row.length) { row.push(cell); yield row; }
}
export function deaths(list) {
  const all = new Map();
  for (const csv of list) {
    let at;
    for (const r of rows(csv)) {
      if (!at) { at = Object.fromEntries(r.map((n, k) => [n.replace(/^\uFEFF/, ''), k])); continue; }
      if (r[at.type_of_violence] === '1') all.set(r[at.id], [r[at.country], Date.parse(r[at.date_end].slice(0, 10)), Number(r[at.best]) || 0]);
    }
  }
  const last = [...all.values()].reduce((m, r) => Math.max(m, r[1] || 0), 0);
  return { until: last, by: Object.fromEntries(COUNTRIES.map(c => [c.code, [...all.values()].reduce((s, [n, t, d]) => s + (n.startsWith(c.name) && t > last - 365 * DAY ? d : 0), 0)])) };
}
async function wars() {
  const page = await get('https://ucdp.uu.se/downloads/', 'text');
  const links = [...new Set(page.match(/candidateged\/GEDEvent_v[\d_]+\.csv/g))].sort(), old = recall('ucdp');
  if (!links.length) throw new Error('UCDP listed no files');
  // New files come once a month; there is no need to load the same ones again
  if (old && old.links.join() === links.join()) return { ...old, at: Date.now() };
  const load = async l => { const r = await fetch('https://ucdp.uu.se/downloads/' + l, { signal: AbortSignal.timeout(90000) }); if (!r.ok) throw new Error(`UCDP answered ${r.status}`); return r.text(); };
  const v = { at: Date.now(), links, ...deaths(await Promise.all(links.map(load))) };
  save('ucdp', v);
  return v;
}

// ---- The app's own headlines ----

export const severity = h => CONFIG.severity.find(([, words]) => words.test(h))?.[0] ?? 'low';
export function information(list, now) {
  const c = CONFIG.information, n = CONFIG.boosts.news;
  return Object.fromEntries(CODES.map(k => {
    const mine = list.filter(s => now - s.t < c.hours * HOUR && CONFIG.countries[k].names.test(s.h)).map(s => ({ ...s, is: severity(s.h) }));
    const quick = mine.filter(s => now - s.t < n.hours * HOUR && (s.is === 'critical' || s.is === 'high')).length;
    return [k, { part: limit(mine.reduce((s, x) => s + c[x.is], 0), c.most), news: limit(quick * n.perStory, n.most), stories: mine.length }];
  }));
}
const apart = (a, b) => { const r = Math.PI / 180, s = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lon - a.lon) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(s)); };
// Countries beside a flashpoint that a headline on the page is near
export const hotspots = shown => { const l = shown.map(place).filter(Boolean); return new Set(CONFIG.flashpoints.filter(f => l.some(p => apart(p, f) <= f.km)).flatMap(f => f.countries)); };

// ---- Putting it together ----

// The change since the saved score closest to 24 hours ago, or null without one
export function change(history, code, now, value) {
  const l = history.filter(h => Math.abs(now - DAY - h.at) <= HOUR && h.s[code] !== undefined).sort((a, b) => Math.abs(now - DAY - a.at) - Math.abs(now - DAY - b.at));
  return l.length ? value - l[0].s[code] : null;
}
async function work(most) {
  const fresh = (v, hours) => v && Date.now() - v.at < hours * HOUR ? v.by : null;
  const [g, f, a, w, news] = await Promise.all([keep('gdelt', 14 * MINUTE, () => events(most)), keep('military flights', 14 * MINUTE, flights), keep('travel advice', 6 * HOUR, advisories), keep('ucdp check', DAY, wars), headlines()]);
  const now = Date.now(), all = stories(), said = all.length ? information(all, now) : null, hot = hotspots(news.desks.flatMap(d => d.items.map(i => i.h)));
  const ev = fresh(g, 6), fl = fresh(f, 1), ad = fresh(a, 7 * 24), wa = fresh(w, 60 * 24);
  if (!ev && !fl && !said) throw new Error('no source answered');
  const history = (recall('instability history') ?? past).filter(h => now - h.at < DAY + 2 * HOUR), countries = {};
  for (const { code: k, baseline, multiplier } of COUNTRIES) {
    const parts = { unrest: ev && unrest(ev[k][0], multiplier), conflict: ev && conflict(ev[k][1], multiplier), security: fl && limit(fl[k] * CONFIG.security.perAircraft, CONFIG.security.most), information: said && said[k].part };
    const more = { advice: ad?.[k] ?? 0, news: said?.[k].news ?? 0, hotspot: hot.has(k), deaths: wa?.[k] ?? 0 }, r = score(baseline, parts, more);
    countries[k] = { ...r, change: change(history, k, now, r.score), parts, from: { protests: ev?.[k][0], fighting: ev?.[k][1], flights: fl?.[k], stories: said?.[k].stories, ...more } };
  }
  past = [...history, { at: now, s: Object.fromEntries(CODES.map(k => [k, countries[k].score])) }];
  save('instability history', past);
  return { at: now, countries };
}
let past = [], filesAtOnce = 96;
// Without a disk, nothing survives a restart, so the history is also kept in memory
export const fewerFiles = n => { filesAtOnce = n; };
export const instability = async () => (await keep('instability', CONFIG.everyMinutes * MINUTE, () => work(filesAtOnce))) ?? { at: 0, countries: {} };
export const keepScores = () => { instability(); setInterval(instability, MINUTE).unref(); };
