const fs = require('fs');
const vm = require('vm');
const cet4 = JSON.parse(fs.readFileSync('datasets/cet4.json', 'utf8'));
const src = fs.readFileSync('app.js', 'utf8');
const USER_INDEX_KEY = src.match(/USER_INDEX_KEY = '([^']+)'/)[1];
const USER_STORAGE_PREFIX = src.match(/USER_STORAGE_PREFIX = '([^']+)'/)[1];

function makeEl(id){return {id, innerHTML:'', textContent:'', value:'', hidden:false, className:'', disabled:false, style:{}, dataset:{}, classList:{add(){},remove(){},toggle(){},contains(){return false}}, setAttribute(){}, getAttribute(){return null}, matches(){return false}, remove(){}, addEventListener(){}, appendChild(){}, querySelector(){return null}, querySelectorAll(){return []}, closest(){return null}, focus(){}, click(){}, offsetParent:null};}
const els = {};
const document = { getElementById(id){ if(!els[id]) els[id]=makeEl(id); return els[id]; }, querySelector(){ return makeEl('x'); }, querySelectorAll(){ return []; }, _listeners:{}, addEventListener(type,fn){ (this._listeners[type]=this._listeners[type]||[]).push(fn); }, createElement(){return makeEl('x');}, body:makeEl('body'), documentElement:makeEl('html'), head:makeEl('head'), activeElement:null };
const localStorage = { _d:{}, getItem(k){return this._d[k]??null}, setItem(k,v){this._d[k]=String(v)}, removeItem(k){delete this._d[k]}, key(i){return Object.keys(this._d)[i]}, get length(){return Object.keys(this._d).length} };

const uid = 'u_test_12345678';
const seeded = { version:1, profile:{ name:'Tester', baseLevel:'A2', mode:'auto', startDate:'2026-12-14', lastAssessmentDate:null }, records:{}, assessments:[], wordStatus:{}, journals:{}, mistakes:[], datasets:[], activeDataset:'core', library:'core' };
localStorage._d[USER_INDEX_KEY] = JSON.stringify({ version:1, activeUserId: uid, users: [{ id: uid, name:'Tester', createdAt:new Date().toISOString(), lastUsedAt:new Date().toISOString() }] });
localStorage._d[USER_STORAGE_PREFIX+uid] = JSON.stringify(seeded);

const location = { hash:'#vocabulary' };
const window = { addEventListener(){}, matchMedia(){return {matches:false,addEventListener(){}}}, location, localStorage, document, crypto:{ randomUUID:()=>uid } };
window.window = window;
window.speechSynthesis = { speak(){}, cancel(){}, getVoices(){return [];} };
window.SpeechSynthesisUtterance = function(){};
window.URL = { createObjectURL(){return 'blob:x'}, revokeObjectURL(){} };
window.alert = ()=>{};
window.fetch = () => Promise.resolve({ ok:true, json:()=>Promise.resolve(cet4) });
const ctx = { window, document, localStorage, location, console, Math, Date, Intl, JSON, setTimeout, clearTimeout, setInterval, clearInterval, URL:window.URL, SpeechSynthesisUtterance:window.SpeechSynthesisUtterance, speechSynthesis:window.speechSynthesis, fetch:window.fetch, Set, Map, Array, Object, String, Number, Boolean, RegExp, Error, TypeError, isNaN, parseInt, parseFloat, encodeURIComponent, decodeURIComponent, Promise };
ctx.globalThis = ctx; ctx.self = ctx;
vm.createContext(ctx);
vm.runInContext(fs.readFileSync('data.js', 'utf8'), ctx, { filename:'data.js' });
vm.runInContext(src, ctx, { filename:'app.js' });
setTimeout(() => {
  const html = ctx.document.getElementById('main-content').innerHTML;
  console.log('main-content len:', html.length);
  console.log('has dataset-bar:', html.includes('dataset-bar'));
  console.log('has id=active-dataset:', html.includes('id="active-dataset"'));
  console.log('has bundled:cet4:', html.includes('bundled:cet4'));
  console.log('has core option:', html.includes('内置核心词汇'));
  console.log('has CET4 name:', html.includes('大学英语四级'));
  const m = html.match(/<option[^>]*>[^<]*<\/option>/g) || [];
  console.log('options count:', m.length);
  m.forEach(o => console.log('  ', o));
  const st = ctx.window.StepUp._getState();
  console.log('state null?', st === null);
  if (st) console.log('state.library=', st.library, ' datasets=', st.datasets.map(d=>d.id+':'+d.words.length));

  // Fire the REAL change event through the document listener that bindEvents registered.
  const sel = ctx.document.getElementById('active-dataset');
  sel.value = 'bundled:cet4';
  const evt = { target: sel, bubbles: true };
  (ctx.document._listeners['change'] || []).forEach(fn => fn(evt));
  const st2 = ctx.window.StepUp._getState();
  console.log('after real change -> library:', st2.library, ' activeDataset:', st2.activeDataset);

  const S2 = ctx.window.StepUp;
  const pronTask = S2._generateDailyTasks().find(t => t.type === 'pronunciation');
  const vocTask = S2._generateDailyTasks().find(t => t.type === 'vocabulary');
  console.log('pronunciation word ids:', pronTask.words.map(w => w.id).slice(0,3));
  console.log('all pron ids start cet4-:', pronTask.words.every(w => w.id.startsWith('cet4-')));
  console.log('vocab option counts all 4:', vocTask.questions.every(q => q.options.length === 4));

  // Hard assertions so regressions fail the suite (non-zero exit).
  const assert = require('node:assert');
  try {
    assert.ok(html.includes('dataset-bar'), 'vocabulary page must render the dataset bar');
    assert.ok(html.includes('id="active-dataset"'), 'must render the word-bank dropdown');
    assert.ok(html.includes('bundled:cet4'), 'bundled CET4 must appear as an option');
    assert.ok(!/value="cet4"\s*>/.test(html.split('active-dataset')[1].split('<option value="new"')[0] || ''), 'bundled id must not be duplicated in the dropdown');
    assert.equal(st2.library, 'cet4', 'switching to bundled:cet4 must set state.library=cet4');
    assert.ok(pronTask.words.every(w => w.id.startsWith('cet4-')), 'pronunciation must draw from CET4');
    assert.ok(vocTask.questions.every(q => q.options.length === 4), 'vocab questions must have 4 options');
    console.log('PASS(render-smoke): dataset bar renders, dropdown lists core+bundled CET4 (no dupe), switching drives daily tasks.');
  } catch (error) {
    console.error('FAIL(render-smoke):', error.message);
    process.exitCode = 1;
  }
}, 400);
