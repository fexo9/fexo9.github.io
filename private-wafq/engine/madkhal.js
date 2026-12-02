// المدخل المستقيم — طريقة الشيخ الزعري (موضوع منتديات الشيخ الشاذلي
// رقم 1748) — port of ~/workspace/wafq-book/madkhal_mustaqim.py,
// base triangle (circle 1) ONLY. Vanilla ES module, no deps.
//
// Standalone method — no book rules at all. Rules (from the topic):
//   pole: divisible by 3 → a third, else the number itself (centre cell).
//   side = 3 × pole. Split side by 15 → quotient + remainder (الجبر).
//   key = quotient × nature denominator + remainder
//         (circle 1: نار 1، تراب 2، هواء 3، ماء 4).
//   step/fraction from (pole − key) ÷ 4: life step = floor, fraction =
//   remainder; prison step = floor + 1 when a fraction exists.
//   sorted cells: arithmetic progression from the key with step `step`,
//   the fraction ±applied at sorted positions 4 and 7 (+ in life,
//   − in prison). Arranged by the Lo Shu rank map, each nature in its
//   own orientation so the key lands in its house (نار الكرسي أسفل
//   الوسط، تراب القلم يسار الوسط، هواء اللوح يمين الوسط، ماء العرش
//   أعلى الوسط).
//
// Honest notes (from the study, GAPS):
//   - water-129: computed step is 0 with fraction 2, but the topic's
//     published grid has step 1. This module follows the RULE (step 0
//     — the resulting grid is fully magic); WATER_129_NOTE is surfaced
//     by the caller for n = 129.
//   - key > pole has no rule in the topic: it throws (the caller shows
//     the plain «لا يمكن بناء المثلث لهذا العدد»).

import { lineSums } from './lib.js';

export const NATURES = ['نار', 'تراب', 'هواء', 'ماء'];

export const DENOMINATORS_1 = { 'نار': 1, 'تراب': 2, 'هواء': 3, 'ماء': 4 };
export const DENOMINATORS_2 = { 'نار': 5, 'تراب': 6, 'هواء': 7, 'ماء': 8 };

// Houses: [house name, [row, col]] — positions as in the topic's
// published 1002 grids (the red keys).
export const HOUSES = {
  'نار': ['الكرسي', [2, 1]],
  'تراب': ['القلم', [1, 0]],
  'هواء': ['اللوح', [1, 2]],
  'ماء': ['العرش', [0, 1]],
};

// ---------------------------------------------------------------- Lo Shu
// Classic Lo Shu: rank (1 = smallest) → position [row, col].
const CLASSIC = {
  1: [2, 1], 2: [0, 2], 3: [1, 0], 4: [0, 0], 5: [1, 1],
  6: [2, 2], 7: [1, 2], 8: [2, 0], 9: [0, 1],
};

function transform(rankMap, fn) {
  const out = {};
  for (const [rank, pos] of Object.entries(rankMap)) out[rank] = fn(pos);
  return out;
}

export function orientations() {
  return {
    classic: { ...CLASSIC },
    rot90cw: transform(CLASSIC, (p) => [p[1], 2 - p[0]]),
    rot180: transform(CLASSIC, (p) => [2 - p[0], 2 - p[1]]),
    rot90ccw: transform(CLASSIC, (p) => [2 - p[1], p[0]]),
    mirror_h: transform(CLASSIC, (p) => [p[0], 2 - p[1]]),
    mirror_v: transform(CLASSIC, (p) => [2 - p[0], p[1]]),
    transpose: transform(CLASSIC, (p) => [p[1], p[0]]),
    anti_transpose: transform(CLASSIC, (p) => [2 - p[1], 2 - p[0]]),
  };
}

// The orientation that puts the key (smallest cell) in its house.
export const ORIENTATION_BY_NATURE = {
  'نار': 'classic',    // key below the centre (الكرسي)
  'تراب': 'rot90cw',   // key left of the centre (القلم)
  'هواء': 'rot90ccw',  // key right of the centre (اللوح)
  'ماء': 'rot180',     // key above the centre (العرش)
};

export function orientationOf(nature) {
  if (!NATURES.includes(nature)) throw new Error(`طبع غير معروف: ${nature}`);
  return orientations()[ORIENTATION_BY_NATURE[nature]];
}

function checkNature(nature) {
  if (!NATURES.includes(nature)) throw new Error(`طبع غير معروف: ${nature}`);
}

function checkKind(kind) {
  if (kind !== 'life' && kind !== 'prison') throw new Error('النوع حياة أو سجن فقط');
}

// ---------------------------------------------------------------- rule
// Pole: a third of the number if divisible by 3, else the number itself.
export function poleOf(number) {
  const n = number;
  if (!Number.isInteger(n) || n <= 0) throw new Error('العدد يجب أن يكون موجباً');
  return n % 3 === 0 ? n / 3 : n;
}

// Side = 3 × pole.
export function sideOf(pole) {
  return 3 * pole;
}

// Split the side by 15 → [quotient, remainder (الجبر)].
export function splitSide(side) {
  return [Math.floor(side / 15), side % 15];
}

// Key of a nature = quotient × its denominator + remainder.
export function keyOf(nature, quotient, remainder, circle = 1) {
  checkNature(nature);
  const denoms = circle === 1 ? DENOMINATORS_1 : DENOMINATORS_2;
  if (circle !== 1 && circle !== 2) throw new Error('الدائرة 1 أو 2 فقط');
  return quotient * denoms[nature] + remainder;
}

// Step and fraction from (pole − key) ÷ 4.
// Life: step = floor, fraction = remainder.
// Prison: step = floor + 1 when a fraction exists (keeps the centre
// at the pole in the documented 2055 case).
// Throws when key > pole — the topic gives no rule for that case.
export function stepFraction(pole, key, kind = 'life') {
  checkKind(kind);
  const d = pole - key;
  if (d < 0) {
    throw new Error(`المفتاح ${key} أكبر من القطب ${pole} — الطريقة لا تعطي قاعدة لهذه الحالة`);
  }
  const fraction = d % 4;
  // Life: (d − fraction) is always divisible by 4. Prison: floor —
  // Python uses // here, so (13+1)/4 = 3, not 3.5.
  const step = kind === 'life' ? (d - fraction) / 4 : Math.floor((d + fraction) / 4);
  return { step, fraction };
}

// The nine cells, ascending: arithmetic progression from the key with
// step `step`; the fraction is ±applied at sorted positions 4 and 7
// (+ in life, − in prison).
export function sortedCells(key, step, fraction, kind = 'life') {
  checkKind(kind);
  const adj = kind === 'life' ? fraction : -fraction;
  const diffs = [step, step, step, step, step, step, step, step];
  diffs[2] += adj;
  diffs[5] += adj;
  const cells = [key];
  for (const d of diffs) cells.push(cells[cells.length - 1] + d);
  return cells;
}

// Place the nine sorted cells in the grid per the rank map.
export function arrange(cells, orientation) {
  const grid = [[null, null, null], [null, null, null], [null, null, null]];
  for (let rank = 1; rank <= 9; rank++) {
    const [r, c] = orientation[rank];
    grid[r][c] = cells[rank - 1];
  }
  return grid;
}

// Fully magic in all 8 lines? → { magic, side } (side null when not).
export function isMagic(grid) {
  const s = lineSums(grid);
  const lines = [...s.rows, ...s.cols, s.diagDown, s.diagUp];
  if (new Set(lines).size === 1) return { magic: true, side: lines[0] };
  return { magic: false, side: null };
}

// ---------------------------------------------------------------- build
// A Madkhal triangle for a number and a nature (circle 1 only).
// `side` is the الضلع (3 × pole); `magicSide` is the actual line sum
// of the grid — the two differ in prison triangles with a fraction
// (e.g. 78 تراب prison: side 78, magicSide 72).
export function buildMadkhalTriangle(number, nature, kind = 'life', circle = 1, orientation = null) {
  const n = number;
  if (!Number.isInteger(n) || n <= 0) throw new Error('العدد يجب أن يكون موجباً');
  checkNature(nature);
  checkKind(kind);
  if (circle !== 1) throw new Error('الدائرة 1 أو 2 فقط');
  const pole = poleOf(n);
  const side = sideOf(pole);
  const [q, r] = splitSide(side);
  const orient = orientation === null ? orientationOf(nature)
    : (typeof orientation === 'string' ? orientations()[orientation] : orientation);
  const key = keyOf(nature, q, r, 1);
  const { step, fraction } = stepFraction(pole, key, kind);
  const cells = sortedCells(key, step, fraction, kind);
  const lock = cells[cells.length - 1];
  const grid = arrange(cells, orient);
  const { magic, side: magicSide } = isMagic(grid);
  if (!magic) throw new Error('البناء لم ينتج شبكة سحرية — راجع المدخلات');
  const [house, housePos] = HOUSES[nature];
  return {
    grid, number: n, nature, kind, circle,
    pole, side, quotient: q, remainder: r,
    key, step, fraction, lock, cells: [...cells].sort((a, b) => a - b),
    house, housePos, magicSide,
    orientation: orientation === null ? ORIENTATION_BY_NATURE[nature]
      : (typeof orientation === 'string' ? orientation : 'custom'),
  };
}

// The triangles for a number: 4 natures × life/prison, deduplicated
// (life == prison when the fraction is 0, so e.g. 786 gives 4).
export function madkhalTriangleSet(number) {
  const out = [];
  const seen = new Set();
  for (const nature of NATURES) {
    for (const kind of ['life', 'prison']) {
      const t = buildMadkhalTriangle(number, nature, kind);
      const sig = JSON.stringify(t.grid);
      if (!seen.has(sig)) {
        seen.add(sig);
        out.push(t);
      }
    }
  }
  return out;
}

// The water-129 anomaly, worded exactly as the bot shows it
// (methods/madkhal.py): the rule-based grid (step 0) is what is shown;
// the topic's published grid has step 1.
export const WATER_129_NOTE =
  'ملاحظة: مثلث الماء لـ129 شاذ في الموضوع (السير المحسوب 0 والمنشور خطوته 1) — المعروض هنا بالقاعدة الموثقة.';
