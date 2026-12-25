// labels.js - tracked callout: black pill (white bold text) + thin vertical line down to a red dot with a white ring.
// label(scene, t0, t1, text, () => worldPos, {len: line px, sfx: {g}}) - pos() is called every frame (projected with scene.cam).
import { W, H, g, FONT, cl, lin, eo, backOut, cue } from '/core.js';
export const LABELS = [];
export const label = (sc, t0, t1, text, pos, o = {}) => { LABELS.push({ sc, t0, t1, text, pos, ...o }); cue('pop', t0, o.sfx || {}); };
export function drawLabel(t, lb, alpha) {
  const a = t - lb.t0; if (a < 0 || t > lb.t1 + 0.2) return;
  const p = lb.pos().project(lb.sc.cam); if (p.z > 1) return; const x = (p.x * .5 + .5) * W, y = (-p.y * .5 + .5) * H;
  const fade = (1 - lin(t, lb.t1 - 0.05, lb.t1 + 0.15)) * alpha, LN = lb.len ?? 120, k1 = eo(lin(a, 0.04, 0.2)), k2 = backOut(lin(a, 0.12, 0.34)), k0 = backOut(lin(a, 0, 0.14));
  g.save(); g.globalAlpha = fade;
  g.strokeStyle = '#141216'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y - 10); g.lineTo(x, y - 10 - LN * k1); g.stroke();
  g.fillStyle = '#141216'; g.beginPath(); g.arc(x, y, 14 * k0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 11.5 * k0, 0, 7); g.fill(); g.fillStyle = '#E2353F'; g.beginPath(); g.arc(x, y, 7.5 * k0, 0, 7); g.fill();
  if (k2 > 0) { g.font = `700 38px ${FONT}`; const tw = g.measureText(lb.text).width, pw = tw + 48, ph = 64; const px = cl(x, pw / 2 + 36, W - pw / 2 - 130), py = y - 10 - LN - ph / 2;   // pill never hugs the right edge (platform buttons)
    g.translate(px, py); g.scale(k2, k2); g.fillStyle = '#121114'; g.beginPath(); g.roundRect(-pw / 2, -ph / 2, pw, ph, ph / 2); g.fill(); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 2.5; g.stroke();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(lb.text, 0, 3); }
  g.restore();
}
// draw every label whose scene is on screen (alpha = that layer's dissolve alpha)
export function drawLabels(t, ls) { for (const lb of LABELS) { const lay = ls.find(x => x[0] === lb.sc); if (lay) drawLabel(t, lb, lay[1]); } }
