// حساب الجمل (abjad) — port of ~/workspace/telegram-private-wafq-bot/jummal.py
// (which mirrors ~/workspace/telegram-wafq-bot-v2/miniapp/jummal.js exactly:
// same tables, same normalization, same results). Vanilla ES module,
// no dependencies, no build step.
//
// NOTE on scope: the Python module also carries a Quran search
// (search_quran) over a bundled data/quran.json. That search is NOT
// ported here — the data file is not part of this engine directory and
// the task is the abjad engine. The abjad core below is a faithful
// port; normalizeArabicAlt is kept because jummal.py defines it and it
// costs nothing.
//
// Two abjad tables: Mashriqi (default) and Maghrebi — they differ only
// in س/ص/ض/ظ/غ/ش, which swap values; everything else is identical.
//
// Normalization (shared with jummal.py — keep both in sync):
//   - strip tashkeel/diacritics, tatweel, pause marks, sajdah signs
//   - dagger alef U+0670 is stripped in the main form (it is a vowel
//     marker, not a letter: الرحمـٰن normalizes to الرحمن, NOT الرحمان)
//   - alef variants أ إ آ ٱ -> ا ; ة -> ه ; ى -> ي ; ؤ -> و ; ئ -> ي

// Standard Mashriqi abjad table (default).
export const ABJAD = {
  'ا': 1, 'ب': 2, 'ج': 3, 'د': 4, 'ه': 5, 'و': 6, 'ز': 7, 'ح': 8, 'ط': 9,
  'ي': 10, 'ك': 20, 'ل': 30, 'م': 40, 'ن': 50, 'س': 60, 'ع': 70, 'ف': 80,
  'ص': 90, 'ق': 100, 'ر': 200, 'ش': 300, 'ت': 400, 'ث': 500, 'خ': 600,
  'ذ': 700, 'ض': 800, 'ظ': 900, 'غ': 1000,
};

// Maghrebi abjad table: only six letters differ from the Mashriqi table.
export const ABJAD_MAGHRIBI = {
  'ا': 1, 'ب': 2, 'ج': 3, 'د': 4, 'ه': 5, 'و': 6, 'ز': 7, 'ح': 8, 'ط': 9,
  'ي': 10, 'ك': 20, 'ل': 30, 'م': 40, 'ن': 50, 'س': 300, 'ع': 70, 'ف': 80,
  'ص': 60, 'ق': 100, 'ر': 200, 'ش': 1000, 'ت': 400, 'ث': 500, 'خ': 600,
  'ذ': 700, 'ض': 90, 'ظ': 800, 'غ': 900,
};

const VARIANTS = { mashriqi: ABJAD, maghribi: ABJAD_MAGHRIBI };

// Characters removed by normalization: tatweel, tashkeel (incl. madda
// U+0653 and hamza-above U+0654), dagger alef U+0670, Quranic
// annotation marks U+0610-U+061A / U+06D6-U+06ED / U+08D3-U+08E2.
const DIACRITICS = /[ؐ-ؚـً-ٰٟۖ-ۭ࣓-࣢]/g;
const ALEF_MAP = { 'آ': 'ا', 'أ': 'ا', 'إ': 'ا', 'ٱ': 'ا' };

export function normalizeArabic(text) {
  return String(text)
    .replace(DIACRITICS, '')
    .replace(/[آأإٱ]/g, (c) => ALEF_MAP[c])
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي');
}

// Variant form: dagger alef counts as a plain alef (second search form
// in jummal.py — kept for parity).
export function normalizeArabicAlt(text) {
  return normalizeArabic(String(text).replace(/ٰ/g, 'ا'));
}

// حساب الجمل for any text. variant: 'mashriqi' (default) or 'maghribi'.
// Throws on an unknown variant. Returns { total, letters:
// [{letter, value}, ...] }. Letters are reported AFTER normalization;
// spaces, punctuation, diacritics and characters with no abjad value
// (e.g. lone hamza ء) contribute 0 and do not appear in the breakdown.
export function jummal(text, variant = 'mashriqi') {
  const table = VARIANTS[variant];
  if (!table) throw new Error('unknown jummal variant: ' + variant);
  const letters = [];
  let total = 0;
  for (const ch of normalizeArabic(text)) {
    const value = table[ch];
    if (value !== undefined) {
      letters.push({ letter: ch, value });
      total += value;
    }
  }
  return { total, letters };
}
