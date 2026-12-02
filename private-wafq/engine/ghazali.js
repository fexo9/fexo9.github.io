// العائلة ج — نقلات الغزالي (القائمة 57–62) — port of
// ~/workspace/telegram-private-wafq-bot/methods/ghazali.py.
// Vanilla ES module, no dependencies.
//
// NOTE: this file is an addition to the task's listed set — the task
// requires test_engine.mjs to verify the Ghazali R1 naqlah grids, and
// those grids need a JS home. All six grids are copied literally
// from ghazali.py (standard left-to-right matrices, standard house
// layout — the book prints this half right-to-left).
//
// R1 completion rule (inventory Q32 — inferred from the grids
// themselves, reproduces naqlahs 1–4 exactly, 24/24 cells):
//   pole  = turab + 1,  air   = turab + 2,
//   dry   = nar + 1,    chair = nar − 1,
//   wet   = arsh − 2,   water = arsh − 1.
// where turab/arsh/nar are the top row (0,0)/(0,1)/(0,2).

import { lineSums, checkFull, check7line, MIRRORED_LO_SHU } from './lib.js';

export { lineSums, checkFull, check7line };

// Naqlah 1: constant 66 = اسم الله; fully magic.
export const GRID_57 = [[21, 18, 27], [28, 22, 16], [17, 26, 23]];
// Naqlah 2 / المواصلة: constant 208 = «حر»; 7-line, ↘ diag = 270.
export const GRID_58 = [[89, 36, 83], [84, 90, 34], [35, 82, 91]];
// Naqlah 3 / النتيجة: constant 506; 7-line, ↘ diag = 639.
export const GRID_59 = [[212, 182, 112], [113, 213, 180], [181, 111, 214]];
// Naqlah 4 / سر النتيجة: constant 1434; 7-line, ↘ diag = 2163.
export const GRID_60 = [[720, 251, 463], [464, 721, 249], [250, 462, 722]];
// Naqlah 6: constant 180; fully magic; = 2×Lo Shu + 50.
export const GRID_61 = [[58, 68, 54], [56, 60, 64], [66, 52, 62]];
// Naqlah 8a — المثلث الناري للتصريف: constant 708; fully magic;
// = original Ghazali triangle + 231.
export const GRID_62 = [[235, 240, 233], [234, 236, 238], [239, 232, 237]];

export const GHAZALI_NAQLAHS = {
  57: { grid: GRID_57, total: 66, mode: 'full' },
  58: { grid: GRID_58, total: 208, mode: '7line', diagDown: 270 },
  59: { grid: GRID_59, total: 506, mode: '7line', diagDown: 639 },
  60: { grid: GRID_60, total: 1434, mode: '7line', diagDown: 2163 },
  61: { grid: GRID_61, total: 180, mode: 'full' },
  62: { grid: GRID_62, total: 708, mode: 'full' },
};

// R1: complete the six remaining cells from the three extracted
// houses (top row). Returns { pole, air, dry, chair, wet, water }.
// Layout: pole = centre (1,1), air = (2,2), dry = (1,0),
// chair = (2,1), wet = (1,2), water = (2,0).
export function r1Complete(turab, arsh, nar) {
  return {
    pole: turab + 1, air: turab + 2, dry: nar + 1,
    chair: nar - 1, wet: arsh - 2, water: arsh - 1,
  };
}

// Build the full 3×3 grid from a top row via R1.
export function r1Grid(turab, arsh, nar) {
  const r = r1Complete(turab, arsh, nar);
  return [[turab, arsh, nar], [r.dry, r.pole, r.wet], [r.water, r.chair, r.air]];
}

// Naqlah 6 identities: nature sums 52/56/64/68, total 240 = 60×4,
// and the grid equals 2×mirrored Lo Shu + 50.
export function ghazali61Check() {
  return {
    sums: [9 + 13 + 17 + 13, 9 + 17 + 13 + 17, 13 + 21 + 9 + 21, 17 + 21 + 9 + 21],
    total: 52 + 56 + 64 + 68,
    isLoShuX2Plus50: GRID_61.every((row, i) =>
      row.every((v, j) => v === 2 * MIRRORED_LO_SHU[i][j] + 50)),
  };
}

// Naqlah 8a identities: seed 124+108 = 232 in the chair (2,1),
// grid = mirrored Lo Shu + 231, pole 236 = 232+4.
export function ghazali62Check() {
  return {
    seed: 124 + 108,
    seedInChair: GRID_62[2][1] === 232,
    isLoShuPlus231: GRID_62.every((row, i) =>
      row.every((v, j) => v === MIRRORED_LO_SHU[i][j] + 231)),
    pole: GRID_62[1][1],
  };
}
