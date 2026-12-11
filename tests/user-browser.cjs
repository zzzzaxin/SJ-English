const assert = require('node:assert/strict');
const fs = require('node:fs');
const baseUrl = process.env.TEST_URL || 'https://stepup-english.pages.dev/';

(async () => {
  const targets = await (await fetch('http://127.0.0.1:9224/json/list')).json();
  let page = targets.find(item => item.type === 'page');
  if (!page) page = await (await fetch(`http://127.0.0.1:9224/json/new?${encodeURIComponent(baseUrl)}`, { method: 'PUT' })).json();
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise(resolve => ws.addEventListener('open', resolve, { once: true }));
  let id = 0;
  const pending = new Map();
  const events = [];
  ws.addEventListener('message', event => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      const item = pending.get(message.id); pending.delete(message.id);
      if (message.error) item.reject(message.error); else item.resolve(message.result);
    } else if (message.method) events.push(message);
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const next = ++id; pending.set(next, { resolve, reject }); ws.send(JSON.stringify({ id: next, method, params }));
  });
  const evaluate = async expression => {
    const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true });
    if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
    return result.result.value;
  };
  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
  const navigate = async url => {
    events.length = 0;
    await send('Page.navigate', { url });
    for (let i = 0; i < 80; i++) { await sleep(50); if (events.some(event => event.method === 'Page.loadEventFired')) { await sleep(150); return; } }
    if (await evaluate('document.readyState') === 'complete') { await sleep(150); return; }
    throw new Error('Page load timeout');
  };
  const enter = async name => {
    await evaluate(`document.getElementById('user-name').value=${JSON.stringify(name)};document.getElementById('user-form').requestSubmit()`);
    await sleep(80);
  };
  const switchOpen = async () => { await evaluate(`document.getElementById('sidebar-user').click()`); await sleep(30); };
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await navigate(baseUrl);
  await evaluate(`localStorage.clear();localStorage.setItem('stepup-english-v1',JSON.stringify({profile:{name:'旧学习者',baseLevel:'B1'},records:{},assessments:[],wordStatus:{},mistakes:[],journal:{}}))`);
  await navigate(baseUrl);
  assert.equal(await evaluate(`!document.getElementById('user-modal').hidden && document.querySelector('.app-shell').inert`), true, 'first visit requires user');
  await send('Page.captureScreenshot', { format: 'png' }).then(result => fs.writeFileSync('tests/user-gate.png', Buffer.from(result.data, 'base64')));
  await enter('  小明  ');
  assert.equal(await evaluate(`StepUp._getState().profile.name`), '小明');
  assert.equal(await evaluate(`StepUp._getState().profile.baseLevel`), 'B1', 'first user migrates legacy data');
  assert.equal(await evaluate(`localStorage.getItem('stepup-english-v1')`), null, 'legacy key removed after migration');
  assert.equal(await evaluate(`JSON.parse(localStorage.getItem('{{SECRET_l9f7b6t4}}')).users.length`), 1);
  await switchOpen(); await enter('Bob');
  assert.equal(await evaluate(`StepUp._getState().profile.baseLevel`), 'A2', 'second user starts independently');
  await evaluate(`document.querySelector('[data-view="settings"]').click();document.getElementById('base-level').value='A1';document.getElementById('base-level').dispatchEvent(new Event('change',{bubbles:true}))`);
  assert.equal(await evaluate(`StepUp._getState().profile.baseLevel`), 'A1');
  await switchOpen(); await enter('小明');
  assert.equal(await evaluate(`StepUp._getState().profile.baseLevel`), 'B1', 'switching restores first user');
  assert.equal(await evaluate(`JSON.parse(localStorage.getItem('{{SECRET_l9f7b6t4}}')).users.length`), 2, 'same name is reused');
  await switchOpen(); await enter('bob');
  assert.equal(await evaluate(`StepUp._getState().profile.baseLevel`), 'A1', 'case-insensitive name restores second user');
  assert.equal(await evaluate(`JSON.parse(localStorage.getItem('{{SECRET_l9f7b6t4}}')).users.length`), 2);
  const raw = await evaluate(`Object.entries(localStorage).filter(([key])=>key.startsWith('stepup-english-v1:user:')).map(([key,value])=>({key,level:JSON.parse(value).profile.baseLevel,name:JSON.parse(value).profile.name}))`);
  assert.deepEqual(raw.map(item => [item.name, item.level]).sort(), [['Bob','A1'],['小明','B1']], 'separate localStorage records');
  await navigate(new URL('#progress', baseUrl).href);
  assert.equal(await evaluate(`StepUp._getState().profile.baseLevel`), 'A1', 'reload restores last active user');
  assert.equal(await evaluate(`document.getElementById('user-modal').hidden`), true);
  await switchOpen();
  await evaluate(`document.getElementById('cancel-switch').click()`);
  assert.equal(await evaluate(`document.getElementById('user-modal').hidden && !document.querySelector('.app-shell').inert`), true, 'switch can cancel');
  await evaluate(`document.querySelector('[data-view="settings"]').click();document.getElementById('base-level').value='A2';document.getElementById('base-level').dispatchEvent(new Event('change',{bubbles:true}))`);
  await switchOpen(); await enter('<b>安全</b>');
  assert.equal(await evaluate(`document.getElementById('sidebar-user').querySelector('strong').textContent`), '<b>安全</b>', 'username is rendered as text');
  assert.equal(await evaluate(`document.getElementById('sidebar-user').querySelector('strong b')`), null);
  await switchOpen(); await enter('bob');
  assert.equal(await evaluate(`StepUp._getState().profile.baseLevel`), 'A2');
  await evaluate(`document.querySelector('[data-view="settings"]').click();document.getElementById('base-level').value='A1';document.getElementById('base-level').dispatchEvent(new Event('change',{bubbles:true}))`);
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await sleep(100);
  const mobile = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('tests/user-mobile.png', Buffer.from(mobile.data, 'base64'));
  assert.equal(await evaluate(`document.documentElement.scrollWidth<=innerWidth`), true, 'mobile no horizontal overflow');
  await evaluate(`localStorage.clear()`);
  console.log('PASS: gate, legacy migration, separate profiles, same-name reuse, refresh persistence, cancellation, safe rendering, mobile layout');
  ws.close();
})().catch(error => { console.error(error); process.exit(1); });
