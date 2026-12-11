// 拾级英语 · GitHub Webhook 接收器（零依赖，只用 Node 内置模块）
// 只监听 127.0.0.1，由 nginx 反向代理到 /github-webhook。
// 校验 X-Hub-Signature-256，收到目标分支的 push 后执行 git pull --ff-only。
'use strict';

const http = require('http');
const crypto = require('crypto');
const fs = require('fs');
const { spawn } = require('child_process');

const SITE_DIR = process.env.SITE_DIR || '/var/www/stepup-english';
const BRANCH = process.env.BRANCH || 'main';
const PORT = Number(process.env.WEBHOOK_PORT || 8099);
const HOST = '127.0.0.1';
const SECRET_FILE = process.env.SECRET_FILE || '/etc/stepup-webhook.secret';
const MAX_BODY = 1024 * 1024;

let busy = false;

function readSecret() {
  return fs.readFileSync(SECRET_FILE, 'utf8').trim();
}

function verify(signature, body, secret) {
  if (!signature || !signature.startsWith('sha256=')) return false;
  const expected = crypto.createHmac('sha256', secret).update(body).digest('hex');
  const a = Buffer.from(signature.slice(7), 'utf8');
  const b = Buffer.from(expected, 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function pull() {
  if (busy) { console.log('skip: a pull is already running'); return; }
  busy = true;
  const child = spawn('git', ['-C', SITE_DIR, 'pull', '--ff-only', 'origin', BRANCH], { stdio: 'inherit' });
  child.on('exit', (code) => {
    console.log(`git pull exit=${code} at ${new Date().toISOString()}`);
    busy = false;
  });
  child.on('error', (err) => {
    console.error('git pull failed:', err.message);
    busy = false;
  });
}

const server = http.createServer((req, res) => {
  if (req.method !== 'POST' || !req.url.startsWith('/github-webhook')) {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('not found\n');
    return;
  }
  const chunks = [];
  let size = 0;
  let aborted = false;
  req.on('data', (c) => {
    size += c.length;
    if (size > MAX_BODY) { aborted = true; req.destroy(); res.writeHead(413); res.end('too large\n'); return; }
    chunks.push(c);
  });
  req.on('end', () => {
    if (aborted) return;
    const body = Buffer.concat(chunks);
    let secret;
    try { secret = readSecret(); } catch (e) {
      console.error('secret unavailable:', e.message);
      res.writeHead(500); res.end('server misconfigured\n'); return;
    }
    if (!verify(req.headers['x-hub-signature-256'], body, secret)) {
      res.writeHead(401); res.end('bad signature\n'); return;
    }
    let payload;
    try { payload = JSON.parse(body.toString('utf8')); } catch { payload = {}; }
    const event = req.headers['x-github-event'];
    const ref = payload && payload.ref;
    if (event === 'ping') { res.writeHead(200, { 'Content-Type': 'text/plain' }); res.end('pong\n'); return; }
    if (event === 'push' && ref === `refs/heads/${BRANCH}`) {
      pull();
      res.writeHead(202, { 'Content-Type': 'text/plain' });
      res.end('accepted\n');
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('ignored\n');
  });
});

server.listen(PORT, HOST, () => console.log(`stepup webhook on http://${HOST}:${PORT}/github-webhook`));
