// frame(t) -> JPEG. Shots in shots.js; soft dissolves between shots; captions from caps.js
import { THREE, renderer, render, scene, camera, PU, POST } from './core3.js';
import { SHOTS, END, XF, COVERS } from '/episode/shots.js';
import { loadBody } from './body.js';
import { loadReal } from './real.js';
let cur = -1, S = null, G = null;
function dispose(g) { g.traverse(o => { if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose(); }); }
function enter(i) { if (G) { scene.remove(G); dispose(G); } G = new THREE.Group(); scene.add(G); scene.fog = null; scene.background = null; cur = i; S = SHOTS[i].build(G) || {};
  G.traverse(o => { if ((o.isMesh) && o.renderOrder >= 15 && o.renderOrder <= 22) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => Object.assign(m, { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp, stencilFail: THREE.KeepStencilOp, stencilZFail: THREE.KeepStencilOp })); }); }
function grade(sh) {
  const gd = Object.assign({ sat: 1.04, lift: [0, 0, 0], tint: [1, 1, 1], exp: 1.0, bloom: .22, gamma: 1, thr: 1.2, focus: 3, ap: 0 }, sh.grade || {});
  PU.uSat.value = gd.sat; PU.uLift.value.set(...gd.lift); PU.uTint.value.set(...gd.tint); PU.uRed.value = 0; PU.uGamma.value = gd.gamma; PU.uFlash.value = 0;
  PU.exposure.value = gd.exp; PU.bloom.value = gd.bloom; POST.thr = gd.thr; PU.aperture.value = gd.ap; PU.focus.value = gd.focus; PU.nearK.value = .3;
}
const shotAt = t => { const i = SHOTS.findIndex(s => t >= s.t0 && t < s.t1); return i < 0 ? SHOTS.length - 1 : i; };
window.ready = (async () => { await document.fonts.load('600 40px Prompt'); await document.fonts.load('700 40px Prompt'); await document.fonts.load('700 40px Kanit'); await loadBody(); await loadReal(); return true; })();
window.END = END; window.NCOVERS = (COVERS || []).length;
const BUF = document.createElement('canvas'); BUF.width = W; BUF.height = H; const BX = BUF.getContext('2d');
function shot3d(t, i, extra) {
  if (i !== cur) enter(i);
  const sh = SHOTS[i], lt = t - sh.t0; grade(sh); sh.update(t, lt, S); if (extra) extra(S);
  if (window.DBGCAM) { const D = window.DBGCAM; camera.position.set(...D.p); camera.lookAt(...D.l); camera.fov = D.f || 30; camera.updateProjectionMatrix(); PU.aperture.value = 0; }
  G.traverse(o => o.userData.tick && o.userData.tick(lt, t)); render();
  X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1; X.clearRect(0, 0, W, H); X.drawImage(renderer.domElement, 0, 0);
  X.save(); if (sh.ov && !window.NOOV) sh.ov(t, lt, S); X.restore();
}
window.frame = (t) => {
  const i = shotAt(t);
  // dissolve: the last XF seconds of shot i-1 blend under the first XF of shot i
  const sh = SHOTS[i], d = t - sh.t0;
  if (i > 0 && d < XF / 2) { const a = .5 + d / XF; shot3d(t, i - 1); BX.clearRect(0, 0, W, H); BX.drawImage(cv, 0, 0); shot3d(t, i); X.globalAlpha = 1 - ease(a); X.drawImage(BUF, 0, 0); X.globalAlpha = 1; }
  else if (i < SHOTS.length - 1 && sh.t1 - t < XF / 2) { const a = .5 - (sh.t1 - t) / XF; shot3d(t, i + 1); BX.clearRect(0, 0, W, H); BX.drawImage(cv, 0, 0); shot3d(t, i); X.globalAlpha = ease(a); X.drawImage(BUF, 0, 0); X.globalAlpha = 1; }
  else shot3d(t, i);
  vignette(.16);
  if (window.UI) window.UI(t);
  for (const [a, b, s] of CAPS) if (t >= a && t < b) caption(s, t - a);
  if (t > END - .3) { X.fillStyle = `rgba(0,0,0,${clamp((t - END + .3) / .3, 0, 1)})`; X.fillRect(0, 0, W, H); }
  return cv.toDataURL('image/jpeg', .93);
};
window.cover = (v) => { window.NOOV = 1; const c = COVERS[v], i = shotAt(c.t); shot3d(c.t, i, c.cam); vignette(.16); c.draw(); return cv.toDataURL('image/jpeg', .94); };
