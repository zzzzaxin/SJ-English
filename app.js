(() => {
  'use strict';

  const DATA = window.EnglishData;
  const STORAGE_KEY = 'stepup-english-v1'; // 仅用于升级前的数据迁移
  const USER_INDEX_KEY = '{{SECRET_l9f7b6t4}}';
  const USER_STORAGE_PREFIX = 'stepup-english-v1:user:';
  const LEVEL_ORDER = ['A1', 'A2', 'B1'];
  const TASK_META = {
    vocabulary: { title: '词汇与词形', icon: 'book', color: '', minutes: 7, description: '5 个核心词 · 词性与词族辨析' },
    grammar: { title: '语法精练', icon: 'edit', color: 'orange', minutes: 6, description: '2 个语法点 · 学完立即辨认' },
    reading: { title: '短篇阅读', icon: 'read', color: 'blue', minutes: 8, description: '1 篇原创短文 · 语境中理解' },
    pronunciation: { title: '发音跟读', icon: 'volume', color: 'yellow', minutes: 5, description: '3 个目标词 · 重音与跟读自评' },
    journal: { title: '英文微日记', icon: 'pen', color: '', minutes: 5, description: '至少 20 词 · 建议写 3–5 句' }
  };

  const ICONS = {
    home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10.5V20h13v-9.5M9 20v-6h6v6"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H11v17H6.5A2.5 2.5 0 0 0 4 22V5.5ZM20 5.5A2.5 2.5 0 0 0 17.5 3H13v17h4.5A2.5 2.5 0 0 1 20 22V5.5Z"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-2.83 2.83-.06-.06a1.7 1.7 0 0 0-1.88-.34 1.7 1.7 0 0 0-1.03 1.56V21h-4v-.08A1.7 1.7 0 0 0 9 19.37a1.7 1.7 0 0 0-1.88.34l-.06.06-2.83-2.83.06-.06A1.7 1.7 0 0 0 4.63 15 1.7 1.7 0 0 0 3.08 14H3v-4h.08A1.7 1.7 0 0 0 4.63 9a1.7 1.7 0 0 0-.34-1.88l-.06-.06 2.83-2.83.06.06A1.7 1.7 0 0 0 9 4.63h.01A1.7 1.7 0 0 0 10 3.08V3h4v.08A1.7 1.7 0 0 0 15 4.63a1.7 1.7 0 0 0 1.88-.34l.06-.06 2.83 2.83-.06.06A1.7 1.7 0 0 0 19.37 9v.01A1.7 1.7 0 0 0 20.92 10H21v4h-.08A1.7 1.7 0 0 0 19.4 15Z"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    checkCircle: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
    flame: '<path d="M12 22c4.4 0 8-3.2 8-7.5 0-2.7-1.5-5.1-4.5-7.5.1 2-1 3.5-2.2 4.2.2-3.8-2-6.8-5.3-9.2.2 3.6-1.4 5.7-2.7 7.4C4.3 10.7 4 12.4 4 14.5 4 18.8 7.6 22 12 22Z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    arrow: '<path d="M5 12h14M14 7l5 5-5 5"/>',
    play: '<path d="m8 5 11 7-11 7V5Z"/>',
    volume: '<path d="M11 5 6 9H3v6h3l5 4V5ZM15 9a4 4 0 0 1 0 6M18 6a8 8 0 0 1 0 12"/>',
    edit: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4L16.5 3.5Z"/>',
    read: '<path d="M2 4h6a4 4 0 0 1 4 4v12a3 3 0 0 0-3-3H2V4ZM22 4h-6a4 4 0 0 0-4 4v12a3 3 0 0 1 3-3h7V4Z"/>',
    pen: '<path d="m15 5 4 4M4 20l4.5-1 11-11a2.8 2.8 0 0 0-4-4l-11 11L4 20Z"/>',
    award: '<circle cx="12" cy="8" r="6"/><path d="m8.5 13-1.5 9 5-3 5 3-1.5-9"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    alert: '<path d="M10.3 3.7 2.4 18a2 2 0 0 0 1.8 3h15.6a2 2 0 0 0 1.8-3L13.7 3.7a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4M12 17h.01"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5M5 20h14"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 15H6L5 6M10 11v5M14 11v5"/>',
    external: '<path d="M15 3h6v6M10 14 21 3M18 13v7a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h7"/>',
    spark: '<path d="m12 3 1.4 4.6L18 9l-4.6 1.4L12 15l-1.4-4.6L6 9l4.6-1.4L12 3ZM19 15l.7 2.3L22 18l-2.3.7L19 21l-.7-2.3L16 18l2.3-.7L19 15Z"/>',
    refresh: '<path d="M20 7v5h-5M4 17v-5h5"/><path d="M6.1 8a7 7 0 0 1 11.4-1.5L20 9M4 15l2.5 2.5A7 7 0 0 0 17.9 16"/>'
  };

  function icon(name) {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.spark}</svg>`;
  }

  function localDate(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function dateOffset(key, amount) {
    const date = new Date(`${key}T12:00:00`);
    date.setDate(date.getDate() + amount);
    return localDate(date);
  }

  function dayDiff(from, to) {
    return Math.round((new Date(`${to}T12:00:00`) - new Date(`${from}T12:00:00`)) / 86400000);
  }

  function escapeHTML(value = '') {
    return String(value).replace(/[&<>'"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[char]));
  }

  function clamp(value, min, max) { return Math.min(max, Math.max(min, value)); }
  function levelAt(index) { return LEVEL_ORDER[clamp(index, 0, LEVEL_ORDER.length - 1)]; }
  function levelIndex(level) { return Math.max(0, LEVEL_ORDER.indexOf(level)); }

  function defaultState() {
    return {
      version: 1,
      profile: { name: '学习者', baseLevel: 'A2', mode: 'auto', startDate: localDate(), lastAssessmentDate: null },
      records: {},
      assessments: [],
      wordStatus: {},
      journals: {},
      mistakes: [],
      datasets: [],
      activeDataset: 'core'
    };
  }

  function exchangeToFamily(exchange) {
    const labels = { p: '过去式', d: '过去分词', i: '现在分词', '3': '第三人称单数', r: '比较级', t: '最高级', s: '复数' };
    return String(exchange || '').split('/').map(part => {
      const [key, ...rest] = part.split(':');
      const word = rest.join(':').trim();
      return labels[key] && /^[A-Za-z][A-Za-z' -]{0,79}$/.test(word) ? { word, pos: labels[key], meaning: labels[key] } : null;
    }).filter(Boolean).slice(0, 12);
  }

  function normalizeWordRecord(raw, datasetId, index) {
    if (!raw || typeof raw !== 'object') return null;
    const text = (value, limit) => typeof value === 'string' ? value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim().slice(0, limit) : '';
    const word = text(raw.word, 80).replace(/\s+/g, ' ');
    const meaning = text(raw.meaning || raw.translation || raw.definition, 500);
    if (!word || !/[A-Za-z]/.test(word) || !meaning) return null;
    const family = Array.isArray(raw.family) ? raw.family.slice(0, 12).map(item => item && typeof item === 'object' ? {
      word: text(item.word, 80), pos: text(item.pos, 40), meaning: text(item.meaning, 100)
    } : null).filter(item => item && item.word) : exchangeToFamily(raw.exchange);
    return {
      id: `${datasetId}-${index}`,
      level: LEVEL_ORDER.includes(raw.level) ? raw.level : 'B1',
      word, meaning,
      ipa: text(raw.ipa || raw.phonetic, 120),
      pos: text(raw.pos, 80),
      family,
      example: text(raw.example, 500),
      exampleZh: text(raw.exampleZh, 500),
      tip: text(raw.tip, 500)
    };
  }

  function normalizeDatasets(raw) {
    const result = [], ids = new Set();
    let remaining = 12000;
    if (!Array.isArray(raw)) return result;
    raw.slice(0, 10).forEach((item, datasetIndex) => {
      if (!item || typeof item !== 'object' || !Array.isArray(item.words)) return;
      const id = typeof item.id === 'string' && /^[\w-]{1,60}$/.test(item.id) ? item.id : `dataset-${datasetIndex}`;
      const name = typeof item.name === 'string' ? item.name.trim().slice(0, 60) : '';
      if (!name || ids.has(id)) return;
      const words = item.words.slice(0, Math.min(6000, remaining)).map((word, index) => normalizeWordRecord(word, id, index)).filter(Boolean);
      if (words.length < 4) return;
      ids.add(id); remaining -= words.length;
      result.push({ id, name, level: LEVEL_ORDER.includes(item.level) ? item.level : 'B1', source: String(item.source || '用户导入').slice(0, 120), words });
    });
    return result;
  }

  function normalizeState(raw) {
    const base = defaultState();
    if (!raw || typeof raw !== 'object') return base;
    const profile = raw.profile && typeof raw.profile === 'object' ? raw.profile : {};
    const validDate = value => {
      if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
      const date = new Date(`${value}T12:00:00`);
      return !Number.isNaN(date.getTime()) && localDate(date) === value;
    };
    const safeDate = (value, fallback = null) => validDate(value) ? value : fallback;
    const safeTime = value => typeof value === 'string' && !Number.isNaN(Date.parse(value)) ? value : null;
    const records = {};
    if (raw.records && typeof raw.records === 'object' && !Array.isArray(raw.records)) {
      Object.entries(raw.records).slice(0, 4000).forEach(([date, record]) => {
        if (!validDate(date) || !record || typeof record !== 'object') return;
        const tasks = {};
        Object.keys(TASK_META).forEach(type => {
          const task = record.tasks && record.tasks[type];
          if (!task || typeof task !== 'object' || !safeTime(task.completedAt)) return;
          tasks[type] = { score: clamp(Number.isFinite(Number(task.score)) ? Math.round(Number(task.score)) : 0, 0, 100), completedAt: safeTime(task.completedAt) };
        });
        records[date] = { tasks, checkinAt: safeTime(record.checkinAt) };
      });
    }
    const assessments = Array.isArray(raw.assessments) ? raw.assessments.slice(0, 200).filter(item => item && validDate(item.date)).map(item => ({
      id: Number.isFinite(Number(item.id)) ? Number(item.id) : Date.now(),
      date: item.date,
      level: LEVEL_ORDER.includes(item.level) ? item.level : 'A2',
      score: clamp(Number.isFinite(Number(item.score)) ? Math.round(Number(item.score)) : 0, 0, 100),
      recommendedLevel: LEVEL_ORDER.includes(item.recommendedLevel) ? item.recommendedLevel : 'A2',
      applied: Boolean(item.applied)
    })) : [];
    const wordStatus = {};
    if (raw.wordStatus && typeof raw.wordStatus === 'object' && !Array.isArray(raw.wordStatus)) {
      Object.entries(raw.wordStatus).slice(0, 20000).forEach(([id, value]) => {
        if (/^[\w-]{1,80}$/.test(id) && ['learning', 'mastered'].includes(value)) wordStatus[id] = value;
      });
    }
    const journals = {};
    if (raw.journals && typeof raw.journals === 'object' && !Array.isArray(raw.journals)) {
      Object.entries(raw.journals).slice(0, 4000).forEach(([date, text]) => {
        if (validDate(date) && typeof text === 'string') journals[date] = text.slice(0, 20000);
      });
    }
    const mistakes = [];
    const datasets = normalizeDatasets(raw.datasets);
    if (Array.isArray(raw.mistakes)) {
      raw.mistakes.slice(0, 1000).forEach(item => {
        const question = item && item.question;
        if (!item || typeof item !== 'object' || !question || typeof question.prompt !== 'string' || !Array.isArray(question.options)) return;
        const options = question.options.slice(0, 6).filter(option => typeof option === 'string').map(option => option.slice(0, 500));
        const answer = Number(question.answer);
        if (options.length < 2 || !Number.isInteger(answer) || answer < 0 || answer >= options.length) return;
        const safeText = (value, limit) => typeof value === 'string' ? value.slice(0, limit) : '';
        const reading = question.reading && typeof question.reading === 'object' && typeof question.reading.text === 'string' ? {
          title: safeText(question.reading.title, 300), category: safeText(question.reading.category, 100),
          text: safeText(question.reading.text, 12000), translation: safeText(question.reading.translation, 12000)
        } : null;
        mistakes.push({
          id: typeof item.id === 'string' && /^[\w-]{1,120}$/.test(item.id) ? item.id : `imported-${mistakes.length}-${Date.now()}`,
          level: LEVEL_ORDER.includes(item.level) ? item.level : 'A2',
          source: ['vocabulary', 'grammar', 'reading', 'assessment'].includes(item.source) ? item.source : 'assessment',
          question: {
            prompt: question.prompt.slice(0, 1000), context: safeText(question.context, 1200),
            options, answer, explanation: safeText(question.explanation, 2000), reading
          },
          wrongCount: clamp(Number.isInteger(item.wrongCount) ? item.wrongCount : 1, 1, 9999),
          correctStreak: clamp(Number.isInteger(item.correctStreak) ? item.correctStreak : 0, 0, 2),
          status: item.status === 'mastered' ? 'mastered' : 'active',
          createdAt: safeTime(item.createdAt) || new Date().toISOString(),
          lastWrongAt: safeTime(item.lastWrongAt), lastReviewedAt: safeTime(item.lastReviewedAt)
        });
      });
    }
    return {
      version: 1,
      profile: {
        name: typeof profile.name === 'string' ? profile.name.slice(0, 30) : base.profile.name,
        baseLevel: LEVEL_ORDER.includes(profile.baseLevel) ? profile.baseLevel : 'A2',
        mode: profile.mode === 'manual' ? 'manual' : 'auto',
        startDate: safeDate(profile.startDate, base.profile.startDate),
        lastAssessmentDate: safeDate(profile.lastAssessmentDate)
      },
      records, assessments, wordStatus, journals, mistakes, datasets,
      activeDataset: datasets.some(item => item.id === raw.activeDataset) ? raw.activeDataset : 'core'
    };
  }

  function cleanUserName(value) {
    return String(value ?? '').normalize('NFKC').replace(/[\u0000-\u001f\u007f]/g, '').trim().replace(/\s+/g, ' ').slice(0, 24);
  }

  function userIdentity(name) { return cleanUserName(name).toLocaleLowerCase(); }
  function userStorageKey(id) { return `${USER_STORAGE_PREFIX}${id}`; }

  function normalizeUserIndex(raw) {
    const result = { version: 1, activeUserId: null, users: [] };
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.users)) return result;
    const ids = new Set(), names = new Set();
    raw.users.slice(0, 100).forEach(item => {
      const name = cleanUserName(item && item.name);
      const id = item && typeof item.id === 'string' && /^[\w-]{8,80}$/.test(item.id) ? item.id : '';
      if (!id || !name || ids.has(id) || names.has(userIdentity(name))) return;
      ids.add(id); names.add(userIdentity(name));
      result.users.push({ id, name, createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(), lastUsedAt: typeof item.lastUsedAt === 'string' ? item.lastUsedAt : null });
    });
    result.activeUserId = result.users.some(user => user.id === raw.activeUserId) ? raw.activeUserId : null;
    return result;
  }

  function loadUserIndex() {
    try { return normalizeUserIndex(JSON.parse(localStorage.getItem(USER_INDEX_KEY))); }
    catch (error) { return normalizeUserIndex(null); }
  }

  function saveUserIndex() {
    try { localStorage.setItem(USER_INDEX_KEY, JSON.stringify(userIndex)); return true; }
    catch (error) { toast('无法保存用户列表：浏览器存储空间不可用', 'alert'); return false; }
  }

  function makeUser(name) {
    const id = window.crypto && typeof window.crypto.randomUUID === 'function' ? window.crypto.randomUUID() : `user-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    return { id, name, createdAt: new Date().toISOString(), lastUsedAt: null };
  }

  let userIndex = loadUserIndex();
  let activeUser = userIndex.users.find(user => user.id === userIndex.activeUserId) || null;
  let state = null;
  if (activeUser) {
    try { state = normalizeState(JSON.parse(localStorage.getItem(userStorageKey(activeUser.id)))); }
    catch (error) { state = defaultState(); }
    state.profile.name = activeUser.name;
  }
  let currentView = 'today';
  let session = null;
  let confirmCallback = null;
  let lastFocusedElement = null;
  let vocabFilter = { level: 'all', query: '', limit: 100 };
  let mistakeFilter = 'active';

  function saveState() {
    if (!activeUser || !state) return false;
    state.profile.name = activeUser.name;
    try {
      localStorage.setItem(userStorageKey(activeUser.id), JSON.stringify(state));
      return true;
    } catch (error) {
      toast('保存失败：浏览器存储空间不可用', 'alert');
      return false;
    }
  }

  function renderSavedUsers() {
    const container = document.getElementById('saved-users');
    const users = [...userIndex.users].sort((a, b) => String(b.lastUsedAt).localeCompare(String(a.lastUsedAt)));
    container.innerHTML = users.length ? `<h3>此浏览器中的用户</h3><div class="saved-user-list">${users.map(user => `<button type="button" class="saved-user ${activeUser && activeUser.id === user.id ? 'active' : ''}" data-user-id="${escapeHTML(user.id)}"><span class="user-avatar" aria-hidden="true">${escapeHTML([...user.name][0].toUpperCase())}</span><span>${escapeHTML(user.name)}${activeUser && activeUser.id === user.id ? '<small>当前用户</small>' : ''}</span>${icon('arrow')}</button>`).join('')}</div>` : '';
  }

  function openUserGate() {
    closeConfirm(); closeModal();
    document.getElementById('user-title').textContent = activeUser ? '切换学习用户' : '你是谁？';
    document.getElementById('user-description').textContent = activeUser ? '选择已有用户，或输入新用户名创建独立档案。当前用户的记录已保存。' : '输入用户名，加载属于你的学习记录。新用户名会自动创建档案，无需密码。';
    document.getElementById('cancel-switch').hidden = !activeUser;
    document.getElementById('user-error').hidden = true;
    document.getElementById('user-name').value = '';
    renderSavedUsers();
    document.getElementById('user-modal').hidden = false;
    document.querySelector('.app-shell').inert = true;
    document.body.classList.add('modal-open', 'user-locked');
    setTimeout(() => document.getElementById('user-name').focus(), 0);
  }

  function closeUserGate() {
    if (!activeUser) return;
    document.getElementById('user-modal').hidden = true;
    document.querySelector('.app-shell').inert = false;
    document.body.classList.remove('user-locked');
    if (document.getElementById('task-modal').hidden && document.getElementById('confirm-modal').hidden) document.body.classList.remove('modal-open');
  }

  function enterUser(value) {
    const name = cleanUserName(value);
    const error = document.getElementById('user-error');
    if (!name) { error.textContent = '请输入用户名。'; error.hidden = false; return; }
    let user = userIndex.users.find(item => userIdentity(item.name) === userIdentity(name));
    const isNew = !user;
    let legacyRaw = null;
    if (isNew) {
      user = makeUser(name);
      if (userIndex.users.length === 0) {
        try { legacyRaw = localStorage.getItem(STORAGE_KEY); } catch (error) { legacyRaw = null; }
      }
      userIndex.users.push(user);
    }
    if (activeUser && activeUser.id !== user.id) saveState();
    activeUser = user;
    activeUser.lastUsedAt = new Date().toISOString();
    userIndex.activeUserId = user.id;
    if (!saveUserIndex()) return;
    let stored = null;
    try { stored = localStorage.getItem(userStorageKey(user.id)); } catch (error) { stored = null; }
    if (stored !== null) {
      try { state = normalizeState(JSON.parse(stored)); } catch (error) { state = defaultState(); }
    } else {
      try { state = normalizeState(legacyRaw ? JSON.parse(legacyRaw) : null); } catch (error) { state = defaultState(); }
    }
    state.profile.name = user.name;
    if (!saveState()) return;
    if (legacyRaw !== null) { try { localStorage.removeItem(STORAGE_KEY); } catch (error) { /* 迁移后的用户副本已安全保存 */ } }
    session = null;
    currentView = 'today';
    history.replaceState(null, '', '#today');
    closeUserGate();
    render();
    toast(isNew ? `${legacyRaw !== null ? '已继承原有学习记录，' : '已创建新档案，'}欢迎，${user.name}` : `已加载 ${user.name} 的学习记录`);
  }

  function renderUserChrome() {
    if (!activeUser) return;
    const initial = escapeHTML([...activeUser.name][0].toUpperCase());
    document.getElementById('sidebar-user').innerHTML = `<span class="user-avatar" aria-hidden="true">${initial}</span><span><small>当前用户</small><strong>${escapeHTML(activeUser.name)}</strong></span>${icon('refresh')}`;
    const mobile = document.getElementById('mobile-user');
    mobile.innerHTML = `<span class="user-avatar" aria-hidden="true">${initial}</span><span>${escapeHTML(activeUser.name)}</span>`;
  }

  function validCompletion(task) {
    return Boolean(task && typeof task === 'object' && typeof task.completedAt === 'string' && !Number.isNaN(Date.parse(task.completedAt)) && Number.isFinite(Number(task.score)));
  }

  function seededRandom(seedText) {
    let seed = 2166136261;
    for (let i = 0; i < seedText.length; i++) { seed ^= seedText.charCodeAt(i); seed = Math.imul(seed, 16777619); }
    return function () {
      seed += 0x6D2B79F5;
      let t = seed;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffled(items, seed) {
    const result = [...items];
    const random = seededRandom(seed);
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  function uniqueOptions(correct, pool, seed) {
    const options = [{ text: correct, correct: true }];
    const used = new Set([correct]);
    for (const item of shuffled(pool.filter(Boolean), seed)) {
      if (!used.has(item)) { options.push({ text: item, correct: false }); used.add(item); }
      if (options.length === 4) break;
    }
    while (options.length < 4) { const filler = `以上都不是 ${options.length}`; options.push({ text: filler, correct: false }); }
    return shuffled(options, `${seed}-options`).map((item, index) => ({ ...item, index }));
  }

  function mistakeId(question) {
    const text = `${question.prompt || question.question || ''}\n${(question.options || []).join('\n')}`;
    let hash = 2166136261;
    for (let i = 0; i < text.length; i++) { hash ^= text.charCodeAt(i); hash = Math.imul(hash, 16777619); }
    return `m-${(hash >>> 0).toString(16)}`;
  }

  function captureWrongAnswer(question, task, source) {
    const id = mistakeId(question);
    const now = new Date().toISOString();
    let item = state.mistakes.find(mistake => mistake.id === id);
    if (!item) {
      item = {
        id, level: LEVEL_ORDER.includes(task.level) ? task.level : state.profile.baseLevel, source,
        question: {
          prompt: String(question.prompt || question.question || ''), context: question.context || '',
          options: [...question.options], answer: question.answer, explanation: question.explanation || '',
          reading: question.reading || task.reading || null
        },
        wrongCount: 0, correctStreak: 0, status: 'active', createdAt: now, lastWrongAt: null, lastReviewedAt: null
      };
      state.mistakes.unshift(item);
    }
    item.wrongCount++;
    item.correctStreak = 0;
    item.status = 'active';
    item.lastWrongAt = now;
    saveState();
  }

  function updateMistakeReview(question, correct) {
    const item = state.mistakes.find(mistake => mistake.id === question.mistakeId);
    if (!item) return;
    item.lastReviewedAt = new Date().toISOString();
    if (correct) {
      item.correctStreak = Math.min(2, item.correctStreak + 1);
      if (item.correctStreak >= 2) item.status = 'mastered';
    } else {
      item.wrongCount++;
      item.correctStreak = 0;
      item.status = 'active';
      item.lastWrongAt = item.lastReviewedAt;
    }
    saveState();
  }

  function buildVocabQuestions(level, date) {
    const source = getVocabularySource(level);
    const words = shuffled(source, `${date}-${level}-vocab`).slice(0, Math.min(5, source.length));
    const compactMeaning = value => (String(value).split(/\r?\n/).find(line => line.trim()) || String(value)).trim().slice(0, 100);
    return words.map((word, index) => {
      const family = word.family && word.family[0];
      if (family && index % 2 === 0) {
        const pool = source.filter(item => item.id !== word.id && item.family && item.family[0]).map(item => item.family[0].word);
        const options = uniqueOptions(family.word, pool, `${word.id}-family`);
        return {
          prompt: `“${word.word}”的词族中，哪一个是${family.pos ? ` ${family.pos} ` : '相关'}词形？`,
          context: `${word.word} (${word.pos}) · ${word.meaning}`,
          options: options.map(item => item.text), answer: options.findIndex(item => item.correct),
          explanation: `${word.word} → ${word.family.map(item => `${item.word} (${item.pos})`).join(' → ')}。${word.tip || ''}`
        };
      }
      const options = uniqueOptions(compactMeaning(word.meaning), source.filter(item => item.id !== word.id).map(item => compactMeaning(item.meaning)), `${word.id}-meaning`);
      return {
        prompt: word.example ? `在句子中，${word.word} 最接近哪个意思？` : `“${word.word}”最接近哪个中文释义？`,
        context: word.example || `${word.pos || '词汇'}${word.ipa ? ` · ${word.ipa}` : ''}`,
        options: options.map(item => item.text), answer: options.findIndex(item => item.correct),
        explanation: `${word.word} (${word.pos})：${word.meaning}。${word.exampleZh || ''}`
      };
    });
  }

  function getAdaptiveStats(targetDate = localDate()) {
    const recent = Object.entries(state.records).filter(([date, record]) => date < targetDate && dayDiff(date, targetDate) <= 7 && record.checkinAt);
    const scores = [];
    let completed = 0;
    recent.forEach(([, record]) => Object.keys(TASK_META).forEach(type => {
      const task = record.tasks && record.tasks[type];
      if (validCompletion(task)) { scores.push(clamp(Number(task.score), 0, 100)); completed++; }
    }));
    const average = scores.length ? Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length) : null;
    const completion = recent.length ? completed / (recent.length * Object.keys(TASK_META).length) : 0;
    let offset = 0;
    if (recent.length >= 3 && average !== null && average >= 85 && completion >= .8) offset = 1;
    if (recent.length >= 3 && average !== null && average < 55) offset = -1;
    return { days: recent.length, average, completion, offset };
  }

  function planLevel(date = localDate()) {
    return levelAt(levelIndex(state.profile.baseLevel) + getAdaptiveStats(date).offset);
  }

  function generateDailyTasks(date = localDate()) {
    const level = planLevel(date);
    const grammarPool = DATA.GRAMMAR.filter(item => item.level === level);
    const grammar = shuffled(grammarPool, `${date}-${level}-grammar`).slice(0, Math.min(2, grammarPool.length));
    const readingPool = DATA.READINGS.filter(item => item.level === level);
    const reading = shuffled(readingPool, `${date}-${level}-reading`)[0] || DATA.READINGS[0];
    const words = shuffled(getVocabularySource(level), `${date}-${level}-pronunciation`).slice(0, 3);
    return Object.keys(TASK_META).map(type => ({
      id: `${date}-${type}`, type, level, ...TASK_META[type],
      description: type === 'vocabulary' ? `5 题 · ${activeDatasetName()} · 词性与词形辨析` : type === 'pronunciation' ? `3 个目标词 · ${activeDatasetName()} · 跟读自评` : TASK_META[type].description,
      questions: type === 'vocabulary' ? buildVocabQuestions(level, date) : type === 'grammar' ? grammar.map(item => ({
        prompt: item.question, context: `${item.title} · ${item.rule}`, options: item.options, answer: item.answer, explanation: item.explanation
      })) : type === 'reading' ? reading.questions : [],
      reading: type === 'reading' ? reading : null,
      words: type === 'pronunciation' ? words : []
    }));
  }

  function getStreak() {
    let cursor = localDate();
    if (!state.records[cursor] || !state.records[cursor].checkinAt) cursor = dateOffset(cursor, -1);
    let streak = 0;
    while (state.records[cursor] && state.records[cursor].checkinAt) { streak++; cursor = dateOffset(cursor, -1); }
    return streak;
  }

  function getWeekMinutes() {
    const today = localDate();
    let total = 0;
    Object.entries(state.records).forEach(([date, record]) => {
      if (dayDiff(date, today) >= 0 && dayDiff(date, today) < 7) {
        Object.entries(record.tasks || {}).forEach(([type, task]) => { if (task && task.completedAt) total += TASK_META[type] ? TASK_META[type].minutes : 0; });
      }
    });
    return total;
  }

  function assessmentStatus() {
    const last = state.profile.lastAssessmentDate || state.profile.startDate;
    const elapsed = Math.max(0, dayDiff(last, localDate()));
    return { due: elapsed >= 7, daysLeft: Math.max(0, 7 - elapsed), nextDate: dateOffset(last, 7) };
  }

  function getTodayRecord() {
    return state.records[localDate()] || { tasks: {}, checkinAt: null };
  }

  function completedCount(record) { return Object.keys(TASK_META).filter(type => validCompletion(record.tasks && record.tasks[type])).length; }

  function greeting() {
    const hour = new Date().getHours();
    return hour < 11 ? '早上好' : hour < 14 ? '中午好' : hour < 18 ? '下午好' : '晚上好';
  }

  function formatChineseDate(key) {
    const date = new Date(`${key}T12:00:00`);
    return new Intl.DateTimeFormat('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' }).format(date);
  }

  function levelInfo(level) { return DATA.LEVELS.find(item => item.id === level) || { id: level, name: level, label: level, description: '' }; }

  function activeDataset() { return state.datasets.find(item => item.id === state.activeDataset) || null; }
  function activeDatasetName() { const dataset = activeDataset(); return dataset ? dataset.name : '内置核心词汇'; }
  function getVocabularySource(level) {
    const dataset = activeDataset();
    return dataset ? dataset.words : DATA.VOCABULARY.filter(item => item.level === level);
  }
  function getVisibleVocabulary() {
    const dataset = activeDataset();
    return dataset ? dataset.words : DATA.VOCABULARY;
  }

  function pageHead(eyebrow, title, subtitle, action = '') {
    return `<header class="page-head"><div><span class="eyebrow">${eyebrow}</span><h1>${title}</h1><p>${subtitle}</p></div>${action || `<span class="date-chip">${formatChineseDate(localDate())}</span>`}</header>`;
  }

  function renderToday() {
    const today = localDate();
    const tasks = generateDailyTasks(today);
    const record = getTodayRecord();
    const done = completedCount(record);
    const allDone = done === tasks.length;
    const nextTask = tasks.find(task => !(record.tasks[task.type] && record.tasks[task.type].completedAt));
    const status = assessmentStatus();
    const adaptive = getAdaptiveStats(today);
    const pLevel = planLevel(today);
    const vocabulary = getVisibleVocabulary();
    const mastered = vocabulary.filter(word => state.wordStatus[word.id] === 'mastered').length;
    const totalScore = Object.keys(TASK_META).reduce((sum, type) => {
      const task = record.tasks && record.tasks[type];
      return sum + (validCompletion(task) ? clamp(Number(task.score), 0, 100) : 0);
    }, 0);
    const dailyScore = done ? Math.round(totalScore / done) : 0;
    const name = escapeHTML(state.profile.name || '学习者');
    return `
      ${pageHead('DAILY LEARNING', `${greeting()}，${name}`, allDone ? '今天的计划已经完成，记得让大脑也休息一下。' : '不追求学很多，只追求今天比昨天多一点。')}
      ${status.due ? `<div class="notice">${icon('award')}<div class="notice-content"><strong>阶段评估已就绪</strong><p>用 10 道题校准接下来的学习难度，约需 6 分钟。</p></div><button class="button button-small" data-view="assessment">去评估</button></div>` : ''}
      <section class="hero">
        <div class="hero-content"><span class="hero-tag">${icon('spark')} 今日计划 · ${pLevel}</span><h2>${allDone ? '今日打卡完成，做得很好。' : `一小步也算数，今天完成 ${tasks.length} 项练习。`}</h2><p>${allDone ? `今日平均得分 ${dailyScore} 分，连续学习 ${getStreak()} 天。` : '词汇、语法、阅读、发音和输出，一个都不落下。'}</p></div>
        <div class="hero-bottom"><button class="button button-large" data-action="${allDone ? 'view-progress' : 'start-next'}">${allDone ? '查看学习记录' : done ? '继续今日学习' : '开始今日学习'} ${icon('arrow')}</button><span class="hero-stat"><strong>${done}/${tasks.length}</strong> 项完成　·　约 ${tasks.reduce((sum, task) => sum + task.minutes, 0)} 分钟</span></div>
      </section>
      <section class="stat-grid">
        <div class="stat-card"><span class="stat-card-label">${icon('flame')} 连续打卡</span><div class="stat-card-value">${getStreak()} <small>天</small></div></div>
        <div class="stat-card"><span class="stat-card-label">${icon('clock')} 本周学习</span><div class="stat-card-value">${getWeekMinutes()} <small>分钟</small></div></div>
        <div class="stat-card"><span class="stat-card-label">${icon('book')} 当前词库已掌握</span><div class="stat-card-value">${mastered} <small>/ ${vocabulary.length}</small></div></div>
        <div class="stat-card"><span class="stat-card-label">${icon('chart')} 今日得分</span><div class="stat-card-value">${done ? dailyScore : '—'} <small>${done ? '分' : '待完成'}</small></div></div>
      </section>
      <div class="section-head"><div><h2>今日任务</h2><p>完成全部 ${tasks.length} 项后自动打卡，无需额外操作。</p></div><span class="level-badge">${state.profile.baseLevel} 基准 · ${pLevel} 任务</span></div>
      <section class="task-list">${tasks.map(task => {
        const result = record.tasks[task.type];
        const isDone = result && result.completedAt;
        return `<article class="task-card ${isDone ? 'completed' : ''}"><div class="task-icon ${task.color}">${icon(isDone ? 'checkCircle' : task.icon)}</div><div class="task-info"><h3>${task.title}</h3><p>${task.description}</p></div><span class="task-meta">${icon('clock')} ${task.minutes} 分钟</span>${isDone ? `<span class="task-status">${icon('check')} ${result.score} 分</span><button class="button button-secondary button-small task-action" data-task="${task.type}">再练一次</button>` : `<button class="button ${task.type === 'journal' ? 'button-secondary' : ''} button-small task-action" data-task="${task.type}">开始</button>`}</article>`;
      }).join('')}</section>
      <div class="adapt-note"><strong>难度如何进化？</strong> 当前基准为 ${state.profile.baseLevel}，任务为 ${pLevel}。${adaptive.days < 3 ? `再完成 ${3 - adaptive.days} 个打卡日，系统才会根据近 7 天表现微调任务；` : adaptive.offset > 0 ? '近 7 天表现稳定，任务已上调一级；' : adaptive.offset < 0 ? '近期练习较吃力，任务已下调一级；' : '近期表现平稳，暂维持当前任务难度；'}正式等级只由阶段评估${state.profile.mode === 'auto' ? '自动' : '给出建议，不自动'}调整。</div>`;
  }

  function renderVocabulary() {
    const query = vocabFilter.query.trim().toLowerCase();
    const allWords = getVisibleVocabulary();
    const words = allWords.filter(word => (vocabFilter.level === 'all' || word.level === vocabFilter.level) && (!query || `${word.word} ${word.meaning} ${(word.family || []).map(item => item.word).join(' ')}`.toLowerCase().includes(query)));
    const visible = words.slice(0, vocabFilter.limit);
    const dataset = activeDataset();
    return `${pageHead('WORD FAMILIES', '词汇不是孤岛', '内置核心词汇之外，还可以导入四级词库或自己的 CSV / JSON 单词表。')}
      <section class="dataset-bar"><div><span class="eyebrow">ACTIVE WORD BANK</span><h2>${escapeHTML(activeDatasetName())}</h2><p>当前词库 ${allWords.length} 词；切换词库会改变每日词汇与发音练习，不影响语法、阅读和阶段评估。</p></div><div class="setting-control"><select class="select" id="active-dataset" aria-label="当前学习词库"><option value="core">内置核心词汇 · ${DATA.VOCABULARY.length} 词</option>${state.datasets.map(item => `<option value="${item.id}" ${state.activeDataset === item.id ? 'selected' : ''}>${escapeHTML(item.name)} · ${item.words.length} 词</option>`).join('')}</select></div></section>
      <section class="import-bank"><div><h3>导入新的学习词库</h3><p>CET4 内置词库可一键载入；也支持本地 CSV / TSV / JSON，文件只在当前浏览器解析，不会上传。</p></div><div class="data-actions"><button class="button" data-action="load-cet4">${icon('download')} 载入 CET4 词库</button><button class="button button-secondary" data-action="import-vocabulary">${icon('upload')} 导入 CSV / JSON</button></div><small id="dataset-load-status" role="status">CSV 表头支持 word、translation、phonetic、pos、exchange；JSON 为单词对象数组。</small></section>
      ${state.datasets.length ? `<section class="dataset-manager"><h3>已导入的词库</h3>${state.datasets.map(item => `<div class="dataset-row"><div><strong>${escapeHTML(item.name)}</strong><small>${item.words.length} 词 · ${item.level}${state.activeDataset === item.id ? ' · 当前使用' : ''} · ${escapeHTML(item.source)}</small></div><button class="text-button danger-text" data-delete-dataset="${item.id}">删除</button></div>`).join('')}</section>` : ''}
      <div class="toolbar"><label class="search-box">${icon('search')}<input id="vocab-search" type="search" placeholder="在当前词库中搜索…" value="${escapeHTML(vocabFilter.query)}" aria-label="搜索词汇"></label><div class="filter-group" aria-label="按等级筛选">${['all', ...LEVEL_ORDER].map(level => `<button class="filter-button ${vocabFilter.level === level ? 'active' : ''}" data-vocab-level="${level}">${level === 'all' ? '全部' : level}</button>`).join('')}</div></div>
      <p class="result-count">${dataset ? `来自 ${escapeHTML(dataset.name)}，` : ''}找到 ${words.length} 个词条${words.length > visible.length ? `，当前显示前 ${visible.length} 个` : ''}</p>
      ${visible.length ? `<section class="vocab-grid">${visible.map(word => `<article class="vocab-card"><div class="vocab-card-top"><div><h2 class="vocab-word">${escapeHTML(word.word)}<span class="vocab-pos">${escapeHTML(word.pos)}</span></h2><span class="vocab-ipa">${escapeHTML(word.ipa || '')}</span></div><button class="icon-button" data-speak="${escapeHTML(word.word)}" aria-label="朗读 ${escapeHTML(word.word)}">${icon('volume')}</button></div><div class="vocab-meaning">${escapeHTML(word.meaning).replace(/\n/g, '<br>')}</div>${word.example ? `<p class="vocab-example">${escapeHTML(word.example)}</p>` : ''}<div class="family-list">${(word.family || []).map(item => `<button class="family-chip" data-speak="${escapeHTML(item.word)}" title="${escapeHTML(item.meaning || item.pos)}">${escapeHTML(item.word)} · ${escapeHTML(item.pos)}</button>`).join('')}</div><div class="vocab-footer"><span class="level-badge">${word.level}</span><select class="mastery-select" data-word-status="${word.id}" aria-label="${escapeHTML(word.word)} 掌握状态"><option value="new" ${!state.wordStatus[word.id] || state.wordStatus[word.id] === 'new' ? 'selected' : ''}>尚未学习</option><option value="learning" ${state.wordStatus[word.id] === 'learning' ? 'selected' : ''}>正在学习</option><option value="mastered" ${state.wordStatus[word.id] === 'mastered' ? 'selected' : ''}>已经掌握</option></select></div></article>`).join('')}</section>` : `<div class="empty-state"><h3>没有找到相关词汇</h3><p>试试其他关键词或等级。</p></div>`}
      ${words.length > visible.length ? `<div class="load-more"><button class="button button-secondary" data-action="more-vocabulary">再显示 ${Math.min(100, words.length - visible.length)} 个</button></div>` : ''}`;
  }

  function renderAssessment() {
    const status = assessmentStatus();
    const last = state.assessments[0];
    return `${pageHead('LEVEL CHECK', '阶段评估', '不是考试排名，而是让下一段学习更适合你。')}
      <section class="assessment-hero"><div class="assessment-intro"><span class="eyebrow" style="color:var(--lime)">${status.due ? 'READY FOR YOU' : 'NEXT CHECK-IN'}</span><h2>${status.due ? '准备好看看自己到哪了吗？' : '下一次评估还在路上'}</h2><p>10 道分级题，覆盖词汇、词形、语法与重音。结果用于站内内容推荐，不等同于官方 CEFR 考试定级。</p><button class="button button-large" data-action="start-assessment">${last ? '开始一次新评估' : '开始首次评估'} ${icon('arrow')}</button></div><div class="assessment-next"><span class="big-number">${status.due ? '10' : status.daysLeft}</span><p>${status.due ? '道题 · 约 6 分钟' : `天后 · ${status.nextDate}`}</p></div></section>
      <section class="info-grid"><div class="info-card"><span class="info-number">01</span><h3>80 分及以上</h3><p>当前内容掌握较好，建议提升一个等级；B1 为当前站内最高等级。</p></div><div class="info-card"><span class="info-number">02</span><h3>60–79 分</h3><p>维持当前等级，继续在日常练习中巩固。</p></div><div class="info-card"><span class="info-number">03</span><h3>60 分以下</h3><p>建议降低一个等级，先补牢基础，不代表退步。</p></div></section>
      ${last ? `<div class="section-head"><div><h2>最近评估</h2><p>${last.date} · 测评等级 ${last.level}</p></div><strong class="score-pill">${last.score} 分</strong></div><div class="notice green">${icon('checkCircle')}<div class="notice-content"><strong>结果：${last.score >= 80 ? '掌握扎实' : last.score >= 60 ? '继续巩固' : '建议回看基础'}</strong><p>建议等级 ${last.recommendedLevel}，${last.applied ? '已自动应用为新的基准等级。' : '未自动修改等级，可在学习设置中手动调整。'}</p></div></div>` : ''}`;
  }

  function renderMistakes() {
    const active = state.mistakes.filter(item => item.status === 'active');
    const mastered = state.mistakes.filter(item => item.status === 'mastered');
    const visible = state.mistakes.filter(item => mistakeFilter === 'all' || item.status === mistakeFilter);
    const sourceNames = { vocabulary: '词汇练习', grammar: '语法练习', reading: '阅读理解', assessment: '阶段评估' };
    return `${pageHead('SMART REVIEW', '错题不是负担，是复习地图', '日常练习与阶段评估中的错题会自动收录，复习时随机抽取。')}
      <section class="review-hero"><div><span class="eyebrow">RANDOM REVIEW</span><h2>${active.length ? `还有 ${active.length} 道错题等你攻克` : '待复习错题已经清空'}</h2><p>随机抽题，答完立即看解析。连续答对 2 次转为已掌握；再答错会重新累计。</p><div class="review-actions"><button class="button button-large" data-review-count="5" ${active.length ? '' : 'disabled'}>${icon('spark')} 随机复习 ${Math.min(5, active.length) || 5} 题</button><button class="button button-secondary" data-review-count="all" ${active.length ? '' : 'disabled'}>复习全部待掌握题</button></div></div><div class="review-count"><strong>${active.length}</strong><span>待复习</span><small>${mastered.length} 道已掌握</small></div></section>
      <div class="section-head"><div><h2>我的错题集</h2><p>共收录 ${state.mistakes.length} 道，错题记录会随备份一起导出。</p></div><div class="filter-group" aria-label="错题筛选">${[['active', `待复习 ${active.length}`], ['mastered', `已掌握 ${mastered.length}`], ['all', `全部 ${state.mistakes.length}`]].map(([id, label]) => `<button class="filter-button ${mistakeFilter === id ? 'active' : ''}" data-mistake-filter="${id}">${label}</button>`).join('')}</div></div>
      ${visible.length ? `<section class="mistake-list">${visible.map(item => `<article class="mistake-card"><div class="mistake-card-top"><div><span class="level-badge">${item.level}</span> <span class="mistake-source">${sourceNames[item.source]}</span></div><span class="mistake-status ${item.status}">${item.status === 'mastered' ? '已掌握' : `连续答对 ${item.correctStreak}/2`}</span></div><h3>${escapeHTML(item.question.prompt)}</h3>${item.question.context ? `<p class="mistake-context">${escapeHTML(item.question.context)}</p>` : ''}<p class="mistake-answer">正确答案：<strong>${escapeHTML(item.question.options[item.question.answer])}</strong></p><div class="mistake-footer"><span>答错 ${item.wrongCount} 次${item.lastWrongAt ? ` · 最近 ${escapeHTML(item.lastWrongAt.slice(0, 10))}` : ''}</span><div><button class="text-button" data-mistake-toggle="${item.id}">${item.status === 'mastered' ? '重新复习' : '标为已掌握'}</button><button class="text-button danger-text" data-mistake-remove="${item.id}">移出</button></div></div></article>`).join('')}</section>` : `<div class="empty-state"><h3>${state.mistakes.length ? '这个分类暂时没有题目' : '错题集还是空的'}</h3><p>${state.mistakes.length ? '切换上方分类查看其他题目。' : '完成日常练习或阶段评估后，答错的题会自动出现在这里。'}</p>${state.mistakes.length ? '' : '<button class="button" data-view="today">去完成今日练习</button>'}</div>`}`;
  }

  function renderProgress() {
    const today = localDate();
    const days = Array.from({ length: 7 }, (_, index) => dateOffset(today, index - 6));
    const history = [...state.assessments].slice(0, 8);
    const records = Object.entries(state.records).filter(([, record]) => record.checkinAt).sort(([a], [b]) => b.localeCompare(a));
    return `${pageHead('YOUR JOURNEY', '每一步，都看得见', '记录的是真实完成，不用完美，也不必和别人比较。')}
      <div class="progress-layout"><section class="chart-card"><h2>近 7 天任务完成度</h2><p>柱高表示当日已完成任务的比例</p><div class="bar-chart">${days.map(day => { const record = state.records[day]; const percent = record ? Math.round(completedCount(record) / Object.keys(TASK_META).length * 100) : 0; const date = new Date(`${day}T12:00:00`); return `<div class="bar-column ${day === today ? 'today' : ''}"><span class="bar-value">${percent ? `${percent}%` : '—'}</span><div class="bar-track"><div class="bar-fill" style="height:${Math.max(2, percent)}%"></div></div><span class="bar-label">${day === today ? '今天' : `${date.getMonth() + 1}/${date.getDate()}`}</span></div>`; }).join('')}</div></section><section class="panel"><h2>学习概览</h2><p>从开始使用至今</p><div class="history-list"><div class="history-item"><div><strong>累计打卡</strong><small>完成全部每日任务</small></div><span class="score-pill">${records.length} 天</span></div><div class="history-item"><div><strong>连续打卡</strong><small>今天或昨天起连续计算</small></div><span class="score-pill">${getStreak()} 天</span></div><div class="history-item"><div><strong>评估次数</strong><small>每 7 天建议一次</small></div><span class="score-pill">${state.assessments.length} 次</span></div><div class="history-item"><div><strong>当前基准</strong><small>${state.profile.mode === 'auto' ? '自动进化模式' : '手动等级模式'}</small></div><span class="score-pill">${state.profile.baseLevel}</span></div></div></section></div>
      <div class="section-head"><div><h2>评估历史</h2><p>观察趋势，不必纠结单次分数。</p></div></div>
      ${history.length ? `<section class="panel"><div class="history-list">${history.map(item => `<div class="history-item"><div><strong>${item.date} · ${item.level} 评估</strong><small>建议 ${item.recommendedLevel}${item.applied ? ' · 已应用' : ' · 未自动应用'}</small></div><span class="score-pill">${item.score} 分</span></div>`).join('')}</div></section>` : `<div class="empty-state"><h3>还没有评估记录</h3><p>完成首次评估后，这里会留下你的成长轨迹。</p><button class="button" data-view="assessment">去了解评估</button></div>`}`;
  }

  function renderSettings() {
    return `${pageHead('PREFERENCES', '让计划适合你', '等级始终可以手动修改；自动进化只会根据评估调整基准。')}
      <div class="settings-grid"><section class="panel"><h2>学习偏好</h2><p>所有修改只保存在当前用户「${escapeHTML(activeUser.name)}」的档案中。</p><div class="setting-row"><div><h3>当前用户</h3><p>切换后加载另一份独立学习记录。</p></div><div class="setting-control"><button class="button button-secondary" data-action="switch-user">${icon('refresh')} 切换用户</button></div></div><div class="setting-row"><div><h3>基准等级</h3><p>A2 适合当前“认得不少，词形与发音不稳”的状态。</p></div><div class="setting-control"><select class="select" id="base-level" aria-label="基准等级">${LEVEL_ORDER.map(level => `<option value="${level}" ${state.profile.baseLevel === level ? 'selected' : ''}>${level} · ${levelInfo(level).label || levelInfo(level).name || ''}</option>`).join('')}</select></div></div><div class="setting-row"><div><h3>等级调整方式</h3><p>日常任务微调始终开启；这里控制评估后是否自动修改基准。</p></div><div class="setting-control"><div class="segmented"><button data-mode="auto" class="${state.profile.mode === 'auto' ? 'active' : ''}">自动进化</button><button data-mode="manual" class="${state.profile.mode === 'manual' ? 'active' : ''}">手动调整</button></div></div></div></section>
      <section class="panel"><h2>备份与迁移</h2><p>记录只存于本机浏览器。换浏览器或清理数据前，请先导出备份。</p><div class="data-actions"><button class="button button-secondary" data-action="export">${icon('download')} 导出当前用户数据</button><button class="button button-secondary" data-action="import">${icon('upload')} 导入到当前用户</button></div></section>
      <section class="panel danger-zone"><h2>重新开始</h2><p>只清除当前用户「${escapeHTML(activeUser.name)}」的打卡、评估、日记和词汇状态，其他用户与学习资料不受影响。</p><button class="button button-danger" data-action="reset">${icon('trash')} 清除当前用户记录</button></section></div>`;
  }

  function renderSources() {
    return `${pageHead('OPEN & CLEAR', '内容从哪里来', '来源透明，原创与参考分开说明，不把练习包装成官方考试。')}
      <section class="source-list">${DATA.SOURCES.map(source => `<article class="source-card"><div class="source-icon">${icon('book')}</div><div><h3>${escapeHTML(source.name)}</h3><p>${escapeHTML(source.usage)}</p></div><a href="${escapeHTML(source.url)}" target="_blank" rel="noopener noreferrer">访问来源 ${icon('external')}</a></article>`).join('')}</section>
      <div class="license-note"><strong>使用说明</strong><br>站内阅读文章、练习与评估题均为原创编写；CEFR 仅用于内容分级参考，本网站的 A1/A2/B1 不是官方语言证书。单词发音由浏览器 Speech Synthesis 实时合成，适合辅助跟读，但不能替代词典中的真人录音。详细来源与版权边界见项目中的 SOURCES.md。</div>`;
  }

  function render() {
    if (!activeUser || !state) { openUserGate(); return; }
    if (!DATA) { document.getElementById('main-content').innerHTML = '<div class="empty-state"><h3>学习数据加载失败</h3><p>请确认 data.js 与 index.html 位于同一文件夹。</p></div>'; return; }
    renderUserChrome();
    document.querySelectorAll('[data-icon]').forEach(element => { element.innerHTML = icon(element.dataset.icon); });
    const views = { today: renderToday, vocabulary: renderVocabulary, assessment: renderAssessment, mistakes: renderMistakes, progress: renderProgress, settings: renderSettings, sources: renderSources };
    currentView = views[currentView] ? currentView : 'today';
    document.getElementById('main-content').innerHTML = views[currentView]();
    document.querySelectorAll('.nav-item[data-view]').forEach(button => button.classList.toggle('active', button.dataset.view === currentView));
    const info = levelInfo(state.profile.baseLevel);
    document.getElementById('sidebar-level').innerHTML = `<small>当前基准等级</small><div class="level-card-row"><strong>${state.profile.baseLevel}</strong><span>${state.profile.mode === 'auto' ? '自动进化' : '手动调整'}</span></div><small>${escapeHTML(info.description || info.label || '稳步积累，每天前进')}</small>`;
    document.querySelector('.sidebar').classList.remove('open');
    document.getElementById('mobile-menu').setAttribute('aria-expanded', 'false');
  }

  function navigate(view) {
    currentView = view;
    if (location.hash !== `#${view}`) history.pushState(null, '', `#${view}`);
    render();
    document.getElementById('main-content').focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function toast(message, iconName = 'checkCircle') {
    const region = document.getElementById('toast-region');
    const element = document.createElement('div');
    element.className = 'toast';
    element.innerHTML = `${icon(iconName)}<span>${escapeHTML(message)}</span>`;
    region.appendChild(element);
    setTimeout(() => element.remove(), 3500);
  }

  function speak(text) {
    if (!('speechSynthesis' in window)) { toast('当前浏览器不支持语音合成，请查词典真人发音', 'alert'); return; }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = .82;
    const voices = window.speechSynthesis.getVoices();
    const voice = voices.find(item => item.lang === 'en-US') || voices.find(item => item.lang.startsWith('en'));
    if (voice) utterance.voice = voice;
    window.speechSynthesis.speak(utterance);
  }

  function showTaskModal() {
    if (document.getElementById('task-modal').hidden) lastFocusedElement = document.activeElement;
    document.getElementById('task-modal').hidden = false;
    document.querySelector('.app-shell').inert = true;
    document.body.classList.add('modal-open');
    document.querySelector('#task-modal [data-close-modal]').focus();
  }

  function openTask(type) {
    const task = generateDailyTasks().find(item => item.type === type);
    if (!task) return;
    session = { kind: 'task', task, index: 0, answers: [], locked: false, timer: null };
    showTaskModal();
    renderSession();
  }

  function startAssessment() {
    const level = state.profile.baseLevel;
    let pool = DATA.ASSESSMENTS.filter(item => item.level === level);
    if (pool.length < 10) pool = [...pool, ...DATA.ASSESSMENTS.filter(item => item.level !== level)];
    const questions = shuffled(pool, `${localDate()}-${Date.now()}`).slice(0, 10);
    session = { kind: 'assessment', task: { title: `${level} 阶段评估`, questions }, index: 0, answers: [], locked: false, timer: null };
    showTaskModal();
    renderSession();
  }

  function startReview(count = 5) {
    const active = state.mistakes.filter(item => item.status === 'active');
    if (!active.length) { toast('没有待复习的错题，去完成一些练习吧'); return; }
    const limit = count === 'all' ? active.length : clamp(Number(count) || 5, 1, active.length);
    const selected = shuffled(active, `${Date.now()}-${Math.random()}`).slice(0, limit);
    const questions = selected.map(item => ({
      prompt: item.question.prompt, context: item.question.context, options: [...item.question.options], answer: item.question.answer,
      explanation: item.question.explanation, reading: item.question.reading, mistakeId: item.id
    }));
    session = { kind: 'review', task: { title: '错题随机复习', level: '混合等级', questions }, index: 0, answers: [], locked: false, timer: null };
    showTaskModal();
    renderSession();
  }

  function closeModal() {
    if (session && session.timer) clearTimeout(session.timer);
    const wasOpen = !document.getElementById('task-modal').hidden;
    document.getElementById('task-modal').hidden = true;
    document.querySelector('.app-shell').inert = false;
    document.body.classList.remove('modal-open');
    session = null;
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    if (wasOpen && lastFocusedElement && document.contains(lastFocusedElement)) lastFocusedElement.focus();
    lastFocusedElement = null;
  }

  function renderSession() {
    if (!session) return;
    const { task, kind } = session;
    document.getElementById('modal-eyebrow').textContent = kind === 'assessment' ? 'LEVEL CHECK · 阶段评估' : kind === 'review' ? 'SMART REVIEW · 随机错题复习' : `${task.level} · 今日任务`;
    document.getElementById('modal-title').textContent = task.title;
    const total = task.type === 'pronunciation' ? task.words.length : task.type === 'journal' ? 1 : task.questions.length;
    const progress = Math.min(100, session.index / total * 100);
    document.getElementById('modal-progress').innerHTML = `<div style="width:${progress}%"></div>`;
    if (task.type === 'pronunciation' && kind === 'task') return renderPronunciation();
    if (task.type === 'journal' && kind === 'task') return renderJournal();
    renderQuestion();
  }

  function renderQuestion() {
    const { task, index, kind } = session;
    const question = task.questions[index];
    const previous = session.answers[index];
    session.locked = Boolean(previous);
    const reading = question.reading || task.reading;
    document.getElementById('modal-body').innerHTML = `
      ${reading ? `<div class="reading-passage"><span class="eyebrow">${escapeHTML(reading.category || 'SHORT READING')}</span><h3>${escapeHTML(reading.title)}</h3><p>${escapeHTML(reading.text)}</p></div><details class="reading-translation"><summary>需要时查看中文参考</summary><p>${escapeHTML(reading.translation)}</p></details>` : ''}
      <div class="question-count">${index + 1} / ${task.questions.length} · ${kind === 'assessment' ? '独立作答，完成后查看得分' : kind === 'review' ? '答对两次即可掌握，选择后查看解析' : '选择后立即查看解析'}</div>
      <h3 class="question-text">${escapeHTML(question.prompt || question.question)}</h3>
      ${question.context ? `<div class="question-context">${escapeHTML(question.context)}</div>` : ''}
      <div class="options-list">${question.options.map((option, optionIndex) => {
        let className = '';
        if (previous) { if (optionIndex === question.answer) className = 'correct'; else if (optionIndex === previous.selected) className = 'wrong'; }
        return `<button class="option-button ${className}" data-answer="${optionIndex}" ${previous ? 'disabled' : ''}><span class="option-letter">${String.fromCharCode(65 + optionIndex)}</span><span>${escapeHTML(option)}</span></button>`;
      }).join('')}</div>
      <div id="answer-explanation">${previous ? `<div class="explanation"><strong>${previous.selected === question.answer ? '回答正确' : '正确答案已标出'}</strong><br>${escapeHTML(question.explanation || '')}</div>` : ''}</div>
      <div class="modal-actions">${previous ? `<button class="button" data-action="session-next">${index + 1 === task.questions.length ? '查看结果' : '下一题'} ${icon('arrow')}</button>` : ''}</div>`;
  }

  function answerQuestion(selected) {
    if (!session || session.locked) return;
    const question = session.task.questions[session.index];
    if (!question || selected < 0 || selected >= question.options.length) return;
    session.answers[session.index] = { selected, correct: selected === question.answer };
    if (session.kind === 'task' && selected !== question.answer) captureWrongAnswer(question, session.task, session.task.type);
    if (session.kind === 'review') updateMistakeReview(question, selected === question.answer);
    if (session.kind === 'assessment') {
      session.locked = true;
      const activeSession = session;
      session.timer = setTimeout(() => {
        if (session !== activeSession || !session || session.kind !== 'assessment') return;
        session.timer = null;
        if (session.index + 1 >= session.task.questions.length) finishAssessment();
        else { session.index++; session.locked = false; renderSession(); }
      }, 220);
    } else renderQuestion();
  }

  function nextQuestion() {
    if (!session) return;
    if (session.index + 1 >= session.task.questions.length) {
      if (session.kind === 'review') finishReview();
      else finishTask();
    } else { session.index++; session.locked = false; renderSession(); }
  }

  function renderPronunciation() {
    const word = session.task.words[session.index];
    if (!word) return finishTask();
    document.getElementById('modal-body').innerHTML = `<div class="question-count">${session.index + 1} / ${session.task.words.length} · 先听，再大声跟读 3 遍</div><div class="pronunciation-card"><span class="eyebrow">LISTEN & REPEAT</span><h3 class="pronunciation-word">${escapeHTML(word.word)}</h3><div class="pronunciation-ipa">${escapeHTML(word.ipa || '')} · ${escapeHTML(word.pos)}</div><div class="stress-tip">重音提示：${escapeHTML(word.stress || '注意听示范中的重读音节')}</div><button class="button button-secondary" data-speak="${escapeHTML(word.word)}">${icon('volume')} 播放示范</button><div class="self-rating"><button class="button button-secondary" data-pronunciation="50">还需练习</button><button class="button" data-pronunciation="100">基本读准</button></div></div><div class="explanation">自评只用于记录练习感受，不代表机器评分。建议录音回听，并用词典真人发音核对。</div>`;
  }

  function ratePronunciation(score) {
    if (!session || session.task.type !== 'pronunciation') return;
    session.answers.push({ correct: score === 100, score });
    if (session.index + 1 >= session.task.words.length) finishTask();
    else { session.index++; renderSession(); }
  }

  function englishWordCount(text) {
    const matches = String(text || '').match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g);
    return matches ? matches.length : 0;
  }

  function journalProgressText(text) {
    const count = englishWordCount(text);
    const remaining = Math.max(0, 20 - count);
    return remaining ? `已写 ${count} / 20 英文词，还差 ${remaining} 词（中文和数字不计入）` : `已写 ${count} 个英文词，可以完成日记了`;
  }

  function updateJournalProgress(text) {
    const countElement = document.getElementById('journal-count');
    const finishButton = document.getElementById('finish-journal');
    if (countElement) {
      countElement.textContent = journalProgressText(text);
      countElement.classList.toggle('ready', englishWordCount(text) >= 20);
    }
    if (finishButton) finishButton.setAttribute('aria-disabled', String(englishWordCount(text) < 20));
  }

  function renderJournal() {
    const saved = state.journals[localDate()] || '';
    document.getElementById('modal-body').innerHTML = `<div class="journal-prompt">写 3–5 句关于今天的事：做了什么、感觉如何、明天准备做什么。先用会的词表达，不必追求复杂。</div><div style="height:14px"></div><label for="journal-text" class="eyebrow">MY JOURNAL</label><textarea class="textarea" id="journal-text" aria-describedby="journal-count" placeholder="Today I ...&#10;I felt ... because ...&#10;Tomorrow I will ...">${escapeHTML(saved)}</textarea><div class="word-count" id="journal-count" role="status">${journalProgressText(saved)}</div><div class="explanation">至少需要 20 个英文词；网站只检查完成度，不自动评判语法。如果还未达到要求，点击完成按钮会告诉你还差多少。</div><div class="modal-actions"><button class="button button-secondary" data-action="save-journal">保存草稿</button><button class="button" id="finish-journal" data-action="finish-journal" aria-describedby="journal-count" aria-disabled="${englishWordCount(saved) < 20}">完成今日日记 ${icon('check')}</button></div>`;
  }

  function saveJournal() {
    const text = document.getElementById('journal-text');
    if (!text) return '';
    state.journals[localDate()] = text.value.trim();
    saveState();
    return text.value.trim();
  }

  function finishTask() {
    if (!session || session.kind !== 'task') return;
    const task = session.task;
    let score = 100;
    if (task.type === 'journal') {
      const text = saveJournal();
      if (englishWordCount(text) < 20) {
        updateJournalProgress(text);
        toast(`还差 ${20 - englishWordCount(text)} 个英文词，达到 20 词后即可完成`, 'alert');
        return;
      }
    } else {
      const total = task.type === 'pronunciation' ? task.words.length : task.questions.length;
      const earned = session.answers.reduce((sum, answer) => sum + (answer.score !== undefined ? answer.score : answer.correct ? 100 : 0), 0);
      score = Math.round(earned / total);
    }
    const today = localDate();
    if (!state.records[today]) state.records[today] = { tasks: {}, checkinAt: null };
    state.records[today].tasks[task.type] = { score, completedAt: new Date().toISOString() };
    task.words && task.words.forEach(word => {
      if (!state.wordStatus[word.id]) state.wordStatus[word.id] = 'learning';
    });
    const allDone = completedCount(state.records[today]) === Object.keys(TASK_META).length;
    if (allDone && !state.records[today].checkinAt) state.records[today].checkinAt = new Date().toISOString();
    saveState();
    document.getElementById('modal-progress').innerHTML = '<div style="width:100%"></div>';
    document.getElementById('modal-body').innerHTML = `<div class="result-screen"><div class="result-ring"><strong>${score}</strong></div><h3>${allDone ? '今日打卡完成！' : '这一项完成了'}</h3><p>${allDone ? `五项任务全部完成，连续学习 ${getStreak()} 天。` : score >= 80 ? '掌握得不错，保持这个节奏。' : '错处正是今天最值得带走的东西。'}${task.type === 'pronunciation' ? ' 此分数来自你的自我评价。' : ''}</p><div class="modal-actions" style="justify-content:center"><button class="button button-secondary" data-close-modal>返回今日计划</button>${!allDone ? '<button class="button" data-action="result-next">下一项任务</button>' : ''}</div></div>`;
  }

  function finishAssessment() {
    if (!session || session.kind !== 'assessment') return;
    if (session.answers.length !== session.task.questions.length || session.answers.some(answer => !answer)) return;
    const score = Math.round(session.answers.filter(answer => answer.correct).length / session.task.questions.length * 100);
    const level = state.profile.baseLevel;
    const recommendedLevel = score >= 80 ? levelAt(levelIndex(level) + 1) : score < 60 ? levelAt(levelIndex(level) - 1) : level;
    const applied = state.profile.mode === 'auto' && recommendedLevel !== level;
    const record = { id: Date.now(), date: localDate(), level, score, recommendedLevel, applied };
    state.assessments.unshift(record);
    session.task.questions.forEach((question, index) => {
      if (!session.answers[index].correct) captureWrongAnswer(question, session.task, 'assessment');
    });
    state.profile.lastAssessmentDate = localDate();
    if (state.profile.mode === 'auto') state.profile.baseLevel = recommendedLevel;
    saveState();
    document.getElementById('modal-progress').innerHTML = '<div style="width:100%"></div>';
    document.getElementById('modal-body').innerHTML = `<div class="result-screen"><div class="result-ring"><strong>${score}</strong></div><h3>建议${recommendedLevel === level ? '继续保持' : `调整到 ${recommendedLevel}`}</h3><p>${score >= 80 ? '当前内容掌握扎实，可以尝试更有挑战的材料。' : score >= 60 ? '基础正在形成，继续通过每日任务巩固。' : '先补牢基础会更轻松，降低难度不是退步。'}<br>${state.profile.mode === 'auto' ? `基准等级已设为 ${state.profile.baseLevel}。` : `手动模式下未修改等级，建议等级为 ${recommendedLevel}。`}</p><div class="modal-actions" style="justify-content:center"><button class="button" data-action="assessment-done">查看评估页</button></div></div>`;
  }

  function finishReview() {
    if (!session || session.kind !== 'review') return;
    if (session.answers.length !== session.task.questions.length || session.answers.some(answer => !answer)) return;
    const correct = session.answers.filter(answer => answer.correct).length;
    const score = Math.round(correct / session.answers.length * 100);
    const active = state.mistakes.filter(item => item.status === 'active').length;
    document.getElementById('modal-progress').innerHTML = '<div style="width:100%"></div>';
    document.getElementById('modal-body').innerHTML = `<div class="result-screen"><div class="result-ring"><strong>${score}</strong></div><h3>本轮复习完成</h3><p>答对 ${correct} / ${session.answers.length} 题。连续答对两次的题会转为已掌握，答错则重新累计。<br>当前还有 ${active} 道待复习错题。</p><div class="modal-actions" style="justify-content:center"><button class="button button-secondary" data-action="review-done">查看错题集</button>${active ? '<button class="button" data-action="review-again">再随机复习一轮</button>' : ''}</div></div>`;
  }

  function showConfirm(title, message, callback, okText = '确认') {
    document.getElementById('confirm-title').textContent = title;
    document.getElementById('confirm-message').textContent = message;
    document.getElementById('confirm-ok').textContent = okText;
    confirmCallback = callback;
    document.getElementById('confirm-modal').hidden = false;
    document.body.classList.add('modal-open');
    document.getElementById('confirm-cancel').focus();
  }

  function closeConfirm() {
    document.getElementById('confirm-modal').hidden = true;
    if (document.getElementById('task-modal').hidden) document.body.classList.remove('modal-open');
    confirmCallback = null;
  }

  function parseDelimited(text) {
    const delimiter = text.split(/\r?\n/, 1)[0].includes('\t') ? '\t' : ',';
    const rows = [];
    let row = [], field = '', quoted = false;
    for (let index = 0; index < text.length; index += 1) {
      const char = text[index];
      if (char === '"') {
        if (quoted && text[index + 1] === '"') { field += '"'; index += 1; }
        else quoted = !quoted;
      } else if (char === delimiter && !quoted) { row.push(field); field = ''; }
      else if ((char === '\n' || char === '\r') && !quoted) {
        if (char === '\r' && text[index + 1] === '\n') index += 1;
        row.push(field); field = '';
        if (row.some(cell => cell.trim())) rows.push(row);
        row = [];
        if (rows.length >= 6001) break;
      } else field += char;
    }
    if (field || row.length) { row.push(field); if (row.some(cell => cell.trim())) rows.push(row); }
    return rows;
  }

  function normalizeImportedWords(items) {
    const words = [], seen = new Set();
    items.slice(0, 6000).forEach((raw, index) => {
      const word = normalizeWordRecord(raw, 'import', index);
      if (!word) return;
      const key = word.word.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key); words.push(word);
    });
    return words;
  }

  function parseVocabularyFile(text, filename) {
    if (filename.toLowerCase().endsWith('.json') || /^[\s]*[[{]/.test(text)) {
      let parsed;
      try { parsed = JSON.parse(text); } catch (error) { throw new Error('JSON 格式不正确，请检查逗号、引号和括号。'); }
      const items = Array.isArray(parsed) ? parsed : parsed && Array.isArray(parsed.words) ? parsed.words : null;
      if (!items) throw new Error('JSON 顶层需要是数组，或包含 words 数组。');
      return normalizeImportedWords(items);
    }
    const rows = parseDelimited(text.replace(/^\uFEFF/, ''));
    if (!rows.length) throw new Error('文件中没有可读取的内容。');
    const aliases = {
      word: ['word', '单词', '英文', '英语', 'term'],
      translation: ['translation', 'meaning', 'definition', '中文', '释义', '意思'],
      phonetic: ['phonetic', 'ipa', '音标'], pos: ['pos', '词性'], exchange: ['exchange', '词形变化', '词形']
    };
    const first = rows[0].map(cell => cell.trim().toLowerCase());
    const hasHeader = first.some(cell => aliases.word.includes(cell));
    const findColumn = names => first.findIndex(cell => names.includes(cell));
    const columns = hasHeader ? Object.fromEntries(Object.entries(aliases).map(([key, names]) => [key, findColumn(names)])) : { word: 0, translation: 1, phonetic: 2, pos: 3, exchange: 4 };
    if (columns.word < 0 || columns.translation < 0) throw new Error('找不到单词或释义列，请使用 word、translation 作为表头。');
    const items = rows.slice(hasHeader ? 1 : 0).map(row => Object.fromEntries(Object.entries(columns).filter(([, index]) => index >= 0).map(([key, index]) => [key, row[index] || ''])));
    return normalizeImportedWords(items);
  }

  function installDataset(dataset) {
    const words = normalizeImportedWords(dataset.words).map((word, index) => ({ ...word, id: `${dataset.id}-${index}` }));
    if (words.length < 4) throw new Error('有效词条不足 4 个，请检查单词与释义列。');
    const previous = { datasets: state.datasets, activeDataset: state.activeDataset };
    const existing = state.datasets.findIndex(item => item.id === dataset.id);
    state.datasets = [...state.datasets];
    if (existing >= 0) state.datasets[existing] = { ...dataset, words };
    else state.datasets.push({ ...dataset, words });
    state.activeDataset = dataset.id;
    vocabFilter.limit = 100;
    if (!saveState()) { state.datasets = previous.datasets; state.activeDataset = previous.activeDataset; return false; }
    closeConfirm(); navigate('vocabulary');
    toast(`已载入 ${words.length} 个词条，明日词汇练习将使用新词库`);
    return true;
  }

  async function loadCet4() {
    const existing = state.datasets.find(item => item.id === 'cet4');
    if (existing) { state.activeDataset = 'cet4'; saveState(); render(); toast('已切换到 CET4 词库'); return; }
    const button = document.querySelector('[data-action="load-cet4"]');
    const status = document.getElementById('dataset-load-status');
    if (button) button.disabled = true;
    if (status) status.textContent = '正在载入 CET4 词库，请稍候…';
    try {
      const response = await fetch('datasets/cet4.json', { cache: 'force-cache' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      if (!data || !Array.isArray(data.words)) throw new Error('数据格式错误');
      const loaded = installDataset({ id: 'cet4', name: data.name || '大学英语四级（CET4）', level: 'B1', source: 'ECDICT · MIT', words: data.words });
      if (loaded === false && status) status.textContent = '本地存储空间不足，CET4 词库未能保存。';
    } catch (error) {
      if (status) status.textContent = 'CET4 词库载入失败，请检查网络后重试。';
      toast('CET4 词库载入失败，请稍后重试', 'alert');
    } finally { if (button) button.disabled = false; }
  }

  async function handleVocabularyImport(file) {
    if (!file) return;
    if (file.size > 12 * 1024 * 1024) { toast('文件超过 12MB，请拆分后再导入', 'alert'); return; }
    try {
      const words = parseVocabularyFile(await file.text(), file.name);
      const id = `custom-${Date.now()}`;
      showConfirm('导入这份词库？', `已识别 ${words.length} 个有效词条。导入后会切换到此词库，只影响当前用户；内置词库与其他用户不受影响。`, () => installDataset({ id, name: file.name.replace(/\.[^.]+$/, '').slice(0, 60), level: 'B1', source: '用户本地导入', words }), `导入 ${words.length} 词`);
    } catch (error) { toast(error.message || '词库解析失败', 'alert'); }
  }

  function exportData() {
    const payload = JSON.stringify({ ...state, exportedAt: new Date().toISOString(), app: 'StepUp English' }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `stepup-english-${activeUser.name.replace(/[^\p{L}\p{N}_-]/gu, '_')}-${localDate()}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast(`已导出 ${activeUser.name} 的学习数据`);
  }

  function handleImport(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        if (!parsed || parsed.version !== 1 || !parsed.profile || typeof parsed.profile !== 'object' || !parsed.records || typeof parsed.records !== 'object' || Array.isArray(parsed.records)) throw new Error('invalid');
        if (Object.values(parsed.records).some(record => !record || typeof record !== 'object' || Array.isArray(record) || !record.tasks || typeof record.tasks !== 'object' || Array.isArray(record.tasks))) throw new Error('invalid');
        if (parsed.assessments !== undefined && !Array.isArray(parsed.assessments)) throw new Error('invalid');
        showConfirm('导入这份备份？', `当前用户「${activeUser.name}」的学习记录会被备份内容替换，其他用户不受影响。建议先导出当前数据。`, () => {
          const previous = state;
          state = normalizeState(parsed);
          if (!saveState()) { state = previous; return; }
          closeConfirm();
          render();
          toast('备份已恢复');
        }, '导入并替换');
      } catch (error) { toast('无法读取：请选择本网站导出的 JSON 备份', 'alert'); }
    };
    reader.readAsText(file);
  }

  function handleClick(event) {
    const savedUser = event.target.closest('[data-user-id]');
    if (savedUser) {
      const user = userIndex.users.find(item => item.id === savedUser.dataset.userId);
      if (user) enterUser(user.name);
      return;
    }
    const userAction = event.target.closest('[data-action]');
    if (userAction && userAction.dataset.action === 'switch-user') { openUserGate(); return; }
    if (userAction && userAction.dataset.action === 'cancel-switch') { closeUserGate(); return; }
    if (!activeUser || !state) return;
    const deleteDataset = event.target.closest('[data-delete-dataset]');
    if (deleteDataset) {
      const dataset = state.datasets.find(item => item.id === deleteDataset.dataset.deleteDataset);
      if (dataset) showConfirm('删除这套词库？', `将从当前用户删除「${dataset.name}」及其掌握状态，其他用户不受影响。此操作无法撤销。`, () => {
        state.datasets = state.datasets.filter(item => item.id !== dataset.id);
        if (state.activeDataset === dataset.id) state.activeDataset = 'core';
        Object.keys(state.wordStatus).filter(key => key.startsWith(`${dataset.id}-`)).forEach(key => delete state.wordStatus[key]);
        saveState(); closeConfirm(); render(); toast('词库已删除');
      }, '删除词库');
      return;
    }
    const viewButton = event.target.closest('[data-view]');
    if (viewButton) { closeModal(); navigate(viewButton.dataset.view); return; }
    const taskButton = event.target.closest('[data-task]');
    if (taskButton) { openTask(taskButton.dataset.task); return; }
    const answer = event.target.closest('[data-answer]');
    if (answer) { answerQuestion(Number(answer.dataset.answer)); return; }
    const speaker = event.target.closest('[data-speak]');
    if (speaker) { speak(speaker.dataset.speak); return; }
    const pronunciation = event.target.closest('[data-pronunciation]');
    if (pronunciation) { ratePronunciation(Number(pronunciation.dataset.pronunciation)); return; }
    const vocabLevel = event.target.closest('[data-vocab-level]');
    if (vocabLevel) { vocabFilter.level = vocabLevel.dataset.vocabLevel; vocabFilter.limit = 100; render(); return; }
    const reviewCount = event.target.closest('[data-review-count]');
    if (reviewCount) { startReview(reviewCount.dataset.reviewCount); return; }
    const filter = event.target.closest('[data-mistake-filter]');
    if (filter) { mistakeFilter = filter.dataset.mistakeFilter; render(); return; }
    const toggle = event.target.closest('[data-mistake-toggle]');
    if (toggle) {
      const item = state.mistakes.find(mistake => mistake.id === toggle.dataset.mistakeToggle);
      if (item) {
        item.status = item.status === 'mastered' ? 'active' : 'mastered';
        item.correctStreak = item.status === 'mastered' ? 2 : 0;
        saveState(); render(); toast(item.status === 'mastered' ? '已标为掌握，不再默认抽取' : '已重新加入随机复习');
      }
      return;
    }
    const remove = event.target.closest('[data-mistake-remove]');
    if (remove) {
      const item = state.mistakes.find(mistake => mistake.id === remove.dataset.mistakeRemove);
      if (item) showConfirm('移出这道错题？', '只会删除这条错题记录，不影响原练习或评估成绩。', () => {
        state.mistakes = state.mistakes.filter(mistake => mistake.id !== item.id);
        saveState(); closeConfirm(); render(); toast('已移出错题集');
      }, '移出');
      return;
    }
    const mode = event.target.closest('[data-mode]');
    if (mode) { state.profile.mode = mode.dataset.mode; saveState(); render(); toast(mode.dataset.mode === 'auto' ? '已开启评估后自动调整' : '已切换为手动调整'); return; }
    if (event.target.closest('[data-close-modal]')) { closeModal(); return; }
    const actionElement = event.target.closest('[data-action]');
    if (!actionElement) return;
    const action = actionElement.dataset.action;
    if (action === 'start-next') { const next = generateDailyTasks().find(task => !validCompletion(getTodayRecord().tasks[task.type])); if (next) openTask(next.type); }
    if (action === 'view-progress') navigate('progress');
    if (action === 'start-assessment') startAssessment();
    if (action === 'session-next') nextQuestion();
    if (action === 'result-next') { closeModal(); const next = generateDailyTasks().find(task => !validCompletion(getTodayRecord().tasks[task.type])); if (next) openTask(next.type); }
    if (action === 'assessment-done') { closeModal(); navigate('assessment'); }
    if (action === 'review-done') { closeModal(); render(); }
    if (action === 'review-again') { closeModal(); startReview(5); }
    if (action === 'save-journal') { saveJournal(); toast('日记草稿已保存'); }
    if (action === 'finish-journal') finishTask();
    if (action === 'load-cet4') loadCet4();
    if (action === 'import-vocabulary') document.getElementById('vocabulary-import-file').click();
    if (action === 'more-vocabulary') { vocabFilter.limit += 100; render(); }
    if (action === 'export') exportData();
    if (action === 'import') document.getElementById('import-file').click();
    if (action === 'reset') showConfirm('清除当前用户的学习记录？', `此操作无法撤销。用户「${activeUser.name}」的打卡、评估、错题、日记和词汇状态都会被清除，其他用户不受影响。建议先导出备份。`, () => { state = defaultState(); saveState(); closeConfirm(); navigate('today'); toast('当前用户已重新开始'); }, '清除当前用户');
  }

  function handleChange(event) {
    if (event.target.id === 'active-dataset') {
      state.activeDataset = event.target.value === 'core' || state.datasets.some(item => item.id === event.target.value) ? event.target.value : 'core';
      vocabFilter.limit = 100; vocabFilter.level = 'all';
      saveState(); render(); toast(`每日词汇与发音已切换到「${activeDatasetName()}」`);
    }
    if (event.target.matches('[data-word-status]')) {
      const id = event.target.dataset.wordStatus;
      const value = event.target.value;
      if (value === 'new') delete state.wordStatus[id]; else state.wordStatus[id] = value;
      saveState();
      toast('词汇状态已更新');
    }
    if (event.target.id === 'base-level') {
      state.profile.baseLevel = event.target.value;
      saveState();
      render();
      toast(`基准等级已调整为 ${event.target.value}`);
    }
  }

  function bindEvents() {
    document.addEventListener('click', handleClick);
    document.addEventListener('change', handleChange);
    document.addEventListener('input', event => {
      if (event.target.id === 'vocab-search') { vocabFilter.query = event.target.value; vocabFilter.limit = 100; render(); const input = document.getElementById('vocab-search'); input.focus(); input.setSelectionRange(input.value.length, input.value.length); }
      if (event.target.id === 'journal-text') updateJournalProgress(event.target.value);
    });
    document.getElementById('user-form').addEventListener('submit', event => {
      event.preventDefault();
      enterUser(document.getElementById('user-name').value);
    });
    document.getElementById('user-name').addEventListener('input', () => { document.getElementById('user-error').hidden = true; });
    document.getElementById('mobile-menu').addEventListener('click', event => {
      const sidebar = document.querySelector('.sidebar');
      const open = sidebar.classList.toggle('open');
      event.currentTarget.setAttribute('aria-expanded', String(open));
    });
    document.getElementById('confirm-cancel').addEventListener('click', closeConfirm);
    document.getElementById('confirm-ok').addEventListener('click', () => { if (confirmCallback) confirmCallback(); });
    document.getElementById('import-file').addEventListener('change', event => { handleImport(event.target.files[0]); event.target.value = ''; });
    document.getElementById('vocabulary-import-file').addEventListener('change', event => { handleVocabularyImport(event.target.files[0]); event.target.value = ''; });
    document.getElementById('task-modal').addEventListener('click', event => { if (event.target.id === 'task-modal') closeModal(); });
    document.getElementById('confirm-modal').addEventListener('click', event => { if (event.target.id === 'confirm-modal') closeConfirm(); });
    document.addEventListener('keydown', event => {
      if (!document.getElementById('user-modal').hidden) {
        if (event.key === 'Escape' && activeUser) { event.preventDefault(); closeUserGate(); }
      } else if (event.key === 'Escape') { if (!document.getElementById('confirm-modal').hidden) closeConfirm(); else if (!document.getElementById('task-modal').hidden) closeModal(); }
      if (event.key === 'Tab') {
        const modal = !document.getElementById('user-modal').hidden ? document.getElementById('user-modal') : !document.getElementById('confirm-modal').hidden ? document.getElementById('confirm-modal') : !document.getElementById('task-modal').hidden ? document.getElementById('task-modal') : null;
        if (!modal) return;
        const focusable = [...modal.querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])')].filter(element => element.offsetParent !== null);
        if (!focusable.length) return;
        const first = focusable[0], last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    });
    window.addEventListener('popstate', () => { closeConfirm(); closeModal(); currentView = location.hash.slice(1) || 'today'; render(); });
  }

  function init() {
    currentView = location.hash.slice(1) || 'today';
    bindEvents();
    render();
  }

  window.StepUp = {
    localDate, dateOffset, dayDiff, englishWordCount, normalizeState,
    _getState: () => state,
    _setState: value => { state = normalizeState(value); },
    _generateDailyTasks: generateDailyTasks,
    _getAdaptiveStats: getAdaptiveStats,
    _planLevel: planLevel,
    _assessmentStatus: assessmentStatus,
    _buildVocabQuestions: buildVocabQuestions
  };

  init();
})();
