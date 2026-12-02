// الرصد (method 54, ص 25–26) — port of _rasd in
// ~/workspace/telegram-private-wafq-bot/methods/calculators.py.
// Vanilla ES module, no dependencies.
//
// Rule: divide the number by 1–9 and sum the integer parts (S); sum
// the fractions (F); whole = S + integer part of F; kasr = sum of the
// decimal digits of F's fractional part — 12 digits for برجي, 9 for
// كوكبي; rasd = whole + kasr.
//
// The fraction sum MUST be exact: Python uses fractions.Fraction.
// JS floats would corrupt the digit extraction (e.g. the corrected
// فرد الزوج 166 depends on 12 exact digits of 0.671825396825…).
// All fraction work below uses BigInt rationals; only plain Numbers
// leave the module.
//
// Book examples: 26 برجي = 119، 37 كوكبي = 151، 37 برجي = 166،
// 44 كوكبي = 160؛ والخير 119+151 = 270، والشر 166+160 = 326.
// Corrected note: the book prints فرد الزوج's kasr as 26; the rule
// (12 digits) gives 62 — otherwise the total would be 130, not 166.

import { normalizeArabic } from './jummal.js';

function gcdBig(a, b) {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) { const t = x % y; x = y; y = t; }
  return x;
}

// Reduced fraction { num, den } as BigInts, den > 0.
function frac(num, den) {
  const g = gcdBig(num, den);
  return { num: num / g, den: den / g };
}

function fracAdd(a, b) {
  return frac(a.num * b.den + b.num * a.den, a.den * b.den);
}

function kindDigits(kind) {
  const k = normalizeArabic(kind || '').trim();
  if (k === 'برجي') return 12;
  if (k === 'كوكبي') return 9;
  throw new Error('kind must be برجي or كوكبي');
}

export function rasd(number, kind) {
  if (!Number.isInteger(number) || number < 1) {
    throw new Error('number must be a positive integer');
  }
  const digits = kindDigits(kind);
  let sInt = 0;
  let fFrac = frac(0n, 1n);
  for (let d = 1; d <= 9; d++) {
    sInt += Math.floor(number / d);
    // Fraction(n, d) − n//d = (n mod d) / d, exactly.
    fFrac = fracAdd(fFrac, frac(BigInt(number % d), BigInt(d)));
  }
  const intPart = fFrac.num / fFrac.den; // BigInt floor, fFrac ≥ 0
  const whole = sInt + Number(intPart);
  let rNum = fFrac.num - intPart * fFrac.den;
  let rDen = fFrac.den;
  const fractionDigits = [];
  for (let i = 0; i < digits; i++) {
    rNum *= 10n;
    const digit = rNum / rDen;
    fractionDigits.push(Number(digit));
    rNum -= digit * rDen;
  }
  const kasr = fractionDigits.reduce((a, b) => a + b, 0);
  return {
    number,
    kind: normalizeArabic(kind).trim(),
    digits,
    integerPartsSum: sInt,
    // Exact fraction sum, as reduced numerator/denominator strings.
    fractionSum: { numerator: fFrac.num.toString(), denominator: fFrac.den.toString() },
    whole,
    fractionDigits,
    kasr,
    rasd: whole + kasr,
  };
}

export function rasdBarji(number) {
  return rasd(number, 'برجي');
}

export function rasdKawkabi(number) {
  return rasd(number, 'كوكبي');
}
