// captions.js - one caption chunk at a time (timeline.json caps, from tools/build_tl.py): bold rounded Thai, white with a thick
// black stroke + small drop shadow, gold keywords (#F5C431), centred, no box/glow. zone = y as a fraction of H: ~0.25 or ~0.58,
// whichever is empty in the shot; NEVER below 0.62 (platform UI) - clamped here.
import { W, H, g, FONT, TL } from '/core.js';
export const GOLD = '#F5C431';
export function drawCaption(t, zone = 0.25) {
  const c = TL.caps.find(c => t >= c.s && t < c.e); if (!c) return;
  zone = Math.min(zone, 0.62);
  let fs = 68; g.font = `700 ${fs}px ${FONT}`; const full = c.runs.map(r => r.t).join(''); let w = g.measureText(full).width; if (w > 860) { fs = Math.max(50, Math.floor(fs * 860 / w)); g.font = `700 ${fs}px ${FONT}`; w = g.measureText(full).width; }
  const y = zone * H; let x = W / 2 - w / 2; g.save(); g.textBaseline = 'middle'; g.textAlign = 'left'; g.lineJoin = 'round';
  g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowOffsetY = 5; g.shadowBlur = 2; g.strokeStyle = '#0d0b0c'; g.lineWidth = 15;
  let xx = x; for (const r of c.runs) { g.strokeText(r.t, xx, y); xx += g.measureText(r.t).width; }
  g.shadowColor = 'transparent'; xx = x; for (const r of c.runs) { g.fillStyle = r.c === 'y' ? GOLD : '#ffffff'; g.fillText(r.t, xx, y); xx += g.measureText(r.t).width; }
  g.restore();
}
