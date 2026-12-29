const assert = require('node:assert/strict');
global.window = {};
global.localStorage = { getItem: () => null, setItem: () => {} };
require('../srs.js');

const { computeNext } = global.window.GeulSRS;
const now = 1_700_000_000_000;

// 1. Again resets reps & sets 10 min delay
const again = computeNext({ reps: 3, intervalDays: 10, ease: 2.5 }, 1, now);
assert.equal(again.reps, 0);
assert.equal(again.intervalDays, 0);
assert.equal(again.dueAt, now + 10 * 60 * 1000);

// 2. Good progression: 0 -> 1d -> 3d -> >=7d
const g1 = computeNext(null, 3, now);
assert.equal(g1.intervalDays, 1);
assert.equal(g1.reps, 1);

const g2 = computeNext(g1, 3, now);
assert.equal(g2.intervalDays, 3);
assert.equal(g2.reps, 2);

const g3 = computeNext(g2, 3, now);
assert.ok(g3.intervalDays >= 7);
assert.equal(g3.reps, 3);

// 3. Easy gives 4d on first review & increases ease
const e1 = computeNext(null, 4, now);
assert.equal(e1.intervalDays, 4);
assert.ok(e1.ease > 2.5);

console.log('ALL SRS TESTS PASSED');
