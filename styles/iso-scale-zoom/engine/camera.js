// camera.js - high oblique long-lens camera + the ONE continuous powers-of-ten scale-zoom.
import * as THREE from 'three';
import { W, H, cl, lin, lerp, eio } from '/core.js';
// orbit camera: target T, azimuth az, elevation el (rad; keep el >= ~0.6 = never eye level), distance d, fov (deg; 20-25 = long lens)
export function camSet(cam, T, az, el, d, fov = 22) { cam.fov = fov; cam.position.set(T.x + d * Math.cos(el) * Math.sin(az), T.y + d * Math.sin(el), T.z + d * Math.cos(el) * Math.cos(az)); cam.near = Math.max(0.02, d * 0.03); cam.far = d * 6 + 400; cam.lookAt(T); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
export const newCam = () => new THREE.PerspectiveCamera(22, W / H, 0.1, 1000);
// slow push for ordinary shots: distance d0 shrinking `rate` per second from t0 (2-3.5 %/s; every shot keeps moving)
export const push = (d0, t, t0, rate = 0.022) => d0 * (1 - rate * (t - t0));

// makeScaleZoom - one log-space zoom variable z(t) shared by the MACRO scene (object at real size) and the MICRO scene (inside it).
//   macro camera distance = D0 * exp(-z);  micro camera distance = MD0 * exp(-(z - Z_X))
//   0..tDive      slow push (rate pushK) on the opening framing (= loop-end framing)
//   tDive..tZ1    the dive: one eased move (fast start ramp, long ease-out) from zD to Z_E; at z = Z_X the macro object fills
//                 the frame (macro distance DX) and the micro scene dissolves in (xfade) under a colour veil (tint) that fades off,
//                 micro starts at MD0 (inner detail reads as tiny dots) and ends at MD1 (final size)
//   tOut..tR1     the SAME move reversed (micro -> macro); tBack = when the macro object must be back in frame (on a word)
//   tR1..END      macro eases back to distance D0 = exactly the first frame (seamless loop)
// Tune: DX = macro distance where the object fills the frame; MD0/MD1 = micro start/end distances; accel = ease-out power.
export function makeScaleZoom(o) {
  const { D0 = 30, pushK = 0.016, DX = 0.6, MD0 = 2400, MD1 = 250, tDive, tZ1, tOut, tBack, END, ramp = 0.08, accel = 2.2, veil = [0.25, 0.1, 0.12, 0.8], veilMax = 0.8 } = o;
  const pushZ = t => -Math.log(1 - pushK * t);
  const zD = pushZ(tDive), Z_X = Math.log(D0 / DX), Z_E = Z_X + Math.log(MD0 / MD1);
  const FT = (() => { const n = 2000, a = [0]; let s = 0; for (let i = 1; i <= n; i++) { const u = (i - .5) / n, r = cl(u / ramp); s += (r * r * (3 - 2 * r)) * Math.pow(1 - u, accel); a.push(s); } return a.map(x => x / s); })();
  const FZ = u => { u = cl(u); const x = u * 2000, i = Math.floor(x); return i >= 2000 ? 1 : lerp(FT[i], FT[i + 1], x - i); };
  const zCross = (Z_X - zD) / (Z_E - zD);
  const uCrossRev = (() => { for (let u = 0; u <= 1; u += 0.0005) if (FZ(1 - u) <= zCross) return u; return 0.75; })();
  const tR1 = tOut + (tBack - tOut) / uCrossRev;
  function zoomZ(t) {
    if (t < tDive) return pushZ(t);
    if (t < tOut) return lerp(zD, Z_E, FZ(lin(t, tDive, tZ1)));
    if (t < tR1) return lerp(zD, Z_E, FZ(1 - lin(t, tOut, tR1)));
    return zD * (1 - eio(lin(t, tR1, END)));
  }
  const tAtZ = (z, a, b) => { for (let t = a; t < b; t += 1 / 120) if (zoomZ(t) >= z) return t; return b; };
  const xfade = t => eio(lin(zoomZ(t), Z_X - veil[0], Z_X + veil[1]));               // macro -> micro dissolve inside the object
  const tint = t => veilMax * (1 - lin(zoomZ(t), Z_X - veil[2], Z_X + veil[3]));      // object-colour veil fading off the micro field
  const macroD = t => D0 * Math.exp(-zoomZ(t)), microD = t => MD0 * Math.exp(-(zoomZ(t) - Z_X));
  const inZoom = t => t < tZ1 || t >= tOut;                                           // macro/micro dissolve stretch
  const tCross = tAtZ(Z_X, tDive, tZ1), tCrossOut = tOut + uCrossRev * (tR1 - tOut);
  const Z = { zoomZ, tAtZ, xfade, tint, macroD, microD, inZoom, zD, Z_X, Z_E, tR1, tCross, tCrossOut, uCrossRev, D0, MD0, MD1, tDive, tZ1, tOut, END };
  window.ZOOM = { in: [tDive, tZ1], out: [tOut, END], cross: [tCross, tCrossOut] };   // tools/zoom_check.py reads this (build/zoom.json)
  console.log('scale-zoom', JSON.stringify({ zD, Z_X, Z_E, tCross, tR1, tCrossOut }));
  return Z;
}
