/* لقاء 💫 — Mini App
   Single-page app, no build step. Runs inside Telegram (WebApp API)
   or standalone in a browser (Telegram calls fall back to a modal).
   Pure logic functions are exported for Node tests (see bottom). */
'use strict';

/* ================= الثوابت ================= */
var BOT_USERNAME = 'LiqaChatBot';
var BOT_URL = 'https://t.me/' + BOT_USERNAME;

var TIERS = {
  weekly:    { stars: '75 ⭐',  usdt: '1 USDT',   syriatel: '200 ل.س جديدة (≈ $1)' },
  monthly:   { stars: '189 ⭐', usdt: '3 USDT',   syriatel: '500 ل.س جديدة (≈ $3)' },
  quarterly: { stars: '499 ⭐', usdt: '8 USDT',   syriatel: '1,300 ل.س جديدة (≈ $8)' },
  '6months': { stars: '909 ⭐', usdt: '14 USDT',  syriatel: '2,400 ل.س جديدة (≈ $14)' }
};
var TIER_LABELS = { weekly: '7 أيام', monthly: 'شهري', quarterly: '3 شهور', '6months': '6 شهور' };

var DICE_FACES = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];

var TRUTH = [
  'شو أكتر شي بيضحكك من قلبك؟',
  'شو آخر مرة حسيت فيها إنك فخور بحالك؟',
  'لو فيك تعيش يوم واحد بأي مكان بالعالم، وين بتروح؟',
  'شو أكتر أكلة ما فيك تقاومها؟',
  'شو موهبة عندك ما حدا بيعرف عنها؟',
  'شو أكتر فيلم أو مسلسل شفته أكتر من مرة؟',
  'لو فيك تتعلم أي لغة جديدة، شو بتختار؟',
  'شو أحلى هدية وصلتك بحياتك؟',
  'شو أكتر شي بخوفك؟',
  'شو حلمك اللي لسه ما حققته؟',
  'شو أكتر عادة غريبة عندك؟',
  'لو فيك ترجع بالزمن ليوم واحد، أي يوم بتختار؟',
  'شو الأغنية اللي بتسمعها لما تكون مبسوط؟',
  'شو أكتر شي بتحبه بشخصيتك؟',
  'شو آخر شي جديد تعلمته؟',
  'لو ربحت رحلة مجانية، مين بتاخد معك؟',
  'شو أكتر ذكرى طفولة بتتذكرها وبتضحك عليها؟',
  'شو الشي اللي ما فيك تعيش من دونه؟',
  'لو فيك تبدل حياتك مع أي شخص ليوم، مين بتختار؟',
  'شو أكتر سؤال بتحب الناس تسألك إياه؟',
  'شو أكتر شي بتحبه ببلدك؟',
  'شو أحلى مفاجأة عملتها لحدا بتحبه؟'
];

var DARE = [
  'غنّي مقطع من أغنية بتحبها (حتى لو صوتك مو حلو!)',
  'احكي قصة مضحكة صارت معك',
  'قلّد صوت شخصية كرتونية بتحبها',
  'ارسم قلب بإيدك على ورقة وصوّره',
  'احكي 3 أشياء بتحبها بنفسك بصوت عالٍ',
  'غيّر صورتك الشخصية لشي مضحك لمدة ساعة',
  'احكي مثل شعبي بلهجة بلد تاني',
  'اعمل 10 تمرينات ضغط (أو حاول!)',
  'احكي نكتة — حتى لو بايخة',
  'صوّر أغرب شي حواليك هلأ',
  'احكي بلهجة مختلفة لمدة دقيقة كاملة',
  'اكتب اسم الشخص اللي بتحادثه بطريقة فنية',
  'احكي أول شي بيخطر ببالك لما تسمع كلمة «بحر»',
  'غنّي أغنية أطفال بتتذكرها',
  'اعمل وجه مضحك وصوّر حالك',
  'احكي 5 أشياء بتحبها بيومك',
  'قلّد صوت حيوانك المفضل',
  'احكي موقف محرج صار معك وضحكت عليه بعدين',
  'اكتب بيت شعر أو جملة حلوة للشخص اللي بتحادثه',
  'اعمل تحية ملكية وانحنِ كأنك ملك / ملكة'
];

var DAILY_QUESTIONS = [
  { q: 'قهوتك المثالية؟', options: ['عربية أصيلة', 'تركية ثقيلة', 'إسبريسو سريع', 'ما بشرب قهوة'] },
  { q: 'أحلى وقت باليوم؟', options: ['الفجر الهادي', 'الظهر المشمس', 'الغروب الذهبي', 'نص الليل'] },
  { q: 'رحلتك المثالية؟', options: ['شاطئ وبحر', 'جبال وطبيعة', 'مدينة وتسوق', 'بيت ومخدة'] },
  { q: 'فيلمك المفضل؟', options: ['كوميدي', 'رومانسي', 'أكشن', 'رعب'] },
  { q: 'شو بتسمع أكتر؟', options: ['أغاني عربية', 'أجنبية', 'بودكاست', 'صمت وسكون'] },
  { q: 'أكتر حيوان بتحبه؟', options: ['قط', 'كلب', 'طير', 'حصان'] },
  { q: 'وجبتك المفضلة؟', options: ['مشاوي', 'بيتزا', 'أكل بيتي', 'سوشي'] },
  { q: 'هوايتك السرية؟', options: ['قراءة', 'طبخ', 'رياضة', 'ألعاب'] },
  { q: 'شو بتختار: مال أو وقت؟', options: ['مال كتير', 'وقت حر', 'الاثنين شوي شوي', 'ولا شي'] },
  { q: 'أحلى فصل؟', options: ['ربيع', 'صيف', 'خريف', 'شتاء'] },
  { q: 'لونك المفضل؟', options: ['أحمر', 'أزرق', 'أخضر', 'ذهبي'] },
  { q: 'شو بتعمل لما تزعل؟', options: ['بنام', 'بطلع مشي', 'بحكي مع حدا', 'بأكل شوكولاتة'] },
  { q: 'صبحك المثالي؟', options: ['نوم طويل', 'رياضة', 'فطور كبير', 'قهوة وهدوء'] },
  { q: 'شو أكتر شي بتحبه ببلدك؟', options: ['الأكل', 'الناس', 'الطبيعة', 'الذكريات'] },
  { q: 'لو فيك تطير، وين أول مكان؟', options: ['باريس', 'جزر المالديف', 'بيت أهلي', 'مكة'] },
  { q: 'شو بيخوفك أكتر؟', options: ['رعب حقيقي', 'ما بخاف من شي', 'الظلام', 'المرتفعات'] },
  { q: 'أحلى هدية؟', options: ['ورد', 'كتاب', 'سفرة', 'وقت مع اللي بحبهم'] },
  { q: 'شو بتعمل بوقت فراغك؟', options: ['بقرأ', 'بشاهد مسلسلات', 'بلعب', 'بتعلم شي جديد'] },
  { q: 'أكتر شي بتحبه بالشتا؟', options: ['المطر', 'الدفا', 'الشوكولاتة السخنة', 'النوم'] },
  { q: 'شو حلمك الصغير؟', options: ['بيت صغير', 'سيارة', 'مشروعي الخاص', 'سفر حول العالم'] },
  { q: 'قهوة أو شاي؟', options: ['قهوة', 'شاي', 'عصير', 'ماء'] },
  { q: 'شو بتختار: مدينة أو قرية؟', options: ['مدينة كبيرة', 'قرية هادية', 'شاطئ', 'جبل'] },
  { q: 'أكتر شي بيضحكك؟', options: ['نكت', 'مواقف', 'فيديوهات', 'أصحابي'] },
  { q: 'شو بتعمل أول ما تصحى؟', options: ['بمسك التلفون', 'بصلي', 'بشرب قهوة', 'بعمل رياضة'] },
  { q: 'لو عندك يوم حر كامل، شو بتعمل؟', options: ['بنام', 'بسافر', 'بشوف أصحابي', 'بعمل شي جديد'] },
  { q: 'شو أكتر أكلة بتشتاق لها؟', options: ['أكل أمي', 'أكل الشارع', 'حلويات', 'أكل بلدي'] },
  { q: 'موسيقى أو هدوء؟', options: ['موسيقى دايماً', 'هدوء', 'حسب المزاج', 'بودكاست'] },
  { q: 'شو بتختار: كتاب أو فيلم؟', options: ['كتاب', 'فيلم', 'مسلسل', 'ولا شي'] },
  { q: 'أحلى وقت للسهر؟', options: ['مع أصحاب', 'مع العيلة', 'لحالي', 'ما بسهر'] },
  { q: 'شو بيعني لك «لقاء»؟', options: ['صداقة جديدة', 'حب', 'حكي حلو', 'مغامرة'] }
];

var DAILY_NOTES = [
  'طاقتك اليوم اجتماعية — يوم مناسب تتعرف على حدا جديد 💫',
  'مزاجك اليوم هادي ودافي — أحلى شي للحكي العميق ☕',
  'عندك فضول اليوم — اسأل أسئلة واكتشف الناس 🌟',
  'طاقة إيجابية عالية — ابتسامتك بتعدي للي حواليك 😊',
  'اليوم يوم المفاجآت الحلوة — خليك مستعد 🎁'
];

/* ================= دوال نقية (قابلة للاختبار) ================= */
function hashStr(s) {
  var h = 5381;
  for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return h;
}

function escapeHtml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function normInterests(v) {
  if (!v) return [];
  var arr = Array.isArray(v) ? v : String(v).split(/[،,]/);
  var out = [];
  arr.forEach(function (x) {
    var t = String(x).trim();
    if (t && out.indexOf(t) === -1) out.push(t);
  });
  return out;
}

/* نسبة توافق الاهتمامات: مشترك / اتحاد. null إذا مافي بيانات كافية. */
function compatibilityScore(meInterests, candInterests) {
  var a = normInterests(meInterests).map(function (x) { return x.toLowerCase(); });
  var b = normInterests(candInterests).map(function (x) { return x.toLowerCase(); });
  if (!a.length || !b.length) return null;
  var shared = a.filter(function (x) { return b.indexOf(x) !== -1; });
  var union = a.concat(b.filter(function (x) { return a.indexOf(x) === -1; }));
  return Math.round((shared.length / union.length) * 100);
}

function decodeParamJSON(raw) {
  if (!raw) return null;
  try { return JSON.parse(decodeURIComponent(raw)); } catch (e) { return null; }
}

/* يقرأ ?me= و ?candidates= من رابط التطبيق. */
function parseQueryParams(search) {
  var q = {};
  var out = { me: null, candidates: [] };
  if (!search) return out;
  search.replace(/^\?/, '').split('&').forEach(function (pair) {
    var kv = pair.split('=');
    if (kv[0]) q[kv[0]] = kv[1] || '';
  });
  out.me = decodeParamJSON(q.me);
  var c = decodeParamJSON(q.candidates);
  if (Array.isArray(c)) out.candidates = c.filter(function (x) { return x && typeof x === 'object'; });
  return out;
}

function seededDailyQuestion(dateStr) {
  return DAILY_QUESTIONS[hashStr(dateStr) % DAILY_QUESTIONS.length];
}

function dailyScore(dateStr, answerIdx) {
  var score = 62 + (hashStr(dateStr + ':' + answerIdx) % 36); // 62..97
  var note = DAILY_NOTES[hashStr(dateStr + ':' + answerIdx + ':n') % DAILY_NOTES.length];
  return { score: score, note: note };
}

/* بطاقة عشوائية من الرزمة، لا تتكرر مرتين متتاليتين. */
function pickCard(deck, lastIndex, rng) {
  if (!deck.length) return -1;
  if (deck.length === 1) return 0;
  var r = rng || Math.random;
  var i = Math.floor(r() * deck.length);
  var guard = 0;
  while (i === lastIndex && guard++ < 10) i = Math.floor(r() * deck.length);
  return i;
}

function rollDiceValue(rng) {
  var r = rng || Math.random;
  return 1 + Math.floor(r() * 6);
}

function buildInviteLink(id) {
  if (!id) return null;
  return BOT_URL + '?start=ref' + encodeURIComponent(String(id));
}

function premiumStatus(premiumUntil, nowMs) {
  var now = nowMs || Date.now();
  var untilMs = (premiumUntil || 0) * 1000;
  if (!untilMs || untilMs <= now) return { active: false, daysLeft: 0, untilMs: 0 };
  return { active: true, daysLeft: Math.ceil((untilMs - now) / 86400000), untilMs: untilMs };
}

function tierPrice(tier, method) {
  var t = TIERS[tier];
  if (!t) return '';
  return t[method] || t.stars;
}

function formatDateAr(ts) {
  try {
    return new Intl.DateTimeFormat('ar', { year: 'numeric', month: 'long', day: 'numeric' }).format(new Date(ts));
  } catch (e) {
    return new Date(ts).toLocaleDateString();
  }
}

/* جلب البطاقات من باك-إند مستقبلي — حالياً من رابط التطبيق فقط.
   STUB: بدّل جسمها بـ fetch('/api/candidates?...') لما يصير فيه API. */
function fetchProfiles() {
  return state.candidates;
}

/* ================= جسر تيليجرام ================= */
/* سكربت تيليجرام يُحمَّل async — قد يصل بعد تشغيل app.js، فلا نلتقطه
   مرة واحدة عند التحميل، بل نكتشفه متى ما ظهر (detectTelegram /
   waitForTelegram). كل استخدامات tg محمية: بدونه التطبيق شغال كاملاً،
   و sendData بيتحول لنافذة بديلة مع نسخ. */
var tg = null;
var tgWired = false;

/* يرجع كائن WebApp من نافذة معينة (افتراضياً window) أو null — قابلة للاختبار. */
function getTelegramApp(win) {
  var w = win || (typeof window !== 'undefined' ? window : null);
  return (w && w.Telegram && w.Telegram.WebApp) ? w.Telegram.WebApp : null;
}

/* يلتقط كائن تيليجرام إن وُجد — يرجع true عند الالتقاط. */
function detectTelegram(win) {
  var app = getTelegramApp(win);
  if (app) { tg = app; return true; }
  return false;
}

/* يوصّل ميزات تيليجرام (ready/expand/زر الرجوع/الثيم) — مرة واحدة فقط.
   تُستدعى فور وصول السكربت، سواء قبل init أو بعده. */
function wireTelegram() {
  if (tgWired || !tg) return;
  tgWired = true;
  try { tg.ready(); tg.expand(); } catch (e) { /* تجاهل */ }
  try {
    if (tg.BackButton && tg.BackButton.onClick) {
      tg.BackButton.onClick(function () {
        if (currentGamePanel) { showGamePanel(null); haptic('light'); }
      });
    }
  } catch (e) { /* تجاهل */ }
  syncBackButton();
  applyTheme();
  try { renderInvite(); } catch (e) { /* بلا DOM (اختبارات) — يُعاد العرض عند أول رسم */ }
}

/* يستطلع وصول window.Telegram.WebApp كل 100ms حتى 5 ثوانٍ، ثم يتوقف
   بصمت — المتصفح العادي يكمل بلا تيليجرام. */
function waitForTelegram() {
  var tries = 0;
  var timer = setInterval(function () {
    if (detectTelegram()) { clearInterval(timer); wireTelegram(); return; }
    if (++tries >= 50) clearInterval(timer);
  }, 100);
}

function haptic(kind) {
  try {
    if (tg && tg.HapticFeedback) tg.HapticFeedback.impactOccurred(kind || 'light');
  } catch (e) { /* تجاهل */ }
}

function canSendData() {
  return !!(tg && typeof tg.sendData === 'function');
}

/* يبعت حمولة للبوت عبر sendData (ويغلق التطبيق — سلوك تيليجرام).
   إذا مو متاح (فتح من زر القائمة أو من متصفح)، بيظهر نافذة بديلة مع نسخ. */
function sendToBot(payload, title, text) {
  var json = JSON.stringify(payload);
  if (canSendData()) {
    try {
      tg.sendData(json);
      return true;
    } catch (e) { /* وقع للبديل */ }
  }
  showModal(
    title || 'أرسل للبوت',
    text || 'التطبيق مفتوح من زر القائمة أو من المتصفح، فالإرسال المباشر مو متاح. انسخ الطلب تحت والصقه بالبوت، أو افتح البوت مباشرة:',
    json
  );
  return false;
}

/* ================= الحالة ================= */
var state = {
  me: null,
  candidates: [],
  deckIndex: 0,
  liked: [],
  passed: [],
  todMode: 'truth',
  todLast: -1,
  todCurrent: null,
  dailyAnswered: false,
  diceValue: 0,
  diceBest: 0,
  payMethod: 'stars'
};

/* ================= أدوات DOM ================= */
function $(id) { return document.getElementById(id); }
function showToast(msg) {
  var t = $('toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  setTimeout(function () { t.classList.add('hidden'); }, 2600);
}
function showModal(title, text, payload) {
  $('modal-title').textContent = title;
  $('modal-text').textContent = text;
  $('modal-payload').textContent = payload || '';
  $('modal').classList.remove('hidden');
}
function hideModal() { $('modal').classList.add('hidden'); }

function copyText(text, okMsg) {
  function done() { showToast(okMsg || 'تم النسخ ✓'); }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text); done(); });
  } else { fallbackCopy(text); done(); }
}
function fallbackCopy(text) {
  var ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed'; ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand('copy'); } catch (e) { /* تجاهل */ }
  document.body.removeChild(ta);
}

/* ================= التنقل ================= */
function switchScreen(name) {
  document.querySelectorAll('.screen').forEach(function (s) { s.classList.remove('active'); });
  var el = $('screen-' + name);
  if (el) el.classList.add('active');
  document.querySelectorAll('.nav-btn').forEach(function (b) {
    b.classList.toggle('active', b.getAttribute('data-screen') === name);
  });
  if (currentGamePanel) showGamePanel(null); // أي انتقال لشاشة علوية يغلق لوحة اللعبة ويخفي زر الرجوع
  haptic('light');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ================= اكتشف ================= */
function cardAvatarLetter(name) {
  var n = String(name || '؟').trim();
  return n ? n.charAt(0) : '؟';
}

function renderDeck() {
  var deck = $('deck');
  deck.innerHTML = '';
  var list = fetchProfiles();
  var wrap = $('deck-wrap'), empty = $('discover-empty'), end = $('deck-end');
  if (!list.length) {
    wrap.classList.add('hidden');
    end.classList.add('hidden');
    empty.classList.remove('hidden');
    return;
  }
  empty.classList.add('hidden');
  if (state.deckIndex >= list.length) {
    wrap.classList.add('hidden');
    end.classList.remove('hidden');
    $('deck-end-summary').textContent =
      'أعجبت بـ ' + state.liked.length + ' من ' + list.length + ' — ومرّرت ' + state.passed.length;
    return;
  }
  end.classList.add('hidden');
  wrap.classList.remove('hidden');
  var counter = $('deck-counter');
  counter.textContent = (state.deckIndex + 1) + ' من ' + list.length;
  counter.classList.remove('hidden');
  // بطاقتان: الحالية + التالية خلفها
  for (var k = 1; k >= 0; k--) {
    var idx = state.deckIndex + k;
    if (idx >= list.length) continue;
    var c = list[idx];
    var card = buildCard(c, k === 0);
    if (k === 1) { card.style.transform = 'scale(.94) translateY(10px)'; card.style.opacity = '.55'; card.style.pointerEvents = 'none'; }
    else { card.classList.add('top'); }
    deck.appendChild(card);
  }
  updateDeckButtons();
}

function buildCard(c, isTop) {
  var interests = normInterests(c.interests);
  var score = compatibilityScore(state.me ? state.me.interests : null, c.interests);
  var shared = [];
  if (state.me && score !== null) {
    var mine = normInterests(state.me.interests).map(function (x) { return x.toLowerCase(); });
    shared = interests.filter(function (x) { return mine.indexOf(x.toLowerCase()) !== -1; });
  }
  var el = document.createElement('article');
  el.className = 'card';
  el.setAttribute('data-id', String(c.id || ''));
  var meta = [c.age ? c.age + ' سنة' : '', c.country || '', c.gender || ''].filter(Boolean).join(' • ');
  var chips = interests.slice(0, 5).map(function (x) { return '<span class="chip">' + escapeHtml(x) + '</span>'; }).join('');
  var compatHtml = score === null
    ? '<div class="compat">✨ بروفايل جديد — تعرّف عليه</div>'
    : '<div class="compat">💞 توافق الاهتمامات: ' + score + '%</div>';
  var backBody = score === null
    ? '<p>لسه ما عندنا اهتمامات كافية نحسب التوافق — بس البروفايل قدامك، والحكي هو الحكم الحقيقي.</p>'
    : '<p>اهتمامات مشتركة بينكما: <b>' + (shared.length ? shared.map(escapeHtml).join('، ') : 'لا يوجد بعد') + '</b></p>'
      + '<p class="compat-line">توافق الاهتمامات: ' + score + '% — محسوب من الاهتمامات المشتركة فقط.</p>';
  el.innerHTML =
    '<div class="card-inner">' +
      '<div class="card-face card-front">' +
        '<div class="stamp stamp-like">❤️</div><div class="stamp stamp-pass">✕</div>' +
        '<div class="card-avatar">' + escapeHtml(cardAvatarLetter(c.nickname)) + '</div>' +
        '<div class="card-name">' + escapeHtml(c.nickname || '؟') + '</div>' +
        '<div class="card-meta">' + escapeHtml(meta || '—') + '</div>' +
        compatHtml +
        '<div class="chips">' + (chips || '<span class="chip">اهتماماته سرية 🤫</span>') + '</div>' +
        '<div class="card-hint">اضغط على البطاقة لقلبها وعرض التفاصيل</div>' +
      '</div>' +
      '<div class="card-face card-back">' +
        '<h3>عن ' + escapeHtml(c.nickname || '؟') + '</h3>' +
        '<p>العمر: ' + escapeHtml(c.age || '—') + ' • البلد: ' + escapeHtml(c.country || '—') + ' • ' + escapeHtml(c.gender || '—') + '</p>' +
        '<p>الاهتمامات: ' + (interests.length ? interests.map(escapeHtml).join('، ') : '—') + '</p>' +
        backBody +
      '</div>' +
    '</div>';
  if (isTop) attachSwipe(el, c);
  return el;
}

function updateDeckButtons() {
  var has = state.deckIndex < fetchProfiles().length;
  $('btn-pass').disabled = !has;
  $('btn-like').disabled = !has;
  $('btn-flip').disabled = !has;
}

function decideTop(liked) {
  var list = fetchProfiles();
  var c = list[state.deckIndex];
  if (!c) return;
  var card = document.querySelector('#deck .card.top');
  if (card) {
    card.style.transition = 'transform .3s ease, opacity .3s ease';
    card.style.transform = 'translateX(' + (liked ? 130 : -130) + '%) rotate(' + (liked ? 18 : -18) + 'deg)';
    card.style.opacity = '0';
  }
  if (liked) { state.liked.push(String(c.id || '')); haptic('medium'); }
  else { state.passed.push(String(c.id || '')); haptic('light'); }
  state.deckIndex++;
  setTimeout(renderDeck, 300);
}

function attachSwipe(card, c) {
  var startX = 0, startY = 0, dx = 0, dragging = false;
  card.addEventListener('pointerdown', function (e) {
    dragging = true; startX = e.clientX; startY = e.clientY; dx = 0;
    card.classList.add('dragging');
    card.setPointerCapture(e.pointerId);
  });
  card.addEventListener('pointermove', function (e) {
    if (!dragging) return;
    dx = e.clientX - startX;
    var dy = e.clientY - startY;
    if (Math.abs(dy) > 60 && Math.abs(dx) < 30) return; // سكرول عمودي — اتركه
    card.style.transform = 'translateX(' + dx + 'px) rotate(' + (dx * 0.06) + 'deg)';
    var like = card.querySelector('.stamp-like'), pass = card.querySelector('.stamp-pass');
    if (like) like.style.opacity = dx > 0 ? Math.min(1, dx / 80) : 0;
    if (pass) pass.style.opacity = dx < 0 ? Math.min(1, -dx / 80) : 0;
  });
  function endDrag() {
    if (!dragging) return;
    dragging = false;
    card.classList.remove('dragging');
    if (dx > 110) { decideTop(true); return; }
    if (dx < -110) { decideTop(false); return; }
    if (Math.abs(dx) < 8) { card.classList.toggle('flipped'); haptic('light'); }
    card.style.transform = '';
    var like = card.querySelector('.stamp-like'), pass = card.querySelector('.stamp-pass');
    if (like) like.style.opacity = 0;
    if (pass) pass.style.opacity = 0;
  }
  card.addEventListener('pointerup', endDrag);
  card.addEventListener('pointercancel', endDrag);
}

/* ================= الألعاب ================= */
/* لوحة اللعبة المفتوحة حالياً (null = مركز الألعاب). */
var currentGamePanel = null;

/* منطق ظهور زر الرجوع الأصلي — قابل للاختبار: يظهر فقط داخل لوحة لعبة. */
function backButtonVisible(gamePanel) {
  return !!gamePanel;
}

function syncBackButton() {
  try {
    if (!tg || !tg.BackButton) return;
    if (backButtonVisible(currentGamePanel)) tg.BackButton.show();
    else tg.BackButton.hide();
  } catch (e) { /* تجاهل */ }
}

function showGamePanel(name) {
  currentGamePanel = name || null;
  $('games-hub').classList.add('hidden');
  ['tod', 'daily', 'dice'].forEach(function (g) { $('game-' + g).classList.add('hidden'); });
  if (name) $('game-' + name).classList.remove('hidden');
  else $('games-hub').classList.remove('hidden');
  syncBackButton();
}

function drawTodCard() {
  var mode = state.todMode;
  var kind = mode === 'random' ? (Math.random() < 0.5 ? 'truth' : 'dare') : mode;
  var deck = kind === 'truth' ? TRUTH : DARE;
  var idx = pickCard(deck, state.todLast, Math.random);
  state.todLast = idx;
  state.todCurrent = { kind: kind, text: deck[idx] };
  var card = $('tod-card');
  card.classList.remove('flip-anim');
  void card.offsetWidth; // إعادة تشغيل الأنيميشن
  card.classList.add('flip-anim');
  $('tod-label').textContent = kind === 'truth' ? 'صراحة 💬' : 'جرأة 🔥';
  $('tod-text').textContent = deck[idx];
  haptic('medium');
}

function initDaily() {
  var today = new Date();
  var key = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0');
  var q = seededDailyQuestion(key);
  $('daily-date').textContent = '📅 ' + formatDateAr(today.getTime());
  $('daily-question').textContent = q.q;
  var box = $('daily-options');
  box.innerHTML = '';
  $('daily-result').classList.add('hidden');
  state.dailyAnswered = false;
  q.options.forEach(function (opt, i) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'daily-opt';
    b.textContent = opt;
    b.addEventListener('click', function () {
      if (state.dailyAnswered) return;
      state.dailyAnswered = true;
      box.querySelectorAll('.daily-opt').forEach(function (x) { x.disabled = true; });
      b.classList.add('picked');
      var r = dailyScore(key, i);
      $('daily-score-num').textContent = r.score;
      $('daily-note').textContent = r.note + ' — إجابتك: «' + opt + '».';
      $('daily-result').classList.remove('hidden');
      haptic('medium');
    });
    box.appendChild(b);
  });
}

var DICE_TIMER = null;
function rollDice() {
  var face = $('dice-face');
  var valEl = $('dice-value');
  var btn = $('btn-dice-roll');
  btn.disabled = true;
  face.classList.add('rolling');
  var ticks = 0;
  if (DICE_TIMER) clearInterval(DICE_TIMER);
  DICE_TIMER = setInterval(function () {
    face.textContent = DICE_FACES[Math.floor(Math.random() * 6)];
    if (++ticks > 8) {
      clearInterval(DICE_TIMER);
      face.classList.remove('rolling');
      var v = rollDiceValue(Math.random);
      state.diceValue = v;
      face.textContent = DICE_FACES[v - 1];
      valEl.textContent = 'طلع لك: ' + v + (v === 6 ? ' 🎉 يا للروعة!' : v >= 4 ? ' — رقم قوي!' : ' — جرّب مرة تانية!');
      if (v > state.diceBest) state.diceBest = v;
      $('dice-best').textContent = state.diceBest;
      $('btn-dice-send').disabled = false;
      btn.disabled = false;
      haptic('medium');
    }
  }, 110);
}

/* ================= بروفايلي ================= */
function renderProfile() {
  var me = state.me;
  if (!me) {
    $('profile-view').classList.add('hidden');
    $('profile-nome').classList.remove('hidden');
    return;
  }
  $('profile-view').classList.remove('hidden');
  $('profile-nome').classList.add('hidden');
  $('profile-avatar').textContent = cardAvatarLetter(me.nickname);
  $('profile-name').textContent = me.nickname || '—';
  var meta = [me.age ? me.age + ' سنة' : '', me.country || '', me.gender || ''].filter(Boolean).join(' • ');
  $('profile-meta').textContent = meta || '—';
  var interests = normInterests(me.interests);
  $('profile-interests').innerHTML = interests.length
    ? interests.map(function (x) { return '<span class="chip">' + escapeHtml(x) + '</span>'; }).join('')
    : '<span class="chip">بلا اهتمامات بعد</span>';
  var st = premiumStatus(me.premium_until);
  $('profile-premium').textContent = st.active
    ? '💎 لقاء بلس مفعّل حتى ' + formatDateAr(st.untilMs) + ' (' + st.daysLeft + ' يوم متبقٍ)'
    : 'الحساب مجاني — جرّب 💎 لقاء بلس';
  $('stat-chats').textContent = (me.chats_today != null ? me.chats_today : '—') + ' / 5';
  $('stat-premium-days').textContent = st.active ? st.daysLeft : (me.premium_days || 0);
  $('stat-referrals').textContent = me.referrals || 0;
  // تعبئة النموذج
  $('f-nickname').value = me.nickname || '';
  $('f-age').value = me.age || '';
  $('f-country').value = me.country || '';
  $('f-interests').value = interests.join('، ');
}

/* ================= برايميوم ================= */
function renderPremium() {
  var me = state.me;
  var st = me ? premiumStatus(me.premium_until) : { active: false, daysLeft: 0 };
  var badge = $('header-premium-badge');
  if (st.active) badge.classList.remove('hidden'); else badge.classList.add('hidden');
  if (st.active) {
    $('premium-status-title').textContent = '💎 لقاء بلس مفعّل';
    $('premium-status-sub').textContent = 'صالح حتى ' + formatDateAr(st.untilMs) + ' — متبقٍ ' + st.daysLeft + ' يوم';
  } else {
    $('premium-status-title').textContent = 'أنت على الحساب المجاني';
    $('premium-status-sub').textContent = '5 محادثات جديدة باليوم — رقّيها لبلا حدود';
  }
  updateTierPrices();
}

function updateTierPrices() {
  $('price-weekly').textContent = tierPrice('weekly', state.payMethod);
  $('price-monthly').textContent = tierPrice('monthly', state.payMethod);
  $('price-quarterly').textContent = tierPrice('quarterly', state.payMethod);
  $('price-6months').textContent = tierPrice('6months', state.payMethod);
}

/* نص تعليمات الدفع عند فتح التطبيق من زر القائمة (بلا sendData فعال). */
function buyFallbackText() {
  return 'لإتمام الاشتراك افتح التطبيق من داخل البوت: اكتب /discover بالدردشة مع @' + BOT_USERNAME + ' واضغط زر التطبيق، وبعدين اضغط «اشترك الآن» — ورح يكمل الدفع معك بالدردشة.';
}

function buyPremium(tier) {
  if (!canSendData()) {
    showModal('الدفع من داخل البوت 💎', buyFallbackText(), '');
    return;
  }
  var sent = sendToBot({ action: 'buy_premium', tier: tier, method: state.payMethod },
    'اشتراك لقاء بلس',
    'رح يبعت طلب اشتراك (' + TIER_LABELS[tier] + ' — ' + tierPrice(tier, state.payMethod) + ') للبوت، وبيكمل معك الدفع بالدردشة.');
  // sendData الناجح بيغلق التطبيق فوراً؛ لو لسه مفتوح بعد ثانية يعني
  // الإرسال ما تم (فتح من زر القائمة — sendData موجودة كدالة لكنها لا تعمل
  // إلا من زر inline) — نعرض تعليمات /discover بدل الصمت.
  if (sent) {
    setTimeout(function () {
      showModal('الدفع من داخل البوت 💎', buyFallbackText(), '');
    }, 1000);
  }
}

/* ================= دعوة ================= */
function renderInvite() {
  var me = state.me;
  var tgUserId = null;
  try { tgUserId = tg && tg.initDataUnsafe && tg.initDataUnsafe.user ? tg.initDataUnsafe.user.id : null; } catch (e) { /* تجاهل */ }
  var id = (me && me.id) || tgUserId;
  var link = buildInviteLink(id);
  $('invite-link').textContent = link || BOT_URL;
  $('invite-noid').classList.toggle('hidden', !!id);
  $('invite-count').textContent = (me && me.referrals != null) ? me.referrals : '—';
  $('invite-days').textContent = (me && me.premium_days != null) ? me.premium_days : '—';
}

/* ================= تهيئة ================= */
/* يشغّل دالة بعد أول رسم (إطار + مهلة صفر) — لتهيئة الشاشات غير
   الأولى (الألعاب، البروفايل، بلس، الدعوة) بعد ما يشوف المستخدم
   شاشة «اكتشف» فوراً. */
function afterFirstPaint(fn) {
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(function () { setTimeout(fn, 0); });
  } else setTimeout(fn, 0);
}

function applyTheme() {
  try {
    if (!tg) return;
    if (tg.setHeaderColor) tg.setHeaderColor('#150a20');
    if (tg.setBackgroundColor) tg.setBackgroundColor('#150a20');
    var p = tg.themeParams || {};
    if (p.text_color) document.documentElement.style.setProperty('--ink', p.text_color);
    if (p.hint_color) document.documentElement.style.setProperty('--muted', p.hint_color);
  } catch (e) { /* تجاهل */ }
}

function init() {
  var params = parseQueryParams(window.location.search || '');
  state.me = params.me;
  state.candidates = params.candidates;

  // التنقل السفلي
  document.querySelectorAll('.nav-btn').forEach(function (b) {
    b.addEventListener('click', function () { switchScreen(b.getAttribute('data-screen')); });
  });

  // اكتشف
  $('btn-like').addEventListener('click', function () { decideTop(true); });
  $('btn-pass').addEventListener('click', function () { decideTop(false); });
  $('btn-flip').addEventListener('click', function () {
    var c = document.querySelector('#deck .card.top');
    if (c) { c.classList.toggle('flipped'); haptic('light'); }
  });
  $('btn-start-search').addEventListener('click', function () {
    sendToBot({ action: 'start_search' }, 'ابحث عن شريك', 'رح يبعت للبوت طلب بدء مطابقة — وبيرد عليك بالدردشة لما يلاقي لك شريك.');
  });
  $('btn-send-likes').addEventListener('click', function () {
    sendToBot({ action: 'likes', likes: state.liked, passes: state.passed },
      'إرسال الإعجابات', 'رح يبعت إعجاباتك للبوت — وبيحاول يوصلك مع اللي أعجبت فيهم.');
  });
  $('btn-more-search').addEventListener('click', function () {
    sendToBot({ action: 'start_search' }, 'ابحث عن المزيد', 'رح يبعت للبوت طلب مطابقة جديدة.');
  });

  // تنقل الألعاب أولاً — قبل renderDeck، حتى لو فشل عرض الرزم يبقى التنقل شغالاً
  document.querySelectorAll('.game-tile').forEach(function (t) {
    t.addEventListener('click', function () { showGamePanel(t.getAttribute('data-game')); haptic('light'); });
  });
  document.querySelectorAll('[data-back]').forEach(function (b) {
    b.addEventListener('click', function () { showGamePanel(null); });
  });
  try { renderDeck(); } catch (e) { /* لو فشل عرض الرزم، باقي التطبيق يبقى شغالاً */ }

  // الشاشات غير الأولى تُهيَّأ بعد أول رسم (انظر afterFirstPaint)
  afterFirstPaint(function () {
    try { initDaily(); } catch (e) { /* لو فشل تحدي اليوم، باقي الألعاب تبقى شغالة */ }
    renderProfile();
    renderPremium();
    renderInvite();
  });

  // الألعاب
  document.querySelectorAll('.mode-btn').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('.mode-btn').forEach(function (x) { x.classList.remove('active'); });
      b.classList.add('active');
      state.todMode = b.getAttribute('data-mode');
      haptic('light');
    });
  });
  $('btn-tod-new').addEventListener('click', drawTodCard);
  $('btn-tod-share').addEventListener('click', function () {
    if (!state.todCurrent) { showToast('اسحب بطاقة أولاً 🃏'); return; }
    var label = state.todCurrent.kind === 'truth' ? 'صراحة' : 'جرأة';
    var text = '🃏 ' + label + ' من لقاء: ' + state.todCurrent.text + ' — العبها معي على @' + BOT_USERNAME;
    copyText(text, 'تم نسخ البطاقة — الصقها وشاركها 📋');
  });
  $('btn-daily-share').addEventListener('click', function () {
    var text = '🌟 تحدي التوافق اليومي من لقاء: طاقة توافقي اليوم ' + $('daily-score-num').textContent + '% — جرّبها أنت كمان على @' + BOT_USERNAME;
    var url = 'https://t.me/share/url?url=' + encodeURIComponent(BOT_URL) + '&text=' + encodeURIComponent(text);
    window.open(url, '_blank');
  });
  $('btn-daily-partner').addEventListener('click', function () {
    sendToBot({ action: 'daily_challenge' }, 'تحدي التوافق مع شريكك', 'رح يبعت للبوت طلب بدء تحدي التوافق اليومي مع شريكك بالدردشة.');
  });
  $('btn-dice-roll').addEventListener('click', rollDice);
  $('btn-dice-send').addEventListener('click', function () {
    if (!state.diceValue) return;
    sendToBot({ action: 'dice_result', value: state.diceValue },
      'نتيجة النرد', 'رح يبعت نتيجتك (' + state.diceValue + ') للبوت — وبيتحدى شريكك يرمي أعلى منك.');
  });

  // بروفايلي (العرض يُهيَّأ بعد أول رسم — انظر أعلاه)
  $('profile-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var nickname = $('f-nickname').value.trim();
    var ageRaw = $('f-age').value.trim();
    var age = ageRaw ? parseInt(ageRaw, 10) : null;
    if (!nickname) { showToast('اكتب اسمك المستعار أولاً ✏️'); return; }
    if (age !== null && (isNaN(age) || age < 18 || age > 99)) { showToast('العمر لازم يكون بين 18 و 99'); return; }
    sendToBot({
      action: 'update_profile',
      nickname: nickname,
      age: age,
      country: $('f-country').value.trim(),
      interests: $('f-interests').value.trim()
    }, 'حفظ البروفايل', 'رح يبعت تعديلاتك للبوت وبيطبقها على بروفايلك.');
  });

  // برايميوم (العرض يُهيَّأ بعد أول رسم — انظر أعلاه)
  $('btn-premium-back').addEventListener('click', function () { switchScreen('discover'); haptic('light'); });
  document.querySelectorAll('.method-btn').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('.method-btn').forEach(function (x) { x.classList.remove('active'); });
      b.classList.add('active');
      state.payMethod = b.getAttribute('data-method');
      updateTierPrices();
      haptic('light');
    });
  });
  document.querySelectorAll('.tier-buy').forEach(function (b) {
    b.addEventListener('click', function () {
      var tier = b.closest('.tier').getAttribute('data-tier');
      buyPremium(tier);
    });
  });

  // دعوة (العرض يُهيَّأ بعد أول رسم — انظر أعلاه)
  $('btn-invite-copy').addEventListener('click', function () {
    copyText($('invite-link').textContent, 'تم نسخ رابط دعوتك 🎁');
  });
  $('btn-invite-share').addEventListener('click', function () {
    var link = $('invite-link').textContent;
    var text = '💫 تعال نتعرف على لقاء — بوت تعارف ودردشة! سجّل من رابطي وخذ يوم برايميوم هدية 🎁';
    var url = 'https://t.me/share/url?url=' + encodeURIComponent(link) + '&text=' + encodeURIComponent(text);
    window.open(url, '_blank');
  });

  // النافذة البديلة
  $('btn-modal-close').addEventListener('click', hideModal);
  $('modal').addEventListener('click', function (e) { if (e.target === $('modal')) hideModal(); });
  $('btn-modal-copy').addEventListener('click', function () {
    copyText($('modal-payload').textContent, 'تم النسخ ✓');
  });

  // تيليجرام: سكربته async — قد يصل بعد init. نوصّله فور وصوله؛
  // وكل شي فوق شغال بدونه (sendData بيتحول لنافذة بديلة).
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
    parseQueryParams: parseQueryParams,
    compatibilityScore: compatibilityScore,
    seededDailyQuestion: seededDailyQuestion,
    dailyScore: dailyScore,
    pickCard: pickCard,
    rollDiceValue: rollDiceValue,
    buildInviteLink: buildInviteLink,
    premiumStatus: premiumStatus,
    tierPrice: tierPrice,
    backButtonVisible: backButtonVisible,
    buyFallbackText: buyFallbackText,
    getTelegramApp: getTelegramApp,
    detectTelegram: detectTelegram,
    wireTelegram: wireTelegram,
    canSendData: canSendData,
    formatDateAr: formatDateAr,
    normInterests: normInterests,
    decodeParamJSON: decodeParamJSON,
    TRUTH: TRUTH,
    DARE: DARE,
    DAILY_QUESTIONS: DAILY_QUESTIONS,
    DICE_FACES: DICE_FACES
  };
}
