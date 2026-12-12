const https = require('https');
const fs = require('fs');
const path = require('path');

const CSV_URL = 'https://raw.githubusercontent.com/skywind3000/ECDICT/master/ecdict.csv';
const SIZE = 66009548;
const CHUNKS = 24;
const root = path.resolve(__dirname, '..');
const tmpDir = path.join(root, 'tools', '.cet4-tmp');
fs.mkdirSync(tmpDir, { recursive: true });
const outFile = path.join(root, 'datasets', 'ecdict.csv');

function fetchRange(start, end, attempt = 1) {
  return new Promise((resolve, reject) => {
    const req = https.get(CSV_URL, { headers: { 'User-Agent': 'cet4-builder', Range: `bytes=${start}-${end}` } }, res => {
      if (res.statusCode !== 206 && res.statusCode !== 200) { res.resume(); return reject(new Error(`HTTP ${res.statusCode}`)); }
      const chunks = [];
      let got = 0;
      res.on('data', c => { chunks.push(c); got += c.length; });
      res.on('end', () => {
        const buf = Buffer.concat(chunks);
        const expected = end - start + 1;
        if (buf.length < Math.min(expected, SIZE - start)) return retry();
        resolve(buf);
      });
      res.on('error', retry);
      req.setTimeout(60000, () => { req.destroy(new Error('timeout')); });
      function retry() { if (attempt >= 30) return reject(new Error(`range ${start}-${end} failed`)); setTimeout(() => fetchRange(start, end, attempt + 1).then(resolve, reject), 400); }
    });
    req.on('error', () => { if (attempt >= 30) return reject(new Error(`range ${start} error`)); setTimeout(() => fetchRange(start, end, attempt + 1).then(resolve, reject), 400); });
  });
}

(async () => {
  const size = SIZE;
  const per = Math.ceil(size / CHUNKS);
  const tasks = [];
  for (let i = 0; i < CHUNKS; i += 1) {
    const start = i * per;
    const end = Math.min(size - 1, start + per - 1);
    if (start >= size) break;
    tasks.push(fetchRange(start, end).then(buf => { fs.writeFileSync(path.join(tmpDir, `part-${String(i).padStart(2, '0')}`), buf); process.stdout.write(`.`); }));
  }
  await Promise.all(tasks);
  process.stdout.write('\n');
  const fd = fs.openSync(outFile, 'w');
  for (let i = 0; i < CHUNKS; i += 1) {
    const p = path.join(tmpDir, `part-${String(i).padStart(2, '0')}`);
    if (!fs.existsSync(p)) continue;
    fs.writeSync(fd, fs.readFileSync(p));
  }
  fs.closeSync(fd);
  const actual = fs.statSync(outFile).size;
  console.log(`assembled ${actual} bytes -> ${outFile}`);
  if (actual !== size) { console.error('size mismatch'); process.exitCode = 1; }
})().catch(err => { console.error(err); process.exitCode = 1; });
