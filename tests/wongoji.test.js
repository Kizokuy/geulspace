const assert = require('node:assert/strict');
global.window = {};
require('../wongoji.js');

const { renderHtml, countChars, COLS } = global.window.Wongoji;

// 1. Basic indentation (cell 0 is indent)
const r1 = renderHtml('안녕.');
assert.equal(r1.rows, 1);
assert.equal(r1.cellCount, COLS);
assert.ok(r1.html.includes('class="wongoji-cell indent"'));

// 2. Digit pairing (2026 -> two pair cells)
const r2 = renderHtml('2026년');
assert.ok(r2.html.includes('>20<'));
assert.ok(r2.html.includes('>26<'));

// 3. Latin pairing (AI -> 1 pair cell, SNS -> 'SN' + 'S')
const r3 = renderHtml('AI와 SNS');
assert.ok(r3.html.includes('class="wongoji-cell pair">AI<'));
assert.ok(r3.html.includes('class="wongoji-cell pair">SN<'));
assert.ok(r3.html.includes('>S<'));

// 4. End-of-line punctuation sharing (cell 20 gets '.' inside punct-end)
const nineteen = '가'.repeat(19); // indent(1) + 19 = 20 full cells
const r4 = renderHtml(nineteen + '.');
assert.equal(r4.rows, 1, 'period at cell 21 must share cell 20');
assert.ok(r4.html.includes('class="punct-end">.<'));

// 5. countChars ignores newlines
assert.equal(countChars('가나다\n라마'), 5);

console.log('ALL WONGOJI TESTS PASSED');
