// home.js — Home-screen logic for the private wafq Mini App (pure, no DOM).
// The home screen is a USER tool: one input (a name OR a number), one big
// button, and the wafq right there. Default flow: the triangle — hidden
// rule (method 51, engine/hidden.js) computed from the name's جمل
// (engine/jummal.js; a numeric input is used directly).
//
// sendData payloads carry ONLY THE PARAMETERS (never the image —
// Telegram.WebApp.sendData cannot carry a PNG). The bot redraws the wafq
// from the parameters and sends it in the chat.
//   { flow: 'triangle', method: 'hidden_rule', inputs: { number: N } }

import { jummal } from './engine/jummal.js';
import { generateHiddenTriangle } from './engine/hidden.js';
import { parseIntArabic } from './engine/lib.js';

export const HOME_FLOW = 'triangle';
export const HOME_METHOD = 'hidden_rule';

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

// Generate the home wafq from the raw input: the hidden-rule triangle for
// the resolved number, plus the exact sendData payload for it.
export function generateHomeWafq(raw) {
  const parsed = parseHomeInput(raw);
  const grid = generateHiddenTriangle(parsed.number, 'hidden');
  const payload = buildSendPayload(HOME_FLOW, HOME_METHOD, { number: parsed.number });
  return {
    ...parsed,
    grid,
    total: parsed.number,
    title: `مثلث ${parsed.number} — القاعدة الخفية`,
    payload,
  };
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
