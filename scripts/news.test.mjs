// Tests the headline rules and feed failures without the network. Usage: node scripts/news.test.mjs
import assert from 'node:assert/strict';
import { choose, parse, words, sameStory, refresh } from '../server/news.js';

const S = (h, s = '') => ({ w: words(h), all: words(h + ' ' + s) });
const same = [
  ['Singapore charges former Nvidia customer Megaspeed over $162 million in alleged criminal proceeds', 'Singapore becomes first country to charge Megaspeed in Nvidia chip scandal'],
  ['Lawmakers Warn Trump Against Military Action in Cuba', 'U.S. lawmakers warn Trump against military action in Cuba'],
  ["Serbia's student-led movement declares victory in presidential election", "Serbia's student movement declares victory of candidate Radomir Saicic in presidential election"]];
const different = [
  ['Russian drones attack Kyiv, setting fires', 'Russian strikes kill at least 12 in Ukraine'],
  ['Trump warns Republicans that chip export bill would hurt', 'Democrats pledge to check Trump on Cuba'],
  ['Capital One to buy Cars.com for about $993 million', 'Shell to Sell Stake in Silicon Ranch to Apollo for $1.46 Billion']];
for (const [a, b] of same) assert.ok(sameStory(S(a), S(b)), a);
for (const [a, b] of different) assert.ok(!sameStory(S(a), S(b)), a);

const now = Date.now(), item = (h, m, hours = 1) => ({ h, m, u: 'https://example.com/' + encodeURIComponent(h), t: now - hours * 36e5 });
const pick = (desk, l) => choose({ [desk]: l }, now).find(d => d.name === desk).items.map(i => i.h);
assert.deepEqual(pick('Washington', [item('12/27/2026: Electric Shock; Human Towers', 'CBS'), item('Eisenkot faces trouble in Israel', 'CBS'), item('Senate passes budget', 'CBS'), item('Trump signs old order', 'NPR', 60)]), ['Senate passes budget']);
assert.deepEqual(pick('AI', [item('OpenAI launches new GPT-9 model', 'A'), item('Nvidia sues supplier', 'A'), item('Phone sales rise', 'A')]), ['Nvidia sues supplier']);
assert.deepEqual(pick('Deals', [item('Trump hails trade deal', 'A'), item('Shell to buy rival', 'A'), item('Retailers cheer', 'A')]), ['Shell to buy rival']);
assert.equal(pick('Asia', ['Volcano erupts', 'Bridge opens', 'Minister resigns', 'Typhoon nears'].map(h => item(h, 'One outlet'))).length, 2);

assert.equal(pick('Deals', [item('Leonard Blavatnik buys Comcast chief’s stake in CNBC owner Versant', 'FT'), item('Access Industries to Buy Brian Roberts’s Stake in Versant Media', 'WSJ')]).length, 1);
assert.equal(pick('Washington', [item('Trump says he will ban remittances to Somalia', 'A'), item('Trump targets Somali remittances in new move', 'B'), item('Senate passes budget', 'B')]).length, 2);

const [x] = parse('<item><title><![CDATA[AT&amp;T’s “bid” &#8211; now]]></title><link>https://a.b/c?x=1&amp;y=2</link><pubDate>Mon, 28 Dec 2026 07:00:00 GMT</pubDate></item><item><title>Bad</title><link>javascript:alert(1)</link><pubDate>Mon, 28 Dec 2026 07:00:00 GMT</pubDate></item>');
assert.deepEqual([x.h, x.u], ['AT&T’s “bid” – now', 'https://a.b/c?x=1&y=2']);
assert.equal(parse('<item><title>Bad</title><link>javascript:alert(1)</link><pubDate>Mon, 28 Dec 2026 07:00:00 GMT</pubDate></item>').length, 0);

// Feeds work once, then all fail: the last good headlines stay, and after an hour carry their time
const warn = console.warn; console.warn = () => {};
globalThis.fetch = async () => new Response(`<item><title>Senate votes to buy Nvidia chips</title><link>https://a.b/c</link><pubDate>${new Date(now).toUTCString()}</pubDate></item>`);
const all = r => r.desks.flatMap(d => d.items);
assert.ok(all(await refresh(now)).length);
globalThis.fetch = async () => { throw new Error('offline'); };
let r = all(await refresh(now + 10 * 60000)); assert.ok(r.length && !r[0].old);
r = all(await refresh(now + 2 * 36e5)); assert.equal(r[0].old, now);
console.warn = warn;
console.log('all news rules passed');
