// العائلة ز — حسابات واستخراجات (القائمة 9، 10، 11، 15، 16، 17، 18،
// 19، 21، 22، 45، 51، 52، 53، 54، 56، 65) — port of
// ~/workspace/telegram-private-wafq-bot/methods/calculators.py.
// Vanilla ES module, no dependencies beyond ./jummal.js, ./hidden.js,
// ./lib.js.
//
// NOTE on number size: Python integers are arbitrary-precision; JS
// Numbers are exact only up to 2^53. All book examples here stay far
// below that (the largest, القوة الكلية for جسد 53, is 81,180,100,000).
// Inputs far beyond the book's range (e.g. جسد > ~5000) would lose
// exactness in sixPowers — see the report for the exact bound.
// Everything else in this module is exact for any realistic input.

import { ABJAD, jummal, normalizeArabic } from './jummal.js';
import { digitSum, jafr, lineSums, parseIntArabic } from './lib.js';
import { generateHiddenTriangle } from './hidden.js';

export { digitSum, jafr };

// --- Shared helpers ---------------------------------------------------------

// جفور العدد: مجموع سلسلة مجاميع أرقامه حتى رقم واحد.
// مثال: 11194575 ← 33 ← 6، فجفوره = 33+6 = 39.
// Differs from jafr (the digital root alone: 6).
export function jafour(n) {
  let s = digitSum(n);
  let total = 0;
  for (;;) {
    total += s;
    if (s < 10) break;
    s = digitSum(s);
  }
  return total;
}

export const ABJADI_ORDER = ['ا', 'ب', 'ج', 'د', 'ه', 'و', 'ز', 'ح', 'ط', 'ي', 'ك',
  'ل', 'م', 'ن', 'س', 'ع', 'ف', 'ص', 'ق', 'ر', 'ش', 'ت',
  'ث', 'خ', 'ذ', 'ض', 'ظ', 'غ'];

// الحرف رقم k في الترتيب الأبجدي (1=ا … 28=غ)؛ الباقي 0 = 28.
export function letter28(k) {
  const r = Number(k) % 28;
  return r === 0 ? ABJADI_ORDER[27] : ABJADI_ORDER[r - 1];
}

const VALUE_TO_LETTER = Object.fromEntries(
  Object.entries(ABJAD).map(([ch, v]) => [v, ch]));

// نطق العدد بالجمل: حروف خاناته من الآحاد صعوداً.
// مثال: 15 = هي، 36 = ول، 48 = حم. والكتاب ينطق 24 «كد» لا «دك»
// — يُعاد كما ورد. Returns null if a non-units/tens/hundreds digit
// place has no single letter.
export function nutq(n) {
  if (n === 0) return '';
  if (n === 24) return 'كد';
  const out = [];
  const digits = String(Math.trunc(n)).split('').reverse();
  for (let i = 0; i < digits.length; i++) {
    const v = Number(digits[i]) * 10 ** i;
    if (v === 0) continue;
    const ch = VALUE_TO_LETTER[v];
    if (ch === undefined) return null;
    out.push(ch);
  }
  return out.join('');
}

// مجموعات حروف الطبائع السبعة (method 36) — الترتيب 1–7.
export const NATURE_GROUPS = {
  nari: ['ا', 'ه', 'ط', 'م', 'ف', 'ش', 'ذ'],     // حار + يابس
  turabi: ['ب', 'و', 'ي', 'ن', 'ص', 'ت', 'ض'],   // بارد + يابس
  hawa: ['ج', 'ز', 'ك', 'س', 'ق', 'ث', 'ظ'],     // حار + رطب
  ma: ['د', 'ح', 'ل', 'ع', 'ر', 'خ', 'غ'],      // بارد + رطب
};

// ملك من مجموع N (القاعدة العامة، method 42): جفورة N، إسقاط 28-28
// للجفورة، النطق = N mod الجفورة، (النطق+الجفور) mod 7 يختار حرفاً
// من مجموعة الطبع، والاسم = حرف المجموعة + حرف الإسقاط + النطق + «ال».
export function kingFor(n, group) {
  const jf = jafour(n);
  const letter = letter28(jf);
  const rem = n % jf;
  const nq = nutq(rem) ?? '';
  let r = (rem + jf) % 7;
  if (r === 0) r = 7;
  return group[r - 1] + letter + nq + 'ال';
}

// --- #10 جسد/روح/نفس/قلب/عقل/قوتان ------------------------------------------

export function sixPowers(n) {
  if (!Number.isInteger(n) || n <= 0) {
    throw new Error('n must be a positive integer');
  }
  const ruh = n * n;
  const nafs = ruh * 3;
  const qalb = ruh * 4;
  const aql = (n + ruh + nafs + qalb) * 4;
  const qNat = aql * aql;
  const qKul = qNat * 10;
  return { jasad: n, ruh, nafs, qalb, aql, qNat, qKul };
}

// Accepts a word (its jummal total is the jasad) or a number string,
// exactly like Python _six_powers (parse_int first, else jummal).
export function sixPowersFromWord(word) {
  const raw = String(word ?? '').trim();
  let n = parseIntArabic(raw);
  if (n === null) n = jummal(raw).total;
  return sixPowers(n);
}

export function sixPowersText(word) {
  const p = sixPowersFromWord(word);
  return `جسد ${p.jasad}:\n`
    + `الروح = ${p.jasad}×${p.jasad} = ${p.ruh}\n`
    + `النفس = الروح×3 = ${p.nafs}\n`
    + `القلب = الروح×4 = ${p.qalb}\n`
    + `العقل = (الجسد+الروح+النفس+القلب)×4 = ${p.aql}\n`
    + `القوة الطبيعية = العقل×نفسه = ${p.qNat}\n`
    + `القوة الكلية = القوة الطبيعية×10 = ${p.qKul}`;
}

// --- #11 تصريف العمل ---------------------------------------------------------

export const TASARIF_ELEMENTS = { 1: 'ناري', 2: 'ترابي', 3: 'هوائي', 0: 'مائي' };

// روح ÷ 4: الباقي 1 ناري، 2 ترابي، 3 هوائي، 0 مائي.
export function tasrifAmal(ruh) {
  const rem = ruh % 4;
  return { ruh, remainder: rem, element: TASARIF_ELEMENTS[rem] };
}

// --- #15 الأعداد العنصرية (ثابتة) ---------------------------------------------

export const ELEMENTAL_NUMBERS = [
  { name: 'النار', parts: [10421, 10424, 10422], total: 31267 },
  { name: 'الهواء', parts: [152843, 152849, 152848], total: 458540 },
  { name: 'التراب', parts: [1346, 1352, 1347], total: 4045 },
  { name: 'الماء', parts: [143774, 143772, 143768], total: 431314 },
];

// --- #16 نص القسم (ثابت، كما ورد) ---------------------------------------------

export const OATH_TEXT = ('الله اكبر ببسم الله بحق جامع شهيد ٣ جامع شهيد دائم شهيد جامع '
  + 'اقسم عليك ايها الملك الكريم المستخرج من هذا الوفق الكريم '
  + 'غرحمولحائيل الحاكم بامر الله علي الملوك الكرام المستخرجين من هذا '
  + 'الوفق الكريم فكهيال و ضهطال و كغكدال و خدطال بتوكيلهم بفتح ابواب '
  + 'الرزق لفلان بن فلانه وتيسير الحصول علي العمل له بامر الله رب الملك '
  + 'والملكوت والعزة والجبروت هيا ٢ باذن مصرف الكل توكلوا ٢ نفذوا ٢ '
  + 'ما طلبته واروني علامات التوكل وبراهين التنفيذ "وإنه لقسم لو تعلمون '
  + 'عظيم إن كانت إلا صيحة واحدة فإذا هم جميع لدينا محضرون" عجلوا ٢ '
  + 'الساعة ٢ حالا ٢ بارك الله فيكم وعليكم');

// --- #17 أسماء القسم ----------------------------------------------------------

const OATH_NAMES = { 1: 'جامع', 5: 'دائم', 0: 'شهيد' };
const TURABI_GROUP = ['ج', 'ل', 'ر', 'غ', 'د', 'م', 'ش'];

export function oathName(n) {
  const jf = jafour(n);
  const rem = n % jf;
  const r7 = rem % 7;
  const name = OATH_NAMES[r7];
  if (name !== undefined) return { number: n, jafour: jf, remainder: rem, r7, name };
  const letter = TURABI_GROUP[r7 - 1];
  return { number: n, jafour: jf, remainder: rem, r7, name: null, letter,
    note: 'والكتاب لا يسمّي اسماً لهذا الباقي (الأسماء عنده: 1 جامع، 5 دائم، 0 شهيد).' };
}

// The nine book numbers and their oath names.
export const OATH_NAME_EXAMPLES = [
  [75980513, 'جامع'], [8757596, 'شهيد'], [12651355, 'شهيد'],
  [13621433, 'شهيد'], [26272788, 'جامع'], [35030384, 'شهيد'],
  [46711661, 'دائم'], [61303172, 'شهيد'], [72984449, 'جامع'],
];

// --- #18 استخراج الأعوان (الملوك الأربعة) -------------------------------------

export function fourKings({ nari, turabi, hawa, ma }) {
  const rows = [
    ['الناري', nari, NATURE_GROUPS.nari, 'أعلى الوفق'],
    ['الترابي', turabi, NATURE_GROUPS.turabi, 'يمين الوفق'],
    ['الهوائي', hawa, NATURE_GROUPS.hawa, 'شمال الوفق'],
    ['المائي', ma, NATURE_GROUPS.ma, 'أسفل الوفق'],
  ];
  const kings = {};
  const lines = ['الملوك الأربعة (الأعوان):'];
  for (const [title, n, group, place] of rows) {
    const jf = jafour(n);
    const rem = n % jf;
    const name = kingFor(n, group);
    kings[title] = name;
    lines.push(`${title} (${place}): المجموع ${n}، جفوره ${jf}، `
      + `إسقاط 28 = ${letter28(jf)}، النطق ${rem} = `
      + `«${nutq(rem) ?? ''}» → ${name}`);
  }
  return { kings, text: lines.join('\n') };
}

// Book example: 11194575 فكهيال، 11437941 ضهطال،
// 9000932 كغكدال، 6320617 خدطال.
export const FOUR_KINGS_EXAMPLE = {
  nari: 11194575, turabi: 11437941, hawa: 9000932, ma: 6320617,
};

// --- #19 أعداد التلاوات ------------------------------------------------------

export const TILAWA_GRID = [[3650411, 1213432, 3893753],
                            [1213420, 3893759, 3650417],
                            [3893765, 3650405, 1213426]];

// All four cases computed from the grid (not copied as bare numbers):
//  1) digital root of each cell → 42;  2) each cell mod 63 → 339;
//  3) 339×2 + (diag ↘ cells mod 60) + (diag ↙ cells mod 39) = 869;
//  4) each cell mod 5 (0 counts as 5) → area 28, diags 6 and 12,
//     total 2×28+18 = 74; جفرا 74 هما 11 و2 — الرقم 869 يُتلى 13 يوماً.
export function recitationCounts() {
  const grid = TILAWA_GRID;
  const flat = grid.flat();
  const case1 = flat.reduce((a, v) => a + jafr(v), 0);
  const case2 = flat.reduce((a, v) => a + (v % 63), 0);
  const d1 = [grid[0][0], grid[1][1], grid[2][2]];
  const d2 = [grid[0][2], grid[1][1], grid[2][0]];
  const d1Sum = d1.reduce((a, b) => a + b, 0); // 8757596
  const d2Sum = d2.reduce((a, b) => a + b, 0); // 11681277
  const d1Mod60 = d1.reduce((a, v) => a + (v % 60), 0); // 116
  const d2Mod39 = d2.reduce((a, v) => a + (v % 39), 0); // 75
  const case3 = case2 * 2 + d1Mod60 + d2Mod39; // 869
  const mod5 = grid.map((row) => row.map((v) => (v % 5) || 5));
  const case4Area = mod5.flat().reduce((a, b) => a + b, 0); // 28
  const case4D1 = mod5[0][0] + mod5[1][1] + mod5[2][2]; // 6
  const case4D2 = mod5[0][2] + mod5[1][1] + mod5[2][0]; // 12
  const case4 = 2 * case4Area + case4D1 + case4D2; // 74
  return {
    grid, case1, case2, case3, case4,
    d1Sum, d2Sum, d1Mod60, d2Mod39,
    case4Area, case4D1, case4D2,
    days: 13,
  };
}

// --- #21 استخراج الجسد من لفظ الجلالة ----------------------------------------

export function jasadFromWord(word) {
  const raw = String(word ?? '').trim();
  const letters = [...normalizeArabic(raw)].filter((ch) => ch in ABJAD);
  if (!letters.length) {
    throw new Error('أرسل كلمة عربية (مثال: الله).');
  }
  const n = letters.length;
  const m = new Set(letters).size;
  const jasad = n + n * m;
  const grid = generateHiddenTriangle(jasad);
  const s = lineSums(grid);
  return {
    word: raw, letters: n, distinct: m, jasad, grid, total: jasad,
    diagDown: s.diagDown,
    text: `جسد «${raw}»: ${n} حروف، ${m} مميزة بعد حذف المكرر — ${n} + ${n}×${m} = ${jasad}.`,
    note: `الوفق (بالقاعدة الخفية): الصفوف والأعمدة والقطر ↙ = ${jasad}، والقطر ↘ = ${s.diagDown} = 3×القطب (${grid[1][1]}).`,
  };
}

// --- #22 أهل الخير وأهل الشر --------------------------------------------------

export const BADUH_GRID = [[4, 15, 2], [3, 5, 13], [14, 1, 6]];
export const AJHAZT_GRID = [[8, 15, 4], [6, 10, 11], [13, 2, 12]];

function corners(g) {
  return g[0][0] + g[0][2] + g[2][0] + g[2][2];
}
function cross(g) {
  return g[0][1] + g[1][0] + g[1][1] + g[1][2] + g[2][1];
}

export function goodEvilFolk() {
  return {
    baduh: { corners: corners(BADUH_GRID), cross: cross(BADUH_GRID) }, // 26, 37
    ajhazt: { corners: corners(AJHAZT_GRID), cross: cross(AJHAZT_GRID) }, // 37, 44
    good: [26, 37],
    evil: [37, 44],
  };
}

// --- #45 غتم الدائرة ----------------------------------------------------------

export function ghatmCircle({ kar, dafr, j1Kar, j2Kar, j1Dafr, j2Dafr }) {
  const a = jafr(j1Kar);
  const b = jafr(j1Dafr);
  const c = jafr(j2Kar);
  const d = jafr(j2Dafr);
  const parts = [jafr(a + c), jafr(a + d), jafr(b + c), jafr(b + d)];
  const kasrayn = parts.reduce((x, y) => x + y, 0);
  const sahih = kar + dafr;
  return { a, b, c, d, parts, kasrayn, sahih, ghatm: sahih + kasrayn };
}

// --- #51 الأس وثلث القطب -------------------------------------------------------

export function assThird(pole, ghaya) {
  const rem = pole % 3;
  const add = rem !== 0 ? rem : 3;
  const j1 = digitSum(ghaya);
  const s = j1 + add;
  const j2 = digitSum(s);
  const total = j1 + add + j2;
  const ass = jafr(total);
  const q = Math.floor(pole / 3);
  const r = pole % 3;
  const third = r !== 0 ? q + r : q - 1;
  return { pole, ghaya, ass, third, j1, add, j2, total };
}

// --- #52 حروف الزجر ------------------------------------------------------------

// الجمل الفعلي النفسي (method 36): الجمل العادي ×90،
// إلا ز/ح/ط فهي 624/714/804 لا 630/720/810.
export const FA3LI = {
  'ا': 90, 'ب': 180, 'ج': 270, 'د': 360, 'ه': 450, 'و': 540,
  'ز': 624, 'ح': 714, 'ط': 804, 'ي': 900, 'ك': 1800, 'ل': 2700,
  'م': 3600, 'ن': 4500, 'س': 5400, 'ع': 6240, 'ف': 7140,
  'ص': 8040, 'ق': 9000, 'ر': 18000, 'ش': 27000, 'ت': 36000,
  'ث': 45000, 'خ': 54000, 'ذ': 62400, 'ض': 71400, 'ظ': 80400,
  'غ': 90000,
};
const ZAJR_LINES = { 1: 'بدوح', 2: 'يلنعص', 3: 'رتخض', 4: 'غ' };
const LOSHU_LTR = [[2, 9, 4], [7, 5, 3], [6, 1, 8]];

export function zajrLetters(sentence) {
  const raw = String(sentence ?? '').trim();
  const letters = [...normalizeArabic(raw)].filter((ch) => ch in FA3LI);
  if (!letters.length) {
    throw new Error('أرسل جملة الطلب كاملة.');
  }
  const housePos = {};
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) housePos[LOSHU_LTR[i][j]] = [i, j];
  }
  const grid = [['', '', ''], ['', '', ''], ['', '', '']];
  const maqams = [];
  for (let k = 0; k < 9; k++) {
    const vals = [];
    for (let i = k; i < letters.length; i += 9) vals.push(letters[i]);
    const tot = vals.reduce((a, ch) => a + FA3LI[ch], 0);
    let lineNo = tot % 4;
    if (lineNo === 0) lineNo = 4;
    let idx = tot % 5;
    if (idx === 0) idx = 5;
    const line = ZAJR_LINES[lineNo];
    const letter = line[(idx - 1) % line.length];
    maqams.push({ maqam: k + 1, letters: vals.join(''), total: tot, lineNo, line, index: idx, letter });
    const [i, j] = housePos[k + 1];
    grid[i][j] = letter;
  }
  return { maqams, grid };
}

// --- #53 الملك الحاكم ----------------------------------------------------------

export function rulingKing(area) {
  const jf = jafour(area);
  const l1 = letter28(jf);
  const nq1 = nutq(jf) ?? '';
  const part1 = l1 + nq1;
  const rem = area % jf;
  const nq2 = nutq(rem) ?? '';
  const l2 = letter28(rem);
  const part2 = nq2 + l2;
  const s = rem + jf;
  const l3 = letter28(s);
  const name = l3 + part1 + part2 + 'ائيل';
  return {
    area, jafour: jf, letter1: l1, nutq1: nq1, part1,
    remainder: rem, nutq2: nq2, letter2: l2, part2,
    sum: s, letter3: l3, name,
  };
}

// --- #65 استخراج الأملاك ---------------------------------------------------------

export function amlakName(n) {
  if (!Number.isInteger(n) || n <= 0) {
    throw new Error('n must be a positive integer');
  }
  const units = n % 10;
  const tens = Math.floor(n / 10) % 10;
  const hund = Math.floor(n / 100) % 10;
  const k = Math.floor(n / 1000);
  const parts = [];
  if (units) parts.push(VALUE_TO_LETTER[units]);
  if (tens) parts.push(VALUE_TO_LETTER[tens * 10]);
  if (hund) parts.push(VALUE_TO_LETTER[hund * 100]);
  if (k === 1) {
    parts.push('غ');
  } else if (k > 1) {
    const digits = String(k).split('').reverse();
    digits.forEach((d, i) => {
      const v = Number(d) * 10 ** i;
      if (v) parts.push(VALUE_TO_LETTER[v]);
    });
    parts.push('غ');
  }
  return parts.join('');
}

export const AMLAK_EXAMPLES = [
  [11354, 'دنشايغ'], [14786, 'وفذديغ'], [567, 'زسث'],
  [1927, 'زكظغ'], [7393, 'جصشزغ'], [5677, 'زعخهغ'],
  [3854, 'دنضجغ'], [16446, 'ومتويغ'],
];

// --- #56 الوفق المسبّح (ثابت) ---------------------------------------------------

export const MUSABBIH_GRID = [[36, 75, 18], [27, 45, 57], [66, 9, 54]];
export const MUSABBIH_NAMES = {
  36: 'اله', 75: 'محيي ابد', 18: 'حي', 27: 'هادي ابد',
  45: 'الجواد', 57: 'مجيد', 66: 'الله', 9: 'ط', 54: 'مودد',
};
