// main.js - frame runner. Loads the episode (/episode/shots.js) and exposes window.frame(t) -> jpeg dataURL for render.js.
// The episode module must export:
//   layers(t) -> [[scene, alpha], ...]   scene = { s: THREE.Scene, cam, update(t), zone: caption y (0.25 | 0.58) }; first = base
// and may export:
//   overlay(t, ls, g)  draw on the 2D canvas after the 3D layers (e.g. the colour veil inside the scale-zoom)
//   cover(v)           v = 0 | 1 -> [scene, cam] posed for cover image v (tools/covers.py adds the title)
import { W, H, R, glc, out, g, ST, Q, CUES, V } from '/core.js';
import { drawLabels } from '/labels.js';
import { drawCounters } from '/counters.js';
import { drawCaption } from '/captions.js';
const EP = await import('/episode/shots.js');
const CLEAN = Q.has('clean'), NOCAP = CLEAN || Q.has('nocap');
window.frame = t => {
  ST.now = t;
  const ls = EP.layers(t); g.globalAlpha = 1; g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  for (const [sc, a] of ls) {
    sc.update(t);
    if (window.DBGCAM) { const [p, q, f] = window.DBGCAM; const c = sc.cam; c.fov = f; c.position.set(...p); c.near = 0.05; c.far = 2000; c.lookAt(V(...q)); c.updateProjectionMatrix(); c.updateMatrixWorld(); }
    R.render(sc.s, sc.cam); g.globalAlpha = a; g.drawImage(glc, 0, 0, W, H);
  }
  g.globalAlpha = 1; if (EP.overlay) EP.overlay(t, ls, g); g.globalAlpha = 1;
  if (!CLEAN) { drawLabels(t, ls); drawCounters(t); }
  if (!NOCAP) drawCaption(t, ls[0][0].zone);
  return out.toDataURL('image/jpeg', 0.93);
};
CUES.sort((a, b) => a.t - b.t);
window.coverFrame = v => {
  g.globalAlpha = 1;
  if (EP.cover) { const [s, cam] = EP.cover(v); R.render(s, cam); g.drawImage(glc, 0, 0, W, H); return out.toDataURL('image/jpeg', 0.95); }
  ST.now = 0; return null;
};
window.ready = true;
