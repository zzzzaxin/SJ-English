// Node-only verification of the vocabulary normalization logic.
// The Edge/CDP browser test cannot run under this Windows sandbox (mojo named-pipe
// denied, 0x5), so this suite loads the real functions out of app.js and drives
// them directly with the bundled CET4 dataset.
//
// Usage: node tests/datasets.unit.test.js
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const src = fs.readFileSync(path.join(root, 'app.js'), 'utf8');

const reEnd = (s, i) => {
  i += 1;
  let inClass = false;
  while (i < s.length) {
    const ch = s[i];
    if (ch === '\\') { i += 2; continue; }
    if (ch === '[') inClass = true;
    else if (ch === ']') inClass = false;
    else if (ch === '/' && !inClass) { i += 1; break; }
    i += 1;
  }
  while (i < s.length && /[a-z]/i.test(s[i])) i += 1;
  return i;
};
function grab(name) {
  const start = src.indexOf('function ' + name);
  assert.ok(start >= 0, `app.js is missing function ${name}`);
  let depth = 0;
  let i = src.indexOf('{', start);
  let quote = null;
  let prev = '';
  for (; i < src.length; i += 1) {
    const ch = src[i];
    if (quote) {
      if (ch === '\\') { i += 1; continue; }
      if (ch === quote) { quote = null; if (ch !== '`') prev = ch; }
      continue;
    }
    if (ch === '/' && src[i + 1] === '/') { while (i < src.length && src[i] !== '\n') i += 1; prev = ')'; continue; }
    if (ch === '/' && src[i + 1] === '*') { i = src.indexOf('*/', i + 2) + 1; prev = ')'; continue; }
    if (ch === '/' && !/[A-Za-z0-9_$)\]}"'`]/.test(prev)) { i = reEnd(src, i) - 1; prev = ')'; continue; }
    if (ch === '"' || ch === "'" || ch === '`') { quote = ch; continue; }
    if (ch === '{') depth += 1;
    else if (ch === '}') { depth -= 1; if (!depth) { i += 1; break; } }
    if (!/\s/.test(ch)) prev = ch;
  }
  return src.slice(start, i);
}

const names = ['exchangeToFamily', 'normalizeWordRecord', 'normalizeImportedWords'];
const body = names.map(grab).join('\n');
const factory = new Function('exports', `const LEVEL_ORDER = ['A1','A2','B1'];\n${body}\n${names.map(n => `exports.${n} = ${n};`).join('\n')}`);
const api = {};
factory(api);

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks += 1; };

// 1. Bundled CET4 dataset: size, normalization rate, family derivation, meaning cleanup.
const cet4 = JSON.parse(fs.readFileSync(path.join(root, 'datasets', 'cet4.json'), 'utf8'));
ok(Array.isArray(cet4.words), 'cet4.words is an array');
ok(cet4.words.length >= 3500 && cet4.words.length <= 6000, `CET4 word count (${cet4.words.length})`);
const norm = cet4.words.map((w, i) => api.normalizeWordRecord(w, 'cet4', i)).filter(Boolean);
ok(norm.length / cet4.words.length > 0.99, 'CET4 records normalize');
const abandon = norm.find(w => w.word === 'abandon');
ok(abandon && abandon.family.length >= 3, 'CET4 deep record derives a word family');
ok(norm.every(w => w.meaning && !w.meaning.includes('\n')), 'CET4 meanings are newline-free');

// 2. normalizeImportedWords de-duplicates by lowercased word and assigns ids.
const dupes = api.normalizeImportedWords([
  { word: 'dup', translation: '重复' },
  { word: 'DUP', translation: '重复2' },
  { word: 'uniq', translation: '唯一' }
]);
ok(dupes.length === 2, 'normalizeImportedWords de-duplicates by lowercased word');
ok(dupes[0].word === 'dup' && dupes[1].word === 'uniq', 'normalizeImportedWords keeps first occurrence order');

// 3. exchange -> family derivation.
const fam = api.exchangeToFamily('d:abandoned/p:abandoned/i:abandoning/3:abandons');
ok(Array.isArray(fam) && fam.length >= 3, 'exchange string derives a family');

console.log(`PASS(unit): ${checks} assertions — CET4 ${cet4.words.length} words normalize cleanly, de-dupe, exchange->family.`);
