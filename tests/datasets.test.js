/* Dataset E2E. Run with Node 22+; uses local Edge and no npm dependencies.
   Verifies the bundled word bank (datasets/*.json) auto-loads into the
   "当前学习词库" dropdown and switching changes daily vocab + pronunciation. */
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const mime = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.json':'application/json; charset=utf-8' };
const server = http.createServer((req,res) => {
  const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  const file = path.resolve(root, `.${pathname === '/' ? '/index.html' : pathname}`);
  if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
  fs.readFile(file, (error,data) => { if (error) { res.writeHead(404).end(); return; } res.writeHead(200, {'Content-Type':mime[path.extname(file)] || 'application/octet-stream'}); res.end(data); });
});
const port = 9444;
const profile = path.join(root, 'tests', `.edge-dataset-${process.pid}`);
const browser = spawn('C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', ['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check',`--remote-debugging-port=${port}`,`--user-data-dir=${profile}`,'about:blank'], {stdio:'ignore'});
const sleep = ms => new Promise(resolve => setTimeout(resolve,ms));
let ws, nextId = 0;
const pending = new Map(), errors = [];
function send(method,params={}) { return new Promise((resolve,reject) => { const id=++nextId; pending.set(id,{resolve,reject}); ws.send(JSON.stringify({id,method,params})); }); }
async function evaluate(expression) { const result=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true}); if(result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description||result.exceptionDetails.text); return result.result.value; }
async function waitFor(check, timeout=12000) { const start=Date.now(); while(Date.now()-start<timeout) { if(await check()) return; await sleep(80); } throw new Error('Browser state timeout'); }
async function click(selector) { assert.equal(await evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e)return false;e.click();return true})()`),true,`Missing ${selector}`); await sleep(80); }
async function select(selector,value) { await evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});e.value=${JSON.stringify(value)};e.dispatchEvent(new Event('change',{bubbles:true}))})()`); await sleep(120); }
async function run() {
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const webPort=server.address().port;
  let pages;
  for(let i=0;i<80;i++){try{pages=await(await fetch(`http://127.0.0.1:${port}/json/list`)).json();if(pages.length)break;}catch{}await sleep(100);}
  assert.ok(pages,'Edge did not start');  ws=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl);
  await new Promise((resolve,reject)=>{ws.addEventListener('open',resolve);ws.addEventListener('error',reject);});
  ws.addEventListener('message',event=>{const m=JSON.parse(event.data);if(m.id&&pending.has(m.id)){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(new Error(JSON.stringify(m.error))):p.resolve(m.result);}if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails);});
  await send('Runtime.enable'); await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
  await send('Page.navigate',{url:`http://127.0.0.1:${webPort}/`});
  await waitFor(()=>evaluate('!!window.StepUp && !document.getElementById("user-modal").hidden'));
  await evaluate(`document.getElementById('user-name').value='Dataset Tester'`);
  await click('#user-form button[type="submit"]');
  await waitFor(()=>evaluate('document.querySelectorAll(".task-card").length===5'));
  await click('[data-view="vocabulary"]');
  // Bundled CET4 is auto-loaded and appears as a "bundled:cet4" option.
  await waitFor(()=>evaluate(`Array.from(document.querySelectorAll('#active-dataset option')).some(o=>o.value==='bundled:cet4')`));
  await waitFor(()=>evaluate(`StepUp._getState().datasets.some(d=>d.id==='cet4')`));
  const cet4Count=await evaluate(`StepUp._getState().datasets.find(d=>d.id==='cet4').words.length`);
  assert.ok(cet4Count>3000, 'bundled CET4 auto-loaded with 3000+ words');
  await select('#active-dataset','bundled:cet4');
  assert.equal(await evaluate('StepUp._getState().library'),'cet4');
  const info=await evaluate(`({cards:document.querySelectorAll('.vocab-card').length,vocab:StepUp._generateDailyTasks().find(t=>t.type==='vocabulary').questions.map(q=>q.options.length),pron:StepUp._generateDailyTasks().find(t=>t.type==='pronunciation').words.map(w=>w.id)})`);
  assert.equal(info.cards,100); assert.ok(info.vocab.every(n=>n===4)); assert.ok(info.pron.every(id=>id.startsWith('cet4-')));
  await evaluate(`(()=>{const e=document.getElementById('vocab-search');e.value='abandon';e.dispatchEvent(new Event('input',{bubbles:true}))})()`);
  assert.match(await evaluate('document.getElementById("main-content").innerText'),/abandon/);
  const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true}); fs.writeFileSync(path.join(root,'preview-datasets.png'),Buffer.from(shot.data,'base64'));
  await evaluate(`(()=>{const e=document.getElementById('vocab-search');e.value='';e.dispatchEvent(new Event('input',{bubbles:true}))})()`);
  // Persistence: choice survives reload.
  await send('Page.reload'); await waitFor(()=>evaluate(`window.StepUp && StepUp._getState().library==='cet4'`));
  // Switch back to core.
  await select('#active-dataset','core');
  assert.equal(await evaluate('StepUp._getState().library'),'core');
  assert.equal(await evaluate('StepUp._getState().activeDataset'),'core');
  assert.deepEqual(errors,[],'No browser runtime exceptions');
  console.log(`PASS: bundled CET4 ${cet4Count} words auto-loaded, dropdown switch, daily tasks, persistence.`);
}
run().catch(error=>{console.error(error);process.exitCode=1;}).finally(async()=>{if(ws)ws.close();browser.kill();server.close();await sleep(300);try{fs.rmSync(profile,{recursive:true,force:true});}catch{}});
