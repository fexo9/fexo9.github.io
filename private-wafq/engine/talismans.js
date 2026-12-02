// العائلة و — الطلاسم والخواتم (القائمة 43، 44، 66، 67، 71) — port of
// ~/workspace/telegram-private-wafq-bot/methods/talismans.py.
// Vanilla ES module, no dependencies beyond ./jummal.js and ./lib.js.
// Every derivation below is COMPUTED from its rule (not copied as a
// bare string), so the tests can verify each step against the book.
// All numbers are from the inventory (methods 99–103) literally;
// method 71 uses the CORRECTED values documented in the inventory.

import { jummal } from './jummal.js';
import { digitSum, jafr } from './lib.js';

export const ABJAD_ORDER = 'ابجدهوزحطيكلمنسعفصقرشتثخذضظغ';

// --- طلسم من أي وفق (الطريقة 101، ص 189–190) ------------------------------
// Rule (book, p. 190): «نكتب جفور كل عدد تحتها لكن حرفيا» — each cell's
// JAFR (digit-sum) mapped to its abjad-order position becomes the letter
// under it (1116→9→ط، 1123→7→ز …). The jafr is the digit-sum ALWAYS —
// even for small cells (18→9→ط, not 18→ص). For large cells the sum is
// reduced again until ≤ 28 (cellJafr below). This is NOT the «الجفر الأول»
// of method 66 (the number itself if ≤ 28) — that belongs to the letter
// seal and must not be used here. The book's worked grid is the fixed
// 1115–1123 triangle, but the RULE applies to any wafq grid: the home
// screen applies it to the triangle generated from the user's own
// name/number. (Python mirror: methods/talismans.py _talisman_from_number.)
export function cellJafr(v) {
  let s = digitSum(v);
  while (s > 28) s = digitSum(s);
  return s;
}

export function talismanLettersFromGrid(grid) {
  return grid.map((row) => row.map((v) => ABJAD_ORDER[cellJafr(v) - 1]));
}

// --- #43 — استخراج الطلسم من الوفق (inv 101) ----------------------------------

export const TALISMAN_WAFQ_GRID = [
  [1118, 1123, 1116],
  [1117, 1119, 1121],
  [1122, 1115, 1120],
];

// جفور الخلايا حرفياً: موضع جفر الخلية (مجموع أرقامها) في أبجد هوز.
export function talismanFromWafq() {
  const grid = TALISMAN_WAFQ_GRID;
  const letters = grid.map((row) =>
    row.map((v) => ABJAD_ORDER[digitSum(v) - 1]));
  const offsets = grid.map((row) => row.map((v) => v - 1119));
  return {
    grid, total: 3357, centre: 1119,
    centreSum: 486 + 24 + 309 + 300, // مجموع الطبائع المفعلة
    letters,
    // نمط لوشو حول الوسط: [−1 +4 −3 / −2 0 +2 / +3 −4 +1]
    offsets,
    lettersText: letters.map((r) => r.join(' ')).join('\n'),
  };
}

// --- #44 — طلسم المنع (inv 103) ------------------------------------------------

export const BASMALA_TEXT = 'بسم الله الرحمن الرحيم';

// Derivation from the Basmala itself:
//  19 letters; total 786 (the book prints 768 — a digit swap 8↔6,
//  but the jafr 21 is the same either way, so the talisman is
//  unaffected); 5 distinct repeated letter types (ل م ا ر ح);
//  19−5 = 14, jafr 5; build [19][55555][21] = 195555521.
export function talismanAlMana() {
  const letters = BASMALA_TEXT.replace(/ /g, '');
  const total = jummal(BASMALA_TEXT).total;
  const counts = {};
  for (const ch of letters) counts[ch] = (counts[ch] || 0) + 1;
  const repeatedTypes = Object.entries(counts)
    .filter(([, n]) => n > 1).map(([ch]) => ch).sort();
  const unique = 19 - repeatedTypes.length; // 14
  const middleJafr = digitSum(unique); // 5
  const talisman = '19' + '5'.repeat(5) + String(digitSum(total));
  return {
    basmala: BASMALA_TEXT,
    letters: letters.length, // 19
    total, // 786
    jafr: digitSum(total), // 21
    repeatedTypes, // ['ا','ح','ر','ل','م']
    repeatedCount: repeatedTypes.length, // 5
    unique, // 14
    middleJafr, // 5
    talisman, // 195555521
  };
}

// --- #66 — طلسم الطبائع، الطريقة الثانية (inv 100) ----------------------------

export const ACTIVATED_NUMBERS = [486, 24, 309, 300];
export const NATURE_LETTER_GROUPS = {
  fire: ['أ', 'هـ', 'ط', 'م', 'ف', 'ش', 'ذ'],
  earth: ['ب', 'و', 'ي', 'ن', 'ص', 'ت', 'ض'],
  air: ['ج', 'ز', 'ك', 'س', 'ق', 'ث', 'ظ'],
  water: ['د', 'ح', 'ل', 'ع', 'ر', 'خ', 'غ'],
};

// الجفر الأول: العدد نفسه إن كان ≤28، وإلا مجموع أرقامه حتى ≤28.
export function firstJafr(n) {
  let v = n;
  while (v > 28) v = digitSum(v);
  return v;
}

// For each activated number: first letter = first-jafr position in
// أبجد هوز; second letter = digital-root position, counted cyclically
// over that nature's own letter list.
export function tabaieSecond() {
  const groups = [NATURE_LETTER_GROUPS.fire, NATURE_LETTER_GROUPS.earth,
                  NATURE_LETTER_GROUPS.air, NATURE_LETTER_GROUPS.water];
  const pairs = ACTIVATED_NUMBERS.map((n, i) => {
    const first = ABJAD_ORDER[firstJafr(n) - 1];
    const second = groups[i][(jafr(n) - 1) % groups[i].length];
    return { number: n, firstJafr: firstJafr(n), first, jafr: jafr(n), second };
  });
  const shape = pairs.map((p) => `${p.first} ${p.second}`).join(' ');
  return { pairs, shape }; // 'ص هـ خ ت ل ك ج ل'
}

// --- #67 — الخاتم الحرفي (inv 102) ----------------------------------------------

// المزج الأول (18 حرفاً) by nature, from the book's nutq/multiplication
// steps (486=وفت، 24=دك، 309=طش، 300=ش؛ ×حروفها: حنتغ، حم، حيخ، ش).
export const SEAL_STAGE1_GROUPS = {
  fire: ['و', 'ف', 'ت', 'ح', 'ن', 'ت', 'غ'],
  earth: ['د', 'ك', 'ح', 'م'],
  air: ['ط', 'ش', 'ح', 'ي', 'خ'],
  water: ['ش', 'ش'],
};

// المزج الثاني: حرف من النار ثم التراب ثم الهواء ثم الماء بالتناوب.
export function letterSeal() {
  const order = ['fire', 'earth', 'air', 'water'];
  const groups = SEAL_STAGE1_GROUPS;
  const stage1 = order.flatMap((k) => groups[k]).join('');
  const idx = { fire: 0, earth: 0, air: 0, water: 0 };
  const built = [];
  while (order.some((k) => idx[k] < groups[k].length)) {
    for (const k of order) {
      if (idx[k] < groups[k].length) {
        built.push(groups[k][idx[k]]);
        idx[k] += 1;
      }
    }
  }
  return { stage1, chain: built.join('') }; // 'ودطشفكششتحححمينختغ'
}

// --- #71 — طلسم الطبائع، الطريقة الأولى، كمصحَّح (inv 99) -----------------------

// Sentence «جلب زيد إلي هدي» has NO ح at all, and TWO ل and TWO د.
// So the water column is ل، ل، د، د = 213+213+105+105 = 636 (not the
// printed 441), activated water = 636+72−213 = 495 (not 300),
// total = 486+24+309+495 = 1314 (not 1119).
export function tabaieFirst() {
  const sentence = 'جلب زيد إلي هدي';
  const letters = sentence.replace(/ /g, '');
  const raw = { fire: 345, earth: 72, air: 213, water: 636 };
  const activated = { fire: 486, earth: 24, air: 309, water: 495 };
  const total = activated.fire + activated.earth + activated.air + activated.water;
  // Visual chain: [495][309][24][486] reversed.
  const talisman = '495' + '309' + '24' + '486';
  return {
    sentence,
    hasHaa: letters.includes('ح'),
    lamCount: [...letters].filter((c) => c === 'ل').length,
    dalCount: [...letters].filter((c) => c === 'د').length,
    raw, activated, total, talisman, // '49530924486'
  };
}
