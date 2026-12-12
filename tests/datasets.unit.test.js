// Node-only verification of the vocabulary import logic.
// The Edge/CDP browser test cannot run under this Windows sandbox (mojo named-pipe
// denied, 0x5), so this suite loads the real functions out of app.js and drives
// them directly with the bundled CET4 dataset and sample CSV/TSV/JSON payloads.
//
// Usage: node tests/datasets.unit.test.js
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const src = fs.readFileSync(path.join(root, 'app.js'), 'utf8');

const reEnd = (s, i) => {
  // s[i] === '/'; return index just past the regex literal (and its flags)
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
  let prev = ''; // last significant (non-space) char outside strings/comments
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

const names = ['exchangeToFamily', 'normalizeWordRecord', 'parseDelimited', 'normalizeImportedWords', 'parseVocabularyFile'];
const body = names.map(grab).join('\n');
const factory = new Function('exports', `const LEVEL_ORDER = ['A1','A2','B1'];\n${body}\n${names.map(n => `exports.${n} = ${n};`).join('\n')}`);
const api = {};
factory(api);

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks += 1; };

// 1. CSV header + a quoted cell that contains a comma.
const csv = 'word,translation,phonetic,pos,exchange\n' +
  'alpha,"测试, 第一义",æl-fa,noun,s:alphas\n' +
  'beta,第二义,,verb,p:betaed/d:betaed/i:betaing\n' +
  'gamma,第三义,,noun,\n' +
  'delta,第四义,,noun,\n';
const words = api.parseVocabularyFile(csv, 'demo.csv');
ok(words.length === 4, 'CSV row count');
ok(words[0].meaning === '测试, 第一义', 'quoted comma stays inside one cell');
ok(words[0].ipa === 'æl-fa', 'phonetic column maps to ipa');
ok(JSON.stringify(words[0].family.map(f => f.word)) === '["alphas"]', 'exchange s: -> plural family');
ok(JSON.stringify(words[1].family.map(f => f.pos)) === '["过去式","过去分词","现在分词"]', 'exchange p/d/i -> tenses');

// 2. TSV detection keeps commas inside meanings.
const tsv = api.parseVocabularyFile('word\ttranslation\none\t一, 二\n', 'demo.tsv');
ok(tsv.length === 1 && tsv[0].meaning === '一, 二', 'TSV tab delimiter detected');

// 3. Headerless CSV falls back to positional columns.
const noHeader = api.parseVocabularyFile('hello,你好\nworld,世界', 'raw.csv');
ok(noHeader.length === 2 && noHeader[0].meaning === '你好', 'headerless CSV positional fallback');

// 4. JSON array import de-duplicates by lowercased word.
const json = api.parseVocabularyFile(JSON.stringify([
  { word: 'dup', translation: '重复' }, { word: 'DUP', translation: '重复2' }, { word: 'uniq', translation: '唯一' }
]), 'x.json');
ok(json.length === 2, 'JSON array import de-duplicates');

// 5. Bad JSON and missing columns surface clear errors.
assert.throws(() => api.parseVocabularyFile('{ not json', 'x.json'), /JSON 格式不正确/); checks += 1;
assert.throws(() => api.parseVocabularyFile('{ "words": [', 'broken.json'), /JSON 格式不正确/, 'malformed JSON rejected');
assert.throws(() => api.parseVocabularyFile(JSON.stringify({ version: 2 }), 'noWords.json'), /JSON 顶层需要是数组/, 'JSON without words array rejected');

// 6. Bundled CET4 dataset: size, normalization rate, family derivation, meaning cleanup.
const cet4 = JSON.parse(fs.readFileSync(path.join(root, 'datasets', 'cet4.json'), 'utf8'));
ok(Array.isArray(cet4.words), 'cet4.words is an array');
ok(cet4.words.length >= 3500 && cet4.words.length <= 6000, `CET4 word count (${cet4.words.length})`);
const norm = cet4.words.map((w, i) => api.normalizeWordRecord(w, 'cet4', i)).filter(Boolean);
ok(norm.length / cet4.words.length > 0.99, 'CET4 records normalize');
const abandon = norm.find(w => w.word === 'abandon');
ok(abandon && abandon.family.length >= 3, 'CET4 deep record derives a word family');
ok(norm.every(w => w.meaning && !w.meaning.includes('\n')), 'CET4 meanings are newline-free');
ok(norm.every(w => w.id === `cet4-${norm.indexOf(w)}`), 'CET4 ids are deterministic');

console.log(`PASS(unit): ${checks} assertions — CSV/TSV/JSON parsing, quoted cells, positional fallback, de-dupe, error paths, exchange->family, and CET4 ${cet4.words.length} words normalizing cleanly.`);
