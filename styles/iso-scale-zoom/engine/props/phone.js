// phone.js - phone on a desk stand whose screen shows a live render of another scene (e.g. this clip's micro field) + a
// progress bar: "while you watched this clip ...". makePhone(s) -> { ph, show(scene, cam, before), setProgress(k 0..1), rtCam }
import * as THREE from 'three';
import { R } from '/core.js';
import { at, rbox } from '/toon.js';
import { newCam } from '/camera.js';
export function makePhone(s, o = {}) {
  const RT = new THREE.WebGLRenderTarget(540, 960, { samples: 4 }); const rtCam = newCam(); rtCam.aspect = 540 / 960;
  const pg = new THREE.Group(); s.add(pg);
  at(rbox(11, 1.2, 8, 0.5, '#D7D7DE'), 0, 0.6, 0, pg); const back = rbox(9, 11, 0.8, 0.3, '#C8C8D2'); back.position.set(0, 6.2, -2.2); back.rotation.x = -0.32; pg.add(back);
  const ph = new THREE.Group(); ph.position.set(0, 8.3, -0.9); ph.rotation.x = -0.32; pg.add(ph); at(rbox(8.2, 15.6, 0.9, 1.0, o.body || '#24272E'), 0, 0, 0, ph);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 14.6), new THREE.MeshBasicMaterial({ map: RT.texture })); scr.position.z = 0.47; ph.add(scr);
  const trk = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 0.2), new THREE.MeshBasicMaterial({ color: 0x777777 })); trk.position.set(0, -6.6, 0.49); ph.add(trk);
  const fill = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.2), new THREE.MeshBasicMaterial({ color: 0xE23B3B })); fill.position.set(0, -6.6, 0.5); ph.add(fill);
  const knob = new THREE.Mesh(new THREE.CircleGeometry(0.22, 16), new THREE.MeshBasicMaterial({ color: 0xffffff })); knob.position.set(0, -6.6, 0.51); ph.add(knob);
  pg.rotation.y = o.ry ?? -0.45;
  const show = (scene, cam) => { R.setRenderTarget(RT); R.render(scene, cam); R.setRenderTarget(null); };
  const setProgress = k => { fill.scale.x = 6.4 * k; fill.position.x = -3.2 + 3.2 * k; knob.position.x = -3.2 + 6.4 * k; };
  return { ph, pg, show, setProgress, rtCam };
}
