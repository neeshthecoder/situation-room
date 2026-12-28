// Tests where dots go. Usage: node scripts/places.test.mjs
import assert from 'node:assert/strict';
import { place, covers, dots, onMap } from '../src/places.js';
import { CH } from '../src/design.js';
const at = h => { const p = place(h); return p && p.n; };
for (const [h, want] of [
  ['Houthis hit a power substation in Jeddah', 'Jeddah'], ['Russian drones attack Kyiv, setting fires', 'Kyiv'], ['Ukrainian missiles reportedly strike Russian aerospace plant in Smolensk', 'Smolensk'],
  ['Lawmakers Warn Trump Against Military Action in Cuba', 'Cuba'], ['Ousted Bangladesh PM Hasina reaches Indian side of border', 'Bangladesh'], ["Taiwan pushes back against Trump's reported claim that it is part of China", 'Taiwan'],
  ['North Korean crypto hacks are reportedly powered by AI', 'North Korea'], ['Senate passes budget', 'Washington'], ['Helicopter crash kills four in Nepal: Police', 'Nepal'],
  // Unsure, or no place at all
  ['Nvidia heads for its first losing year', null], ['Georgia governor signs bill', null], ['Michael Jordan sells stake', null], ['New York Times wins prize', null], ['China and Japan hold talks', 'China'], ['Leaders of Israel and Iran trade threats', null], ['Talks between Moscow and Kyiv stall', null], ['Shares of Turkeyfoot rise', null]
]) assert.equal(at(h), want, h);
assert.deepEqual(onMap({ lon: -128, lat: 78 }), [0, 0]);
const where = h => covers(place(h))[0];
assert.deepEqual(['Fire in Tokyo', 'Protest in Berlin', 'Vote in London', 'Strike in Paris', 'Blast in Beirut', 'Storm in Miami'].map(where), ['cna', 'dw', 'bbc', 'f24', 'aje', 'nbc']);
const boxes = CH.map(c => [...c.box, 114, 97]), marks = CH.map(c => c.dot);
const many = ['Blast in Kyiv', 'Vote in Paris', 'Fire in Singapore', 'Talks in Doha', 'Storm in Miami', 'Protest in New York'].map((h, d) => ({ name: 'D' + d, items: Array.from({ length: 5 }, (_, k) => ({ h, u: d + '/' + k })) }));
const l = dots(many, boxes, marks);
assert.equal(l.length, 16);
for (const [k, a] of l.entries()) {
  assert.ok(boxes.every(([x, y, w, h]) => a.x < x || a.x > x + w || a.y < y || a.y > y + h), 'not under a thumbnail');
  assert.ok(l.every((b, m) => m === k || Math.hypot(a.x - b.x, a.y - b.y) >= 14), 'no overlap');
}
for (const c of CH) assert.ok(c.box[0] >= 0 && c.box[0] + 114 <= 840 && c.box[1] + 97 <= 414);
assert.deepEqual(dots([{ name: 'AI', items: [{ h: 'Nvidia rises', u: 'x' }] }], boxes, marks), []);
console.log('all map rules passed');
