// home.js — Home-screen logic for the private wafq Mini App (pure, no DOM).
// The home screen is a USER tool: pick a wafq TYPE, one input (a name OR
// a number), one big button, and the wafq right there. The same input
// feeds whichever type is selected; the default is the triangle.
//
// Types (rules from ~/workspace/wafq-book/methods-inventory.md, no inventions):
//   triangle  — name → جمل مشرقي → hidden-rule triangle (method 51).
//   mukhammas — number directly = centre K (name → جمل = K); P-pattern
//               grid: cell = K + fixed 0–24 offset, total 5K+60. The
//               P-pattern is a RECONSTRUCTION from the book's grids — the
//               book never states it (labelled as such on screen).
//   celestial — name → its letters in the final 360 table, summed and
//               reduced mod 360 (methods 75/76); a number input is reduced
//               mod 360 directly (same book reduction rule, quarters).
//   talisman  — the triangle generated from the name/number, then method
//               101's rule (p. 190): each cell's digit-sum as a letter
//               under it (جفر كل عدد حرفياً).
//
// sendData payloads carry ONLY THE PARAMETERS (never the image —
// Telegram.WebApp.sendData cannot carry a PNG). The bot redraws the wafq
// from the parameters and sends it in the chat.
//   { flow, method, inputs } — method is one of the bot's 72 registry keys.

import { jummal, normalizeArabic } from './engine/jummal.js';
import { generateHiddenTriangle } from './engine/hidden.js';
import { mukhammasP } from './engine/mukhammas.js';
import { celestialApply, rem360, FINAL_TABLE, QUARTERS } from './engine/celestial.js';
import { talismanLettersFromGrid } from './engine/talismans.js';
import { buildMadkhalTriangle, madkhalTriangleSet, NATURES, WATER_129_NOTE } from './engine/madkhal.js';
import { parseIntArabic } from './engine/lib.js';

export const HOME_TYPES = [
  {
    id: 'triangle', label: 'مثلث 3×3', flow: 'triangle', method: 'hidden_rule',
    hint: 'اسم يُحسب بالجمل، أو رقم يُستخدم كما هو — مثلثه بالقاعدة الخفية.',
  },
  {
    id: 'mukhammas', label: 'مخمس 5×5', flow: 'mukhammas', method: 'mukhammas_p',
    hint: 'الرقم = مركز المخمس (المفتاح)؛ والاسم يُحسب بالجمل فيصير مركزه.',
  },
  {
    id: 'celestial', label: 'الهيئة الفلكية', flow: 'celestial', method: 'celestial_apply',
    hint: 'الاسم: حروفه من جدول الـ360 ثم إسقاط 360؛ والرقم: إسقاط 360 مباشرة.',
  },
  {
    id: 'talisman', label: 'طلسم', flow: 'talisman', method: 'talisman_from_number',
    hint: 'من مثلث اسمك أو رقمك: جفر كل خلية حرفاً تحتها (الطريقة 101).',
  },
  {
    id: 'madkhal', label: 'المدخل المستقيم', flow: 'madkhal', method: 'madkhal_triangle',
    hint: 'الرقم مباشرة، أو الاسم يُحسب بالجمل فيصير العدد — مثلثات الطبائع الأربعة، حياة وسجن.',
  },
];
export const DEFAULT_HOME_TYPE = 'triangle';

export function homeType(id) {
  return HOME_TYPES.find((t) => t.id === id) || HOME_TYPES[0];
}

// Parse the single home input.
//   - A whole number (Western or Arabic-Indic digits) → used directly.
//   - Anything else → a name: its جمل (Mashriqi) value is the number.
// Throws when the input is empty, zero/negative, or a name with no abjad
// letters (جمل 0 — nothing to build a wafq from).
export function parseHomeInput(raw) {
  const text = String(raw ?? '').trim();
  if (!text) throw new Error('اكتب اسماً أو رقماً');
  const asNumber = parseIntArabic(text);
  if (asNumber !== null) {
    return { kind: 'number', input: text, number: asNumber, jummalValue: null };
  }
  const r = jummal(text);
  if (!r.total || r.total < 1) throw new Error('الاسم لا يحمل حروفاً لها قيمة بالجمل');
  return { kind: 'name', input: text, number: r.total, jummalValue: r.total };
}

// One Madkhal triangle as a displayable grid entry. `total` is the
// grid's own magic side (in prison triangles with a fraction this
// differs from 3 × pole — e.g. 78 تراب prison: side 78, magic 72).
function madkhalGridEntry(t, identical) {
  const kindAr = t.kind === 'life' ? 'حياة' : 'سجن';
  return {
    grid: t.grid,
    title: `مثلث ${t.nature} (${kindAr}) — العدد ${t.number}`,
    total: t.magicSide,
    key: t.key,
    step: t.step,
    fraction: t.fraction,
    pole: t.pole,
    house: t.house,
    nature: t.nature,
    kind: t.kind,
    identical: !!identical,
  };
}

// Generate the home wafq from the raw input and the selected type.
// Result shape (uniform): { kind, input, number, jummalValue,
//   render: 'grid' | 'celestial' | 'grids', grid?, total?, title, line?,
//   rows?, remainder?, quarter?, cycles?, note?, payload,
//   grids?, prisonGrids? }.
// 'grids' is the multi-grid shape (madkhal): `grids` = the 4 LIFE
// triangles, `prisonGrids` = the 4 prison triangles; each entry is
// { grid, title, total, key, step, fraction, pole, house, nature, kind,
//   identical } — `total` is the grid's own magic side, and `identical`
// is true when a prison grid equals its life grid (fraction 0).
export function generateHomeWafq(raw, typeId = DEFAULT_HOME_TYPE) {
  const type = homeType(typeId);
  const parsed = parseHomeInput(raw);
  const n = parsed.number;

  if (type.id === 'madkhal') {
    let set;
    try {
      set = madkhalTriangleSet(n);
    } catch (e) {
      // key > pole (or any other unbuildable number): plain words, no crash.
      throw new Error('لا يمكن بناء المثلث لهذا العدد');
    }
    // 4 life + 4 prison, one per nature, built independently (not from
    // the deduped set — the toggle must always show 4 per side, even
    // when life == prison for a nature with fraction 0).
    const byKey = new Map(set.map((t) => [`${t.nature}:${t.kind}`, t]));
    const life = [];
    const prison = [];
    for (const nature of NATURES) {
      const l = byKey.get(`${nature}:life`) || buildMadkhalTriangle(n, nature, 'life');
      const p = byKey.get(`${nature}:prison`) || buildMadkhalTriangle(n, nature, 'prison');
      life.push(madkhalGridEntry(l, false));
      prison.push(madkhalGridEntry(p, JSON.stringify(p.grid) === JSON.stringify(l.grid)));
    }
    const note = 'القاعدة: العدد إن قبل القسمة على 3 فثلثه في القطب، وإلا فالعدد نفسه؛ والمفتاح = الحاصل × مقام الطبع + الجبر؛ وكل مفتاح في بيته.'
      + (n === 129 ? ' ' + WATER_129_NOTE : '');
    return {
      ...parsed,
      render: 'grids',
      grids: life,
      prisonGrids: prison,
      title: `مثلثات المدخل المستقيم — العدد ${n}`,
      note,
      payload: buildSendPayload('madkhal', 'madkhal_triangle', { number: n }),
    };
  }

  if (type.id === 'triangle') {
    const grid = generateHiddenTriangle(n, 'hidden');
    return {
      ...parsed,
      render: 'grid',
      grid,
      total: n,
      title: `مثلث ${n} — القاعدة الخفية`,
      payload: buildSendPayload('triangle', 'hidden_rule', { number: n }),
    };
  }

  if (type.id === 'mukhammas') {
    const m = mukhammasP(n);
    return {
      ...parsed,
      render: 'grid',
      grid: m.grid,
      total: m.total,
      title: `مخمس ${n} — قالب P`,
      note: 'قالب P مستنتج من شبكات الكتاب — الكتاب لم ينصّ عليه لفظاً.',
      payload: buildSendPayload('mukhammas', 'mukhammas_p', { center: n }),
    };
  }

  if (type.id === 'celestial') {
    if (parsed.kind === 'name') {
      const c = celestialApply(parsed.input);
      const rows = celestialRows(parsed.input);
      return {
        ...parsed,
        render: 'celestial',
        rows,
        total: c.total,
        remainder: c.remainder,
        quarter: c.quarter,
        cycles: c.cycles,
        unknown: unknownLetters(parsed.input),
        title: `الهيئة الفلكية — «${parsed.input}»`,
        line: `«${parsed.input}» في جدول الهيئة = ${c.total} ← إسقاط 360 = ${c.remainder} (${c.quarter})`,
        payload: buildSendPayload('celestial', 'celestial_apply', { letters: parsed.input }),
      };
    }
    const rem = rem360(n);
    const quarter = QUARTERS.find(([limit]) => rem <= limit)[1];
    const cycles = (n - rem) / 360;
    return {
      ...parsed,
      render: 'celestial',
      rows: null,
      total: n,
      remainder: rem,
      quarter,
      cycles,
      unknown: [],
      title: `الهيئة الفلكية — العدد ${n}`,
      line: `العدد ${n} ← إسقاط 360 = ${rem} (${quarter})`,
      payload: buildSendPayload('celestial', 'celestial_number', { number: n }),
    };
  }

  // talisman — method 101's rule on the triangle generated from the input.
  const numbersGrid = generateHiddenTriangle(n, 'hidden');
  const letters = talismanLettersFromGrid(numbersGrid);
  return {
    ...parsed,
    render: 'grid',
    grid: letters,
    numbersGrid,
    total: n,
    title: `طلسم من مثلث ${n}`,
    note: 'جفر كل خلية حرفاً تحتها (الطريقة 101، ص 189–190).',
    payload: buildSendPayload('talisman', 'talisman_from_number', { number: n }),
  };
}

// Per-letter rows of a name in the final 360 table (display only; the
// reduction itself always comes from celestialApply — single source).
export function celestialRows(name) {
  const norm = normalizeArabic(String(name ?? ''));
  const rows = [];
  for (const ch of norm) {
    if (ch in FINAL_TABLE) rows.push({ letter: ch, value: FINAL_TABLE[ch] });
  }
  return rows;
}

// Non-space letters of a name that are not in the 28-letter table.
export function unknownLetters(name) {
  const norm = normalizeArabic(String(name ?? ''));
  const out = [];
  for (const ch of norm) {
    if (ch.trim() !== '' && !(ch in FINAL_TABLE)) out.push(ch);
  }
  return out;
}

// The one sendData shape used everywhere in the app:
// { flow, method, inputs } — parameters only, never an image.
export function buildSendPayload(flow, method, inputs) {
  return { flow, method, inputs: inputs || {} };
}

// Deliver a payload through Telegram.WebApp.sendData.
// tg is window.Telegram?.WebApp (or a test double); null outside Telegram.
// Returns { ok: true } on send, { ok: false, reason } otherwise:
//   'no-telegram' — opened outside Telegram (no WebApp / no sendData);
//   'send-failed' — sendData exists but threw (e.g. opened from an inline
//   button: sendData only delivers from a keyboard button in a private chat).
export function sendPayload(tg, payload) {
  if (!tg || typeof tg.sendData !== 'function') {
    return { ok: false, reason: 'no-telegram' };
  }
  try {
    tg.sendData(JSON.stringify(payload));
    return { ok: true };
  } catch (e) {
    return { ok: false, reason: 'send-failed', error: String(e && e.message ? e.message : e) };
  }
}
