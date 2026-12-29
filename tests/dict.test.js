const assert = require('node:assert/strict');
global.window = {};
require('../data/hanja_preview.js');
require('../data/hanja_ext.js');
require('../dict-db.js');

const { getCuratedRoots, decomposeWord, parseImportText } = global.window.GeulDictDB;

// 1. Curated count = 36 + 24 = 60 roots / 180 words
const roots = getCuratedRoots();
assert.equal(roots.length, 60);
assert.equal(roots.reduce((s, r) => s + r.words.length, 0), 180);

// 2. Syllable breakdown works on Korean compound word
const dec = decomposeWord('환경보호');
assert.equal(dec.length, 4);
assert.ok(dec[0].candidates.some((c) => c.hanja === '環'));
assert.ok(dec[2].candidates.some((c) => c.hanja === '保'));

// 3. Import parser handles hanja.txt format
const parsedTxt = parseImportText('# comment\n가:佳:아름다울 가\n증:增:더할 증');
assert.equal(parsedTxt.length, 2);
assert.equal(parsedTxt[1].hanja, '增');

// 4. Import parser handles hanjadict table.json format
const parsedJson = parseImportText(JSON.stringify({ '雪': '눈 설', '增': '더할 증' }));
assert.equal(parsedJson.length, 2);
assert.equal(parsedJson[0].hangul, '설');

console.log('ALL DICT TESTS PASSED');
