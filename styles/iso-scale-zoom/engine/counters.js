// counters.js - number cards that count up (white card, red border, slight tilt, top-left) and day/year/timer tags
// (black box + gold text, top-left). Both register their own SFX cues: card -> 'card' + 'roll' + 'ding'; tag -> 'card' (g .7).
import { g, FONT, lin, lerp, eo, backOut, cue } from '/core.js';
export const CARDS = [], TAGS = [];
// card({t0, t1, from, to, dur (count-up s), sub: small red line under the number, suffix: ' กม.', ease: 'lin' | default ease-out})
export function card(o) { CARDS.push(o); cue('roll', o.t0 + 0.1, { dur: o.dur }); cue('ding', o.t0 + 0.1 + o.dur); cue('card', o.t0); return o; }
// tag({t0, t1, text: t => string, minText: widest string (keeps the box from jumping)})
export function tag(o) { TAGS.push(o); cue('card', o.t0, { g: 0.7 }); return o; }
const fmt = n => Math.round(n).toLocaleString('en-US');
export function drawCard(t, cd) {
  const a = t - cd.t0; if (a < 0 || t > cd.t1 + 0.15) return; const fade = 1 - lin(t, cd.t1 - 0.05, cd.t1 + 0.15);
  const k = backOut(lin(a, 0, 0.3)); const e = cd.ease === 'lin' ? lin(a, 0.1, 0.1 + cd.dur) : eo(lin(a, 0.1, 0.1 + cd.dur));
  const txt = fmt(lerp(cd.from, cd.to, e)) + (cd.suffix || '');
  g.save(); g.globalAlpha = fade; g.translate(70, 205); g.rotate(-0.045); g.scale(k, k);
  g.font = `700 76px ${FONT}`; const tw = Math.max(g.measureText(fmt(cd.to) + (cd.suffix || '')).width, 300); const w = tw + 70, h = cd.sub ? 172 : 120;
  g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.roundRect(6, 10, w, h, 18); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.roundRect(0, 0, w, h, 18); g.fill(); g.strokeStyle = '#D8303A'; g.lineWidth = 8; g.stroke();
  g.fillStyle = '#1a1a1e'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(txt, 35, 92);
  if (cd.sub) { g.font = `600 38px ${FONT}`; g.fillStyle = '#C8323C'; g.fillText(cd.sub, 37, 148); }
  g.restore();
}
export function drawTag(t, tg) {
  const a = t - tg.t0; if (a < 0 || t > tg.t1 + 0.15) return; const fade = 1 - lin(t, tg.t1 - 0.05, tg.t1 + 0.15); const k = backOut(lin(a, 0, 0.25)), s = tg.text(t);
  g.save(); g.globalAlpha = fade; g.translate(70, 205); g.scale(k, k); g.font = `700 64px ${FONT}`; const w = Math.max(g.measureText(s).width, g.measureText(tg.minText || 'วันที่ 120').width) + 64;
  g.fillStyle = '#111013'; g.beginPath(); g.roundRect(0, 0, w, 104, 12); g.fill(); g.fillStyle = '#F5C431'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText(s, 32, 56); g.restore();
}
export function drawCounters(t) { for (const cd of CARDS) drawCard(t, cd); for (const tg of TAGS) drawTag(t, tg); }
