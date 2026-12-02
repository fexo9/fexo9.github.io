// app.js — Mini App shell: home wafq generator + 4 connected flows.
// Standalone compute (flows.js + engine); the wafq itself is drawn here on
// canvas. "أرسل لي الوفق" sends ONLY THE PARAMETERS to the bot via
// Telegram.WebApp.sendData — { flow, method, inputs } — never the image
// (sendData cannot carry a PNG); the bot redraws the wafq from the
// parameters and sends it in the chat. Download stays as a fallback.
// NOTE: sendData only delivers when the Web App is opened from a keyboard
// button in a private chat — from an inline button it cannot deliver, and
// the bot must handle the web_app_data update. Outside Telegram the send
// button shows a short note instead.
import { runStep } from './flows.js';
import { generateHomeWafq, buildSendPayload, sendPayload, homeType, DEFAULT_HOME_TYPE } from './home.js';
import { parseIntArabic } from './engine/lib.js';

const tg = (window.Telegram && window.Telegram.WebApp) ? window.Telegram.WebApp : null;
try { if (tg) { tg.ready(); tg.expand(); } } catch (e) { /* outside Telegram */ }

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

let SPEC = null;
let currentFlow = null;
let currentStep = 0;
// Per-flow carry: named values the previous step produced.
const flowCarry = {};
// Per-flow done steps.
const flowDone = {};
// Last successful runs, for the send buttons (parameters only).
let lastHome = null; // { payload, grid, total, title }
let lastStepRun = null; // { payload }

const FLOW_ICONS = { triangle: '🔺', mukhammas: '⭐', extractions: '✨', talismans: '🧿' };

// Steps whose compute ignores inputs (fixed grids / fixed text): run directly.
const FIXED_KEYS = new Set([
  'rasid_marsud', 'mutlaq_marsud', 'fiery_wafq', 'airy_wafq', 'watery_wafq',
  'fiery_body', 'humid_hot', 'dry_cold', 'doubled_water', 'hollow_mukhammas',
  'hollow_pegs', 'two_poles', 'fiery_imprint', 'celestial_form',
  'talisman_from_wafq', 'talisman_tabaie_2', 'letter_seal', 'talisman_al_mana',
  'recitation_counts',
]);

function show(id) {
  $$('.screen').forEach((s) => s.classList.remove('active'));
  $(id).classList.add('active');
  window.scrollTo(0, 0);
  if (tg && tg.BackButton) {
    if (['#screen-home', '#screen-flows', '#screen-about'].includes(id)) tg.BackButton.hide();
    else tg.BackButton.show();
  }
}

function linkBadge(link) {
  if (link === 'book') return '<span class="link-badge link-book">🔗 من الكتاب</span>';
  if (link === 'app') return '<span class="link-badge link-app">🧭 من التطبيق (ترتيب عرض)</span>';
  return '<span class="link-badge link-entry">🚪 بداية المسار</span>';
}

// ---------------------------------------------------------------- send
// One shared send path: parameters only, via sendData when available.
// Returns true when sent; otherwise shows the note in `noteEl`.
function sendWafq(payload, noteEl) {
  const r = sendPayload(tg, payload);
  if (r.ok) {
    noteEl.textContent = 'تم الإرسال ✓ — سيصلك الوفق في المحادثة.';
  } else if (r.reason === 'no-telegram') {
    noteEl.textContent = 'افتح التطبيق من البوت ليصلك الوفق.';
  } else {
    noteEl.textContent = 'تعذّر الإرسال من هنا — افتح التطبيق من زر لوحة المفاتيح في المحادثة الخاصة، أو استخدم «حمّل».';
  }
  noteEl.classList.remove('hidden');
  return r.ok;
}

let selectedHomeType = DEFAULT_HOME_TYPE;
// Which side of a multi-grid (madkhal) result is showing: 'life' | 'prison'.
let homeGridKind = 'life';

// Render a multi-grid result (madkhal): one canvas per grid with its
// pole/key/step/fraction underneath. The life/prison toggle swaps the
// whole set; life is shown first, immediately.
function renderHomeGrids(r) {
  const wrap = $('#home-grids');
  wrap.innerHTML = '';
  const list = homeGridKind === 'life' ? r.grids : r.prisonGrids;
  for (const g of list) {
    const div = document.createElement('div');
    div.className = 'wafq-wrap';
    const title = document.createElement('div');
    title.className = 'wafq-title';
    title.textContent = g.title;
    div.appendChild(title);
    const canvas = document.createElement('canvas');
    drawWafq(canvas, g.grid, g.total, g.title);
    div.appendChild(canvas);
    const meta = document.createElement('div');
    meta.className = 'grid-meta';
    meta.textContent = `القطب ${g.pole} • المفتاح ${g.key} (بيت ${g.house}) • السير ${g.step} • الكسر ${g.fraction}`
      + (g.identical ? ' — الحياة والسجن واحد (الكسر صفر)' : '');
    div.appendChild(meta);
    wrap.appendChild(div);
  }
  $$('#home-kind-toggle .chip').forEach((c) =>
    c.classList.toggle('active', c.dataset.kind === homeGridKind));
}

// ---------------------------------------------------------------- home
function renderHome() {
  $$('#home-types .chip').forEach((chip) => {
    chip.onclick = () => {
      selectedHomeType = chip.dataset.type;
      $$('#home-types .chip').forEach((c) => c.classList.toggle('active', c === chip));
      $('#home-type-hint').textContent = homeType(selectedHomeType).hint;
      // Stale result belongs to the previous type — clear it.
      $('#home-result').classList.add('hidden');
      $('#home-send-note').classList.add('hidden');
      lastHome = null;
    };
  });
  $('#home-generate').onclick = runHomeGenerate;
  $$('#home-kind-toggle .chip').forEach((chip) => {
    chip.onclick = () => {
      homeGridKind = chip.dataset.kind;
      if (lastHome && lastHome.render === 'grids') renderHomeGrids(lastHome);
    };
  });
  $('#home-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); runHomeGenerate(); }
  });
  $('#home-send').onclick = () => {
    if (lastHome) sendWafq(lastHome.payload, $('#home-send-note'));
  };
  $('#home-download').onclick = () => {
    if (lastHome) downloadCanvas($('#home-canvas'), lastHome.title.replace(/[^\w\u0600-\u06FF0-9]+/g, '_'));
  };
  renderNav('home');
}

// Celestial result: letter/value table + reduction summary (no grid).
function celestialHtml(r) {
  let h = '';
  if (r.rows && r.rows.length) {
    h += '<table class="celestial-table"><thead><tr><th>الحرف</th><th>القيمة</th></tr></thead><tbody>'
      + r.rows.map((x) => `<tr><td>${x.letter}</td><td>${x.value}</td></tr>`).join('')
      + '</tbody></table>';
  }
  h += `<div class="celestial-sum">المجموع: ${r.total} &nbsp;•&nbsp; إسقاط 360 = ${r.remainder} &nbsp;•&nbsp; الهيئة: ${r.quarter} (${r.remainder})</div>`;
  if (r.unknown && r.unknown.length) {
    h += `<div class="hint center">حروف لم تُحسب: ${r.unknown.join('')}</div>`;
  }
  return h;
}

function runHomeGenerate() {
  const raw = $('#home-input').value;
  const errEl = $('#home-error');
  const jumEl = $('#home-jummal');
  const resEl = $('#home-result');
  errEl.classList.add('hidden');
  jumEl.classList.add('hidden');
  $('#home-send-note').classList.add('hidden');
  let r;
  try {
    r = generateHomeWafq(raw, selectedHomeType);
  } catch (e) {
    resEl.classList.add('hidden');
    errEl.textContent = e.message;
    errEl.classList.remove('hidden');
    return;
  }
  lastHome = r;
  homeGridKind = 'life'; // every new result starts on the life side
  if (r.render === 'celestial') {
    jumEl.textContent = r.line;
    jumEl.classList.remove('hidden');
  } else if (r.kind === 'name') {
    jumEl.textContent = `«${r.input}» بالجمل = ${r.jummalValue}`;
    jumEl.classList.remove('hidden');
  }
  $('#home-result-title').textContent = r.title;
  const canvas = $('#home-canvas');
  const celEl = $('#home-celestial');
  const gridsEl = $('#home-grids');
  const toggleEl = $('#home-kind-toggle');
  const noteEl = $('#home-note');
  if (r.render === 'celestial') {
    canvas.classList.add('hidden');
    gridsEl.classList.add('hidden');
    toggleEl.classList.add('hidden');
    $('#home-download').classList.add('hidden'); // no canvas to download
    celEl.innerHTML = celestialHtml(r);
    celEl.classList.remove('hidden');
  } else if (r.render === 'grids') {
    canvas.classList.add('hidden');
    celEl.classList.add('hidden');
    $('#home-download').classList.add('hidden'); // four canvases, no single file
    toggleEl.classList.remove('hidden');
    gridsEl.classList.remove('hidden');
    renderHomeGrids(r);
  } else {
    celEl.classList.add('hidden');
    gridsEl.classList.add('hidden');
    toggleEl.classList.add('hidden');
    canvas.classList.remove('hidden');
    $('#home-download').classList.remove('hidden');
    drawWafq(canvas, r.grid, r.total, r.title);
  }
  if (r.note) {
    noteEl.textContent = r.note;
    noteEl.classList.remove('hidden');
  } else {
    noteEl.classList.add('hidden');
  }
  resEl.classList.remove('hidden');
  resEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// ---------------------------------------------------------------- flows
function renderFlows() {
  const wrap = $('#flow-cards');
  wrap.innerHTML = '';
  for (const f of SPEC.flows) {
    const b = document.createElement('button');
    b.className = 'flow-card';
    b.innerHTML = `<h3><span class="n">${FLOW_ICONS[f.id] || '•'}</span> ${f.title}</h3>`
      + `<p>${f.description}</p>`
      + `<div class="steps">${f.steps.length} خطوة مترابطة</div>`;
    b.onclick = () => openFlow(f.id);
    wrap.appendChild(b);
  }
}

function renderNav(active) {
  const nav = $('#bottom-nav');
  nav.innerHTML = '';
  const items = [
    { id: 'home', ico: '🏠', label: 'الرئيسية', go: () => { show('#screen-home'); renderNav('home'); } },
    { id: 'flows', ico: '🧭', label: 'المسارات', go: () => { show('#screen-flows'); renderNav('flows'); } },
    { id: 'about', ico: 'ℹ️', label: 'عن التطبيق', go: () => { show('#screen-about'); renderNav('about'); } },
  ];
  for (const it of items) {
    const b = document.createElement('button');
    b.className = 'nav-btn' + (active === it.id ? ' active' : '');
    b.innerHTML = `<span class="nav-ico">${it.ico}</span>${it.label}`;
    b.onclick = it.go;
    nav.appendChild(b);
  }
}

// ---------------------------------------------------------------- flow
function openFlow(flowId) {
  currentFlow = SPEC.flows.find((f) => f.id === flowId);
  currentStep = 0;
  $('#flow-title').textContent = currentFlow.title;
  $('#flow-desc').textContent = currentFlow.description;
  const list = $('#step-list');
  list.innerHTML = '';
  currentFlow.steps.forEach((s, i) => {
    const done = (flowDone[flowId] || {})[i];
    const b = document.createElement('button');
    b.className = 'step-row' + (done ? ' done' : '');
    b.innerHTML = `<span class="step-num">${done ? '✓' : i + 1}</span>`
      + `<span><h4>${s.title}</h4>`
      + `<div class="meta">ص ${s.pages || '—'}${s.choice ? ' · الطريقة ' + s.choice + ' من القائمة' : ''}</div>`
      + `${linkBadge(s.link)}</span>`;
    b.onclick = () => openStep(i);
    list.appendChild(b);
  });
  renderNav('flows');
  show('#screen-flow');
}

// ---------------------------------------------------------------- step
function inputValueToRunner(step, form) {
  const inputs = {};
  for (const spec of step.inputs || []) {
    if (spec.type === 'number') {
      const el = form.querySelector(`[data-input="${spec.name}"]`);
      if (!el) continue;
      const raw = el.value.trim();
      if (!raw) continue;
      if (spec.name === 'numbers') {
        // Rasd: "26، 37، 37، 44" → [26, 37, 37, 44]
        inputs.numbers = raw.split(/[،,\s]+/).map((x) => parseIntArabic(x)).filter((v) => v !== null);
      } else if (step.key === 'oath_names') {
        inputs[spec.name] = raw; // runner splits the list itself
      } else {
        const v = parseIntArabic(raw);
        if (v !== null) inputs[spec.name] = v;
      }
    } else if (spec.type === 'text') {
      const el = form.querySelector(`[data-input="${spec.name}"]`);
      if (el && el.value.trim()) inputs[spec.name] = el.value.trim();
    } else if (spec.type === 'grid') {
      const el = form.querySelector(`[data-input="${spec.name}"]`);
      if (el && el.dataset.filledGrid) inputs[spec.name] = JSON.parse(el.dataset.filledGrid);
      else if (el && el.value.trim()) inputs[spec.name] = parseGridText(el.value);
    }
  }
  // Extra UI controls.
  const vSel = form.querySelector('[data-input="__variant"]');
  if (vSel) inputs.variant = vSel.value;
  if (step.key === 'ghazali_naqlah_1') {
    const t = form.querySelector('[data-input="__turab"]');
    const a = form.querySelector('[data-input="__arsh"]');
    const n = form.querySelector('[data-input="__nar"]');
    if (t && a && n) {
      inputs.turab = parseIntArabic(t.value) ?? 21;
      inputs.arsh = parseIntArabic(a.value) ?? 18;
      inputs.nar = parseIntArabic(n.value) ?? 27;
    }
  }
  return inputs;
}

function parseGridText(text) {
  return text.trim().split('\n').map((row) =>
    row.split(/[،,\s]+/).filter(Boolean).map((x) => {
      const v = parseIntArabic(x);
      return v === null ? null : v;
    })).filter((row) => row.length);
}

function prefillFromCarry(step, form) {
  const carry = flowCarry[currentFlow.id] || {};
  for (const spec of step.inputs || []) {
    const el = form.querySelector(`[data-input="${spec.name}"]`);
    if (!el) continue;
    if (spec.type === 'grid' && carry.grid) {
      el.dataset.filledGrid = JSON.stringify(carry.grid);
      el.placeholder = '✓ مملوء من الخطوة السابقة — الشبكة جاهزة';
      el.disabled = true;
    } else if (spec.type === 'number' && carry[spec.name] !== undefined) {
      el.value = carry[spec.name];
    } else if (spec.name === 'number' && carry.number !== undefined) {
      el.value = carry.number;
    } else if (spec.name === 'ruh' && carry.ruh !== undefined) {
      el.value = carry.ruh;
    } else if (spec.name === 'name' && carry.name !== undefined) {
      el.value = carry.name;
    } else if (spec.name === 'letters' && carry.letters !== undefined) {
      el.value = carry.letters;
    }
  }
}

function fillExample(step, form) {
  const w = step.workedExample;
  if (!w) return;
  const input = w.input;
  if (input === undefined || input === null) return;
  if (typeof input === 'object' && !Array.isArray(input)) {
    for (const [k, v] of Object.entries(input)) {
      const el = form.querySelector(`[data-input="${k}"]`);
      if (el) el.value = Array.isArray(v) ? v.join('، ') : v;
    }
  } else if (Array.isArray(input)) {
    const first = form.querySelector('[data-input]');
    if (first) first.value = input.join('، ');
  } else {
    const first = form.querySelector('[data-input]');
    if (first) first.value = input;
  }
}

// All required inputs already have a value (typed, carried, or defaulted)?
function formIsComplete(step, form) {
  for (const spec of step.inputs || []) {
    const el = form.querySelector(`[data-input="${spec.name}"]`);
    if (!el) continue;
    if (spec.type === 'grid') {
      if (!el.dataset.filledGrid && !el.value.trim()) return false;
    } else if (!el.value.trim()) {
      return false;
    }
  }
  return true;
}

function openStep(i) {
  currentStep = i;
  const step = currentFlow.steps[i];
  lastStepRun = null;
  $('#step-title').textContent = `${i + 1}. ${step.title}`;
  $('#step-pages').textContent = `من الكتاب — ص ${step.pages || '—'}${step.choice ? ` · الطريقة ${step.choice} من قائمة الـ71` : ''}`;
  const body = $('#step-body');
  body.innerHTML = '';

  // 1) RESULT FIRST — at the top, before any explanation or input.
  const result = document.createElement('div');
  result.id = 'step-result';
  body.appendChild(result);

  // Send-this-wafq row (shown once a runnable result exists).
  const sendRow = document.createElement('div');
  sendRow.id = 'step-send-row';
  sendRow.className = 'btn-row hidden';
  const sendBtn = document.createElement('button');
  sendBtn.className = 'btn-primary';
  sendBtn.textContent = '📩 أرسل لي هذا الوفق';
  sendBtn.onclick = () => {
    if (lastStepRun) sendWafq(lastStepRun.payload, $('#step-send-note'));
  };
  sendRow.appendChild(sendBtn);
  const sendNote = document.createElement('div');
  sendNote.id = 'step-send-note';
  sendNote.className = 'send-note hidden';
  sendRow.appendChild(sendNote);
  body.appendChild(sendRow);

  // 2) INPUTS + run button.
  const form = document.createElement('form');
  form.id = 'step-form';
  form.onsubmit = (e) => { e.preventDefault(); runCurrentStep(); };
  const isDisplayOnly = !step.key;
  const isFixed = FIXED_KEYS.has(step.key);

  if (!isDisplayOnly && !isFixed) {
    for (const spec of step.inputs || []) {
      const div = document.createElement('div');
      div.className = 'field';
      if (spec.type === 'grid') {
        div.innerHTML = `<label>${spec.label}</label>`
          + `<textarea data-input="${spec.name}" placeholder="يُملأ تلقائياً من الخطوة السابقة — أو الصق الأرقام (صف في كل سطر)"></textarea>`
          + `<div class="hint">إن لم تأتِ من خطوة سابقة، الصق الشبكة: كل صف في سطر، والأرقام مفصولة بمسافات.</div>`;
      } else if (spec.name === 'variant') {
        div.innerHTML = `<label>${spec.label}</label>`
          + `<select data-input="__variant"><option value="مشرقي">مشرقي</option><option value="مغربي">مغربي</option></select>`;
      } else if (spec.type === 'number') {
        div.innerHTML = `<label>${spec.label}</label>`
          + `<input data-input="${spec.name}" inputmode="numeric" autocomplete="off" placeholder="مثال: ${examplePlaceholder(step, spec)}">`;
      } else {
        div.innerHTML = `<label>${spec.label}</label>`
          + `<input data-input="${spec.name}" autocomplete="off" placeholder="مثال: ${examplePlaceholder(step, spec)}">`;
      }
      form.appendChild(div);
    }
    // Hidden-rule variant selector (spec lists only the number).
    if (step.key === 'hidden_rule') {
      const div = document.createElement('div');
      div.className = 'field';
      div.innerHTML = `<label>الطريقة</label><select data-input="__variant">`
        + `<option value="خفية">الخفية (الطريقة 51)</option><option value="مغربية">المغربية</option></select>`;
      form.appendChild(div);
    }
    // Ghazali: three fields for the extracted top row.
    if (step.key === 'ghazali_naqlah_1') {
      const div = document.createElement('div');
      div.className = 'field-row';
      div.innerHTML = ['__turab|تراب', '__arsh|عرش', '__nar|نار'].map(([n, l]) =>
        `<div class="field"><label>${l}</label><input data-input="${n}" inputmode="numeric" value="${n === '__turab' ? 21 : n === '__arsh' ? 18 : 27}"></div>`).join('');
      form.appendChild(div);
      const hint = document.createElement('div');
      hint.className = 'field';
      hint.innerHTML = '<div class="hint">الصف الأول المستخرج من مثلث الغزالي الأصل (نار 27، عرش 18، تراب 21 — كما طبعه الكتاب ص 107). بدّل الأرقام وستكمل قاعدة R1 المثلث.</div>';
      form.appendChild(hint);
    }
    prefillFromCarry(step, form);
  } else if (isFixed) {
    const d = document.createElement('div');
    d.className = 'field';
    d.innerHTML = '<div class="hint">الشبكة ثابتة من الكتاب — اضغط «اعرض» وستظهر كما طبعها الكتاب (مع التصحيح حيث وُجد).</div>';
    form.appendChild(d);
  } else {
    const d = document.createElement('div');
    d.className = 'field';
    d.innerHTML = '<div class="hint">لا حساب في هذه الخطوة في الكتاب — الشرح والمثال أعلاه هما كل ما فيها. اضغط «اعرض المثال».</div>';
    form.appendChild(d);
  }

  const btnRow = document.createElement('div');
  btnRow.className = 'btn-row';
  const runBtn = document.createElement('button');
  runBtn.type = 'submit';
  runBtn.className = 'btn-primary';
  runBtn.textContent = isDisplayOnly ? 'اعرض المثال' : 'احسب واعرض';
  btnRow.appendChild(runBtn);
  if (step.workedExample && !isDisplayOnly) {
    const exBtn = document.createElement('button');
    exBtn.type = 'button';
    exBtn.className = 'btn-ghost';
    exBtn.textContent = 'جرّب مثال الكتاب';
    exBtn.onclick = () => { fillExample(step, form); runCurrentStep(); };
    btnRow.appendChild(exBtn);
  }
  form.appendChild(btnRow);
  body.appendChild(form);

  // 3) EXPLANATION — collapsed under «شرح الطريقة».
  const details = document.createElement('details');
  details.className = 'expl-details';
  details.innerHTML = '<summary>شرح الطريقة</summary>'
    + `<div class="card"><h3>ما هذه الخطوة؟</h3><p>${step.explanation}</p></div>`
    + `<div class="card"><h3>القاعدة</h3><p class="rule">${step.rule}</p>`
    + `<p style="margin-top:8px"><b>تُنتج:</b> ${step.produces}</p></div>`
    + (step.notes && step.notes.length
      ? `<div class="notes-box"><h3>⚠️ ملاحظات صادقة</h3><ul>${step.notes.map((n) => `<li>${n}</li>`).join('')}</ul></div>`
      : '');
  body.appendChild(details);

  const navRow = document.createElement('div');
  navRow.className = 'btn-row';
  if (i > 0) {
    const prev = document.createElement('button');
    prev.className = 'btn-ghost';
    prev.textContent = '↩ الخطوة السابقة';
    prev.onclick = () => openStep(i - 1);
    navRow.appendChild(prev);
  }
  if (i < currentFlow.steps.length - 1) {
    const next = document.createElement('button');
    next.className = 'btn-ghost';
    next.textContent = 'الخطوة التالية ⬅';
    next.onclick = () => openStep(i + 1);
    navRow.appendChild(next);
  }
  body.appendChild(navRow);
  show('#screen-step');

  // Auto-run when the result needs no new input: fixed grids, display-only
  // steps, or every input already filled (carried or defaulted).
  if (isDisplayOnly || isFixed || formIsComplete(step, form)) runCurrentStep();
}

function examplePlaceholder(step, spec) {
  const w = step.workedExample;
  if (!w) return '';
  const input = w.input;
  if (typeof input === 'object' && !Array.isArray(input)) return input[spec.name] ?? '';
  if (Array.isArray(input)) return input.join('، ');
  return typeof input === 'string' ? input : String(input ?? '');
}

function runCurrentStep() {
  const step = currentFlow.steps[currentStep];
  const form = $('#step-form');
  const resultEl = $('#step-result');
  const sendRow = $('#step-send-row');
  const sendNote = $('#step-send-note');
  resultEl.innerHTML = '';
  sendRow.classList.add('hidden');
  if (sendNote) { sendNote.classList.add('hidden'); sendNote.textContent = ''; }
  lastStepRun = null;
  let res;
  let inputs = {};
  try {
    inputs = inputValueToRunner(step, form);
    res = runStep(currentFlow.id, step, inputs, {});
  } catch (e) {
    resultEl.innerHTML = `<div class="error">تعذّر الحساب: ${e.message}</div>`;
    return;
  }
  if (res.displayOnly) {
    resultEl.innerHTML = `<div class="result-text">${res.displayText || 'لا حساب في هذه الخطوة.'}</div>`;
  }
  for (const g of res.grids || []) {
    const wrap = document.createElement('div');
    wrap.className = 'wafq-wrap';
    const title = document.createElement('div');
    title.className = 'wafq-title';
    title.textContent = g.title || step.title;
    wrap.appendChild(title);
    const canvas = document.createElement('canvas');
    drawWafq(canvas, g.grid, g.total, g.title || step.title);
    wrap.appendChild(canvas);
    const dl = document.createElement('button');
    dl.className = 'btn-ghost btn-small';
    dl.textContent = '⬇ تنزيل الصورة';
    dl.onclick = () => downloadCanvas(canvas, (g.title || step.title).replace(/[^\w\u0600-\u06FF0-9]+/g, '_'));
    wrap.appendChild(document.createElement('br'));
    wrap.appendChild(dl);
    resultEl.appendChild(wrap);
  }
  if (res.text) {
    const t = document.createElement('div');
    t.className = 'result-text';
    t.textContent = res.text;
    resultEl.appendChild(t);
  }
  if (res.note) {
    const n = document.createElement('div');
    n.className = 'carry-line';
    n.innerHTML = `<b>ملاحظة:</b> ${res.note}`;
    resultEl.appendChild(n);
  }
  // Send-this-wafq: parameters only, for this step's method + inputs.
  if (step.key && (res.grids?.length || res.text)) {
    lastStepRun = { payload: buildSendPayload(currentFlow.id, step.key, inputs) };
    sendRow.classList.remove('hidden');
  }
  // Carry-forward.
  const carry = res.carry || {};
  const next = currentFlow.steps[currentStep + 1];
  if (next && Object.keys(carry).length) {
    flowCarry[currentFlow.id] = { ...(flowCarry[currentFlow.id] || {}), ...carry };
    const c = document.createElement('div');
    c.className = 'carry-line';
    const what = carry.number !== undefined ? `العدد <b>${carry.number}</b>`
      : carry.total !== undefined ? `المجموع <b>${carry.total}</b>`
      : carry.grid ? 'الشبكة المولَّدة' : 'الناتج';
    c.innerHTML = `⬅ هذا ${what} يدخل في الخطوة التالية: <b>${next.title}</b> — ${next.link === 'book' ? '🔗 رابط من الكتاب' : '🧭 رابط من التطبيق'}.`;
    resultEl.appendChild(c);
    const go = document.createElement('button');
    go.className = 'btn-primary';
    go.textContent = 'خذ الناتج إلى الخطوة التالية ⬅';
    go.onclick = () => openStep(currentStep + 1);
    resultEl.appendChild(go);
  }
  flowDone[currentFlow.id] = { ...(flowDone[currentFlow.id] || {}), [currentStep]: true };
}

function downloadCanvas(canvas, name) {
  const a = document.createElement('a');
  a.download = `wafq-${name}.png`;
  a.href = canvas.toDataURL('image/png');
  a.click();
}

// ---------------------------------------------------------------- canvas
// Gold-on-ivory wafq, same palette as the bot's render.py:
// IVORY #F7F0DC, GREEN #0B3D2E, GOLD #B08D2C, GOLD_LIGHT #C9A227.
function drawWafq(canvas, grid, total, title) {
  const n = grid.length;
  const flat = grid.flat().filter((v) => v !== null);
  const maxDigits = Math.max(...flat.map((v) => String(v).length), 1);
  const cell = n === 5 ? (maxDigits >= 5 ? 86 : 98) : 118;
  const pad = 26, titleH = 58, gap = 16, totalH = total === null || total === undefined ? 0 : 54, footH = 40;
  const W = pad * 2 + n * cell;
  const H = pad + titleH + gap + n * cell + gap + totalH + footH + pad;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f7f0dc';
  ctx.fillRect(0, 0, W, H);
  // Double gold frame.
  ctx.strokeStyle = '#b08d2c'; ctx.lineWidth = 4;
  ctx.strokeRect(22, 22, W - 44, H - 44);
  ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 1;
  ctx.strokeRect(34, 34, W - 68, H - 68);
  // Title.
  ctx.fillStyle = '#0b3d2e';
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, W / 2, pad + titleH / 2, W - 80);
  // Divider ornament.
  const midY = pad + titleH + gap / 2;
  ctx.strokeStyle = '#b08d2c'; ctx.lineWidth = 2;
  const arm = 70;
  ctx.beginPath(); ctx.moveTo(W / 2 - arm - 26, midY); ctx.lineTo(W / 2 - 26, midY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(W / 2 + 26, midY); ctx.lineTo(W / 2 + arm + 26, midY); ctx.stroke();
  ctx.fillStyle = '#b08d2c';
  ctx.beginPath();
  ctx.moveTo(W / 2, midY - 8); ctx.lineTo(W / 2 + 8, midY); ctx.lineTo(W / 2, midY + 8); ctx.lineTo(W / 2 - 8, midY);
  ctx.closePath(); ctx.fill();
  // Grid.
  const gx = pad, gy = pad + titleH + gap;
  const fontPx = Math.min(n === 5 ? 34 : 46, Math.floor((cell - 14) / Math.max(1, maxDigits * 0.62)));
  ctx.font = `700 ${fontPx}px 'DejaVu Sans', system-ui, sans-serif`;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const x = gx + j * cell, y = gy + i * cell;
      ctx.strokeStyle = '#b08d2c'; ctx.lineWidth = 2;
      ctx.strokeRect(x, y, cell, cell);
      const v = grid[i][j];
      if (v === null || v === undefined) continue;
      ctx.fillStyle = '#0b3d2e';
      ctx.fillText(String(v), x + cell / 2, y + cell / 2 + 2, cell - 10);
    }
  }
  // Total + footer.
  let y = gy + n * cell + gap;
  if (total !== null && total !== undefined) {
    ctx.fillStyle = '#b08d2c';
    ctx.font = '900 30px system-ui, sans-serif';
    ctx.fillText(`المجموع: ${total}`, W / 2, y + totalH / 2);
    y += totalH;
  }
  ctx.fillStyle = '#b08d2c';
  ctx.font = '400 22px system-ui, sans-serif';
  ctx.fillText('مائدة الحكماء', W / 2, y + footH / 2);
}

// ---------------------------------------------------------------- boot
async function boot() {
  renderHome();
  $('#flow-back').onclick = () => { show('#screen-flows'); renderNav('flows'); };
  $('#step-back').onclick = () => openFlow(currentFlow.id);
  if (tg && tg.BackButton) {
    tg.BackButton.onClick(() => {
      if ($('#screen-step').classList.contains('active')) openFlow(currentFlow.id);
      else if ($('#screen-flow').classList.contains('active')) { show('#screen-flows'); renderNav('flows'); }
    });
  }
  try {
    const res = await fetch('./flows-spec.json');
    SPEC = await res.json();
  } catch (e) {
    $('#flow-cards').innerHTML = '<div class="error">تعذّر تحميل مواصفات المسارات (flows-spec.json).</div>';
    return;
  }
  renderFlows();
}
boot();
