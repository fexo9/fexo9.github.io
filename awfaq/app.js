/* الأوفاق 🕌 — Mini App
   Single-page app, no build step. Runs inside Telegram (WebApp API)
   or standalone in a browser (shows a friendly notice, never fakes a send).
   Pure logic functions are exported for Node tests (see bottom).

   Payload contract — EXACT match with the backend
   (~/workspace/telegram-wafq-bot-v2/main.py :: normalize_webapp_inputs):
     {template, inputs} via Telegram.WebApp.sendData(JSON.stringify(...))
       ahwaj / azlan / khali / triangle : {total: N}
       talib   : {talib, gharad, matlub, name}
       sahar   : {r1, r2, r3, r4}            (first row)
       talsam  : {gharad, aya}
       huruf   : {huruf, h2, h3, h4, h5, h6, h7}
       jafr    : {question: "..."}          (Arabic letters only, max 40)

   jummal.js (calculator + Quran search) is loaded LAZILY via dynamic
   import() the first time the calculator or the search screen opens —
   never at startup. Note: jummal.js statically imports ./quran.json,
   so the 1.37 MB Quran file is fetched together with the module on
   that first use, not at first paint. */
'use strict';

/* ================= القوالب ================= */
/* field labels follow the backend's wafq.TEMPLATES descriptions. */
var TEMPLATES = {
  ahwaj:    { name: 'أحوج زبده', hint: 'للأغراض — أدخل الجملة (العدد الكلي)',
              fields: [{ key: 'total', label: 'الجملة (العدد الكلي)' }] },
  azlan:    { name: 'ازلن', hint: 'أدخل الجملة (العدد الكلي)',
              fields: [{ key: 'total', label: 'الجملة (العدد الكلي)' }] },
  khali:    { name: 'الخالي', hint: 'أدخل الجملة (العدد الكلي) — أربع خانات فارغة للغرض',
              fields: [{ key: 'total', label: 'الجملة (العدد الكلي)' }] },
  triangle: { name: 'المثلث الابراهيمي', hint: 'أدخل الجملة (العدد الكلي)',
              fields: [{ key: 'total', label: 'الجملة (العدد الكلي)' }] },
  talib:    { name: 'طالب ومطلوب', hint: 'أدخل الطالب ثم الغرض ثم المطلوب ثم الاسم أو الآية',
              fields: [
                { key: 'talib', label: 'الطالب' },
                { key: 'gharad', label: 'الغرض' },
                { key: 'matlub', label: 'المطلوب' },
                { key: 'name', label: 'الاسم أو الآية' }
              ] },
  sahar:    { name: 'لدفع السحر', hint: 'أدخل أرقام الصف الأول الأربعة',
              fields: [
                { key: 'r1', label: 'الصف الأول — الخانة 1' },
                { key: 'r2', label: 'الصف الأول — الخانة 2' },
                { key: 'r3', label: 'الصف الأول — الخانة 3' },
                { key: 'r4', label: 'الصف الأول — الخانة 4' }
              ] },
  talsam:   { name: 'طلسم جامع الاوطار', hint: 'أدخل جمله الغرض ثم الايه أو الاسم',
              fields: [
                { key: 'gharad', label: 'جمله الغرض' },
                { key: 'aya', label: 'الايه أو الاسم' }
              ] },
  huruf:    { name: 'ترتيب الحروف', hint: 'أدخل 7 أعداد بالترتيب',
              fields: [
                { key: 'huruf', label: 'العدد الأول' },
                { key: 'h2', label: 'العدد الثاني' },
                { key: 'h3', label: 'العدد الثالث' },
                { key: 'h4', label: 'العدد الرابع' },
                { key: 'h5', label: 'العدد الخامس' },
                { key: 'h6', label: 'العدد السادس' },
                { key: 'h7', label: 'العدد السابع' }
              ] },
  jafr:     { name: 'جفر السؤال', hint: 'اكتب سؤالك بالحروف (حتى 40 حرفاً)',
              text: true }
};

var TEMPLATE_ORDER = ['ahwaj', 'azlan', 'khali', 'triangle', 'talib', 'sahar', 'talsam', 'huruf', 'jafr'];
var SINGLE_NUMBER_TEMPLATES = ['ahwaj', 'azlan', 'khali', 'triangle'];

var ARABIC_DIGITS = { '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9' };

/* ================= دوال نقية (قابلة للاختبار) ================= */
/* Mirrors the backend's parse_positive_int (main.py): positive integers
   only; Arabic-Indic digits accepted; booleans rejected. */
function parsePositiveInt(value) {
  if (typeof value === 'boolean' || value === null || value === undefined) return null;
  if (typeof value === 'number') {
    if (!isFinite(value)) return null;
    var v = Math.floor(value);
    return v > 0 ? v : null;
  }
  if (typeof value === 'string') {
    var s = value.replace(/[٠-٩]/g, function (c) { return ARABIC_DIGITS[c]; }).trim();
    if (!/^[0-9]+$/.test(s)) return null;
    var n = parseInt(s, 10);
    return n > 0 ? n : null;
  }
  return null;
}

/* Arabic letters of a جفر question (backend wafq.jafr keeps the first 40
   letters only; a question with no Arabic letters is rejected). */
function arabicLetters(text) {
  var m = String(text || '').match(/[اأإآٱبتثجحخدرذزسشصضطظعغفقكلمنهوىيؤئة]/g);
  return m || [];
}

/* Validates a جفر question: non-empty, has Arabic letters, at most 40. */
function validateJafrQuestion(text) {
  var q = String(text || '').trim();
  if (!q) return { ok: false, error: 'اكتب سؤالك أولاً' };
  var letters = arabicLetters(q);
  if (!letters.length) return { ok: false, error: 'السؤال لازم يكون بالحروف العربية' };
  if (letters.length > 40) return { ok: false, error: 'السؤال لازم يكون حتى 40 حرفاً (عندك ' + letters.length + ')' };
  return { ok: true, question: q };
}

/* Validates raw form values for a template and builds the exact
   {template, inputs} payload the backend expects.
   values: {fieldKey: rawString} for number templates, or {question: string}
   for jafr. Returns {ok, payload} or {ok:false, errors:[...]}. */
function buildPayload(template, values) {
  var def = TEMPLATES[template];
  if (!def) return { ok: false, errors: ['القالب مو معروف'] };
  if (def.text) {
    var j = validateJafrQuestion(values && values.question);
    if (!j.ok) return { ok: false, errors: [j.error] };
    return { ok: true, payload: { template: template, inputs: { question: j.question } } };
  }
  var inputs = {};
  var errors = [];
  def.fields.forEach(function (f) {
    var raw = values ? values[f.key] : undefined;
    var n = parsePositiveInt(raw);
    if (n === null) errors.push(f.label + ': أدخل عدداً صحيحاً موجباً');
    else inputs[f.key] = n;
  });
  if (errors.length) return { ok: false, errors: errors };
  return { ok: true, payload: { template: template, inputs: inputs } };
}

/* Reads the live form values for a template from a values object
   {fieldKey: rawString} — kept separate so tests can pass plain objects
   while the DOM path passes the same shape. */
function validateTemplateInputs(template, values) {
  return buildPayload(template, values);
}

/* ================= جسر تيليجرام ================= */
/* Same async pattern as the Liqa Mini App: the Telegram script loads
   async and may arrive after app.js — detect it whenever it appears. */
var tg = null;
var tgWired = false;

function getTelegramApp(win) {
  var w = win || (typeof window !== 'undefined' ? window : null);
  return (w && w.Telegram && w.Telegram.WebApp) ? w.Telegram.WebApp : null;
}

function detectTelegram(win) {
  var app = getTelegramApp(win);
  if (app) { tg = app; return true; }
  return false;
}

function wireTelegram() {
  if (tgWired || !tg) return;
  tgWired = true;
  try { tg.ready(); tg.expand(); } catch (e) { /* تجاهل */ }
  try {
    if (tg.setHeaderColor) tg.setHeaderColor('#06281f');
    if (tg.setBackgroundColor) tg.setBackgroundColor('#06281f');
  } catch (e) { /* تجاهل */ }
  try { hideNoTelegramNotice(); } catch (e) { /* بلا DOM (اختبارات) */ }
}

/* Polls for window.Telegram.WebApp every 100ms up to 5s, then stops
   quietly — a normal browser keeps working, with the notice shown. */
function waitForTelegram() {
  var tries = 0;
  var timer = setInterval(function () {
    if (detectTelegram()) { clearInterval(timer); wireTelegram(); return; }
    if (++tries >= 50) { clearInterval(timer); showNoTelegramNotice(); }
  }, 100);
}

function canSendData() {
  return !!(tg && typeof tg.sendData === 'function');
}

/* Sends the payload to the bot. Returns true on a real send, false
   otherwise (never fakes a send — the notice explains how to open it). */
function sendToBot(payload) {
  if (!canSendData()) return false;
  try {
    tg.sendData(JSON.stringify(payload));
    return true;
  } catch (e) {
    return false;
  }
}

/* ================= تحميل jummal.js الكسول ================= */
/* Dynamic import only — the module (and its static ./quran.json import)
   is fetched on first use of the calculator or the search screen,
   never at startup. */
var jummalModule = null;
var jummalPromise = null;

function ensureJummal() {
  if (jummalModule) return Promise.resolve(jummalModule);
  if (!jummalPromise) {
    jummalPromise = import('./jummal.js').then(function (m) {
      jummalModule = m;
      return m;
    }).catch(function (e) {
      jummalPromise = null;
      throw e;
    });
  }
  return jummalPromise;
}

/* ================= الحالة ================= */
var state = {
  template: 'ahwaj',
  lastJummalTotal: null,
  jummalVariant: 'mashriqi',
  quranLoaded: false,
  quranLoading: false
};

/* ================= أدوات DOM ================= */
function $(id) { return document.getElementById(id); }
function showToast(msg) {
  var t = $('toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  setTimeout(function () { t.classList.add('hidden'); }, 3000);
}
function showNoTelegramNotice() { var n = $('tg-notice'); if (n) n.classList.remove('hidden'); }
function hideNoTelegramNotice() { var n = $('tg-notice'); if (n) n.classList.add('hidden'); }

function escapeHtml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/* ================= التنقل ================= */
function switchScreen(name) {
  document.querySelectorAll('.screen').forEach(function (s) { s.classList.remove('active'); });
  var el = $('screen-' + name);
  if (el) el.classList.add('active');
  document.querySelectorAll('.nav-btn').forEach(function (b) {
    b.classList.toggle('active', b.getAttribute('data-screen') === name);
  });
  if (name === 'jummal') initJummalScreen();
  if (name === 'quran') initQuranScreen();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ================= شاشة الوفق ================= */
function renderTemplateGrid() {
  var grid = $('template-grid');
  grid.innerHTML = '';
  TEMPLATE_ORDER.forEach(function (key) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'template-btn' + (state.template === key ? ' active' : '');
    b.setAttribute('data-template', key);
    b.textContent = TEMPLATES[key].name;
    b.addEventListener('click', function () {
      state.template = key;
      renderTemplateGrid();
      renderWafqFields();
      $('wafq-error').classList.add('hidden');
    });
    grid.appendChild(b);
  });
}

function renderWafqFields() {
  var def = TEMPLATES[state.template];
  $('template-hint').textContent = def.hint;
  var box = $('wafq-fields');
  box.innerHTML = '';
  if (def.text) {
    var label = document.createElement('label');
    label.className = 'form-label';
    label.textContent = 'سؤالك';
    var input = document.createElement('input');
    input.id = 'f-question';
    input.type = 'text';
    input.maxLength = 120;
    input.placeholder = 'مثال: هل ينجح العمل';
    input.setAttribute('autocomplete', 'off');
    label.appendChild(input);
    box.appendChild(label);
    return;
  }
  def.fields.forEach(function (f) {
    var label = document.createElement('label');
    label.className = 'form-label';
    label.textContent = f.label;
    var input = document.createElement('input');
    input.id = 'f-' + f.key;
    input.type = 'text';
    input.inputMode = 'numeric';
    input.placeholder = 'مثال: 6538';
    input.setAttribute('autocomplete', 'off');
    input.setAttribute('data-field', f.key);
    label.appendChild(input);
    box.appendChild(label);
  });
}

function readFormValues() {
  var def = TEMPLATES[state.template];
  var values = {};
  if (def.text) {
    var q = $('f-question');
    values.question = q ? q.value : '';
    return values;
  }
  def.fields.forEach(function (f) {
    var el = $('f-' + f.key);
    values[f.key] = el ? el.value : '';
  });
  return values;
}

function submitWafq(e) {
  if (e) e.preventDefault();
  var values = readFormValues();
  var result = buildPayload(state.template, values);
  var errEl = $('wafq-error');
  if (!result.ok) {
    errEl.textContent = result.errors.join(' — ');
    errEl.classList.remove('hidden');
    return;
  }
  errEl.classList.add('hidden');
  if (!canSendData()) {
    showNoTelegramNotice();
    showToast('افتح التطبيق من زر لوحة المفاتيح في الخاص مع @awfaqbot حتى يصلك الوفق');
    return;
  }
  var sent = sendToBot(result.payload);
  if (sent) {
    $('wafq-form').classList.add('hidden');
    $('wafq-success').classList.remove('hidden');
  } else {
    showNoTelegramNotice();
    showToast('تعذّر الإرسال — افتح التطبيق من الخاص مع @awfaqbot');
  }
}

/* ================= شاشة حساب الجمل ================= */
var jummalReady = false;

function initJummalScreen() {
  if (jummalReady) return;
  var status = $('jummal-status');
  status.textContent = 'جارٍ تجهيز الحاسبة…';
  ensureJummal().then(function () {
    jummalReady = true;
    status.textContent = 'الحاسبة جاهزة — اكتب نصاً عربياً وستظهر الجملة فوراً.';
    runJummal();
  }).catch(function () {
    status.textContent = 'تعذّر تحميل الحاسبة — تأكد من الاتصال وأعد فتح التطبيق.';
  });
}

function runJummal() {
  var input = $('jummal-input');
  var text = input ? input.value : '';
  var resultEl = $('jummal-result');
  var useBtn = $('btn-use-as-input');
  if (!jummalReady || !jummalModule) return;
  if (!text.trim()) {
    resultEl.classList.add('hidden');
    useBtn.classList.add('hidden');
    state.lastJummalTotal = null;
    return;
  }
  var r = jummalModule.jummal(text, state.jummalVariant);
  state.lastJummalTotal = r.total;
  $('jummal-total-num').textContent = r.total;
  var box = $('jummal-breakdown');
  box.innerHTML = '';
  r.letters.forEach(function (item) {
    var chip = document.createElement('span');
    chip.className = 'jummal-letter';
    chip.innerHTML = escapeHtml(item.letter) + '<small>' + item.value + '</small>';
    box.appendChild(chip);
  });
  if (!r.letters.length) {
    box.innerHTML = '<span class="quran-empty">لا حروف لها قيمة جمل في النص</span>';
  }
  resultEl.classList.remove('hidden');
  useBtn.classList.remove('hidden');
}

/* الطريقة المشرقية هي الافتراضية؛ أي قيمة غير معروفة تعود إليها. */
function normalizeJummalVariant(v) {
  return (v === 'maghribi' || v === 'mashriqi') ? v : 'mashriqi';
}

/* يبدّل طريقة الحساب ويعيد الحساب فوراً — مجموع «استخدم كمدخل للوفق»
   هو دائماً مجموع الطريقة المختارة حالياً. */
function setJummalVariant(v) {
  state.jummalVariant = normalizeJummalVariant(v);
  var m = $('jummal-variant-mashriqi');
  var g = $('jummal-variant-maghribi');
  if (m) m.classList.toggle('active', state.jummalVariant === 'mashriqi');
  if (g) g.classList.toggle('active', state.jummalVariant === 'maghribi');
  runJummal();
}

/* Fills the wafq form's single-number field with the calculator total.
   If the current template takes several numbers, switches to أحوج زبده. */
function useJummalAsInput() {
  if (state.lastJummalTotal === null || state.lastJummalTotal === undefined) return;
  if (SINGLE_NUMBER_TEMPLATES.indexOf(state.template) === -1) {
    state.template = 'ahwaj';
    renderTemplateGrid();
    renderWafqFields();
  }
  var el = $('f-total');
  if (el) el.value = String(state.lastJummalTotal);
  switchScreen('wafq');
  showToast('تم وضع ' + state.lastJummalTotal + ' في مدخل الوفق');
}

/* ================= شاشة البحث في القرآن ================= */
var quranReady = false;

function initQuranScreen() {
  if (quranReady) return;
  var status = $('quran-status');
  if (state.quranLoading) { status.textContent = 'جارٍ تحميل المصحف…'; return; }
  state.quranLoading = true;
  status.textContent = 'جارٍ تحميل المصحف (1.4 م.ب)…';
  ensureJummal().then(function (m) {
    quranReady = true;
    state.quranLoaded = true;
    state.quranLoading = false;
    status.textContent = 'المصحف جاهز — ' + m.QURAN_AYAH_COUNT + ' آية في ' + m.QURAN_SURAH_COUNT + ' سورة.';
  }).catch(function () {
    state.quranLoading = false;
    status.textContent = 'تعذّر تحميل المصحف — تأكد من الاتصال وأعد فتح التطبيق.';
  });
}

function runQuranSearch() {
  var input = $('quran-input');
  var q = input ? input.value.trim() : '';
  var box = $('quran-results');
  var status = $('quran-status');
  box.innerHTML = '';
  if (!q) { status.textContent = 'اكتب كلمة أو عبارة أولاً.'; return; }
  if (!quranReady || !jummalModule) {
    status.textContent = 'جارٍ تحميل المصحف… جرّب بعد لحظات.';
    initQuranScreen();
    return;
  }
  var hits = jummalModule.searchQuran(q, 50);
  if (!hits.length) {
    status.textContent = 'لا نتائج لـ «' + q + '».';
    box.innerHTML = '<p class="quran-empty">لا توجد آية مطابقة — جرّب كلمة أخرى.</p>';
    return;
  }
  status.textContent = 'وجدنا ' + hits.length + ' آية' + (hits.length === 50 ? ' (عرض أول 50)' : '') + '.';
  hits.forEach(function (h) {
    var div = document.createElement('div');
    div.className = 'quran-hit';
    div.innerHTML =
      '<div class="quran-hit-head"><span>سورة ' + escapeHtml(h.surahName) + '</span>' +
      '<span>آية ' + h.ayah + '</span></div>' +
      '<p class="quran-hit-text">' + escapeHtml(h.text) + '</p>';
    box.appendChild(div);
  });
}

/* ================= تهيئة ================= */
function init() {
  renderTemplateGrid();
  renderWafqFields();

  document.querySelectorAll('.nav-btn').forEach(function (b) {
    b.addEventListener('click', function () { switchScreen(b.getAttribute('data-screen')); });
  });

  $('wafq-form').addEventListener('submit', submitWafq);
  $('btn-another-wafq').addEventListener('click', function () {
    $('wafq-success').classList.add('hidden');
    $('wafq-form').classList.remove('hidden');
    renderWafqFields();
  });

  $('jummal-input').addEventListener('input', runJummal);
  $('jummal-variant-mashriqi').addEventListener('click', function () { setJummalVariant('mashriqi'); });
  $('jummal-variant-maghribi').addEventListener('click', function () { setJummalVariant('maghribi'); });
  $('btn-use-as-input').addEventListener('click', useJummalAsInput);

  $('btn-quran-search').addEventListener('click', runQuranSearch);
  $('quran-input').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); runQuranSearch(); }
  });

  if (detectTelegram()) wireTelegram();
  else waitForTelegram();
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
}

/* تصدير للاختبارات في Node */
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    TEMPLATES: TEMPLATES,
    TEMPLATE_ORDER: TEMPLATE_ORDER,
    SINGLE_NUMBER_TEMPLATES: SINGLE_NUMBER_TEMPLATES,
    parsePositiveInt: parsePositiveInt,
    arabicLetters: arabicLetters,
    validateJafrQuestion: validateJafrQuestion,
    normalizeJummalVariant: normalizeJummalVariant,
    buildPayload: buildPayload,
    validateTemplateInputs: validateTemplateInputs,
    getTelegramApp: getTelegramApp,
    detectTelegram: detectTelegram,
    wireTelegram: wireTelegram,
    canSendData: canSendData,
    sendToBot: sendToBot
  };
}
