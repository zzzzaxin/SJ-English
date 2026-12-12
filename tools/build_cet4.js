const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const csvPath = path.join(root, 'datasets', 'ecdict.csv');
const outPath = path.join(root, 'datasets', 'cet4.json');
if (!fs.existsSync(csvPath)) { console.error('missing datasets/ecdict.csv; run tools/download_ecdict.js first'); process.exit(1); }

const CHINESE = /[\u3400-\u4dbf\u4e00-\u9fff]/;
const clean = (v, limit) => { const t = String(v || '').replace(/\s+/g, ' ').trim(); return limit ? t.slice(0, limit).trim() : t; };
const cleanTranslation = v => String(v || '')
  .replace(/\\n/g, '\n')
  .split(/\r?\n/)
  .map(line => line.replace(/^\s*\[[^\]]*\]\s*/, '').replace(/\s+/g, ' ').trim())
  .filter(line => line && CHINESE.test(line))
  .join('；').replace(/；+/g, '；').trim();
const prettyIpa = v => clean(v, 120).replace(/ә/g, 'ə').replace(/'/g, 'ˈ').replace(/:/g, 'ː');
const prettyTranslation = cleanTranslation;

// Minimal CSV parser (ECDICT has quoted fields with embedded commas/newlines).
function parseCsv(text) {
  const rows = [];
  let row = [], field = '', quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') { if (text[i + 1] === '"') { field += '"'; i += 1; } else quoted = false; }
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(field); field = ''; }
    else if (ch === '\n') { row.push(field); field = ''; rows.push(row); row = []; }
    else if (ch === '\r') { /* skip */ }
    else field += ch;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows;
}

const text = fs.readFileSync(csvPath, 'utf8').replace(/^\uFEFF/, '');
const rows = parseCsv(text);
const header = rows[0].map(h => h.trim().toLowerCase());
const idx = { word: header.indexOf('word'), phonetic: header.indexOf('phonetic'), translation: header.indexOf('translation'), pos: header.indexOf('pos'), exchange: header.indexOf('exchange'), tag: header.indexOf('tag') };
for (const [k, v] of Object.entries(idx)) if (v < 0) { console.error(`missing column ${k}`); process.exit(1); }

const seen = new Set();
const words = [];
for (let i = 1; i < rows.length; i += 1) {
  const r = rows[i];
  if (!r || r.length < header.length) continue;
  const tag = r[idx.tag] || '';
  if (!tag.split(/\s+/).includes('cet4')) continue;
  const word = clean(r[idx.word], 80);
  const translation = prettyTranslation(r[idx.translation]).slice(0, 300);
  const key = word.toLowerCase();
  if (!word || seen.has(key) || !CHINESE.test(translation)) continue;
  const item = { word };
  const phonetic = prettyIpa(r[idx.phonetic]);
  const pos = clean(r[idx.pos], 80);
  const exchange = clean(r[idx.exchange], 200);
  if (phonetic) item.phonetic = phonetic;
  item.translation = translation;
  if (pos) item.pos = pos;
  if (exchange) item.exchange = exchange;
  seen.add(key);
  words.push(item);
}

words.sort((a, b) => a.word.localeCompare(b.word, 'en'));
const dataset = {
  name: '大学英语四级（CET4）',
  source: 'ECDICT · MIT',
  sourceUrl: 'https://github.com/skywind3000/ECDICT',
  license: 'MIT',
  level: 'B1',
  words
};
fs.writeFileSync(outPath, JSON.stringify(dataset) + '\n', 'utf8');
console.log(`cet4.json: ${words.length} words, ${(fs.statSync(outPath).size / 1024).toFixed(0)} KB`);
console.log('sample:', JSON.stringify(words.slice(0, 2)));
console.log('with exchange:', words.filter(w => w.exchange).length, '| with phonetic:', words.filter(w => w.phonetic).length);
