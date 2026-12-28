// Ten questions and their odds from Polymarket's public data service. Reading only; it needs no key.
import { get, keep } from './markets.js';
import CONFIG from './polymarket.config.js';

const API = 'https://gamma-api.polymarket.com', DAY = 864e5, MINUTE = 60000;
const list = v => { try { return Array.isArray(v) ? v : JSON.parse(v); } catch { return []; } };

// The questions of an event that can still be answered, with the chance of yes in percent
const questions = (event, now) => (event.markets ?? []).map(m => {
  const yes = list(m.outcomes).findIndex(o => /^yes$/i.test(o)), chance = Number(list(m.outcomePrices)[yes]) * 100;
  return { open: m.active && !m.closed && yes >= 0, q: m.question, chance, traded: Number(m.volumeNum ?? m.volume) || 0, ends: Date.parse(m.endDate ?? event.endDate) };
}).filter(m => m.open && m.q && m.chance >= 0 && m.chance <= 100 && m.ends > now);

// One question per event: the date closest to three months away, or the likeliest answer when all end together
export function best(event, now, { pinned = false } = {}) {
  const [low, high] = CONFIG.chance;
  const l = questions(event, now).filter(m => pinned || (m.traded >= CONFIG.minTraded && m.chance >= low && m.chance <= high && m.ends - now >= CONFIG.minDays * DAY && !CONFIG.leaveOutWords.test(m.q)));
  const far = m => Math.round(Math.abs(m.ends - now - CONFIG.nearDays * DAY) / DAY);
  l.sort((a, b) => far(a) - far(b));
  // Answers to one question can have end dates a few days apart, so those count as the same date
  const { open, ...m } = l.filter(m => Math.abs(m.ends - l[0].ends) <= 10 * DAY).sort((a, b) => b.chance - a.chance)[0] ?? {};
  return m.q ? { ...m, slug: event.slug } : null;
}
export function allowed(event, group) {
  const topics = (event.tags ?? []).map(t => t.slug?.toLowerCase());
  if (event.closed || CONFIG.leaveOutWords.test(event.title) || topics.some(t => CONFIG.leaveOutTopics.includes(t) || group.not?.includes(t))) return false;
  return group.name !== 'us politics' || topics.includes(CONFIG.home) || !topics.some(t => CONFIG.foreign.includes(t));
}
// byGroup: { name: [events] }. The most traded questions of each group, none twice
export function choose(byGroup, pinned, now) {
  const seen = new Set(pinned.map(p => p.slug)), out = [...pinned];
  for (const g of CONFIG.groups) {
    const l = (byGroup[g.name] ?? []).filter(e => !seen.has(e.slug) && allowed(e, g)).map(e => best(e, now)).filter(Boolean).sort((a, b) => b.traded - a.traded);
    for (const m of [...new Map(l.map(m => [m.slug, m])).values()].slice(0, g.count)) { seen.add(m.slug); out.push(m); }
  }
  return out.slice(0, 10);
}

const event = slug => get(`${API}/events/slug/${encodeURIComponent(slug)}`);
// Finding the questions takes large answers, so it is done once an hour
const find = () => keep('polymarket events', 60 * MINUTE, async () => {
  const now = Date.now(), byGroup = {};
  const pinned = (await Promise.all(CONFIG.pinned.map(async s => { try { return best(await event(s), now, { pinned: true }); } catch (e) { console.warn(`Polymarket, ${s}: ${e.message}`); } }))).filter(Boolean);
  for (const g of CONFIG.groups) byGroup[g.name] = (await Promise.all(g.topics.map(async t => {
    const { id } = await get(`${API}/tags/slug/${t}`), all = [];
    let after = '';
    for (let page = 0; page < 3; page++) {
      const r = await get(`${API}/events/keyset?tag_id=${id}&closed=false&limit=50&order=volume&ascending=false${after && '&after_cursor=' + encodeURIComponent(after)}`);
      all.push(...r.events);
      if (!(after = r.next_cursor)) break;
    }
    return all;
  }))).flat();
  const l = choose(byGroup, pinned, now);
  if (!l.length) throw new Error('had no questions');
  return l;
});
// The odds of those questions, every ten minutes
const latest = () => keep('polymarket odds', 10 * MINUTE, async () => {
  const chosen = await find();
  if (!chosen) throw new Error('had no questions');
  const l = await Promise.all(chosen.map(async c => {
    const e = await event(c.slug), m = questions(e, Date.now()).find(m => m.q === c.q);
    return m && { q: m.q, chance: m.chance, traded: m.traded, ends: m.ends, u: 'https://polymarket.com/event/' + c.slug };
  }));
  return { at: Date.now(), list: l.filter(Boolean) };
});
export async function odds() {
  const r = await latest();
  // A question goes as soon as it closes, even if Polymarket cannot be reached
  return r ? { at: r.at, list: r.list.filter(m => m.ends > Date.now()) } : { at: 0, list: [] };
}
