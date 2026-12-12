/* Dataset import E2E. Run with Node 22+; uses local Edge and no npm dependencies. */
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
async function select(selector,value) { await evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});e.value=${JSON.stringify(value)};e.dispatchEvent(new Event('change',{bubbles:true}))})()`); await sleep(100); }
async function upload(csv,name) { await evaluate(`(()=>{const f=new File([${JSON.stringify(csv)}],${JSON.stringify(name)},{type:'text/csv'});const d=new DataTransfer();d.items.add(f);const e=document.getElementById('vocabulary-import-file');e.files=d.files;e.dispatchEvent(new Event('change',{bubbles:true}))})()`); await waitFor(()=>evaluate('!document.getElementById("confirm-modal").hidden')); }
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
  await click('[data-action="load-cet4"]');
  await waitFor(()=>evaluate(`StepUp._getState().activeDataset==='cet4'`));
  const info=await evaluate(`({count:StepUp._getState().datasets[0].words.length,cards:document.querySelectorAll('.vocab-card').length,vocab:StepUp._generateDailyTasks().find(t=>t.type==='vocabulary').questions.map(q=>q.options.length),pron:StepUp._generateDailyTasks().find(t=>t.type==='pronunciation').words.map(w=>w.id)})`);
  assert.ok(info.count>3000); assert.equal(info.cards,100); assert.ok(info.vocab.every(n=>n===4)); assert.ok(info.pron.every(id=>id.startsWith('cet4-')));
  await evaluate(`(()=>{const e=document.getElementById('vocab-search');e.value='abandon';e.dispatchEvent(new Event('input',{bubbles:true}))})()`);
  assert.match(await evaluate('document.getElementById("main-content").innerText'),/abandon/);
  const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true}); fs.writeFileSync(path.join(root,'preview-datasets.png'),Buffer.from(shot.data,'base64'));
  await evaluate(`(()=>{const e=document.getElementById('vocab-search');e.value='';e.dispatchEvent(new Event('input',{bubbles:true}))})()`);
  await upload('word,translation,phonetic,pos,exchange\nalpha,"测试, 第一义",al-fa,noun,s:alphas\nbeta,第二义,,verb,p:betaed/d:betaed/i:betaing\ngamma,第三义,,noun,\ndelta,第四义,,noun,\n"<img onerror=alert(1)>","<b>安全释义</b>",,noun,','demo.csv');
  await click('#confirm-ok');
  await waitFor(()=>evaluate(`StepUp._getState().activeDataset.startsWith('custom-')`));
  assert.equal(await evaluate('StepUp._getState().datasets.find(d=>d.id.startsWith("custom-")).words.length'),5);
  assert.equal(await evaluate('document.querySelectorAll("img[onerror]").length'),0,'Imported HTML must be escaped');
  assert.ok(await evaluate(`StepUp._generateDailyTasks().find(t=>t.type==='vocabulary').questions.every(q=>q.options.length===4&&q.options[q.answer])`));
  await send('Page.reload'); await waitFor(()=>evaluate(`window.StepUp && StepUp._getState().activeDataset.startsWith('custom-')`));
  await select('#active-dataset','core');
  assert.equal(await evaluate('StepUp._getState().activeDataset'),'core');
  await select('#active-dataset','cet4');
  const customId=await evaluate(`StepUp._getState().datasets.find(d=>d.id.startsWith('custom-')).id`);
  await evaluate(`(()=>{const s=StepUp._getState();s.wordStatus[${JSON.stringify(customId)}+'-0']='mastered';StepUp._setState(s)})()`);
  await click(`[data-delete-dataset="${customId}"]`); await click('#confirm-ok');
  assert.equal(await evaluate(`StepUp._getState().datasets.some(d=>d.id===${JSON.stringify(customId)})`),false);
  assert.equal(await evaluate(`Object.keys(StepUp._getState().wordStatus).some(k=>k.startsWith(${JSON.stringify(customId+'-')}))`),false);
  assert.deepEqual(errors,[],'No browser runtime exceptions');
  console.log(`PASS: CET4 ${info.count} words, 100-word pagination, daily tasks, CSV quotes/HTML escaping, persistence, switching and deletion.`);
}
run().catch(error=>{console.error(error);process.exitCode=1;}).finally(async()=>{if(ws)ws.close();browser.kill();server.close();await sleep(300);try{fs.rmSync(profile,{recursive:true,force:true});}catch{}});
