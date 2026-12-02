// مولّد مثلثات القاعدة الخفية (الطريقة 51، ص 27–31) — port of
// ~/workspace/wafq-book/hidden_rule.py. Vanilla ES module, no deps.
//
// Rule (from the book, as implemented in Python): write N = 15k + r
// (0 ≤ r < 15). Base grid = m × mirrored Lo Shu [4,9,2 / 3,5,7 / 8,1,6],
// where m = k (case B) or k+1 (case A, hidden variant); the three cells
// عرش (0,1), لوح (1,2), ماء (2,0) are adjusted: in (B) by +r, in (A)
// by −(15−r). Maghrebi: in (A) keeps m = k and adds r (identical to
// hidden in (B)).
//
// Magic constant (side) = N always. Diagonal ↘ = 3×pole = 15m — the
// "Adam triangle" pattern: 7 lines only (3 rows + 3 cols + diag ↙),
// and ↘ differs except at r = 0, where the triangle is fully magic
// in all 8 lines (the book states this explicitly, p. 31).
//
// Houses (rows top to bottom):
//     تراب  عرش  نار
//     قلم   قطب  لوح
//     ماء   كرسي هواء
// The adjusted cells are عرش (0,1), لوح (1,2), ماء (2,0).

import { MIRRORED_LO_SHU, HOUSES, lineSums, check7line } from './lib.js';

export { MIRRORED_LO_SHU, HOUSES, lineSums, check7line };
export { checkFull } from './lib.js';

const ADJUST_CELLS = [[0, 1], [1, 2], [2, 0]];

export function generateHiddenTriangle(n, variant = 'hidden') {
  if (!Number.isInteger(n) || n < 1) {
    throw new Error('n must be a positive integer');
  }
  if (variant !== 'hidden' && variant !== 'maghrebi') {
    throw new Error("variant must be 'hidden' or 'maghrebi'");
  }
  const k = Math.floor(n / 15);
  const r = n % 15;
  let m, adj;
  if (r <= 7.5) {
    // Case (B) — identical in hidden and maghrebi.
    m = k; adj = r;
  } else if (variant === 'hidden') {
    // Case (A) — hidden: raise the key and subtract (15−r).
    m = k + 1; adj = -(15 - r);
  } else {
    // Case (A) — maghrebi: keep the key and add r.
    m = k; adj = r;
  }
  const grid = MIRRORED_LO_SHU.map((row) => row.map((v) => v * m));
  for (const [i, j] of ADJUST_CELLS) grid[i][j] += adj;
  return grid;
}

// The side (magic constant) of the triangle generated from n — always n.
export function magicConstant(n) {
  return n;
}

// Fully magic in all 8 lines (happens at r = 0 only).
export function isFullyMagic(grid, n) {
  const s = lineSums(grid);
  return [...s.rows, ...s.cols, s.diagDown, s.diagUp]
    .every((v) => v === n);
}

export function describe(grid) {
  return grid.map((row, i) =>
    row.map((v, j) => `${HOUSES[i][j]}=${v}`).join('  ')).join('\n');
}

// Book examples, verified literally (inventory, methods 47/48/51):
// [name, number, variant, expected grid, expected ↘ diagonal]
export const BOOK_EXAMPLES = [
  ['الجسد', 16, 'hidden',
   [[4, 10, 2], [3, 5, 8], [9, 1, 6]], 15],
  ['بدوح', 21, 'hidden',
   [[4, 15, 2], [3, 5, 13], [14, 1, 6]], 15],
  ['اجهزط', 27, 'hidden',
   [[8, 15, 4], [6, 10, 11], [13, 2, 12]], 30],
  ['لطيف (مغربية)', 129, 'maghrebi',
   [[32, 81, 16], [24, 40, 65], [73, 8, 48]], 120],
  ['لطيف (خفية)', 129, 'hidden',
   [[36, 75, 18], [27, 45, 57], [66, 9, 54]], 135],
  ['الراصد للخير', 270, 'hidden',
   [[72, 162, 36], [54, 90, 126], [144, 18, 108]], 270],
  ['الراصد للشر', 326, 'hidden',
   [[88, 194, 44], [66, 110, 150], [172, 22, 132]], 330],
  ['المطلق للخير', 450, 'hidden',
   [[120, 270, 60], [90, 150, 210], [240, 30, 180]], 450],
  ['المطلق للشر', 740, 'hidden',
   [[196, 446, 98], [147, 245, 348], [397, 49, 294]], 735],
];
