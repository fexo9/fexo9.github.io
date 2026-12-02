// Shared pure helpers — port of ~/workspace/telegram-private-wafq-bot/lib.py
// (parse_int, digit_sum, jafr, line_sums, check_7line, check_full,
// MIRRORED_LO_SHU, HOUSES). Vanilla ES module, no dependencies.
// All arithmetic is integer-exact; digit_sum / jafr operate on the
// decimal string so they match Python exactly (including for large
// integers that stay within Number safe range).

export const MIRRORED_LO_SHU = [[4, 9, 2], [3, 5, 7], [8, 1, 6]];

export const HOUSES = [["تراب", "عرش", "نار"],
                       ["قلم", "قطب", "لوح"],
                       ["ماء", "كرسي", "هواء"]];

const ARABIC_DIGITS = { '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4',
                        '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9' };

// parse_int: Arabic-Indic digits + spaces accepted; negatives and zero
// rejected. Returns the integer or null. (Python lib.parse_int.)
export function parseIntArabic(text) {
  if (text === null || text === undefined) return null;
  const s = String(text).trim()
    .replace(/[٠-٩]/g, (c) => ARABIC_DIGITS[c])
    .replace(/ /g, '');
  if (!/^\d+$/.test(s)) return null;
  const n = Number(s);
  return n > 0 ? n : null;
}

// digit_sum: sum of the decimal digits (جفر 1). (Python lib.digit_sum.)
export function digitSum(n) {
  return String(Math.abs(Math.trunc(n))).split('')
    .reduce((a, d) => a + Number(d), 0);
}

// jafr: digital root — digit-sum repeatedly until one digit (جفر 2).
// (Python lib.jafr.)
export function jafr(n) {
  let v = digitSum(n);
  while (v >= 10) v = digitSum(v);
  return v;
}

export function gridText(grid) {
  const width = Math.max(...grid.flat().map((v) => String(v).length));
  return grid.map((row) => row.map((v) => String(v).padStart(width)).join('  ')).join('\n');
}

// line_sums: 8 line sums for an n×n grid — rows, cols, diag ↘, diag ↙.
// (Python lib.line_sums; generic in n.)
export function lineSums(grid) {
  const n = grid.length;
  const rows = grid.map((r) => r.reduce((a, b) => a + b, 0));
  const cols = Array.from({ length: n }, (_, j) =>
    grid.reduce((a, r) => a + r[j], 0));
  const diagDown = grid.reduce((a, r, i) => a + r[i], 0);
  const diagUp = grid.reduce((a, r, i) => a + r[n - 1 - i], 0);
  return { rows, cols, diagDown, diagUp };
}

// check_7line: Adam-triangle pattern — 7 lines equal `total` and the
// ↘ diagonal equals 3× the centre (pole). (Python lib.check_7line.)
export function check7line(grid, total) {
  const s = lineSums(grid);
  const n = grid.length;
  const seven = [...s.rows, ...s.cols, s.diagUp];
  return seven.every((v) => v === total)
    && s.diagDown === 3 * grid[Math.floor(n / 2)][Math.floor(n / 2)];
}

// check_full: all 8 lines equal `total`. (Python lib.check_full.)
export function checkFull(grid, total) {
  const s = lineSums(grid);
  return [...s.rows, ...s.cols, s.diagDown, s.diagUp]
    .every((v) => v === total);
}
