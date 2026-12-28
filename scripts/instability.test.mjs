// Tests the instability score. Usage: node scripts/instability.test.mjs
import assert from 'node:assert/strict';
import { deflateRawSync } from 'node:zlib';
import { advice, change, conflict, count, deaths, foreign, hotspots, information, over, score, severity, unrest, unzip } from '../server/instability.js';
import { CARD, COUNTRIES, beside, level, three } from '../src/instability.js';
const parts = (unrest, conflict, security, information) => ({ unrest, conflict, security, information });
// The published sum: 50 × 0.4 + (0 × 0.25 + 40 × 0.3 + 35 × 0.2 + 26 × 0.25) × 0.6 = 35.3, and advice adds 15
assert.deepEqual(score(50, parts(0, 40, 35, 26)), { score: 35, usual: 20, events: 15, extra: 0 });
assert.equal(score(50, parts(0, 40, 35, 26), { advice: 4 }).score, 60);
assert.equal(score(50, parts(0, 40, 35, 26), { advice: 4, deaths: 1000 }).score, 70);
assert.equal(score(5, parts(0, 0, 0, 0), { deaths: 25 }).score, 50); assert.equal(score(5, parts(0, 0, 0, 0), { deaths: 24 }).score, 2);
assert.equal(score(20, parts(0, 0, 0, 0), { news: 99, hotspot: true }).score, 18);
assert.deepEqual(score(20, parts(null, null, null, 40)), score(20, parts(0, 0, 0, 40)), 'a missing part counts as 0');
// The pieces always add up, whatever the values
for (let i = 0; i < 20000; i++) {
  const r = n => Math.random() * n, s = score(Math.floor(r(11)) * 5, parts(r(70), r(70), r(50), r(100)), { advice: Math.floor(r(5)), news: Math.floor(r(6)), hotspot: r(1) > .5, deaths: r(2000) });
  assert.ok(s.usual + s.events + s.extra === s.score && s.score >= 0 && s.score <= 100 && s.extra >= 0 && s.events >= 0, JSON.stringify(s));
}
assert.equal(unrest(1000, 1), 70); assert.equal(conflict(0, 2), 0); assert.equal(conflict(1e6, 3), 70); assert.ok(conflict(100, 2) > conflict(100, 1));
// GDELT: one article counts once however many rows it has, Gaza counts for Israel, other codes for nobody
const line = (kind, place, url) => { const f = Array(61).fill(''); f[28] = kind; f[53] = place; f[60] = url; return f.join('\t'); };
assert.deepEqual(count([line('14', 'IS', 'a'), line('14', 'GZ', 'a'), line('19', 'GZ', 'b'), line('18', 'IS', 'c'), line('04', 'IS', 'd'), line('19', 'XX', 'e'), ''].join('\n')), { IL: [1, 2] });
const name = Buffer.from('a.csv'), body = deflateRawSync('hello\tworld'), head = Buffer.alloc(30), dir = Buffer.alloc(46), end = Buffer.alloc(22);
head.writeUInt32LE(0x04034b50); head.writeUInt16LE(name.length, 26); dir.writeUInt32LE(0x02014b50); dir.writeUInt32LE(body.length, 20); dir.writeUInt16LE(name.length, 28);
end.writeUInt32LE(0x06054b50); end.writeUInt32LE(30 + name.length + body.length, 16);
const zip = Buffer.concat([head, name, body, dir, name, end]); assert.equal(await unzip(zip.buffer.slice(zip.byteOffset, zip.byteOffset + zip.length)), 'hello\tworld');
// Places to countries, and a country's own aircraft do not count
for (const [k, lat, lon] of [['UA', 50.4, 30.5], ['QA', 25.3, 51.4], ['YE', 15.4, 44.2], ['KR', 37.5, 127], ['TW', 24.8, 121.4], ['US', 38, -98], [undefined, 40, -40]]) assert.equal(over({ lat, lon }), k);
const plane = (hex, more) => ({ hex, lat: 52.5, lon: 13.4, alt_baro: 9000, ...more });
assert.equal(foreign([plane('ae1471'), plane('3f0001'), plane('ae1472', { alt_baro: 'ground' }), plane('43c001'), { hex: 'ae1473' }]).DE, 2);
const a = advice(['Ukraine - Level 4: Do Not Travel', 'Mexico Travel Advisory - Level 2: Exercise Increased Caution', 'Burma (Myanmar) - Level 4: Do Not Travel', 'Niger - Level 4: Do Not Travel']);
assert.deepEqual([a.UA, a.MX, a.MM, a.US], [4, 2, 4, 0]);
const csv = 'id,type_of_violence,country,date_end,best,note\n1,1,Ukraine,2026-11-01 00:00:00.000,600,"a, ""b""\nc"\n2,1,Ukraine,2026-10-01,500,x\n3,2,Mexico,2026-10-01,900,x\n4,1,Ukraine,2025-01-01,999,x\n';
assert.equal(deaths([csv, csv]).by.UA, 1100); assert.equal(deaths([csv]).by.MX, 0, 'only fighting that involves a government');
// Headlines
assert.deepEqual(['Russian missiles hit Kyiv', 'Drone attack kills three', 'Thousands protest in Paris', 'Minister visits school'].map(severity), ['critical', 'high', 'medium', 'low']);
const now = Date.now(), said = information([{ h: 'Russian missiles hit Kyiv', t: now }, { h: 'U.S. talks with Iran', t: now - 5 * 36e5 }, { h: 'War in Yemen', t: now - 25 * 36e5 }, { h: 'New Mexico wildfire', t: now }], now);
assert.deepEqual([said.UA.part, said.RU.part, said.US.part, said.IR.part, said.YE.part, said.MX.part, said.UA.news, said.IR.news], [4, 4, .5, .5, 0, 0, 1, 0]);
assert.deepEqual([...hotspots(['Blast in Sanaa', 'Fire in Aden', 'Storm in Miami'])], ['YE']); assert.equal(hotspots(['Storm in Miami']).size, 0);
// No change without a score from about 24 hours ago
const DAY = 864e5;
assert.equal(change([{ at: now - DAY / 2, s: { UA: 60 } }], 'UA', now, 70), null); assert.equal(change([{ at: now - DAY - 5e6, s: { UA: 1 } }], 'UA', now, 70), null);
assert.equal(change([{ at: now - DAY - 3e6, s: { UA: 1 } }, { at: now - DAY + 6e5, s: { UA: 67 } }], 'UA', now, 70), 3);
// Levels, and the three above a desk
assert.deepEqual([30, 31, 50, 51, 65, 66, 80, 81].map(n => level(n)[0]), ['Low', 'Normal', 'Normal', 'Elevated', 'Elevated', 'High', 'High', 'Critical']);
const c = (score, change = null, events = 0) => ({ score, change, usual: 0, events }), pick = l => three('Europe', l).map(x => x.code);
assert.deepEqual(pick({ UA: c(90), RU: c(70), TR: c(50), PL: c(20, 2) }), ['UA', 'RU', 'TR']); assert.deepEqual(pick({ UA: c(90), RU: c(70), TR: c(50, 3), PL: c(20, -4) }), ['UA', 'RU', 'PL']);
assert.deepEqual(pick({ UA: c(70), RU: c(70, null, 9), TR: c(50) }), ['RU', 'UA', 'TR']); assert.deepEqual(three('AI', { UA: c(90) }), []);
// The card stays on the map and never covers its country (far-off territories such as Réunion aside), at every map width the page has
for (const W of [545, 600, 656, 700, 760, 900, 1175]) for (const k of COUNTRIES) {
  const H = W * 414 / 840, p = beside(k.code, W, H, 226), x = W / 840, y = H / 517.5;
  assert.ok(p.x >= 0 && p.x + CARD <= W + .5, `${k.code} ${W}`);
  const inside = k.path.match(/[\d.]+,[\d.]+/g).map(s => s.split(',')).filter(([a]) => a > k.left - 15 && a < k.right + 15).filter(([a, b]) => a * x > p.x && a * x < p.x + CARD && b * y > p.y && b * y < p.y + 226);
  assert.equal(inside.length, 0, `the card covers ${k.name} at ${W}`);
}
console.log('all instability rules passed');
