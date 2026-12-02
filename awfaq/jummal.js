// حساب الجمل (abjad) + Quran search — plain ES module, no dependencies,
// no build step. Load from a static page with <script type="module">.
//
// Data: ./quran.json (Uthmani text, Tanzil, public domain).
//   { "names": [114 surah names in Arabic], "ayahs": [[surah, ayah, text], ...] }
//
// Normalization (shared with jummal.py — keep both in sync):
//   - strip tashkeel/diacritics, tatweel, pause marks, sajdah signs
//   - dagger alef U+0670 is stripped in the main form (it is a vowel marker,
//     not a letter: الرحمـٰن normalizes to الرحمن, NOT الرحمان)
//   - alef variants أ إ آ ٱ -> ا ; ة -> ه ; ى -> ي ; ؤ -> و ; ئ -> ي
// A second normalized form maps the dagger alef to ا instead of stripping
// it; search matches against EITHER form, so a query typed with a plain
// alef (e.g. "اعطيناك") still finds Uthmani text written with a dagger
// alef (أَعْطَيْنَـٰكَ), while a query "الرحمن" still finds الرحمـٰن.

import quranData from './quran.json' with { type: 'json' };

// Two abjad tables: Mashriqi (default) and Maghrebi — they differ only
// in س/ص/ض/ظ/غ/ش, which swap values; everything else is identical.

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

// Characters removed by normalization: tatweel, tashkeel (incl. madda U+0653
// and hamza-above U+0654), dagger alef U+0670, Quranic annotation marks
// U+0610-U+061A / U+06D6-U+06ED / U+08D3-U+08E2 (pause marks, small letters,
// sajdah sign, etc.).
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

// Variant form: dagger alef counts as a plain alef (used only as a second
// search form — see the header comment).
export function normalizeArabicAlt(text) {
  return normalizeArabic(String(text).replace(/ٰ/g, 'ا'));
}

// حساب الجمل for any text. variant: 'mashriqi' (default) or 'maghribi' —
// the two tables differ only in س/ص/ض/ظ/غ/ش. Throws on an unknown variant.
// Returns { total, letters: [{letter, value}, ...] }.
// Letters are reported AFTER normalization; spaces, punctuation, diacritics
// and characters with no abjad value (e.g. lone hamza ء) contribute 0 and
// do not appear in the breakdown.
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

// --- Quran search -----------------------------------------------------------

let _index = null;
let _firstAyahBySurah = null;
function getIndex() {
  if (_index) return _index;
  _index = quranData.ayahs.map(([surah, ayah, text]) => ({
    surah,
    ayah,
    text,
    norm: normalizeArabic(text),
    normAlt: normalizeArabicAlt(text),
  }));
  _firstAyahBySurah = new Map();
  for (const entry of _index) {
    if (entry.ayah === 1 && !_firstAyahBySurah.has(entry.surah)) {
      _firstAyahBySurah.set(entry.surah, entry);
    }
  }
  return _index;
}

function toHit(entry) {
  return {
    surah: entry.surah,
    surahName: quranData.names[entry.surah - 1],
    ayah: entry.ayah,
    text: entry.text,
  };
}

// Substring search on the normalized text. Returns at most `limit` hits
// (default 50), most relevant first:
//   1. ayah 1 of every surah whose NAME matches the query (e.g. "الرحمن"
//      -> surah 55 ayah 1 first — otherwise the basmala alone would fill
//      the 50-hit cap before surah 55 is reached),
//   2. then text matches in surah order (duplicates removed).
// text is the ORIGINAL Uthmani text with diacritics.
export function searchQuran(query, limit = 50) {
  const q = normalizeArabic(String(query ?? '').trim());
  if (!q) return [];
  const index = getIndex();
  const hits = [];
  const seen = new Set();
  for (let s = 1; s <= quranData.names.length; s++) {
    if (normalizeArabic(quranData.names[s - 1]).includes(q)) {
      const entry = _firstAyahBySurah.get(s);
      if (entry) {
        hits.push(toHit(entry));
        seen.add(`${entry.surah}:${entry.ayah}`);
      }
    }
  }
  for (const entry of index) {
    if (hits.length >= limit) break;
    const key = `${entry.surah}:${entry.ayah}`;
    if (seen.has(key)) continue;
    if (entry.norm.includes(q) || entry.normAlt.includes(q)) {
      hits.push(toHit(entry));
      seen.add(key);
    }
  }
  return hits.slice(0, limit);
}

export const QURAN_AYAH_COUNT = quranData.ayahs.length;
export const QURAN_SURAH_COUNT = quranData.names.length;
