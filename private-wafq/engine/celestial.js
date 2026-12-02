// العائلة د — الهيئة الفلكية والاستنزال (القائمة 25–32، 63) — port of
// ~/workspace/telegram-private-wafq-bot/methods/celestial.py.
// Vanilla ES module, no dependencies.
//
// Core (method 75): the celestial form = the 360° circle divided
// equally over the letters (10 points per letter), starting ا→ح =
// 36 letters. A letter's value at point k for position p is
// p + 36(k−1); each letter's sum = 10p + 1620 (e.g. ا = 1630,
// position 36 = 1980). Repeated letters merge (first + last):
// ا 1630+1910 = 3540 … ح 3680. Final table of 28 letters below.
//   Proof 1: digit-root (jafr) of each of the 28 values, summed = 144.
//   Proof 2: mod-360 remainders (a full multiple gives 360, not 0),
//     summed = 5220 = 14 full cycles + 180 (the circle's middle).
//
// jafr-1 of a division fraction (methods 63/77, pp. 5–6) needs EXACT
// rational arithmetic — JS floats would corrupt the 15-digit display
// rounding. All fraction work below uses BigInt, mirroring Python's
// fractions.Fraction exactly (including the half-up rounding in
// _display_frac). Numbers that reach the public API are plain Numbers;
// only the internal fraction carries BigInts.

import { normalizeArabic } from './jummal.js';
import { digitSum, jafr } from './lib.js';

export { digitSum, jafr };

// --- Shared data from the inventory ---------------------------------------

// جدول المقامات الأربعة (method 68, p. 123): 4 × 9 = 36 cells.
export const MAQAMAT = [
  'ابجدهوزحط',
  'يكلمنسعفص',
  'قرشتثخذضظ',
  'غابجدهوزح',
];
export const MAQAM_NAMES = ['المقام 1', 'المقام 2', 'المقام 3', 'المقام 4'];

// توزيع الحروف على الكواكب التسعة (method 68, p. 124): one letter
// per planet per maqam, in order — first letter worth 4, then 3, 2, 1.
export const PLANETS = [
  ['شمس', 'ايقغ'],
  ['قمر', 'بكرا'],
  ['مريخ', 'جلشب'],
  ['عطارد', 'دمتج'],
  ['مشتري', 'هنثد'],
  ['زهرة', 'وسخه'],
  ['زحل', 'زعذو'],
  ['رأس', 'حفضز'],
  ['ذنب', 'طصظح'],
];

// الترتيب الأبجدي (28 حرفاً) — أساس استخراج الطبع (method 73).
export const ABJAD_ORDER = 'ابجدهوزحطيكلمنسعفصقرشتثخذضظغ';
export const ELEMENTS = ['نار', 'تراب', 'هواء', 'ماء'];
export const ELEMENT_QUALITIES = {
  'نار': ['حار', 'يابس'],
  'تراب': ['بارد', 'يابس'],
  'هواء': ['حار', 'رطب'],
  'ماء': ['بارد', 'رطب'],
};
export const NATURE_FROM_QUALITIES = {
  'حار|يابس': 'نار',
  'بارد|يابس': 'تراب',
  'حار|رطب': 'هواء',
  'بارد|رطب': 'ماء',
};

// الجدول النهائي للهيئة الفلكية (method 75, p. 142): 28 letters.
export const FINAL_TABLE = {
  'ا': 3540, 'ب': 3560, 'ج': 3580, 'د': 3600,
  'ه': 3620, 'و': 3640, 'ز': 3660, 'ح': 3680,
  'ط': 1710, 'ي': 1720, 'ك': 1730, 'ل': 1740,
  'م': 1750, 'ن': 1760, 'س': 1770, 'ع': 1780,
  'ف': 1790, 'ص': 1800, 'ق': 1810, 'ر': 1820,
  'ش': 1830, 'ت': 1840, 'ث': 1850, 'خ': 1860,
  'ذ': 1870, 'ض': 1880, 'ظ': 1890, 'غ': 1900,
};

// أرباع الهيئة (method 76, p. 143).
export const QUARTERS = [[90, 'الشمالية'], [180, 'الجنوبية'],
                         [270, 'الشرقية'], [360, 'الغربية']];

const LETTERS_28 = new Set(ABJAD_ORDER.split(''));

// --- Celestial values ------------------------------------------------------

// Sum of one letter's 10 points at position p: 10p + 1620.
export function pointValue(p) {
  return 10 * p + 1620;
}

// The 10 points of position p: p, p+36, …, p+324.
export function pointSeries(p) {
  return Array.from({ length: 10 }, (_, k) => p + 36 * k);
}

// Derive the final 28-letter table from the point rule (first + last
// for the 8 repeated letters ا–ح, single positions for the rest).
// Must equal FINAL_TABLE exactly — the test checks this.
export function deriveFinalTable() {
  const table = {};
  const first8 = 'ابجدهوزح';
  for (let i = 0; i < 8; i++) {
    const ch = first8[i];
    table[ch] = pointValue(i + 1) + pointValue(29 + i);
  }
  const rest = 'طيكلمنسعفصقرشتثخذضظغ';
  for (let i = 0; i < rest.length; i++) {
    table[rest[i]] = pointValue(9 + i);
  }
  return table;
}

export function celestialValue(letter) {
  const v = FINAL_TABLE[letter];
  if (v === undefined) throw new Error('not a 28-letter alphabet letter: ' + letter);
  return v;
}

// Proof 1: sum of digit-roots of the 28 final values = 144.
export function proofDigitRootSum() {
  return Object.values(FINAL_TABLE).reduce((a, v) => a + jafr(v), 0);
}

// mod-360 remainder; a full multiple gives 360, not 0 (book rule).
export function rem360(v) {
  const r = v % 360;
  return r === 0 ? 360 : r;
}

// Proof 2: sum of mod-360 remainders of the 28 final values = 5220.
export function proofMod360Sum() {
  return Object.values(FINAL_TABLE).reduce((a, v) => a + rem360(v), 0);
}

// --- Letter parsing / winner line (shared by the three extracts) ----------

function parseLetters(text) {
  if (text === null || text === undefined) return { good: [], unknown: [] };
  const norm = normalizeArabic(String(text));
  const good = [];
  const unknown = [];
  for (const ch of norm) {
    if (LETTERS_28.has(ch)) good.push(ch);
    else if (ch.trim() !== '') unknown.push(ch);
  }
  return { good, unknown };
}

function winnerLine(totals, label) {
  const top = Math.max(...Object.values(totals));
  const winners = Object.keys(totals).filter((k) => totals[k] === top);
  if (winners.length === 1) return `${label}: ${winners[0]} (${top})`;
  return `${label} (تعادل): ` + winners.map((w) => `${w} (${top})`).join('، ');
}

// --- Method 27 — استخراج الكوكب -------------------------------------------

export function planetExtract(lettersText) {
  const { good: letters, unknown } = parseLetters(lettersText);
  if (!letters.length) {
    return { text: 'لم تصل حروف صحيحة — أرسل حروفاً من الأبجدية الثمانية والعشرين (مثال: و غ ض د ف).' };
  }
  const totals = Object.fromEntries(PLANETS.map(([name]) => [name, 0]));
  const lines = [];
  for (const ch of letters) {
    const parts = [];
    for (const [name, s] of PLANETS) {
      if (s.includes(ch)) {
        const v = 4 - s.indexOf(ch);
        totals[name] += v;
        parts.push(`${name} ${v}`);
      }
    }
    lines.push(`${ch}: ` + parts.join(' + '));
  }
  lines.push('');
  lines.push('مجاميع الكواكب:');
  for (const [name] of PLANETS) lines.push(`${name}: ${totals[name]}`);
  lines.push('');
  lines.push(winnerLine(totals, 'الكوكب الخفي المسؤول'));
  if (unknown.length) lines.push(`ملاحظة: حروف لم تُحسب: ${unknown.join('')}`);
  return { totals, winner: winnerLine(totals, 'الكوكب الخفي المسؤول'), text: lines.join('\n') };
}

// --- Method 28 — استخراج المقام --------------------------------------------

export const MAQAM_RANK_NAMES = ['آحاد', 'عشرات', 'مئات', 'آلاف'];

export function maqamExtract(lettersText) {
  const { good: letters, unknown } = parseLetters(lettersText);
  if (!letters.length) {
    return { text: 'لم تصل حروف صحيحة — أرسل حروفاً من الأبجدية الثمانية والعشرين (مثال: و غ ض د ف).' };
  }
  const totals = Object.fromEntries(MAQAM_RANK_NAMES.map((n) => [n, 0]));
  const lines = [];
  for (const ch of letters) {
    const parts = [];
    MAQAMAT.forEach((m, i) => {
      if (m.includes(ch)) {
        const v = 9 - m.indexOf(ch);
        totals[MAQAM_RANK_NAMES[i]] += v;
        parts.push(`${MAQAM_RANK_NAMES[i]} ${v}`);
      }
    });
    lines.push(`${ch}: ` + parts.join(' + '));
  }
  lines.push('');
  lines.push('مجاميع المقامات:');
  for (const name of MAQAM_RANK_NAMES) lines.push(`${name}: ${totals[name]}`);
  lines.push('');
  lines.push(winnerLine(totals, 'مقام العمل'));
  if (unknown.length) lines.push(`ملاحظة: حروف لم تُحسب: ${unknown.join('')}`);
  return { totals, winner: winnerLine(totals, 'مقام العمل'), text: lines.join('\n') };
}

// --- Method 29 — استخراج الطبع / الميزان الحساس ----------------------------

export function letterNature(ch) {
  const i = ABJAD_ORDER.indexOf(ch);
  return { element: ELEMENTS[i % 4], value: 7 - Math.floor(i / 4) };
}

export function natureBalance(lettersText) {
  const { good: letters, unknown } = parseLetters(lettersText);
  if (!letters.length) {
    return { text: 'لم تصل حروف صحيحة — أرسل حروفاً من الأبجدية الثمانية والعشرين (مثال: و غ ض د ف).' };
  }
  const qualities = { 'حار': 0, 'بارد': 0, 'رطب': 0, 'يابس': 0 };
  const lines = [];
  for (const ch of letters) {
    const { element, value } = letterNature(ch);
    const [q1, q2] = ELEMENT_QUALITIES[element];
    qualities[q1] += value;
    qualities[q2] += value;
    lines.push(`${ch}: ${element} ${value} (${q1} ${value} + ${q2} ${value})`);
  }
  lines.push('');
  lines.push('مجاميع الجودات:');
  for (const q of ['حار', 'بارد', 'رطب', 'يابس']) lines.push(`${q}: ${qualities[q]}`);
  const hotCold = qualities['حار'] >= qualities['بارد'] ? 'حار' : 'بارد';
  const wetDry = qualities['رطب'] >= qualities['يابس'] ? 'رطب' : 'يابس';
  let tie = '';
  if (qualities['حار'] === qualities['بارد']) tie += ' (تعادل حار/بارد)';
  if (qualities['رطب'] === qualities['يابس']) tie += ' (تعادل رطب/يابس)';
  const nature = NATURE_FROM_QUALITIES[`${hotCold}|${wetDry}`];
  lines.push('');
  lines.push(`الغالبان: ${hotCold} ${qualities[hotCold]} + ${wetDry} ${qualities[wetDry]} = طبع ${nature}${tie}`);
  if (unknown.length) lines.push(`ملاحظة: حروف لم تُحسب: ${unknown.join('')}`);
  return { qualities, nature, hotCold, wetDry, text: lines.join('\n') };
}

// --- Method 30 — الهيئة الفلكية (text) --------------------------------------

export const CELESTIAL_TEXT = (
  'الهيئة الفلكية = الدائرة الفلكية = 360 درجة، تقسم بالتساوي على '
  + 'الحروف (10 نقاط لكل حرف)، وتبدأ من ا إلى ح = 36 حرفاً.\n'
  + 'قيمة الحرف في النقطة k للموضع p هي p + 36(k−1)؛ مثلاً ا: '
  + '1، 37، 73، 109، 145، 181، 217، 253، 289، 325.\n'
  + 'مجموع كل حرف = 10p + 1620؛ مثلاً ا = 1630، وح الموضع 36 = 1980.\n'
  + 'الحروف المكررة تُجمع (الأول + الأخير): ا 1630+1910 = 3540، '
  + 'ب 3560، ج 3580، د 3600، هـ 3620، و 3640، ز 3660، ح 3680.\n'
  + 'الجدول النهائي (28 حرفاً):\n'
  + 'ا 3540، ب 3560، ج 3580، د 3600، هـ 3620، و 3640، ز 3660، ح 3680،\n'
  + 'ط 1710، ي 1720، ك 1730، ل 1740، م 1750، ن 1760، س 1770، ع 1780،\n'
  + 'ف 1790، ص 1800، ق 1810، ر 1820، ش 1830، ت 1840، ث 1850، خ 1860،\n'
  + 'ذ 1870، ض 1880، ظ 1890، غ 1900.\n'
  + 'البرهان 1: تجفير كل قيمة من القيم الـ28 (جمع أرقامها حتى رقم واحد) '
  + 'ومجموعها = 144 = عدد المثلثات في المقام الواحد.\n'
  + 'البرهان 2: إسقاط 360 لكل قيمة (والمضاعف التام يعطي 360 لا 0) '
  + 'ومجموع البواقي = 5220 = 14 دورة كاملة + 180، والنقطة 180 = وسط '
  + 'الدائرة لا تميل لخير ولا شر.'
);

export function celestialForm() {
  return { text: CELESTIAL_TEXT };
}

// --- Method 31 — تطبيق الهيئة على المثال ------------------------------------

export function celestialApply(lettersText) {
  const { good: letters, unknown } = parseLetters(lettersText);
  if (!letters.length) {
    return { text: 'لم تصل حروف صحيحة — أرسل حروفاً من الأبجدية الثمانية والعشرين (مثال: و غ ض د ف).' };
  }
  let total = 0;
  const lines = [];
  for (const ch of letters) {
    const v = FINAL_TABLE[ch];
    total += v;
    lines.push(`${ch}: ${v}`);
  }
  const rem = rem360(total);
  const cycles = (total - rem) / 360;
  const quarter = QUARTERS.find(([limit]) => rem <= limit)[1];
  lines.push(`المجموع: ${total}`);
  lines.push(`إسقاط 360: ${total} − ${cycles}×360 = ${rem}`);
  lines.push(`الهيئة: ${quarter} (${rem})`);
  if (unknown.length) lines.push(`ملاحظة: حروف لم تُحسب: ${unknown.join('')}`);
  return { total, remainder: rem, cycles, quarter, text: lines.join('\n') };
}

// --- Method 32 — حركة الهيئة الفلكية ----------------------------------------

export const JAMALI_GRID = [[2, 9, 4], [7, 5, 3], [6, 1, 8]];
export const JALALI_GRID = [[4, 9, 2], [3, 5, 7], [8, 1, 6]];

export function celestialMotion() {
  return {
    grids: [
      { grid: JAMALI_GRID, total: 15, title: 'مثلث الشمس الجمالي الترابي' },
      { grid: JALALI_GRID, total: 15, title: 'مثلث الشمس الجلالي الترابي' },
    ],
  };
}

// --- جفر 1 للكسر — قواعد ص 5–6 (method 1), exact BigInt arithmetic --------

function gcdBig(a, b) {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) { const t = x % y; x = y; y = t; }
  return x;
}

// Reduced fraction { num, den } as BigInts, den > 0.
function frac(num, den) {
  const g = gcdBig(num, den);
  return { num: num / g, den: den / g };
}

function fracAdd(a, b) {
  return frac(a.num * b.den + b.num * a.den, a.den * b.den);
}

function fractionPeriod(n, d) {
  let r = n % d;
  if (r === 0) return { nonrep: '', rep: '' };
  const seen = new Map();
  const digits = [];
  while (r !== 0 && !seen.has(r)) {
    seen.set(r, digits.length);
    r *= 10;
    digits.push(String(Math.floor(r / d)));
    r %= d;
  }
  if (r === 0) return { nonrep: digits.join(''), rep: '' };
  const i = seen.get(r);
  return { nonrep: digits.slice(0, i).join(''), rep: digits.slice(i).join('') };
}

// Fraction digits in a 15-significant-digit display (as the book
// prints), with exact half-up rounding (no floats).
function displayFrac(n, d) {
  const intPart = Math.floor(n / d);
  const dec = Math.max(0, 15 - String(intPart).length);
  if (dec === 0) return '';
  const scaledNum = BigInt(n) * 10n ** BigInt(dec);
  const scaledDen = BigInt(d);
  const rounded = (2n * scaledNum + scaledDen) / (2n * scaledDen);
  const fracInt = rounded % 10n ** BigInt(dec);
  return String(fracInt).padStart(dec, '0');
}

// جفر 1 لكسر قسمة n على d، بقواعد الكتاب الثلاث (ص 5–6):
//  1. رقم مفرد يتكرر حتى الصفر: يؤخذ حتى التكرار 6 فقط.
//  2. رقم مفرد يتكرر ثم يظهر رقم آخر (من تقريب العرض): يُجمع كل الكسر.
//  3. رقم جماعي (دورة طولها > 1) يتكرر: تؤخذ مجموعة واحدة فقط.
// والكسر المنتهي: مجموع أرقامه. والقسمة الصحيحة: 0.
export function jafr1Fraction(n, d) {
  if (n % d === 0) return 0;
  const { nonrep, rep } = fractionPeriod(n, d);
  if (rep === '') return [...nonrep].reduce((a, c) => a + Number(c), 0);
  if (rep.length === 1) {
    const f = displayFrac(n, d);
    if (f && [...f].every((c) => c === rep)) return 6 * Number(rep);
    if (f) return [...f].reduce((a, c) => a + Number(c), 0);
    return 6 * Number(rep);
  }
  return [...rep].reduce((a, c) => a + Number(c), 0);
}

// جدول قسمة n على 1–9: (القاسم، الصحيح، جفر1، جفر2).
// جفر2 هنا بجمع أرقام الجفر1 مرة واحدة، كما في جداول ص 148.
export function divisionTable(n) {
  const rows = [];
  for (let d = 1; d <= 9; d++) {
    const j1 = jafr1Fraction(n, d);
    rows.push({ d, whole: Math.floor(n / d), j1, j2: digitSum(j1) });
  }
  return rows;
}

// --- Method 63 — استخراج شتم/غتم بكر ودفر -----------------------------------

const ONES_LETTER = { 1: 'ا', 2: 'ب', 3: 'ج', 4: 'د', 5: 'ه', 6: 'و', 7: 'ز', 8: 'ح', 9: 'ط' };
const TENS_LETTER = { 1: 'ي', 2: 'ك', 3: 'ل', 4: 'م', 5: 'ن', 6: 'س', 7: 'ع', 8: 'ف', 9: 'ص' };
const HUNDREDS_LETTER = { 1: 'ق', 2: 'ر', 3: 'ش', 4: 'ت', 5: 'ث', 6: 'خ', 7: 'ذ', 8: 'ض', 9: 'ظ' };

function threeDigitLetters(x) {
  const out = [];
  const h = Math.floor(x / 100);
  const r = x % 100;
  const t = Math.floor(r / 10);
  const o = r % 10;
  if (h) out.push(HUNDREDS_LETTER[h]);
  if (o) out.push(ONES_LETTER[o]);
  if (t) out.push(TENS_LETTER[t]);
  return out;
}

// استنطاق العدد حروفاً (مثال: 17110 = زيغمقي). الميم بعد الغين
// علامة ألوف لا تُحسب حرفاً.
export function nutqCelestial(n) {
  if (n < 1000) return threeDigitLetters(n).join('');
  const t = Math.floor(n / 1000);
  const r = n % 1000;
  return [...threeDigitLetters(t), 'غ', 'م', ...threeDigitLetters(r)].join('');
}

// حساب ص 149 من أربعة مجاميع: (أ) a+b وa+d، (ب) c+b وc+d.
export function shatmStep(a, b, c, d) {
  const h1 = jafr(a + b) + jafr(a + d);
  const h2 = jafr(c + b) + jafr(c + d);
  return { h1, h2, h: h1 + h2 };
}

export function shatm(kar, dafr) {
  const karRows = divisionTable(kar);
  const dafrRows = divisionTable(dafr);
  const sum = (rows, key) => rows.reduce((a, r) => a + r[key], 0);
  const karInt = sum(karRows, 'whole');
  const karJ1 = sum(karRows, 'j1');
  const karJ2 = sum(karRows, 'j2');
  const dafrInt = sum(dafrRows, 'whole');
  const dafrJ1 = sum(dafrRows, 'j1');
  const dafrJ2 = sum(dafrRows, 'j2');
  const { h1, h2, h } = shatmStep(karJ1, karJ2, dafrJ1, dafrJ2);
  const totalInt = karInt + dafrInt;
  const shatmValue = totalInt + h;

  let hCorrected;
  let shatmCorrected;
  let correctedNote;
  if (kar === 5228 && dafr === 813) {
    // Book example with the PRINTED totals (كر 220/59، دفر 81/45).
    hCorrected = jafr(220 + 59) + jafr(81 + 45);
    shatmCorrected = 17083 + hCorrected;
    correctedNote = 'الشتم المصحح (حسب الجرد): (أ) 220+59=279 (جفرها 9)؛ (ب) 81+45=126 (جفرها 9)؛ المجموع 18؛ الشتم = 17083+18 = 17101 (نطقها: زيغمقا). والكتاب نفسه يطبع الشتم 17110 (زيغمقي) — مبني على مجموع جفر2 لكر المطبوع 59 وعلى التقاطع.';
  } else {
    hCorrected = jafr(karJ1 + karJ2) + jafr(dafrJ1 + dafrJ2);
    shatmCorrected = totalInt + hCorrected;
    correctedNote = `الشتم المصحح (فكّ التقاطع): ${shatmCorrected} (نطقها: ${nutqCelestial(shatmCorrected)})`;
  }

  const lines = [];
  for (const [label, n, rows, tInt, tJ1, tJ2] of [
    ['كر', kar, karRows, karInt, karJ1, karJ2],
    ['دفر', dafr, dafrRows, dafrInt, dafrJ1, dafrJ2],
  ]) {
    lines.push(`جدول قسمة ${label} (${n}) على 1–9:`);
    lines.push('÷ | الصحيح | جفر1 | جفر2');
    for (const row of rows) lines.push(`${row.d} | ${row.whole} | ${row.j1} | ${row.j2}`);
    lines.push(`المجموع | ${tInt} | ${tJ1} | ${tJ2}`);
    lines.push('');
  }
  lines.push('حساب الشتم (ص 149):');
  lines.push(`(أ) ${karJ1}+${karJ2}=${karJ1 + karJ2} (جفرها ${jafr(karJ1 + karJ2)})، ${karJ1}+${dafrJ2}=${karJ1 + dafrJ2} (جفرها ${jafr(karJ1 + dafrJ2)}) → حاصل الجفرين = ${h1}`);
  lines.push(`(ب) ${dafrJ1}+${karJ2}=${dafrJ1 + karJ2} (جفرها ${jafr(dafrJ1 + karJ2)})، ${dafrJ1}+${dafrJ2}=${dafrJ1 + dafrJ2} (جفرها ${jafr(dafrJ1 + dafrJ2)}) → حاصل الجفرين = ${h2}`);
  lines.push(`المجموع: ${h1}+${h2} = ${h}`);
  lines.push(`الشتم ببنية ص 149 وبقيم القاعدة = ${totalInt}+${h} = ${shatmValue} (نطقها: ${nutqCelestial(shatmValue)})`);
  lines.push('');
  lines.push(correctedNote);
  return {
    karRows, dafrRows,
    karTotals: { int: karInt, j1: karJ1, j2: karJ2 },
    dafrTotals: { int: dafrInt, j1: dafrJ1, j2: dafrJ2 },
    h1, h2, h, shatm: shatmValue,
    hCorrected, shatmCorrected,
    nutq: nutqCelestial(shatmValue),
    nutqCorrected: nutqCelestial(shatmCorrected),
    text: lines.join('\n'),
  };
}
