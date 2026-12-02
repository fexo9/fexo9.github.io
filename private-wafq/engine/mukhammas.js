// العائلة هـ — المخمسات 5×5 (ص 156–175) — port of
// ~/workspace/telegram-private-wafq-bot/methods/mukhammas.py.
// Vanilla ES module, no dependencies. All grids are copied literally
// from the Python module (which copies them from the inventory).
//
// قالب الإزاحات P (inferred — see the Python module's note): every
// row/column/diagonal of P sums to 60, its cells are 0–24 exactly
// once. Any naqlah mukhammas = centre K + P, magic constant 5K+60.
// The book does NOT state this template anywhere; it is a
// reconstruction verified cell-by-cell against the book's naqlah
// tables (except the printed doubled-water grid, which carries seven
// 40xx misprints — the corrected grid below equals 3382 + P).

import { lineSums, checkFull } from './lib.js';

// P-pattern: fixed 0–24 offsets. Cell = centre K + offset.
export const P = [
  [8, 20, 12, 4, 16],
  [2, 19, 6, 23, 10],
  [21, 13, 0, 17, 9],
  [15, 7, 24, 11, 3],
  [14, 1, 18, 5, 22],
];

// المخمس المصمت (method 80): numbers 1–25, constant 65.
export const ARRANGEMENT = [
  [9, 21, 13, 5, 17],
  [3, 20, 7, 24, 11],
  [22, 14, 1, 18, 10],
  [16, 8, 25, 12, 4],
  [15, 2, 19, 6, 23],
];

// مخمس الترتيب / البسملة (method 81, 786 = 12×65 + 6):
// cell = 12 × its musmat number, + 6 if that number is 21–25.
export const BASMALA = [
  [108, 258, 156, 60, 204],
  [36, 240, 84, 294, 132],
  [270, 168, 12, 216, 120],
  [192, 96, 306, 144, 48],
  [180, 24, 228, 72, 282],
];

// الوفق الترابي (method 84, centre 690).
export const EARTHY_690 = [
  [698, 710, 702, 694, 706],
  [692, 709, 696, 713, 700],
  [711, 703, 690, 707, 699],
  [705, 697, 714, 701, 693],
  [704, 691, 708, 695, 712],
];

// Fixed naqlah grids (methods 83–89), each = centre + P.
export const NAQLAH_GRIDS = {
  fieryWafq: { centre: 714, total: 3630, grid: [
    [722, 734, 726, 718, 730],
    [716, 733, 720, 737, 724],
    [735, 727, 714, 731, 723],
    [729, 721, 738, 725, 717],
    [728, 715, 732, 719, 736]] },
  airyWafq: { centre: 588, total: 3000, grid: [
    [596, 608, 600, 592, 604],
    [590, 607, 594, 611, 598],
    [609, 601, 588, 605, 597],
    [603, 595, 612, 599, 591],
    [602, 589, 606, 593, 610]] },
  wateryWafq: { centre: 834, total: 4230, grid: [
    [842, 854, 846, 838, 850],
    [836, 853, 840, 857, 844],
    [855, 847, 834, 851, 843],
    [849, 841, 858, 845, 837],
    [848, 835, 852, 839, 856]] },
  fieryBody: { centre: 948, total: 4800, grid: [
    [956, 968, 960, 952, 964],
    [950, 967, 954, 971, 958],
    [969, 961, 948, 965, 957],
    [963, 955, 972, 959, 951],
    [962, 949, 966, 953, 970]] },
  humidHot: { centre: 2410, total: 12110, grid: [
    [2418, 2430, 2422, 2414, 2426],
    [2412, 2429, 2416, 2433, 2420],
    [2431, 2423, 2410, 2427, 2419],
    [2425, 2417, 2434, 2421, 2413],
    [2424, 2411, 2428, 2415, 2432]] },
  dryCold: { centre: 2822, total: 14170, grid: [
    [2830, 2842, 2834, 2826, 2838],
    [2824, 2841, 2828, 2845, 2832],
    [2843, 2835, 2822, 2839, 2831],
    [2837, 2829, 2846, 2833, 2825],
    [2836, 2823, 2840, 2827, 2844]] },
  // الماء المضاعف — CORRECTED (printed grid has seven 40xx cells).
  doubledWater: { centre: 3382, total: 16970, grid: [
    [3390, 3402, 3394, 3386, 3398],
    [3384, 3401, 3388, 3405, 3392],
    [3403, 3395, 3382, 3399, 3391],
    [3397, 3389, 3406, 3393, 3385],
    [3396, 3383, 3400, 3387, 3404]] },
};

// The PRINTED (uncorrected) doubled-water grid — kept so the correction
// can be demonstrated, never used as a result.
export const DOUBLED_WATER_PRINTED = [
  [3390, 4002, 3394, 3386, 3398],
  [3384, 4001, 3388, 4005, 3392],
  [4003, 3395, 3382, 3399, 3391],
  [3397, 3389, 4006, 3393, 3385],
  [3396, 3383, 4000, 3387, 4004],
];

// المخمس الخالي (corrected) — centre empty (null). Stage 1 (method 92).
export const HOLLOW_MUKHAMMAS = [
  [17019, 11354, 7598, 14786, 11247],
  [5671, 22179, 15196, 17031, 1927],
  [15208, 7604, null, 13064, 26128],
  [7393, 17013, 26140, 5781, 5677],
  [16713, 3854, 13070, 11342, 17025],
];

// أوتاد المخمس الخالي (method 93, stage 2 — poles + row 3 unfilled).
export const HOLLOW_PEGS = [
  [22123, 11354, null, 14786, 11247],
  [567, 22179, null, 17031, 1927],
  [null, null, null, null, null],
  [7393, 17013, null, 5781, 5677],
  [16713, 3854, null, 16446, 11921],
];

// القطبان (method 94, stage 3 — corrected cell (4,3) = 26140).
export const TWO_POLES = [
  [22123, 11354, 2494, 14786, 11247],
  [567, 22179, 20300, 17031, 1927],
  [15208, 7604, null, 7960, 31232],
  [7393, 17013, 26140, 5781, 5677],
  [16713, 3854, 13070, 16446, 11921],
];

// الطبع الناري (method 95): nature houses swapped in-row; rows stay
// 62004, columns 2/4 and both diagonals break (as the book admits).
export const FIERY_IMPRINT = [
  [22123, 11354, 2494, 14786, 11247],
  [567, 17031, 20300, 22179, 1927],
  [15208, 7604, null, 7960, 31232],
  [7393, 5781, 26140, 17013, 5677],
  [16713, 3854, 13070, 16446, 11921],
];

// Mukhammas with centre k: cell = k + its P offset. (Python _p_grid.)
export function pGrid(k) {
  return P.map((row) => row.map((v) => k + v));
}

// General P-template mukhammas: { grid, total: 5k+60, centre: k }.
// (Python _mukhammas_p.)
export function mukhammasP(k) {
  return { grid: pGrid(k), total: 5 * k + 60, centre: k };
}

// نزول العدد في المخمس (method 81): divide n by 65; quotient × each
// musmat cell, remainder added to cells whose musmat number is 21–25.
// (Python _descent.) Basmala: 786 ÷ 65 = 12 remainder 6.
export function descentNumber(n) {
  const q = Math.floor(n / 65);
  const r = n % 65;
  const grid = ARRANGEMENT.map((row) =>
    row.map((a) => q * a + (a >= 21 ? r : 0)));
  return { grid, total: n, quotient: q, remainder: r };
}

// Line sums / magic check for 5×5 grids. null (unfilled cell) counts
// as 0, exactly as the Python tests do (_filled).
export function filledGrid(grid) {
  return grid.map((row) => row.map((v) => (v === null ? 0 : v)));
}

export function lineSums5(grid) {
  return lineSums(filledGrid(grid));
}

export function isMagic5(grid, total) {
  return checkFull(filledGrid(grid), total);
}

// The eight luminous houses (knight-moves from the centre) of the
// Basmala mukhammas, in the Python module's order:
// (0,1) 258, (0,3) 60, (1,0) 36, (1,4) 132,
// (3,0) 192, (3,4) 48, (4,1) 24, (4,3) 72.
export const LUMINOUS_HOUSES = [
  [0, 1], [0, 3], [1, 0], [1, 4], [3, 0], [3, 4], [4, 1], [4, 3],
];

export function luminousValues(grid = BASMALA) {
  return LUMINOUS_HOUSES.map(([r, c]) => grid[r][c]);
}
