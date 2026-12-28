// Tests the calendar and price rules without the network
import assert from 'node:assert/strict';
import { goodFriday, lastTwo, week, markets } from '../server/markets.js';
assert.deepEqual([2025, 2026, 2027, 2030].map(goodFriday), ['2025-04-18', '2026-04-03', '2027-03-26', '2030-04-19']);
assert.deepEqual(lastTwo('date,X\n2026-12-22,5\n2026-12-23,6\n2026-12-24,.\n2026-12-25,\n'), [{ date: '2026-12-22', v: 5 }, { date: '2026-12-23', v: 6 }]);
const list = [['2026-12-30', 'Fed meeting minutes'], ['2027-01-01', 'US markets closed'], ['2027-01-07', 'Trade balance']];
const w = d => week(list, new Date(d)).map(x => x.t);
assert.deepEqual(w('2026-12-28T07:00:00Z'), ['Nothing major listed', 'Nothing major listed', 'Fed meeting minutes', 'Nothing major listed', 'US markets closed']);
assert.deepEqual(w('2027-01-02T04:00:00Z')[4], 'US markets closed'); // still Friday evening in New York
assert.deepEqual(w('2027-01-02T15:00:00Z')[3], 'Trade balance'); // Saturday shows next week
assert.deepEqual(w('2027-01-03T15:00:00Z')[3], 'Trade balance'); // so does Sunday
assert.equal(week(undefined, new Date('2026-12-28T07:00:00Z'))[0].t, 'unavailable');
console.warn = () => {}; globalThis.fetch = async () => { throw new Error('offline'); };
const m = await markets();
assert.ok([...m.us, ...m.asia, ...m.comm].every(r => r[1] === '' && r[3] === 'unavailable'));
console.log('all market rules passed');
