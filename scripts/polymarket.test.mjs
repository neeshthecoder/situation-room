// Tests how questions are chosen. Usage: node scripts/polymarket.test.mjs
import assert from 'node:assert/strict';
import { allowed, best, choose } from '../server/polymarket.js';
const now = Date.parse('2026-12-28T12:00:00Z'), on = d => new Date(now + d * 864e5).toISOString();
const market = (q, days, chance, volume, more) => ({ question: q, active: true, closed: false, endDate: on(days), outcomes: '["Yes", "No"]', outcomePrices: JSON.stringify([String(chance), String(1 - chance)]), volume: String(volume), ...more });
const event = (slug, markets, tags = [], title = slug) => ({ slug, title, markets, tags: tags.map(slug => ({ slug })) });
// Several dates: the one nearest three months. One date: the likeliest answer
assert.equal(best(event('a', [market('Soon', 20, .5, 9e6), market('Three months', 93, .5, 3e5), market('Late', 300, .5, 9e6)]), now).q, 'Three months');
assert.equal(best(event('a', [market('Small', 90, .2, 9e6), market('Big', 90, .6, 3e5)]), now).q, 'Big');
assert.equal(best(event('a', [market('Nearer', 90, .2, 9e6), market('Likelier', 92, .6, 3e5)]), now).q, 'Likelier');
// Too little traded, nearly certain, closed, about to end, not a yes or no question
for (const m of [market('x', 90, .5, 249000), market('x', 90, .98, 1e6), market('x', 90, .02, 1e6), market('x', 90, .5, 1e6, { closed: true }), market('x', 3, .5, 1e6), market('x', -1, .5, 1e6), market('x', 90, .5, 1e6, { outcomes: '["Up", "Down"]' }), market('What will Trump say?', 90, .5, 1e6)]) assert.equal(best(event('a', [m]), now), null);
// The No price is never shown as the Yes price
assert.equal(best(event('a', [market('x', 90, .5, 1e6, { outcomes: '["No", "Yes"]', outcomePrices: '["0.3", "0.7"]' })]), now).chance, 70);
const us = { name: 'us politics' }, world = { name: 'world' };
assert.ok(!allowed(event('a', [], ['politics', 'world']), us)); assert.ok(allowed(event('a', [], ['politics', 'world', 'united-states']), us)); assert.ok(allowed(event('a', [], ['world']), world));
assert.ok(!allowed(event('a', [], ['Sports']), world)); assert.ok(!allowed(event('a', [], [], 'Bitcoin above 100k?'), world));
const many = (p, n) => Array.from({ length: n }, (_, k) => event(p + k, [market(p + k, 90, .5, 3e5 + k)]));
const l = choose({ world: [...many('w', 6), ...many('w', 6)], 'us politics': [...many('w', 6), ...many('u', 3)], economy: many('e', 3), 'ai and tech': many('t', 3) }, [], now).map(x => x.slug);
assert.deepEqual(l, ['w5', 'w4', 'w3', 'w2', 'u2', 'w1', 'e2', 'e1', 't2', 't1']);
assert.equal(choose({ world: many('w', 6) }, [{ slug: 'w5', q: 'Pinned' }], now)[0].q, 'Pinned');
console.log('all Polymarket rules passed');
