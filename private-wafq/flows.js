// flows.js — Mini App flow runner (pure logic, no DOM).
// Runs every step of the 4 connected flows against the verified JS engine,
// using flows-spec.json for display text (explanations, rules, pages, notes).
// In the browser it is imported by app.js; in node it is tested by test_flows.mjs.
// No Telegram API here — the app is standalone (compute + render + download).

import { jummal } from './engine/jummal.js';
import { generateHiddenTriangle, lineSums as lineSums3 } from './engine/hidden.js';
import { rasdBarji, rasdKawkabi } from './engine/rasd.js';
import { r1Grid, GHAZALI_NAQLAHS } from './engine/ghazali.js';
import {
  planetExtract, celestialForm, celestialApply,
  proofDigitRootSum, proofMod360Sum, FINAL_TABLE,
} from './engine/celestial.js';
import {
  descentNumber, mukhammasP, NAQLAH_GRIDS, EARTHY_690,
  HOLLOW_MUKHAMMAS, HOLLOW_PEGS, TWO_POLES, FIERY_IMPRINT,
  luminousValues, BASMALA,
} from './engine/mukhammas.js';
import {
  sixPowersFromWord, sixPowersText, tasrifAmal, fourKings,
  FOUR_KINGS_EXAMPLE, oathName, OATH_TEXT, recitationCounts,
  amlakName,
} from './engine/extractions.js';
import {
  talismanFromWafq, talismanAlMana, tabaieSecond, letterSeal, tabaieFirst,
} from './engine/talismans.js';
import { parseIntArabic } from './engine/lib.js';

// Result shape: { grids:[{grid,total,title}], text, note, carry, displayOnly }
// - grids: wafq grids to draw on canvas (null cells render empty).
// - text: result text (calculators / extractions / talismans).
// - note: honest extra line (e.g. 7-line diagonal, corrected values).
// - carry: named values the NEXT step consumes ("هذا يدخل في الخطوة التالية").
// - displayOnly: the book gives no computation here — show the worked example.

function gridResult(grid, total, title, extra = {}) {
  return { grids: [{ grid, total, title, ...extra }], text: null, note: null, carry: { grid, total }, displayOnly: false };
}

function textResult(text, carry = {}) {
  return { grids: [], text, note: null, carry, displayOnly: false };
}

function diagNote(grid, total) {
  const s = lineSums3(grid);
  const pole = grid[1][1];
  if (s.diag_down === total) return 'سحري كامل في الخطوط الثمانية (الكسر 0).';
  return `سحري في 7 خطوط فقط؛ القطر ↘ = ${s.diag_down} = 3×القطب (${pole}) — كما يقرّ الكتاب ص 31.`;
}

function num(v, fallback = null) {
  if (v === undefined || v === null || v === '') return fallback;
  if (typeof v === 'number') return v;
  const p = parseIntArabic(String(v));
  return p === null ? fallback : p;
}

// ---------------------------------------------------------------- dispatch
const COMPUTE = {
  // --- مسار المثلث ---
  abjad_tables(inputs) {
    const name = String(inputs.name ?? '').trim();
    const variant = String(inputs.variant ?? 'مشرقي').includes('مغربي') ? 'maghribi' : 'mashriqi';
    if (!name) throw new Error('أدخل الاسم أو الجملة');
    const r = jummal(name, variant);
    const lines = r.letters.map(({ letter, value }) => `${letter}: ${value}`).join('، ');
    return textResult(
      `«${name}» بالجمل ${variant === 'maghribi' ? 'المغربي' : 'المشرقي'}: ${lines}\nالمجموع: ${r.total}`,
      { number: r.total, name },
    );
  },

  hidden_rule(inputs) {
    const n = num(inputs.number);
    if (n === null || n < 1) throw new Error('أدخل عدداً صحيحاً موجباً');
    const variant = String(inputs.variant ?? 'خفية').includes('مغربي') ? 'maghrebi' : 'hidden';
    const grid = generateHiddenTriangle(n, variant);
    const res = gridResult(grid, n, `مثلث ${n} — القاعدة ${variant === 'maghrebi' ? 'المغربية' : 'الخفية'}`);
    res.note = diagNote(grid, n);
    res.carry = { grid, total: n, number: n };
    return res;
  },

  rasd_calc(inputs) {
    // The book's رصد uses four fixed numbers (method 49): 26 برجي + 37 كوكبي
    // = 270 (good), 37 برجي + 44 كوكبي = 326 (evil). A single number gives
    // both kinds for that number instead.
    const arr = inputs.numbers ?? inputs.number;
    if (Array.isArray(arr) && arr.length === 4) {
      const [a, b, c, d] = arr.map((v) => num(v));
      const good = rasdBarji(a).rasd + rasdKawkabi(b).rasd;
      const evil = rasdBarji(c).rasd + rasdKawkabi(d).rasd;
      return textResult(
        `رصد الأربعة:\nالخير: برجي(${a})=${rasdBarji(a).rasd} + كوكبي(${b})=${rasdKawkabi(b).rasd} = ${good}\nالشر: برجي(${c})=${rasdBarji(c).rasd} + كوكبي(${d})=${rasdKawkabi(d).rasd} = ${evil}`,
        { rasdGood: good, rasdEvil: evil },
      );
    }
    const n = num(arr);
    if (n === null || n < 1) throw new Error('أدخل العدد');
    const b = rasdBarji(n);
    const k = rasdKawkabi(n);
    return textResult(
      `رصد ${n}:\nبرجي (12 رقماً): الصحيح ${b.whole} + الكسر ${b.kasr} = ${b.rasd}\nكوكبي (9 أرقام): الصحيح ${k.whole} + الكسر ${k.kasr} = ${k.rasd}`,
      { rasdBarji: b.rasd, rasdKawkabi: k.rasd, number: n },
    );
  },

  rasid_marsud() {
    const g270 = generateHiddenTriangle(270);
    const g326 = generateHiddenTriangle(326);
    return {
      grids: [
        { grid: g270, total: 270, title: 'الراصد للخير 270' },
        { grid: g326, total: 326, title: 'الراصد للشر 326' },
      ],
      text: null,
      note: '270 سحري كامل (الكسر 0)؛ 326 في 7 خطوط، والقطر ↘ = 330 = 3×القطب.',
      carry: { good_grid: g270, evil_grid: g326 },
      displayOnly: false,
    };
  },

  mutlaq_marsud() {
    const g450 = generateHiddenTriangle(450);
    const g740 = generateHiddenTriangle(740);
    return {
      grids: [
        { grid: g450, total: 450, title: 'المطلق للخير 450' },
        { grid: g740, total: 740, title: 'المطلق للشر 740' },
      ],
      text: null,
      note: '450 سحري كامل (الكسر 0)؛ 740 في 7 خطوط، والقطر ↘ = 735 = 3×القطب.',
      carry: { good_grid: g450, evil_grid: g740 },
      displayOnly: false,
    };
  },

  ghazali_naqlah_1(inputs) {
    // R1 completes a triangle from its extracted top row.
    // Default triple = the naqlah-1 top row itself → reproduces GRID_57.
    let triple = [21, 18, 27];
    const g = inputs.origin_grid;
    if (Array.isArray(g) && Array.isArray(g[0])) triple = [g[0][0], g[0][1], g[0][2]];
    if (inputs.turab !== undefined) triple = [num(inputs.turab, 21), num(inputs.arsh, 18), num(inputs.nar, 27)];
    const grid = r1Grid(triple[0], triple[1], triple[2]);
    // The book prints the Ghazali naqlahs MIRRORED vs the triangle house
    // layout (نار leftmost, تراب rightmost — inventory method 59, p.107:
    // top row 27/18/21, diagonals نار−قطب−ماء and تراب−قطب−هواء both 66).
    // R1 completes in the canonical layout; mirror rows for display so
    // the app shows the book's printed orientation. Same values, same magic.
    const shown = grid.map((row) => [...row].reverse());
    const res = gridResult(shown, 66, 'النقلة الأولى الغزالية — ثابت 66 = اسم الله');
    res.note = 'أُكملت بقاعدة R1 (قطب=تراب+1، هواء=تراب+2، يابس=نار+1، كرسي=نار−1، رطب=عرش−2، ماء=عرش−1) — مستنتجة من الشبكات نفسها؛ والكتاب يطبع النقلة معكوسة (نار يساراً) مقارنة ببيوت المثلث المعتادة، والقيم نفسها.';
    res.carry = { grid: shown, total: 66 };
    res.fixedGrid = GHAZALI_NAQLAHS[57].grid;
    return res;
  },

  planet_extract(inputs) {
    const letters = String(inputs.letters ?? '').trim();
    if (!letters) throw new Error('أدخل الحروف');
    const r = planetExtract(letters);
    return textResult(r.text ?? JSON.stringify(r), { letters });
  },

  celestial_form() {
    const f = celestialForm();
    const p144 = proofDigitRootSum();
    const p5220 = proofMod360Sum();
    const tableLines = Object.entries(FINAL_TABLE)
      .map(([ch, v]) => `${ch}: ${v}`).join('، ');
    return textResult(
      `${f.text}\n\nالجدول النهائي (28 قيمة): ${tableLines}\n\nالبرهانان: تجفير الـ28 = ${p144}؛ مجموع بواقي القسمة على 360 = ${p5220}.`,
      {},
    );
  },

  celestial_apply(inputs) {
    const letters = String(inputs.letters ?? '').trim();
    if (!letters) throw new Error('أدخل الحروف');
    const r = celestialApply(letters);
    return textResult(r.text, { total: r.total, remainder: r.remainder, quarter: r.quarter });
  },

  talisman_from_wafq() {
    const r = talismanFromWafq();
    const res = gridResult(r.grid, r.total, 'استخراج الطلسم من الوفق — ثابت 3357');
    res.text = `حروف الجفور:\n${r.lettersText}\nالوسط 1119 = مجموع الطبائع المفعلة 486+24+309+300 (القيم المطبوعة؛ انظر ملاحظة التصحيح في الشرح).`;
    res.carry = { grid: r.grid, total: r.total };
    return res;
  },

  // --- مسار المخمس ---
  descent_number(inputs) {
    const n = num(inputs.number);
    if (n === null || n < 1) throw new Error('أدخل العدد');
    const r = descentNumber(n);
    const res = gridResult(r.grid, n, `نزول ${n} في المخمس`);
    res.text = `القسمة على 65: ${n} ÷ 65 = ${r.quotient} باقي ${r.remainder} — الباقي يُضاف إلى البيوت 21–25.`;
    res.carry = { grid: r.grid, total: n, quotient: r.quotient, remainder: r.remainder };
    return res;
  },

  mukhammas_p(inputs) {
    const k = num(inputs.center);
    if (k === null) throw new Error('أدخل المركز K');
    const r = mukhammasP(k);
    const res = gridResult(r.grid, r.total, `مخمس عام — المركز ${k}`);
    res.note = 'قالب P: كل خلية = المركز + إزاحة ثابتة من النمط 0–24؛ الثابت = 5K+60. القالب مستنتج من شبكات الكتاب — الكتاب لم ينصّ عليه لفظاً.';
    res.carry = { grid: r.grid, total: r.total, centre: k };
    return res;
  },

  fiery_wafq() { const g = NAQLAH_GRIDS.fieryWafq; return gridResult(g.grid, g.total, `الوفق الناري — المركز ${g.centre}`); },
  airy_wafq() { const g = NAQLAH_GRIDS.airyWafq; return gridResult(g.grid, g.total, `الوفق الهوائي — المركز ${g.centre}`); },
  watery_wafq() { const g = NAQLAH_GRIDS.wateryWafq; return gridResult(g.grid, g.total, `الوفق المائي — المركز ${g.centre}`); },
  fiery_body() { const g = NAQLAH_GRIDS.fieryBody; return gridResult(g.grid, g.total, `الجسد الناري — المركز ${g.centre}`); },
  humid_hot() { const g = NAQLAH_GRIDS.humidHot; return gridResult(g.grid, g.total, `الرطوبة والحرارة — المركز ${g.centre}`); },
  dry_cold() { const g = NAQLAH_GRIDS.dryCold; return gridResult(g.grid, g.total, `اليبوسة والبرودة — المركز ${g.centre}`); },
  doubled_water() {
    const g = NAQLAH_GRIDS.doubledWater;
    const res = gridResult(g.grid, g.total, 'الماء المضاعف — المركز 3382');
    res.note = 'كمصحَّح: الخلايا السبع 40xx في المطبوع صارت 34xx؛ بيت الماء 20379؛ المساحة 60204 (لا 62004).';
    res.carry = { grid: g.grid, total: g.total };
    return res;
  },

  hollow_mukhammas() {
    const res = gridResult(HOLLOW_MUKHAMMAS, 62004, 'المخمس الخالي — المساحة 62004');
    res.note = 'الوسط فارغ (الخالي)؛ المجموع 62004 هو مجموع الخط لا مجموع الشبكة. كمصحَّح: 17013÷3 = 5671 لا 567؛ والخلية (4,3) = 26140.';
    return res;
  },
  hollow_pegs() {
    const res = gridResult(HOLLOW_PEGS, 62004, 'المخمس الخالي — الأوتاد');
    res.note = 'الأوتاد الأربعة (أ، هـ علويان؛ ش، ذ سفليان) في المخمس الخالي.';
    return res;
  },
  two_poles() {
    // Fully CORRECTED grid (flows-spec appendix A): the engine's TWO_POLES
    // keeps the book's PRINTED values, but choice 69's hollow grid uses the
    // corrected air division (5671), so the poles grid must follow it —
    // otherwise the two grids disagree on 3 cells. Printed values differ
    // at (0,0) 22123→17019, (0,2) 2494→7598, (1,0) 567→5671, (1,2) 20300→15196,
    // (2,3) 7960→13064, (2,4) 31232→26128, (4,3) 16446→11342, (4,4) 11921→17025.
    const grid = [
      [17019, 11354, 7598, 14786, 11247],
      [5671, 22179, 15196, 17031, 1927],
      [15208, 7604, null, 13064, 26128],
      [7393, 17013, 26140, 5781, 5677],
      [16713, 3854, 13070, 11342, 17025],
    ];
    const res = gridResult(grid, 62004, 'القطبان');
    res.note = 'كمصحَّح بالكامل (قسمة الهواء 5671): الخلية (4,3) = 26140؛ والشبكة المطبوعة في الكتاب تختلف في 8 خلايا — انظر ملاحظة التصحيح في الشرح.';
    return res;
  },
  fiery_imprint() { return gridResult(FIERY_IMPRINT, 62004, 'الطبع الناري — الحركة الداخلية'); },

  amlak_names(inputs) {
    // Book example: the 8 numbers of method 96 → their names.
    // Default (no input): the 8 luminous houses of the Basmala mukhammas.
    const arr = inputs.luminous_numbers;
    const vals = Array.isArray(arr) && arr.length ? arr.map((v) => num(v)).filter((v) => v !== null) : luminousValues(BASMALA);
    const lines = vals.map((v) => `${v} → ${amlakName(v)}`).join('\n');
    return textResult(`الأملاك:\n${lines}`, { luminous_numbers: vals });
  },

  // --- مسار الاستخراجات ---
  six_powers(inputs) {
    const word = String(inputs.name ?? inputs.jasad ?? '').trim();
    if (!word) throw new Error('أدخل الاسم أو الجسد');
    const r = sixPowersFromWord(word);
    return textResult(sixPowersText(word), { jasad: r.jasad, ruh: r.ruh, nafs: r.nafs, qalb: r.qalb, aql: r.aql, natural_power: r.qNat, total_power: r.qKul });
  },

  tasarif_amal(inputs) {
    const ruh = num(inputs.ruh);
    if (ruh === null) throw new Error('أدخل الروح');
    const r = tasrifAmal(ruh);
    return textResult(`الروح ${ruh} ÷ 4: الباقي ${r.remainder} — العمل ${r.element}.`, { element: r.element, remainder: r.remainder });
  },

  four_kings(inputs) {
    const vals = {
      nari: num(inputs.nari ?? inputs.fire_sum, FOUR_KINGS_EXAMPLE.nari),
      turabi: num(inputs.turabi ?? inputs.earth_sum, FOUR_KINGS_EXAMPLE.turabi),
      hawa: num(inputs.hawa ?? inputs.air_sum, FOUR_KINGS_EXAMPLE.hawa),
      ma: num(inputs.ma ?? inputs.water_sum, FOUR_KINGS_EXAMPLE.ma),
    };
    const r = fourKings(vals);
    return textResult(r.text, { kings: r.kings });
  },

  oath_names(inputs) {
    let raw = inputs.triangle_numbers;
    if (Array.isArray(raw)) raw = raw.join('، ');
    raw = String(raw ?? '').trim();
    if (!raw) throw new Error('أدخل أعداد المثلث مفصولة بفواصل');
    const nums = raw.split(/[،,\s]+/).map((s) => parseIntArabic(s)).filter((v) => v !== null);
    if (!nums.length) throw new Error('لا أعداد صحيحة');
    const lines = nums.map((n) => {
      const r = oathName(n);
      return `${n}: جفوره ${r.jafour}، الباقي ${r.remainder}، r7=${r.r7} → ${r.name ?? r.letter ?? '—'}${r.note ? ' (' + r.note + ')' : ''}`;
    }).join('\n');
    return textResult(`أسماء القسم:\n${lines}`, {});
  },

  oath_text(inputs) {
    const purpose = String(inputs.purpose ?? '').trim();
    return textResult(`${OATH_TEXT}${purpose ? `\n\nالغرض: ${purpose}` : ''}`, {});
  },

  recitation_counts() {
    const r = recitationCounts();
    const res = gridResult(r.grid, null, 'شبكة التلاوات');
    res.text = `الحالات الأربع:\n1) جفور الخلايا = ${r.case1}\n2) الخلايا mod 63 = ${r.case2}\n3) 339×2 + قطري 60/39 = ${r.case3}\n4) الخلايا mod 5 = ${r.case4} — جفرا 74 هما 11 و2، والرقم 869 يُتلى ${r.days} يوماً.`;
    return res;
  },

  // --- مسار الطلاسم ---
  talisman_tabaie_1(inputs) {
    const sentence = String(inputs.sentence ?? '').trim();
    const r = tabaieFirst();
    return textResult(
      `طلسم الطبائع (الأولى) — الجملة «${sentence || 'جلب زيد إلي هدي'}»:\n`
      + `النار ${r.raw.fire}، التراب ${r.raw.earth}، الهواء ${r.raw.air}، الماء ${r.raw.water} (كمصحَّح: 636 لا 441 المطبوعة — الجملة بلا حاء أصلاً)\n`
      + `المفعّل: الماء ${r.activated.water}؛ المجموع ${r.total} (1314 لا 1119)؛ السلسلة: ${r.talisman}.`,
      { activated: r.total },
    );
  },

  talisman_tabaie_2() {
    const r = tabaieSecond();
    const lines = r.pairs.map((p) => `${p.number}: جفر أول ${p.firstJafr} «${p.first}»، جفر ${p.jafr} «${p.second}»`).join('\n');
    return textResult(`طلسم الطبائع (الثانية):\n${lines}\nالشكل: ${r.shape}`, {});
  },

  letter_seal() {
    const r = letterSeal();
    return textResult(`الخاتم الحرفي:\nالمزج الأول (18 حرفاً): ${r.stage1}\nالسلسلة النهائية: ${r.chain}`, { chain: r.chain });
  },

  talisman_al_mana() {
    const r = talismanAlMana();
    return textResult(
      `طلسم المنع — من البسملة «${r.basmala}»:\n`
      + `19 حرفاً، المجموع ${r.total} (الكتاب يطبع 768 — تبديل أرقام، والجفر 21 واحد في الحالتين)، `
      + `الحروف المكررة (${r.repeatedCount}): ${r.repeatedTypes.join('، ')}؛ 19−5 = 14، جفره 5.\n`
      + `الطلسم: ${r.talisman}`,
      { talisman: r.talisman },
    );
  },
};

// Steps with no computation in the book (key null): show the worked example.
export function runStep(flowId, step, inputs = {}, state = {}) {
  const fn = COMPUTE[step.key];
  if (!fn) {
    return {
      grids: [], text: null, note: null, carry: {}, displayOnly: true,
      displayText: step.workedExample
        ? `مثال الكتاب: ${JSON.stringify(step.workedExample.output, null, 1)}`
        : 'لا حساب في هذه الخطوة — الشرح والمثال أعلاه من الكتاب.',
    };
  }
  return fn(inputs, state);
}

export function stepByKey(spec, key) {
  for (const f of spec.flows) for (const s of f.steps) if (s.key === key) return { flow: f, step: s };
  return null;
}
