/* Run with Node 22+. Launches local Edge headlessly; no npm dependencies. */
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const root = path.resolve(__dirname, '..');
const port = 9333;
const edge = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const profile = path.join(root, 'tests', `.edge-profile-${process.pid}`);
fs.mkdirSync(profile, { recursive: true });
const browser = spawn(edge, [
  '--headless=new', '--disable-gpu', '--disable-crash-reporter', '--disable-breakpad', '--noerrdialogs', '--no-first-run', '--no-default-browser-check',
  '--remote-debugging-address=127.0.0.1',
  `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, 'about:blank'
], { stdio: 'ignore' });

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
let ws;
let nextId = 1;
const pending = new Map();
const errors = [];

function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = nextId++;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}

async function evaluate(expression) {
  const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  return result.result.value;
}

async function waitFor(check, timeout = 5000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await check()) return;
    await sleep(60);
  }
  throw new Error('Timed out waiting for browser state');
}

async function click(selector) {
  const clicked = await evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) return false; el.click(); return true; })()`);
  assert.equal(clicked, true, `Missing clickable element: ${selector}`);
  await sleep(35);
}

async function answerCurrentTask() {
  await click('.option-button:not([disabled])');
  await click('[data-action="session-next"]');
}

async function run() {
  let pages;
  for (let i = 0; i < 60; i++) {
    try { pages = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); break; }
    catch { await sleep(100); }
  }
  assert.ok(pages, 'Edge debugging endpoint did not start');
  ws = new WebSocket(pages.find(page => page.type === 'page').webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.addEventListener('open', resolve); ws.addEventListener('error', reject); });
  ws.addEventListener('message', event => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      const item = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) item.reject(new Error(JSON.stringify(message.error))); else item.resolve(message.result);
    }
    if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails);
  });
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: `file:///${path.join(root, 'index.html').replace(/\\/g, '/')}` });
  await waitFor(async () => evaluate('!!window.StepUp && !document.getElementById("user-modal").hidden'));
  await evaluate(`document.getElementById('user-name').value='Browser Tester'`);
  await click('#user-form button[type="submit"]');
  await waitFor(async () => evaluate('!!window.StepUp && document.querySelectorAll(".task-card").length === 5'));

  const content = await evaluate(`({levels:EnglishData.LEVELS.length,vocab:EnglishData.VOCABULARY.length,grammar:EnglishData.GRAMMAR.length,readings:EnglishData.READINGS.length,assessments:EnglishData.ASSESSMENTS.length,sources:EnglishData.SOURCES.length})`);
  assert.ok(content.vocab >= 36 && content.grammar >= 12 && content.readings >= 6 && content.assessments >= 30 && content.sources >= 4, 'Insufficient learning data');
  assert.equal(await evaluate('document.querySelectorAll(".task-card").length'), 5);
  assert.equal(await evaluate(`StepUp.englishWordCount("Today I learned three new word-families.")`), 6);
  assert.equal(await evaluate(`StepUp.dateOffset('2026-12-11', 7)`), '2026-12-18');
  assert.equal(await evaluate(`StepUp.dayDiff('2026-12-11', '2026-12-18')`), 7);

  await click('[data-task="vocabulary"]');
  for (let i = 0; i < 5; i++) await answerCurrentTask();
  assert.match(await evaluate('document.getElementById("modal-body").innerText'), /这一项完成了|今日打卡完成/);
  await click('[data-close-modal]');
  await click('[data-task="grammar"]');
  for (let i = 0; i < 2; i++) await answerCurrentTask();
  await click('[data-close-modal]');
  await click('[data-task="reading"]');
  assert.ok(await evaluate('document.querySelectorAll(".option-button").length >= 4'), 'Reading did not render');
  const readingCount = Number((await evaluate('document.querySelector(".question-count").innerText')).match(/\/\s*(\d+)/)[1]);
  for (let i = 0; i < readingCount; i++) await answerCurrentTask();
  await click('[data-close-modal]');
  await click('[data-task="pronunciation"]');
  for (let i = 0; i < 3; i++) await click('[data-pronunciation="100"]');
  await click('[data-close-modal]');
  await click('[data-task="journal"]');
  await evaluate(`(() => { const el = document.getElementById('journal-text'); el.value = '今天学习了英语。我完成了五项任务。明天继续复习。'; el.dispatchEvent(new Event('input', {bubbles:true})); })()`);
  assert.equal(await evaluate('document.getElementById("finish-journal").disabled'), false, 'Finish button must stay clickable to explain unmet requirements');
  await click('[data-action="finish-journal"]');
  assert.equal(await evaluate('Boolean(StepUp._getState().records[StepUp.localDate()].tasks.journal)'), false);
  assert.match(await evaluate('document.getElementById("journal-count").innerText'), /还差 20 词/);
  await evaluate(`(() => { const el = document.getElementById('journal-text'); el.value = 'Today I learned English and wrote three simple sentences about my day because practice helps me improve every day'; el.dispatchEvent(new Event('input', {bubbles:true})); })()`);
  assert.match(await evaluate('document.getElementById("journal-count").innerText'), /已写 19 \/ 20.*还差 1 词/);
  await click('[data-action="finish-journal"]');
  assert.equal(await evaluate('Boolean(StepUp._getState().records[StepUp.localDate()].tasks.journal)'), false, '19 words must not complete the journal');
  await evaluate(`(() => { const el = document.getElementById('journal-text'); el.value += ' consistently'; el.dispatchEvent(new Event('input', {bubbles:true})); })()`);
  assert.match(await evaluate('document.getElementById("journal-count").innerText'), /已写 20 个英文词，可以完成/);
  await click('[data-action="finish-journal"]');
  assert.match(await evaluate('document.getElementById("modal-body").innerText'), /今日打卡完成/);
  await click('[data-close-modal]');
  assert.equal(await evaluate(`Boolean(StepUp._getState().records[StepUp.localDate()].checkinAt)`), true);
  assert.equal(await evaluate(`Object.keys(StepUp._getState().records[StepUp.localDate()].tasks).length`), 5);

  // Make one deterministic grammar mistake, then exercise the complete review lifecycle.
  await click('[data-task="grammar"]');
  const grammarQuestions = await evaluate(`StepUp._generateDailyTasks().find(task => task.type === 'grammar').questions.map(q => ({answer:q.answer,count:q.options.length,prompt:q.prompt}))`);
  for (let i = 0; i < 2; i++) {
    await click(`[data-answer="${(grammarQuestions[i].answer + 1) % grammarQuestions[i].count}"]`);
    await click('[data-action="session-next"]');
  }
  await click('[data-close-modal]');
  assert.equal(await evaluate(`StepUp._getState().mistakes.some(item => item.question.prompt === ${JSON.stringify(grammarQuestions[0].prompt)})`), true, 'A wrong grammar answer is captured immediately');
  await evaluate(`(() => { const s=StepUp._getState(); s.mistakes=s.mistakes.filter(item => item.question.prompt === ${JSON.stringify(grammarQuestions[0].prompt)}); StepUp._setState(s); })()`);
  assert.equal(await evaluate('Object.keys(StepUp._getState().records[StepUp.localDate()].tasks).length'), 5);

  await click('[data-view="mistakes"]');
  assert.equal(await evaluate('document.querySelectorAll(".mistake-card").length'), 1);
  const mistakesScreenshot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
  fs.writeFileSync(path.join(root, 'preview-mistakes.png'), Buffer.from(mistakesScreenshot.data, 'base64'));
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await sleep(100);
  assert.equal(await evaluate('document.documentElement.scrollWidth <= window.innerWidth'), true, 'Mistake page overflows on mobile');
  const mistakesMobile = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
  fs.writeFileSync(path.join(root, 'preview-mistakes-mobile.png'), Buffer.from(mistakesMobile.data, 'base64'));
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
  const wrongPrompt = await evaluate('StepUp._getState().mistakes[0].question.prompt');
  const correctIndex = await evaluate('StepUp._getState().mistakes[0].question.answer');
  for (const mode of ['wrong', 'correct', 'correct']) {
    await click('[data-review-count="5"]');
    assert.equal(await evaluate('document.querySelector(".question-text").textContent'), wrongPrompt, 'Review uses the captured question');
    const answerIndex = mode === 'correct' ? correctIndex : (correctIndex + 1) % 2;
    await click(`[data-answer="${answerIndex}"]`);
    await click('[data-action="session-next"]');
    assert.ok(await evaluate('document.querySelector(".result-screen").textContent.includes("本轮复习完成")'));
    await click('[data-action="review-done"]');
    assert.equal(await evaluate('Object.keys(StepUp._getState().records[StepUp.localDate()].tasks).length'), 5, 'Review does not add daily tasks');
  }
  const reviewed = await evaluate('StepUp._getState().mistakes[0]');
  assert.equal(reviewed.status, 'mastered', 'Two consecutive correct answers master a mistake');
  assert.equal(reviewed.correctStreak, 2);
  assert.equal(reviewed.wrongCount, 2, 'A wrong review answer increments wrong count');
  assert.equal(await evaluate('document.querySelector(".review-count strong").textContent'), '0');
  await click('[data-mistake-filter="mastered"]');
  assert.equal(await evaluate('document.querySelectorAll(".mistake-card").length'), 1);
  await click('[data-mistake-toggle]');
  assert.equal(await evaluate('StepUp._getState().mistakes[0].correctStreak'), 0);
  assert.equal(await evaluate('StepUp._getState().mistakes[0].status'), 'active');
  await send('Page.reload');
  await waitFor(async () => evaluate('!!window.StepUp'));
  assert.equal(await evaluate('StepUp._getState().mistakes[0].wrongCount'), 2, 'Mistakes persist after reload');
  assert.equal(await evaluate('StepUp._getState().mistakes[0].status'), 'active');
  console.log('  ✓ Wrong capture, random review, wrong retry, two-correct mastery, filters and persistence');

  const adaptive = await evaluate(`(() => { const s = StepUp._getState(); const today = StepUp.localDate(); for (let i=1;i<=3;i++) { const d=StepUp.dateOffset(today,-i); const tasks={}; for (const t of ['vocabulary','grammar','reading','pronunciation','journal']) tasks[t]={score:95,completedAt:new Date().toISOString()}; s.records[d]={tasks,checkinAt:new Date().toISOString()}; } StepUp._setState(s); return {average:StepUp._getAdaptiveStats(today).average,offset:StepUp._getAdaptiveStats(today).offset,level:StepUp._planLevel(today)}; })()`);
  assert.deepEqual(adaptive, { average: 95, offset: 1, level: 'B1' });

  await evaluate(`(() => { const s=StepUp._getState(); s.profile.mode='manual'; s.profile.baseLevel='A2'; StepUp._setState(s); localStorage.setItem('stepup-english-v1',JSON.stringify(s)); location.reload(); })()`);
  await waitFor(async () => evaluate('!!window.StepUp'));
  await click('[data-view="assessment"]');
  await click('[data-action="start-assessment"]');
  for (let i = 0; i < 10; i++) { await click('.option-button:not([disabled])'); await sleep(260); }
  assert.match(await evaluate('document.getElementById("modal-body").innerText'), /建议/);
  assert.equal(await evaluate('StepUp._getState().assessments.length'), 1);
  assert.equal(await evaluate('StepUp._getState().profile.baseLevel'), 'A2', 'Manual mode should not auto-change level');
  assert.ok(await evaluate('StepUp._getState().mistakes.filter(item => item.source === "assessment").length >= 1'), 'Assessment mistakes were not captured');
  await click('[data-action="assessment-done"]');

  await click('[data-view="vocabulary"]');
  await evaluate(`(() => { const el=document.getElementById('vocab-search'); el.value='__no_such_word__'; el.dispatchEvent(new Event('input',{bubbles:true})); })()`);
  assert.match(await evaluate(`document.getElementById('main-content').innerText`), /没有找到相关词汇/);
  await evaluate(`(() => { const el=document.getElementById('vocab-search'); el.value=''; el.dispatchEvent(new Event('input',{bubbles:true})); })()`);
  assert.ok(await evaluate('document.querySelectorAll(".vocab-card").length >= 36'));

  await click('[data-view="settings"]');
  await evaluate(`(() => { const el=document.getElementById('base-level'); el.value='B1'; el.dispatchEvent(new Event('change',{bubbles:true})); })()`);
  assert.equal(await evaluate('StepUp._getState().profile.baseLevel'), 'B1');

  const sanitized = await evaluate(`(() => { const clean=StepUp.normalizeState({version:1,profile:{name:'<img src=x onerror=alert(1)>',baseLevel:'<img>',mode:'auto',startDate:'2026-02-31'},records:{'2026-12-10':{tasks:{vocabulary:{score:'<img src=x onerror=alert(1)>',completedAt:'bad'},unknown:{score:1000,completedAt:new Date().toISOString()}},checkinAt:new Date().toISOString()}},assessments:[{date:'2026-12-11',level:'<img>',score:'<svg onload=alert(1)>',recommendedLevel:'<img>'}],wordStatus:[],journals:null,mistakes:[{id:'\" onmouseover=alert(1)',question:{prompt:'bad'},status:'active'},{id:'imported-reading',question:{prompt:'What is mentioned?',context:'<img src=x onerror=alert(1)>',options:['A safe answer','Other'],answer:0,explanation:'Original explanation',reading:{title:'Safe reading',category:'Daily life',text:'A short safe text.',translation:'安全的短文。'}},level:'A2',source:'reading',wrongCount:2,status:'active'}]}); return {level:clean.profile.baseLevel,startDate:clean.profile.startDate,score:clean.assessments[0].score,assessmentLevel:clean.assessments[0].level,task:clean.records['2026-12-10'].tasks.vocabulary,mistakes:clean.mistakes}; })()`);
  assert.equal(sanitized.level, 'A2');
  assert.match(sanitized.startDate, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(sanitized.score, 0);
  assert.equal(sanitized.assessmentLevel, 'A2');
  assert.equal(sanitized.task, undefined);
  assert.equal(sanitized.mistakes.length, 1, 'Malformed imported mistakes must be rejected');
  assert.equal(sanitized.mistakes[0].id, 'imported-reading');
  assert.equal(sanitized.mistakes[0].question.context, '<img src=x onerror=alert(1)>', 'Question text remains inert data');
  assert.equal(sanitized.mistakes[0].question.reading.title, 'Safe reading');

  await evaluate(`(() => { const s=StepUp._getState(); const today=StepUp.localDate(); for(let i=1;i<=3;i++){const d=StepUp.dateOffset(today,-i);s.records[d]={tasks:{unknown:{score:1000,completedAt:new Date().toISOString()}},checkinAt:new Date().toISOString()};} StepUp._setState(s); })()`);
  assert.equal(await evaluate('StepUp._getAdaptiveStats().average'), null, 'Unknown tasks must not affect adaptive difficulty');
  assert.equal(await evaluate('StepUp._getAdaptiveStats().offset'), 0);

  await click('[data-view="assessment"]');
  await click('[data-action="start-assessment"]');
  await click('.option-button:not([disabled])');
  await click('[data-close-modal]');
  await click('[data-action="start-assessment"]');
  await sleep(350);
  assert.match(await evaluate('document.querySelector(".question-count").innerText'), /^1 \/ 10/, 'Old assessment timer skipped a new session');
  await click('[data-close-modal]');

  await evaluate(`localStorage.removeItem('stepup-english-v1'); location.hash='today'; location.reload();`);
  await waitFor(async () => evaluate('!!window.StepUp && document.querySelectorAll(".task-card").length === 5'));
  const screenshot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
  fs.writeFileSync(path.join(root, 'preview.png'), Buffer.from(screenshot.data, 'base64'));
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await sleep(150);
  assert.equal(await evaluate('document.documentElement.scrollWidth <= window.innerWidth'), true, 'Mobile layout overflows horizontally');
  const mobileScreenshot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
  fs.writeFileSync(path.join(root, 'preview-mobile.png'), Buffer.from(mobileScreenshot.data, 'base64'));
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
  assert.equal(errors.length, 0, `Browser exceptions: ${JSON.stringify(errors)}`);
  console.log('PASS: content, utilities, all daily tasks, auto check-in, adaptive difficulty, assessment, timer isolation, backup sanitization, vocabulary, settings, desktop and mobile rendering.');
  console.log(JSON.stringify(content));
}

run().catch(error => { console.error(error); process.exitCode = 1; }).finally(async () => {
  if (ws) ws.close();
  browser.kill();
  await sleep(500);
  try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 3, retryDelay: 150 }); } catch { /* A delayed Edge child may clean up on its own. */ }
});
