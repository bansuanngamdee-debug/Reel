// Episode #2 v2 (Shorts Retention v2 / Director-Grade — TIMELINE Format, Living Room Cold Open, Motivated Held-Still Camera, Local Tremor, Whisper-Synced Giant Cards, Locked Tripod Act 3, Loop)
// "ทำไมกินข้าวเสร็จแล้วนอนทันที ถึงเป็นกรดไหลย้อน?"
import {
  W, H, clamp, lerp, seg, ss, eo, ei, eio, back, hash,
  loadFonts, loadAssets, loadJson,
  getMouthLevel,
  drawSprite, drawBgCover, withCamera, evalCameraTrack,
  drawPaperOverlay, drawAnchoredFace, drawPopCaption, drawHookBanner,
} from '/engine.js';
import { HEALTH_PALETTE, HEALTH_HOOK_STYLE } from '/channel/channel.js';
import { drawCartoonFace } from '/facerig.js';
import {
  drawComicSmokeCloud, drawShockLines, drawSpeechSquash,
} from '/fx.js';

const cv = document.getElementById('c');
const ctx = cv.getContext('2d');

const INK = HEALTH_PALETTE.INK;
const PAPER = HEALTH_PALETTE.PAPER;
const STOMACH_PAPER = '#F5EEE0'; // calibrated corner RGB (245, 238, 224)
const CREAM = '#FFFDF7';
const SAGE = HEALTH_PALETTE.SAGE;
const EMERALD = HEALTH_PALETTE.EMERALD;
const OCHRE = HEALTH_PALETTE.OCHRE;
const CORAL = HEALTH_PALETTE.CORAL;
const PEACH_DOOR = '#F2C4B4';
const RED_ALERT = HEALTH_PALETTE.ALERT;
const GOLD = HEALTH_PALETTE.GOLD;
const ACID_MAIN = '#C5D854';
const ACID_HI = '#EBF3A0';

await loadFonts('/fonts/');
const timing = await loadJson('/episode/build/dialogue_timing.json');
const lipsync = await loadJson('/episode/build/lipsync.json');
const anchors = await loadJson('/style-assets/cast/anchors.json');

const imgs = await loadAssets({
  livingBg: '/episode/assets/living_room_sofa.png',
  womanSofa: '/episode/assets/woman_sofa_heartburn.png',
  stomachBg: '/style-assets/organs/stomach_cutaway.png',
  stomachMask: '/episode/assets/stomach_cavity_mask.png',
  esophBg: '/style-assets/organs/esophagus_valve_cutaway.png',
  esophMask: '/episode/assets/esoph_cavity_mask.png',
  acidGoblin: '/episode/assets/acid_goblin.png',
  guardRing: '/episode/assets/sphincter_guard.png',
  womanLying: '/episode/assets/woman_lying_full.png',
  clinicBg: '/style-assets/cast/clinic_desk.png',
  clinicFg: '/style-assets/cast/clinic_desk_fg.png',
  doctor: '/style-assets/cast/doctor.png',
  mainWoman: '/style-assets/cast/main_woman.png',
});

// Offscreen compositing buffer for 100% pixel-accurate organ-cavity acid clipping
const acidLayer = document.createElement('canvas');
acidLayer.width = W;
acidLayer.height = H;
const acidCtx = acidLayer.getContext('2d');

function drawMaskedAcid(targetCtx, maskImg, opts) {
  const {
    cx, cy, dw, dh, rot = 0,
    waveTopY, t = 0, amp = 12, freq = 0.028, speed = 6.0, alpha = 0.84,
  } = opts;
  acidCtx.save();
  acidCtx.globalCompositeOperation = 'source-over';
  acidCtx.clearRect(0, 0, W, H);

  const grd = acidCtx.createLinearGradient(0, waveTopY - 20, 0, waveTopY + 520);
  grd.addColorStop(0.0, '#CBD95B');
  grd.addColorStop(0.35, '#BFCF48');
  grd.addColorStop(1.0, '#9FB237');
  acidCtx.fillStyle = grd;
  acidCtx.beginPath();
  acidCtx.moveTo(-120, H + 120);
  for (let x = -120; x <= W + 120; x += 22) {
    const wy = waveTopY + Math.sin(x * freq - t * speed) * amp;
    acidCtx.lineTo(x, wy);
  }
  acidCtx.lineTo(W + 120, H + 120);
  acidCtx.closePath();
  acidCtx.fill();

  acidCtx.strokeStyle = 'rgba(241, 248, 174, 0.92)';
  acidCtx.lineWidth = 8;
  acidCtx.lineCap = 'round';
  acidCtx.beginPath();
  for (let x = -120; x <= W + 120; x += 22) {
    const wy = waveTopY + Math.sin(x * freq - t * speed) * amp + 3;
    if (x === -120) acidCtx.moveTo(x, wy);
    else acidCtx.lineTo(x, wy);
  }
  acidCtx.stroke();

  acidCtx.strokeStyle = INK;
  acidCtx.lineWidth = 4.2;
  acidCtx.beginPath();
  for (let x = -120; x <= W + 120; x += 22) {
    const wy = waveTopY + Math.sin(x * freq - t * speed) * amp;
    if (x === -120) acidCtx.moveTo(x, wy);
    else acidCtx.lineTo(x, wy);
  }
  acidCtx.stroke();

  acidCtx.globalCompositeOperation = 'destination-in';
  acidCtx.translate(cx, cy);
  if (rot) acidCtx.rotate(rot);
  acidCtx.drawImage(maskImg, -dw * 0.5, -dh * 0.5, dw, dh);
  acidCtx.restore();

  targetCtx.save();
  targetCtx.globalAlpha *= alpha;
  targetCtx.drawImage(acidLayer, 0, 0);
  targetCtx.restore();
}

// Pre-build radially feathered stomach_cutaway so rotating -68° shows ZERO border seam!
const stomachFeathered = (() => {
  const c = document.createElement('canvas');
  c.width = imgs.stomachBg.naturalWidth;
  c.height = imgs.stomachBg.naturalHeight;
  const g = c.getContext('2d');
  g.drawImage(imgs.stomachBg, 0, 0);
  g.globalCompositeOperation = 'destination-in';
  const cx = c.width * 0.50;
  const cy = c.height * 0.51;
  const rg = g.createRadialGradient(cx, cy, c.width * 0.34, cx, cy, c.width * 0.56);
  rg.addColorStop(0.0, 'rgba(0,0,0,1)');
  rg.addColorStop(0.76, 'rgba(0,0,0,1)');
  rg.addColorStop(1.0, 'rgba(0,0,0,0)');
  g.fillStyle = rg;
  g.fillRect(0, 0, c.width, c.height);
  return c;
})();

const DUR = Number(timing.dur || 58.66);

function lineById(id) {
  return (timing.lines || []).find((l) => l.id === id) || { id, t0: 0, t1: 0, dur: 0, speaker: '' };
}
function inLine(t, id) {
  const l = lineById(id);
  return t >= l.t0 - 0.04 && t <= l.t1 + 0.04;
}

const L01 = lineById('L01');
const L02 = lineById('L02');
const L03 = lineById('L03');
const L04 = lineById('L04');
const L05 = lineById('L05');
const L06 = lineById('L06');
const L07 = lineById('L07');
const L08 = lineById('L08');
const L09 = lineById('L09');
const L10 = lineById('L10');
const L11 = lineById('L11');
const L12 = lineById('L12');
const L13 = lineById('L13');
const L14 = lineById('L14');

// Scene & comedy beat cutpoints derived strictly from dialogue_timing.json
const T_DIVE0 = L01.t1 + 0.04;
const T_S1 = Math.max(T_DIVE0 + 0.34, L02.t0 - 0.04);
const T_S2 = (L04.t1 + L05.t0) * 0.5;
const T_TILT0 = T_S2 + 0.06;
const T_TILT1 = T_TILT0 + 0.68;
const T_S3 = (L06.t1 + L07.t0) * 0.5;
const T_PIVOT = L07.t1;
const T_BREACH0 = L08.t1 - 0.04;
const T_BREACH1 = Math.min(L09.t0 + 0.14, T_BREACH0 + 0.44);
const T_BREACH_MID = (T_BREACH0 + T_BREACH1) * 0.5;
const T_S4 = (L10.t1 + L11.t0) * 0.5;

// Exact faster-whisper word timestamps inside L11 & L13 for progressive 1-by-1 card sync
const T_FLAT = L11.t0 + 0.86;     // "พอนอนราบ"
const T_REFLUX = L11.t0 + 2.80;   // "ไหลย้อนขึ้นมา"
const T_NOMUCUS = L11.t0 + 4.24;  // "หลอดอาหารที่ไม่มีเมือกกันกรด"

const T_HOURS = L13.t0 + 1.16;    // "รอ 2–3 ชั่วโมง"
const T_SPICY = L13.t0 + 3.08;    // "เลี่ยงมื้อดึกมันเผ็ด"
const T_LEFT = L13.t0 + 4.66;     // "นอนตะแคงซ้าย"

// Calibrated anchor for woman_sofa_heartburn.png (864x1152 RGBA, measured via PIL + woman_face_grid.jpg)
const WOMAN_SOFA_ANCHOR = {
  mode: 'human',
  ink: INK,
  inkStyle: 'hand_inked',
  eyeStyle: 'dot',
  blush: true,
  eyeMidU: 0.522,
  eyeMidV: 0.218,
  eyeGapU: 0.068,
  eyeRxU: 0.0145,
  eyeRyU: 0.0135,
  browYU: -0.025,
  browWU: 0.018,
  browThick: 1.24,
  mouthXU: -0.004,
  mouthYU: 0.056,
  mouthScale: 0.62,
  lwU: 0.0040,
};

function bgPoint(u, v, scale = 1.05, dx = 0, dy = 0) {
  const dw = W * scale;
  const dh = H * scale;
  return [(W - dw) * 0.5 + dx + u * dw, (H - dh) * 0.5 + dy + v * dh];
}

// ---------- Hand-inked Canvas 2D Helpers (ZERO emoji fonts!) ----------
function drawInkRoundedRect(c, x, y, w, h, r, fill, lw = 5, stroke = INK) {
  c.save();
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = fill;
  c.fill();
  c.strokeStyle = stroke;
  c.lineWidth = lw;
  c.lineJoin = 'round';
  c.stroke();
  c.translate(1.5, 1.0);
  c.globalAlpha *= 0.24;
  c.lineWidth = lw * 0.66;
  c.stroke();
  c.restore();
}

function drawTimelineBadge(c, label, t, bg = GOLD, fg = INK, enterT = 0) {
  const p = seg(t, enterT, enterT + 0.26);
  if (p <= 0.01) return;
  const sc = back(p, 1.55);
  const bx = W * 0.5;
  const by = 186;
  c.save();
  c.translate(bx, by);
  c.scale(sc, sc);
  c.font = '700 38px Kanit';
  const tw = c.measureText(label).width;
  const bw = Math.max(300, tw + 86);
  const bh = 68;
  // Drop shadow
  c.fillStyle = 'rgba(31, 28, 26, 0.16)';
  c.beginPath();
  c.roundRect(-bw * 0.5 + 4, -bh * 0.5 + 6, bw, bh, bh * 0.5);
  c.fill();
  drawInkRoundedRect(c, -bw * 0.5, -bh * 0.5, bw, bh, bh * 0.5, bg, 5.2);
  // Crisp Canvas 2D stopwatch icon on left
  const ix = -bw * 0.5 + 40;
  c.fillStyle = CREAM;
  c.strokeStyle = INK;
  c.lineWidth = 3.6;
  c.beginPath();
  c.arc(ix, 1, 16, 0, Math.PI * 2);
  c.fill(); c.stroke();
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(ix, -18); c.lineTo(ix, -15);
  c.moveTo(ix - 6, -19); c.lineTo(ix + 6, -19);
  c.moveTo(ix, 1); c.lineTo(ix, -7);
  c.moveTo(ix, 1); c.lineTo(ix + 7, 1);
  c.stroke();

  c.fillStyle = fg;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(label, 18, 2);
  c.restore();
}

function drawPainSparks(c, cx, cy, t, color = RED_ALERT) {
  const pulse = 0.72 + 0.28 * Math.sin(t * 22);
  c.save();
  // Warm crimson heartburn glow behind sparks
  const rg = c.createRadialGradient(cx, cy, 12, cx, cy, 108);
  rg.addColorStop(0.0, `rgba(232, 93, 74, ${0.42 * pulse})`);
  rg.addColorStop(0.65, `rgba(255, 224, 102, ${0.22 * pulse})`);
  rg.addColorStop(1.0, 'rgba(232, 93, 74, 0)');
  c.fillStyle = rg;
  c.beginPath();
  c.arc(cx, cy, 108, 0, Math.PI * 2);
  c.fill();

  c.strokeStyle = color;
  c.lineWidth = 7;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const angles = [-2.4, -1.55, -0.7, 0.05, 0.85, 2.35];
  for (let i = 0; i < angles.length; i++) {
    const a = angles[i];
    const len = 34 + (i % 2) * 14 + Math.sin(t * 20 + i) * 6;
    const x0 = cx + Math.cos(a) * 44;
    const y0 = cy + Math.sin(a) * 44;
    const x1 = cx + Math.cos(a) * (44 + len * 0.48) + Math.sin(a) * 11;
    const y1 = cy + Math.sin(a) * (44 + len * 0.48) - Math.cos(a) * 11;
    const x2 = cx + Math.cos(a) * (44 + len);
    const y2 = cy + Math.sin(a) * (44 + len);
    c.beginPath();
    c.moveTo(x0, y0);
    c.lineTo(x1, y1);
    c.lineTo(x2, y2);
    c.stroke();
  }
  c.restore();
}

function drawDiveSpeedLines(c, p, cx, cy) {
  const a = Math.sin(clamp(p, 0, 1) * Math.PI);
  if (a <= 0.01) return;
  c.save();
  c.globalAlpha = a * 0.85;
  c.strokeStyle = CREAM;
  c.lineWidth = 6;
  c.lineCap = 'round';
  for (let i = 0; i < 20; i++) {
    const ang = (i / 20) * Math.PI * 2 + p * 0.25;
    const r0 = lerp(220, 90, p) + (i % 3) * 35;
    const r1 = 1280;
    c.beginPath();
    c.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
    c.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
    c.stroke();
  }
  c.restore();
}

function drawAcidHero(c, cx, cy, size, opts = {}) {
  const {
    rot = 0, sx = 1, sy = 1, expr = 'happy', mouth = 0, lookAt = null,
    t = 0, seed = 2, alpha = 1, flipX = false,
  } = opts;
  c.save();
  c.globalAlpha *= alpha;
  c.translate(cx, cy);
  if (rot) c.rotate(rot);
  c.scale(sx * (flipX ? -1 : 1), sy);
  c.drawImage(imgs.acidGoblin, -size * 0.5, -size * 0.5, size, size);
  c.restore();

  const faceDist = (0.60 - 0.5) * size * sy;
  const fx = cx - Math.sin(rot) * faceDist;
  const fy = cy + Math.cos(rot) * faceDist;
  c.save();
  c.globalAlpha *= alpha;
  drawCartoonFace(c, {
    x: fx,
    y: fy,
    scale: (size / 390) * Math.min(sx, sy),
    rot,
    mode: 'organ',
    expr,
    mouth,
    lookAt,
    t,
    seed,
    eyeGap: 68,
    eyeRx: 21,
    eyeRy: 24,
    mouthY: 48,
    browY: -36,
    browW: 22,
    mouthScale: 0.85,
    ink: INK,
    lw: 4.5,
    inkStyle: 'hand_inked',
    eyeStyle: 'sclera',
    blush: true,
  });
  c.restore();
}

function drawGuardHero(c, cx, cy, size, opts = {}) {
  const {
    rot = 0, sx = 1, sy = 1, expr = 'happy', mouth = 0, lookAt = null,
    t = 0, seed = 7, alpha = 1, doorOpen = 0, lidColor = '#D88272',
  } = opts;
  const holeX = (0.499 - 0.5) * size;
  const holeY = (0.553 - 0.5) * size;
  const holeR = 0.168 * size;

  c.save();
  c.globalAlpha *= alpha;
  c.translate(cx, cy);
  if (rot) c.rotate(rot);
  c.scale(sx, sy);

  if (doorOpen < 0.99) {
    c.save();
    c.globalAlpha *= 1 - doorOpen * 0.72;
    c.translate(holeX, holeY + doorOpen * size * 0.08);
    const dr = holeR * (1.03 - doorOpen * 0.16);
    c.beginPath();
    c.arc(0, 0, dr, 0, Math.PI * 2);
    c.fillStyle = PEACH_DOOR;
    c.fill();
    const ig = c.createRadialGradient(-dr * 0.25, -dr * 0.25, dr * 0.12, 0, 0, dr);
    ig.addColorStop(0.0, 'rgba(255,253,247,0.45)');
    ig.addColorStop(0.75, 'rgba(232,146,130,0.0)');
    ig.addColorStop(1.0, 'rgba(180,96,82,0.34)');
    c.fillStyle = ig;
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 3.5;
    c.stroke();
    c.restore();
  }

  c.drawImage(imgs.guardRing, -size * 0.5, -size * 0.5, size, size);
  c.restore();

  const localFaceY = holeY + (doorOpen * 0.03 * size);
  const fx = cx - Math.sin(rot) * localFaceY * sy;
  const fy = cy + Math.cos(rot) * localFaceY * sy;
  c.save();
  c.globalAlpha *= alpha;
  drawCartoonFace(c, {
    x: fx,
    y: fy,
    scale: (size / 540) * Math.min(sx, sy),
    rot,
    mode: 'organ',
    expr,
    mouth,
    lookAt,
    t,
    seed,
    eyeGap: 58,
    eyeRx: 19,
    eyeRy: 21,
    mouthY: 42,
    browY: -34,
    browW: 22,
    mouthScale: 0.80,
    ink: INK,
    lw: 4.5,
    inkStyle: 'hand_inked',
    eyeStyle: 'sclera',
    blush: expr !== 'resigned',
    lidColor,
  });
  c.restore();
}

function drawSignpost(c, x, y, label, dir = 'right', rot = 0, popP = 1, accentColor = SAGE, poleH = 110) {
  const p = clamp(popP, 0, 1);
  if (p <= 0.005) return;
  const sY = back(p, 2.0);
  const sX = lerp(0.55, 1.0, eo(p));
  const wobRot = rot + (1 - eo(p)) * (dir === 'left' ? -0.16 : 0.16);

  c.save();
  c.translate(x, y + poleH);
  c.scale(sX, sY);
  c.rotate(wobRot);

  c.beginPath();
  c.ellipse(0, 2, 26, 9, 0, 0, Math.PI * 2);
  c.fillStyle = '#A88255';
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 4;
  c.stroke();

  const pTop = -poleH - 54;
  c.beginPath();
  c.roundRect(-8.5, pTop, 17, poleH + 56, [8, 8, 4, 4]);
  c.fillStyle = '#C99A63';
  c.fill();
  c.save();
  c.clip();
  c.fillStyle = '#AE7F4B';
  c.fillRect(1, pTop, 9, poleH + 58);
  c.restore();
  c.strokeStyle = INK;
  c.lineWidth = 4.2;
  c.stroke();

  c.beginPath();
  c.arc(0, pTop - 2, 10.5, 0, Math.PI * 2);
  c.fillStyle = '#D9B17A';
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 4;
  c.stroke();

  c.save();
  c.translate(0, -poleH);
  c.font = '700 42px Kanit';
  const tw = c.measureText(label).width;
  const bw = Math.max(195, tw + 70);
  const bh = 78;

  const boardPath = () => {
    c.beginPath();
    if (dir === 'right') {
      c.moveTo(-bw * 0.5, -bh * 0.5);
      c.lineTo(bw * 0.5 - 24, -bh * 0.5);
      c.lineTo(bw * 0.5 + 16, 0);
      c.lineTo(bw * 0.5 - 24, bh * 0.5);
      c.lineTo(-bw * 0.5, bh * 0.5);
      c.closePath();
    } else if (dir === 'left') {
      c.moveTo(-bw * 0.5 + 24, -bh * 0.5);
      c.lineTo(bw * 0.5, -bh * 0.5);
      c.lineTo(bw * 0.5, bh * 0.5);
      c.lineTo(-bw * 0.5 + 24, bh * 0.5);
      c.lineTo(-bw * 0.5 - 16, 0);
      c.closePath();
    } else {
      c.roundRect(-bw * 0.5, -bh * 0.5, bw, bh, 20);
    }
  };
  boardPath();
  c.fillStyle = CREAM;
  c.fill();
  c.save();
  c.clip();
  c.fillStyle = accentColor;
  if (dir === 'right') c.fillRect(bw * 0.5 - 32, -bh * 0.5, 60, bh);
  else if (dir === 'left') c.fillRect(-bw * 0.5 - 28, -bh * 0.5, 60, bh);
  else c.fillRect(-bw * 0.5, bh * 0.5 - 14, bw, 16);
  c.restore();
  boardPath();
  c.strokeStyle = INK;
  c.lineWidth = 4.8;
  c.lineJoin = 'round';
  c.stroke();

  c.fillStyle = INK;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const txOff = dir === 'right' ? -10 : (dir === 'left' ? 10 : 0);
  c.fillText(label, txOff, dir === 'none' ? -4 : 1);
  c.restore();
  c.restore();
}

// Hand-inked หมูกระทะ chunks (pork belly, egg, rice, chili)
function drawFoodChunk(c, x, y, type, sz, rot = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.strokeStyle = INK;
  c.lineWidth = 4;
  c.lineJoin = 'round';
  if (type === 'pork') {
    c.fillStyle = '#B86E42';
    c.beginPath();
    c.roundRect(-sz * 0.6, -sz * 0.42, sz * 1.2, sz * 0.84, sz * 0.28);
    c.fill(); c.stroke();
    c.fillStyle = '#E8BE96';
    c.beginPath();
    c.roundRect(-sz * 0.48, -sz * 0.30, sz * 0.96, sz * 0.22, sz * 0.1);
    c.fill();
  } else if (type === 'egg') {
    c.fillStyle = CREAM;
    c.beginPath();
    c.ellipse(0, 0, sz * 0.52, sz * 0.40, 0, 0, Math.PI * 2);
    c.fill(); c.stroke();
    c.fillStyle = '#EEB43E';
    c.beginPath();
    c.arc(0, sz * 0.04, sz * 0.22, 0, Math.PI * 2);
    c.fill(); c.stroke();
  } else if (type === 'rice') {
    c.fillStyle = '#FAF5E6';
    c.beginPath();
    c.ellipse(0, 0, sz * 0.55, sz * 0.36, 0, 0, Math.PI * 2);
    c.fill(); c.stroke();
    c.strokeStyle = '#D7CEB5';
    c.lineWidth = 2.6;
    c.beginPath();
    c.moveTo(-sz * 0.22, -sz * 0.06); c.lineTo(-sz * 0.08, -sz * 0.1);
    c.moveTo(sz * 0.12, sz * 0.08); c.lineTo(sz * 0.26, sz * 0.04);
    c.stroke();
  } else {
    c.fillStyle = RED_ALERT;
    c.beginPath();
    c.ellipse(0, 0, sz * 0.46, sz * 0.18, 0.2, 0, Math.PI * 2);
    c.fill(); c.stroke();
  }
  c.restore();
}

function drawSweatDrops(c, x, y, t, count = 3, spread = 85) {
  for (let i = 0; i < count; i++) {
    const cyc = (t * 2.1 + i * 0.33) % 1;
    const dx = ((i - (count - 1) * 0.5) * spread * 0.72) + (i % 2 === 0 ? -24 : 24);
    const dy = cyc * 72 - 20;
    c.save();
    c.globalAlpha = (1 - cyc) * 0.92;
    c.translate(x + dx, y + dy);
    c.fillStyle = '#89C8E4';
    c.strokeStyle = INK;
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(0, -14);
    c.quadraticCurveTo(11, 2, 0, 12);
    c.quadraticCurveTo(-11, 2, 0, -14);
    c.fill(); c.stroke();
    c.restore();
  }
}

function drawTremorArcs(c, cx, cy, rad, t, color = RED_ALERT) {
  const pulse = 0.55 + 0.45 * Math.sin(t * 32);
  c.save();
  c.lineCap = 'round';
  for (const side of [-1, 1]) {
    for (let ring = 0; ring < 2; ring++) {
      const rr = rad + ring * 30 + pulse * 8;
      c.strokeStyle = ring === 0 ? color : INK;
      c.lineWidth = ring === 0 ? 7.5 : 5;
      c.globalAlpha = ring === 0 ? 0.92 : 0.68;
      c.beginPath();
      if (side < 0) c.arc(cx, cy, rr, Math.PI - 0.44, Math.PI + 0.44);
      else c.arc(cx, cy, rr, -0.44, 0.44);
      c.stroke();
    }
  }
  c.restore();
}

function drawGloomAndSigh(c, x, y, t, age) {
  c.save();
  c.globalAlpha = clamp(age * 2.5, 0, 0.78);
  c.strokeStyle = '#566170';
  c.lineWidth = 6.5;
  c.lineCap = 'round';
  for (let i = -2; i <= 2; i++) {
    const sx = x + i * 26;
    const h = 44 + (Math.abs(i) % 2) * 18 + Math.sin(t * 2.5 + i) * 5;
    c.beginPath();
    c.moveTo(sx, y - 208);
    c.lineTo(sx, y - 208 + h);
    c.stroke();
  }
  c.restore();

  if (age >= 0 && age < 1.35) {
    const u = age / 1.35;
    c.save();
    c.globalAlpha = Math.sin(u * Math.PI) * 0.92;
    const px = x + 68 + u * 92;
    const py = y + 36 - u * 26;
    const r = 14 + u * 18;
    const blobs = [
      [px, py, r],
      [px + r * 0.72, py + r * 0.22, r * 0.64],
      [px - r * 0.4, py + r * 0.35, r * 0.48],
    ];
    // Clean outline-first then fill-over union (ZERO internal crossing lines!)
    c.fillStyle = INK;
    for (const [bx, by, br] of blobs) {
      c.beginPath();
      c.arc(bx, by, br + 4.2, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = CREAM;
    for (const [bx, by, br] of blobs) {
      c.beginPath();
      c.arc(bx, by, br, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }
}

// ---------- Canvas 2D Vector Icons for Act-3 Giant Progressive Cards ----------
function drawIconBed(c, cx, cy, r = 56, lyingFlat = true) {
  c.save();
  c.translate(cx, cy);
  c.strokeStyle = INK;
  c.lineWidth = 4.6;
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.fillStyle = '#C99A63';
  c.beginPath();
  c.roundRect(-r * 1.15, r * 0.10, r * 2.3, r * 0.34, 6);
  c.fill(); c.stroke();
  c.beginPath();
  c.moveTo(-r * 1.0, r * 0.44); c.lineTo(-r * 1.0, r * 0.78);
  c.moveTo(r * 1.0, r * 0.44); c.lineTo(r * 1.0, r * 0.78);
  c.stroke();
  c.fillStyle = CREAM;
  c.beginPath();
  c.roundRect(-r * 1.04, -r * 0.22, r * 0.56, r * 0.34, 10);
  c.fill(); c.stroke();
  if (lyingFlat) {
    c.fillStyle = '#F2C6B0';
    c.beginPath();
    c.arc(-r * 0.62, -r * 0.28, r * 0.22, 0, Math.PI * 2);
    c.fill(); c.stroke();
    c.fillStyle = CORAL;
    c.beginPath();
    c.roundRect(-r * 0.36, -r * 0.24, r * 1.40, r * 0.36, 12);
    c.fill(); c.stroke();
  }
  c.restore();
}

function drawIconAcidWaveUp(c, cx, cy, r = 54) {
  c.save();
  c.translate(cx, cy);
  c.fillStyle = ACID_MAIN;
  c.strokeStyle = INK;
  c.lineWidth = 4.6;
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(-r * 0.45, r * 0.72);
  c.quadraticCurveTo(-r * 0.65, r * 0.10, -r * 0.22, -r * 0.18);
  c.lineTo(-r * 0.52, -r * 0.18);
  c.lineTo(0, -r * 0.85);
  c.lineTo(r * 0.52, -r * 0.18);
  c.lineTo(r * 0.22, -r * 0.18);
  c.quadraticCurveTo(r * 0.65, r * 0.10, r * 0.45, r * 0.72);
  c.closePath();
  c.fill(); c.stroke();
  c.fillStyle = ACID_HI;
  c.beginPath();
  c.arc(-r * 0.12, r * 0.34, r * 0.14, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

function drawIconFlame(c, cx, cy, r = 54) {
  c.save();
  c.translate(cx, cy);
  c.fillStyle = RED_ALERT;
  c.strokeStyle = INK;
  c.lineWidth = 4.8;
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(0, -r * 0.92);
  c.bezierCurveTo(r * 0.52, -r * 0.44, r * 0.78, r * 0.05, r * 0.62, r * 0.52);
  c.quadraticCurveTo(r * 0.35, r * 0.90, 0, r * 0.90);
  c.quadraticCurveTo(-r * 0.35, r * 0.90, -r * 0.62, r * 0.52);
  c.bezierCurveTo(-r * 0.78, r * 0.05, -r * 0.52, -r * 0.44, 0, -r * 0.92);
  c.fill(); c.stroke();
  c.fillStyle = GOLD;
  c.beginPath();
  c.moveTo(0, -r * 0.25);
  c.quadraticCurveTo(r * 0.38, r * 0.28, 0, r * 0.72);
  c.quadraticCurveTo(-r * 0.38, r * 0.28, 0, -r * 0.25);
  c.fill();
  c.restore();
}

function drawIconClock(c, cx, cy, r = 58) {
  c.save();
  c.translate(cx, cy);
  c.fillStyle = CREAM;
  c.strokeStyle = INK;
  c.lineWidth = 5;
  c.beginPath();
  c.arc(0, 0, r * 0.90, 0, Math.PI * 2);
  c.fill(); c.stroke();
  c.fillStyle = GOLD;
  c.beginPath();
  c.moveTo(0, 0);
  c.arc(0, 0, r * 0.74, -Math.PI * 0.5, 0, false);
  c.closePath();
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 4;
  c.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI * 0.5;
    c.beginPath();
    c.moveTo(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62);
    c.lineTo(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78);
    c.stroke();
  }
  c.lineWidth = 5.8;
  c.beginPath();
  c.moveTo(0, 0); c.lineTo(0, -r * 0.54);
  c.moveTo(0, 0); c.lineTo(r * 0.44, 0);
  c.stroke();
  c.fillStyle = RED_ALERT;
  c.beginPath();
  c.arc(0, 0, 6.2, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

function drawIconNoSpicy(c, cx, cy, r = 58) {
  c.save();
  c.translate(cx, cy);
  c.save();
  c.rotate(-0.45);
  c.fillStyle = RED_ALERT;
  c.strokeStyle = INK;
  c.lineWidth = 4.6;
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(-r * 0.50, -r * 0.14);
  c.quadraticCurveTo(0, -r * 0.34, r * 0.58, r * 0.22);
  c.quadraticCurveTo(r * 0.18, r * 0.56, -r * 0.44, r * 0.16);
  c.closePath();
  c.fill(); c.stroke();
  c.strokeStyle = EMERALD;
  c.lineWidth = 6.8;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-r * 0.48, -r * 0.04);
  c.quadraticCurveTo(-r * 0.66, -r * 0.34, -r * 0.50, -r * 0.44);
  c.stroke();
  c.restore();
  c.strokeStyle = RED_ALERT;
  c.lineWidth = 9.5;
  c.beginPath();
  c.arc(0, 0, r * 0.88, 0, Math.PI * 2);
  c.stroke();
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-r * 0.60, -r * 0.60);
  c.lineTo(r * 0.60, r * 0.60);
  c.stroke();
  c.strokeStyle = INK;
  c.lineWidth = 3.0;
  c.beginPath();
  c.arc(0, 0, r * 0.88 + 4.8, 0, Math.PI * 2);
  c.stroke();
  c.restore();
}

function drawIconSleepLeft(c, cx, cy, r = 58) {
  c.save();
  c.translate(cx, cy);
  c.strokeStyle = INK;
  c.lineWidth = 4.6;
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.fillStyle = '#C99A63';
  c.beginPath();
  c.moveTo(-r * 0.94, r * 0.56);
  c.lineTo(r * 0.94, r * 0.56);
  c.lineTo(r * 0.94, r * 0.28);
  c.lineTo(-r * 0.94, r * 0.28);
  c.closePath();
  c.fill(); c.stroke();
  c.fillStyle = CREAM;
  c.beginPath();
  c.moveTo(-r * 0.90, r * 0.28);
  c.lineTo(-r * 0.90, -r * 0.26);
  c.lineTo(r * 0.16, r * 0.28);
  c.closePath();
  c.fill(); c.stroke();
  c.fillStyle = '#F2C6B0';
  c.beginPath();
  c.arc(-r * 0.50, -r * 0.26, r * 0.24, 0, Math.PI * 2);
  c.fill(); c.stroke();
  // Emerald curved arrow pointing smoothly downward-left toward the elevated head
  c.strokeStyle = EMERALD;
  c.lineWidth = 7.2;
  const acx = r * 0.28;
  const acy = -r * 0.16;
  const ar = r * 0.42;
  const endA = Math.PI * 1.05;
  c.beginPath();
  c.arc(acx, acy, ar, -0.25, endA, true);
  c.stroke();
  const tx = acx + Math.cos(endA) * ar;
  const ty = acy + Math.sin(endA) * ar;
  c.fillStyle = EMERALD;
  c.beginPath();
  c.moveTo(tx - 1, ty + 16);
  c.lineTo(tx - 15, ty - 7);
  c.lineTo(tx + 13, ty - 11);
  c.closePath();
  c.fill();
  c.restore();
}

function drawSoftCloudBubble(c, cx, cy, rx, ry, t, seed = 1) {
  const puffs = [
    [-0.78, 0.08, 0.30], [-0.52, -0.34, 0.34], [-0.14, -0.46, 0.38],
    [0.24, -0.42, 0.36], [0.58, -0.26, 0.32], [0.78, 0.12, 0.30],
    [0.54, 0.40, 0.32], [0.16, 0.48, 0.34], [-0.24, 0.46, 0.34],
    [-0.60, 0.36, 0.30],
  ];
  const trace = (sx, sy, ox = 0, oy = 0) => {
    c.beginPath();
    c.ellipse(cx + ox, cy + oy, rx * sx * 0.88, ry * sy * 0.84, 0, 0, Math.PI * 2);
    for (let i = 0; i < puffs.length; i++) {
      const [px, py, pr] = puffs[i];
      const wob = 1 + Math.sin(t * 1.4 + i + seed) * 0.015;
      c.moveTo(cx + ox + px * rx * sx + ry * pr * sy * wob, cy + oy + py * ry * sy);
      c.arc(cx + ox + px * rx * sx, cy + oy + py * ry * sy, ry * pr * sy * wob, 0, Math.PI * 2);
    }
  };
  c.save();
  trace(1.06, 1.07, 4, 8);
  c.fillStyle = 'rgba(232, 166, 149, 0.34)';
  c.fill();
  c.restore();

  c.save();
  trace(1.0, 1.0, 0, 0);
  c.fillStyle = 'rgba(255, 250, 243, 0.94)';
  c.fill();
  c.globalAlpha = 0.24;
  trace(0.95, 0.93, 0, 4);
  c.fillStyle = '#F0C6BA';
  c.fill();
  c.restore();

  c.save();
  c.strokeStyle = 'rgba(196, 126, 114, 0.65)';
  c.lineWidth = 4;
  c.beginPath();
  c.roundRect(cx - rx * 0.86, cy - ry * 0.72, rx * 1.72, ry * 1.44, ry * 0.68);
  c.setLineDash([14, 10]);
  c.stroke();
  c.restore();
}

// ---------- SCENE 0: LIVING ROOM SOFA COLD OPEN (L01) ----------
function renderColdOpen(t) {
  const womM = getMouthLevel(lipsync, 'main_woman', t);
  const diveP = seg(t, T_DIVE0, T_S1);

  const wH = 1040;
  const wW = wH * (imgs.womanSofa.naturalWidth / imgs.womanSofa.naturalHeight);
  const baseWx = 18;
  const baseWy = 608;
  const chestX = baseWx + 0.495 * wW;
  const chestY = baseWy + 0.395 * wH;

  // Camera locked steady throughout L01 -> ONE motivated Whip-Zoom Dive into chest!
  const cam = evalCameraTrack([
    { t: 0.0, zoom: 1.00, x: 540, y: 960, shakeAmp: 0 },
    { t: T_DIVE0, zoom: 1.00, x: 540, y: 960, shakeAmp: 0, ease: 'linear' },
    { t: T_S1, zoom: 2.45, x: chestX, y: chestY, shakeAmp: 0, ease: 'ei' },
  ], t);

  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);

  withCamera(ctx, cam, () => {
    // True 1-point perspective living room interior (rock-steady!)
    drawBgCover(ctx, imgs.livingBg, { scale: 1.0 });

    // Soft grounded contact shadows: hip shadow on sofa cushion + TWO individual sock shadows on oak floor!
    ctx.save();
    ctx.fillStyle = 'rgba(31, 28, 26, 0.18)';
    ctx.beginPath();
    ctx.ellipse(baseWx + 0.435 * wW, baseWy + 0.688 * wH, 108, 19, 0.04, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(31, 28, 26, 0.25)';
    ctx.beginPath();
    ctx.ellipse(baseWx + 0.625 * wW, baseWy + 0.935 * wH, 52, 11, 0, 0, Math.PI * 2);
    ctx.ellipse(baseWx + 0.708 * wW, baseWy + 0.933 * wH, 50, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Local pain shiver STRICTLY on น้องมินต์ (room stays 100% still!)
    const womJitX = t < 1.10 ? Math.sin(t * 42) * 3.0 * (1 - t / 1.10) : 0;
    const womRect = { x: baseWx + womJitX, y: baseWy, w: wW, h: wH };

    // Heartburn crimson-gold sparks right over her upper chest collar so pain reads instantly!
    const sq = drawSpeechSquash(womM, 0.018);
    ctx.save();
    const pivX = womRect.x + 0.48 * womRect.w;
    const pivY = womRect.y + 0.69 * womRect.h; // pinned at hips so torso breathes on sofa cushion!
    ctx.translate(pivX, pivY);
    ctx.scale(sq.sx, sq.sy);
    ctx.translate(-pivX, -pivY);
    ctx.drawImage(imgs.womanSofa, womRect.x, womRect.y, womRect.w, womRect.h);

    // Subtle crisp spark accents radiating around her chest-clutching hand
    drawPainSparks(ctx, womRect.x + 0.505 * womRect.w, womRect.y + 0.40 * womRect.h, t);

    drawAnchoredFace(ctx, womRect, WOMAN_SOFA_ANCHOR, {
      expr: t < 1.15 ? 'pain' : 'confused',
      mouth: womM,
      lookAt: [chestX + 165, chestY + 20],
      t,
      seed: 9,
    });
    ctx.restore();
  });

  if (diveP > 0.01) {
    drawDiveSpeedLines(ctx, diveP, W * 0.5, H * 0.46);
    ctx.save();
    ctx.fillStyle = CORAL;
    ctx.globalAlpha = ei(clamp((diveP - 0.55) / 0.45, 0, 1)) * 0.85;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
}

// ---------- SCENE 1: 00:01 UPRIGHT STOMACH — MOTIVATED HELD-STILL SHOT-REVERSE-SHOT (L02–L04) ----------
function renderStomachFull(t) {
  const s = 1.05;
  const lt = t - T_S1;
  const stM = getMouthLevel(lipsync, 'stomach', t);
  const acidM = getMouthLevel(lipsync, 'acid', t);
  const valveM = getMouthLevel(lipsync, 'valve', t);

  const [esoX, esoY] = bgPoint(0.411, 0.24, s);
  const [stX, stY] = bgPoint(0.645, 0.425, s);
  const [poolX, poolY] = bgPoint(0.50, 0.625, s);
  const fillP = ss(seg(lt, 0.05, 1.35));
  const waveY = poolY + 46 - fillP * 32;
  const gx = poolX - 120;
  const gy = waveY - 38;
  const guardX = esoX;
  const guardY = esoY + 60;

  // Strictly motivated held-still Shot-Reverse-Shot (ZERO drift, ZERO whole-frame shake!)
  const cam = evalCameraTrack([
    { t: T_S1, zoom: 1.00, x: 540, y: 960, shakeAmp: 0 },
    { t: L02.t0 + 0.14, zoom: 1.00, x: 540, y: 960, shakeAmp: 0, ease: 'linear' },
    { t: L02.t0 + 0.40, zoom: 1.45, x: stX - 15, y: stY + 25, shakeAmp: 0, ease: 'eo' },
    { t: L02.t1, zoom: 1.45, x: stX - 15, y: stY + 25, shakeAmp: 0, ease: 'linear' },
    { t: L03.t0 + 0.24, zoom: 1.52, x: gx + 35, y: gy + 10, shakeAmp: 0, ease: 'eo' },
    { t: L03.t1, zoom: 1.52, x: gx + 35, y: gy + 10, shakeAmp: 0, ease: 'linear' },
    { t: L04.t0 + 0.26, zoom: 1.56, x: guardX + 95, y: guardY - 5, shakeAmp: 0, ease: 'eo' },
    { t: T_S2, zoom: 1.56, x: guardX + 95, y: guardY - 5, shakeAmp: 0, ease: 'linear' },
  ], t);

  ctx.fillStyle = STOMACH_PAPER;
  ctx.fillRect(0, 0, W, H);

  withCamera(ctx, cam, () => {
    drawBgCover(ctx, imgs.stomachBg, { scale: s });

    drawMaskedAcid(ctx, imgs.stomachMask, {
      cx: W * 0.5, cy: H * 0.5, dw: W * s, dh: H * s, rot: 0,
      waveTopY: waveY, t, amp: 10, freq: 0.028, speed: 5.2, alpha: 0.82,
    });

    // Falling หมูกระทะ chunks from esophagus into bubbling acid pool
    const foods = [
      { t0: 0.04, type: 'pork', tx: poolX - 110, sz: 72, rot: -0.22 },
      { t0: 0.22, type: 'rice', tx: poolX + 18, sz: 76, rot: 0.14 },
      { t0: 0.42, type: 'egg', tx: poolX + 135, sz: 68, rot: 0.25 },
      { t0: 0.62, type: 'pork', tx: poolX - 35, sz: 64, rot: 0.4 },
      { t0: 0.82, type: 'chili', tx: poolX + 82, sz: 58, rot: -0.35 },
    ];
    for (let i = 0; i < foods.length; i++) {
      const f = foods[i];
      if (lt < f.t0) continue;
      const dp = seg(lt, f.t0, f.t0 + 0.48);
      const fx = lerp(esoX, f.tx, eo(dp));
      let fy;
      if (dp < 1) fy = lerp(-60, waveY + 14, ei(dp));
      else {
        const bt = lt - (f.t0 + 0.48);
        const bounce = Math.abs(Math.sin(bt * 9)) * Math.exp(-bt * 4.5) * 38;
        fy = waveY + 14 - bounce + Math.sin(t * 2.8 + i) * 7;
      }
      drawFoodChunk(ctx, fx, fy, f.type, f.sz, f.rot + Math.sin(t * 2.4 + i) * 0.08);
    }

    // Playful acid bubbles rising on L03
    if (t >= L03.t0 - 0.15) {
      for (let i = 0; i < 8; i++) {
        const cyc = (t * (0.85 + (i % 3) * 0.2) + i * 0.29) % 1;
        const bx = poolX - 180 + (hash(i * 17) * 380);
        const by = waveY + 35 - cyc * 240;
        const br = 10 + (i % 3) * 6;
        ctx.save();
        ctx.globalAlpha = Math.sin(cyc * Math.PI) * 0.85;
        ctx.fillStyle = ACID_HI;
        ctx.strokeStyle = INK;
        cLineWidth(ctx, 3);
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.restore();
      }
    }

    // Local pain shiver only on stomach face during L02
    const stJitX = inLine(t, 'L02') ? Math.sin(t * 42) * 3.0 : 0;
    let stExpr = 'pain';
    if (inLine(t, 'L03')) stExpr = 'shock';
    else if (t >= L04.t0 - 0.05) stExpr = 'angry';

    drawCartoonFace(ctx, {
      x: stX + stJitX,
      y: stY,
      scale: 1.06,
      rot: -0.05,
      mode: 'organ',
      expr: stExpr,
      mouth: stM,
      lookAt: [poolX - 10, waveY - 30],
      t,
      seed: 11,
      eyeGap: 88,
      eyeRx: 25,
      eyeRy: 29,
      mouthY: 62,
      browY: -44,
      browW: 26,
      ink: INK,
      lw: 4.8,
      inkStyle: 'hand_inked',
      eyeStyle: 'sclera',
      blush: true,
    });
    if (inLine(t, 'L02')) drawSweatDrops(ctx, stX + stJitX, stY - 50, t, 3, 120);

    // Acid Goblin trio bouncing on acid wave
    const sqA = drawSpeechSquash(acidM, 0.07);
    const bounceL = inLine(t, 'L03') ? Math.abs(Math.sin(t * 9.5)) * 34 : Math.sin(t * 3.1) * 10;
    drawAcidHero(ctx, poolX + 115, waveY - 12 - Math.abs(Math.sin(t * 7 + 1)) * 18, 142, {
      rot: Math.sin(t * 4) * 0.14, expr: 'happy', mouth: 0, lookAt: [stX, stY], t, seed: 22, flipX: true,
    });
    drawAcidHero(ctx, poolX + 12, waveY + 16 - Math.abs(Math.sin(t * 6.5 + 2)) * 15, 116, {
      rot: -Math.sin(t * 3.8) * 0.12, expr: 'happy', mouth: 0, lookAt: [stX, stY], t, seed: 23,
    });
    drawAcidHero(ctx, gx, gy - bounceL, 232, {
      rot: Math.sin(t * 3.2) * 0.10,
      sx: sqA.sx, sy: sqA.sy,
      expr: inLine(t, 'L03') ? 'happy' : 'smirk',
      mouth: acidM,
      lookAt: [stX, stY],
      t, seed: 21,
    });

    // Sphincter guard at top esophageal neck + signpost during L04
    const sqV = drawSpeechSquash(valveM, 0.055);
    drawGuardHero(ctx, guardX, guardY, 218, {
      sx: sqV.sx, sy: sqV.sy,
      expr: t >= L04.t0 ? 'smirk' : 'neutral',
      mouth: valveM,
      lookAt: [gx, gy],
      t, seed: 31,
    });

    if (t >= L04.t0 - 0.05) {
      drawSignpost(ctx, guardX + 210, guardY - 40, 'ประตูหูรูด', 'left', 0.03, seg(t, L04.t0, L04.t0 + 0.36), SAGE, 96);
    }
  });

  if (lt < 0.18) {
    ctx.save();
    ctx.fillStyle = CORAL;
    ctx.globalAlpha = (1 - eo(lt / 0.18)) * 0.72;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  // Screen-space TIMELINE badge
  drawTimelineBadge(ctx, '00:01 หลังกินอิ่ม', t, GOLD, INK, T_S1 + 0.05);
}

function cLineWidth(c, w) {
  c.lineWidth = w;
}

// ---------- SCENE 2: 00:05 THE BIG TILT + THOUGHT-CLOUD (L05–L06, Camera Locked Steady 1.00!) ----------
function renderStomachTilt(t) {
  const valveM = getMouthLevel(lipsync, 'valve', t);
  const acidM = getMouthLevel(lipsync, 'acid', t);
  const tiltP = seg(t, T_TILT0, T_TILT1);
  const rotDeg = -68 * (tiltP > 0 ? back(tiltP, 1.35) : 0);
  const rot = (rotDeg * Math.PI) / 180;
  const isTilted = tiltP > 0.15;

  // Rock-steady camera (ZERO drift, ZERO whole-frame shake!)
  ctx.fillStyle = STOMACH_PAPER;
  ctx.fillRect(0, 0, W, H);

  const shiftP = eio(seg(t, T_TILT0 - 0.04, T_TILT0 + 0.40));
  const cx = W * 0.52;
  const cy = lerp(H * 0.50, H * 0.54, shiftP);
  const drawH = lerp(H * 0.80, H * 0.70, shiftP);
  const drawW = drawH * (stomachFeathered.width / stomachFeathered.height);

  const rotPt = (u, v) => {
    const lx = (u - 0.5) * drawW;
    const ly = (v - 0.5) * drawH;
    return [
      cx + lx * Math.cos(rot) - ly * Math.sin(rot),
      cy + lx * Math.sin(rot) + ly * Math.cos(rot),
    ];
  };

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.drawImage(stomachFeathered, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
  ctx.restore();

  const [esoX, esoY] = rotPt(0.411, 0.255);
  const [poolX, poolY] = rotPt(0.50, 0.64);
  const [stX, stY] = rotPt(0.64, 0.42);

  // Gravity-bound acid surging horizontally left strictly masked inside rotated stomach
  const surge = eio(seg(t, T_TILT0 + 0.16, T_S3));
  if (surge > 0.02) {
    const waveTopY = lerp(poolY + 18, esoY + 6, surge);
    drawMaskedAcid(ctx, imgs.stomachMask, {
      cx, cy, dw: drawW, dh: drawH, rot,
      waveTopY, t, amp: 12, freq: 0.034, speed: 8.2, alpha: clamp(surge * 1.4, 0, 0.86),
    });
  }

  const slideFoods = [
    { type: 'pork', offX: 20, offY: 55, sz: 54 },
    { type: 'egg', offX: 90, offY: 42, sz: 50 },
    { type: 'rice', offX: -38, offY: 66, sz: 56 },
  ];
  for (let i = 0; i < slideFoods.length; i++) {
    const sf = slideFoods[i];
    const fx = lerp(poolX + sf.offX, esoX + 140 + sf.offX * 0.55, eo(surge));
    const fy = lerp(poolY + sf.offY * 0.45, esoY + 62 + Math.sin(t * 6 + i) * 12, eo(surge));
    drawFoodChunk(ctx, fx, fy, sf.type, sf.sz, -surge * 0.8 + i * 0.3);
  }

  drawCartoonFace(ctx, {
    x: stX, y: stY, scale: lerp(0.88, 0.78, shiftP), rot: rot * 0.7, mode: 'organ',
    expr: isTilted ? 'shock' : 'neutral', mouth: 0, lookAt: [esoX, esoY],
    t, seed: 11, eyeGap: 84, eyeRx: 22, eyeRy: 26, mouthY: 58,
    ink: INK, lw: 4.5, inkStyle: 'hand_inked', eyeStyle: 'sclera', blush: true,
  });

  // Surfing acid goblins charging straight LEFT into sphincter guard
  const sqA = drawSpeechSquash(acidM, 0.06);
  const gX = lerp(poolX + 20, esoX + 178, eo(surge));
  const gY = lerp(poolY - 12, esoY + 22, eo(surge)) + Math.sin(t * 7.2) * 12;
  drawAcidHero(ctx, gX + 115, gY - 20, 114, {
    rot: -0.25 * surge, expr: 'happy', mouth: 0, lookAt: [esoX, esoY], t, seed: 42, flipX: true,
  });
  drawAcidHero(ctx, gX + 165, gY + 52, 102, {
    rot: 0.18 * surge, expr: 'happy', mouth: 0, lookAt: [esoX, esoY], t, seed: 43,
  });
  drawAcidHero(ctx, gX, gY, 188, {
    rot: -0.18 * surge + Math.sin(t * 5) * 0.08,
    sx: sqA.sx, sy: sqA.sy,
    expr: isTilted ? 'happy' : 'smirk',
    mouth: acidM,
    lookAt: [esoX, esoY],
    t, seed: 21,
  });

  // Local panic shiver STRICTLY on sphincter_guard (stomach wall stays steady!)
  const guardJitX = isTilted ? Math.sin(t * 46) * 4.0 : 0;
  const sqV = drawSpeechSquash(valveM, 0.06);
  drawGuardHero(ctx, esoX + guardJitX, esoY + (isTilted ? 8 : 34), lerp(255, 224, shiftP), {
    rot: rot * 0.55,
    sx: sqV.sx, sy: sqV.sy,
    expr: isTilted ? 'shock' : 'smirk',
    mouth: valveM,
    lookAt: [gX, gY],
    t, seed: 31,
  });
  if (isTilted) {
    drawSweatDrops(ctx, esoX + guardJitX - 8, esoY - 68, t, 3, 82);
    drawShockLines(ctx, esoX + guardJitX, esoY, t, { radius: 138, count: 9, len: 24, color: INK, lw: 4.5 });
  }

  // Top 1/4 Pastel Blush-Pink Thought Cloud showing น้องมินต์ lying flat comfortably!
  const cloudP = seg(t, T_S2, T_S2 + 0.34);
  const cs = back(cloudP, 1.5);
  const cloudCx = W * 0.5;
  const cloudCy = 358;

  const lineP = ss(seg(t, T_S2 + 0.20, T_S2 + 0.52));
  if (lineP > 0.02) {
    const y0 = 515;
    const y1 = lerp(y0, 700, lineP);
    ctx.save();
    ctx.strokeStyle = 'rgba(136, 98, 86, 0.72)';
    ctx.lineWidth = 4.5;
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.moveTo(W * 0.49, y0);
    ctx.quadraticCurveTo(W * 0.48, (y0 + y1) * 0.5, W * 0.51, y1);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = CREAM;
    ctx.strokeStyle = '#886256';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(W * 0.51, y1, 9, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(cloudCx, cloudCy);
  ctx.scale(cs, cs);
  ctx.translate(-cloudCx, -cloudCy);

  drawSoftCloudBubble(ctx, cloudCx, cloudCy, 415, 162, t, 7);

  const flopP = seg(t, T_S2 + 0.04, T_S2 + 0.46);
  const flopY = flopP < 1
    ? lerp(cloudCy - 52, cloudCy + 16, back(flopP, 1.6))
    : cloudCy + 16 + Math.sin(t * 2.4) * 3;
  const flopSquash = flopP >= 0.72 && flopP < 1.0
    ? 1 + Math.sin((flopP - 0.72) / 0.28 * Math.PI) * 0.06
    : 1;
  const wDrawW = 635;
  const wDrawH = wDrawW * (imgs.womanLying.naturalHeight / imgs.womanLying.naturalWidth);
  ctx.save();
  ctx.translate(cloudCx - 6, flopY);
  ctx.scale(flopSquash, 1 / flopSquash);
  ctx.drawImage(imgs.womanLying, -wDrawW * 0.5, -wDrawH * 0.5, wDrawW, wDrawH);
  ctx.restore();

  // Drifting sleepy Zzz letters
  const zAge = t - (T_S2 + 0.42);
  if (zAge > 0) {
    ctx.save();
    ctx.fillStyle = '#B8766A';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < 3; i++) {
      const cyc = (zAge * 0.58 + i * 0.33) % 1;
      ctx.globalAlpha = Math.sin(cyc * Math.PI) * 0.90;
      const zx = 225 + cyc * 45 + Math.sin(cyc * 5 + i) * 8;
      const zy = 305 - cyc * 72;
      ctx.font = `700 ${28 + i * 5}px Kanit`;
      ctx.fillText('Z', zx, zy);
    }
    ctx.restore();
  }

  drawTimelineBadge(ctx, '00:05 กินอิ่ม → นอนราบ!', t, RED_ALERT, CREAM, T_S2 + 0.04);
  ctx.restore();
}

// ---------- SCENE 3: 00:15 ESOPHAGUS BREACH & L07->L08 EMOTIONAL PIVOT (L07–L10) ----------
function renderEsophagusBreach(t) {
  const s = 1.05;
  const valveM = getMouthLevel(lipsync, 'valve', t);
  const acidM = getMouthLevel(lipsync, 'acid', t);
  const pivotP = ss(seg(t, T_PIVOT + 0.04, L08.t0 + 0.14)) * (1 - ss(seg(t, T_BREACH0 - 0.08, T_BREACH_MID + 0.10)));
  const isResigned = t >= T_PIVOT + 0.05 && t < T_BREACH_MID;
  const isBreached = t >= T_BREACH_MID;
  const isBurn = t >= L09.t0 - 0.06;

  const [pinchX, pinchY] = bgPoint(0.526, 0.515, s);
  const [tubeX, tubeTopY] = bgPoint(0.495, 0.25, s);
  const [, acidBaseY] = bgPoint(0.50, 0.78, s);

  // Motivated Camera: Wide (L07) -> Punch-In CU on Guard pivot (L08) -> Pull-Out Wide on breach (L09–L10), ALL HELD STILL!
  const cam = evalCameraTrack([
    { t: T_S3, zoom: 1.00, x: 540, y: 960, shakeAmp: 0 },
    { t: T_PIVOT + 0.08, zoom: 1.00, x: 540, y: 960, shakeAmp: 0, ease: 'linear' },
    { t: L08.t0 + 0.10, zoom: 1.38, x: pinchX, y: pinchY, shakeAmp: 0, ease: 'eo' },
    { t: T_BREACH0 - 0.06, zoom: 1.38, x: pinchX, y: pinchY, shakeAmp: 0, ease: 'linear' },
    { t: T_BREACH1 + 0.08, zoom: 1.00, x: 540, y: 960, shakeAmp: 0, ease: 'eo' },
    { t: T_S4, zoom: 1.00, x: 540, y: 960, shakeAmp: 0, ease: 'linear' },
  ], t);

  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);

  withCamera(ctx, cam, () => {
    // Rock-steady esophagus cutaway backdrop (0 px jitter EVER!)
    drawBgCover(ctx, imgs.esophBg, { scale: s });

    if (isBurn) {
      const heatEnv = ss(seg(t, L09.t0 - 0.06, L09.t0 + 0.35));
      ctx.save();
      ctx.globalAlpha = heatEnv * (0.42 + 0.14 * Math.sin(t * 11));
      const hg = ctx.createRadialGradient(tubeX, tubeTopY + 120, 30, tubeX, tubeTopY + 140, 340);
      hg.addColorStop(0.0, 'rgba(232, 93, 74, 0.90)');
      hg.addColorStop(0.6, 'rgba(242, 189, 75, 0.45)');
      hg.addColorStop(1.0, 'rgba(232, 93, 74, 0)');
      ctx.fillStyle = hg;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();

      ctx.save();
      ctx.strokeStyle = RED_ALERT;
      ctx.globalAlpha = heatEnv * 0.78;
      ctx.lineWidth = 6.5;
      ctx.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const hx = tubeX - 195 + (i % 2 === 0 ? 0 : 390) + (i > 1 ? (i % 2 === 0 ? -38 : 38) : 0);
        const drift = ((t * 140 + i * 70) % 220);
        const hy0 = pinchY - 70 - drift;
        ctx.beginPath();
        for (let k = 0; k <= 8; k++) {
          const yy = hy0 - k * 22;
          const xx = hx + Math.sin(k * 0.9 + t * 8 + i) * 14;
          if (k === 0) ctx.moveTo(xx, yy);
          else ctx.lineTo(xx, yy);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    const surgeUp = isBreached ? 1.0 : ss(seg(t, T_S3, T_BREACH0));
    if (surgeUp > 0.02) {
      const aY = isBreached
        ? lerp(acidBaseY - 20, pinchY + 125, 0.85)
        : acidBaseY - surgeUp * 115;
      drawMaskedAcid(ctx, imgs.esophMask, {
        cx: W * 0.5, cy: H * 0.5, dw: W * s, dh: H * s, rot: 0,
        waveTopY: aY, t, amp: 15, freq: 0.024, speed: 7.5, alpha: 0.86,
      });
    }

    // Acid goblins: ramming BELOW -> shooting UP after breach!
    if (!isBreached) {
      const ram = isResigned ? 8 : Math.abs(Math.sin(t * 7.5)) * 45;
      drawAcidHero(ctx, pinchX - 105, acidBaseY - 40 - ram, 150, {
        expr: 'happy', mouth: 0, lookAt: [pinchX, pinchY], t, seed: 51,
      });
      drawAcidHero(ctx, pinchX + 108, acidBaseY - 20 - ram * 0.8, 138, {
        expr: 'smirk', mouth: 0, lookAt: [pinchX, pinchY], t, seed: 52, flipX: true,
      });
      drawAcidHero(ctx, pinchX, acidBaseY - 95 - ram, 190, {
        expr: 'happy', mouth: 0, lookAt: [pinchX, pinchY], t, seed: 53,
      });
    } else {
      const sp = eo(seg(t, T_BREACH_MID, T_BREACH_MID + 0.65));
      const sqA = drawSpeechSquash(acidM, 0.06);
      drawAcidHero(ctx, lerp(pinchX, tubeX - 24, sp), lerp(pinchY + 120, 480, sp) + Math.sin(t * 4.5) * 14, 156, {
        rot: Math.sin(t * 3.5) * 0.14, expr: 'happy', mouth: 0, lookAt: [pinchX + 220, pinchY], t, seed: 51,
      });
      drawAcidHero(ctx, lerp(pinchX, tubeX + 26, sp), lerp(pinchY + 160, 720, sp) + Math.cos(t * 4.2) * 12, 138, {
        rot: -Math.sin(t * 3.8) * 0.12, expr: 'happy', mouth: 0, lookAt: [pinchX + 220, pinchY], t, seed: 52, flipX: true,
      });
      drawAcidHero(ctx, lerp(pinchX, tubeX + 4, sp), lerp(pinchY + 90, 355, sp) + Math.sin(t * 3.6) * 12, 222, {
        rot: Math.sin(t * 3.2) * 0.08,
        sx: sqA.sx, sy: sqA.sy,
        expr: t >= L10.t0 ? 'smirk' : 'happy',
        mouth: acidM,
        lookAt: [pinchX + 215, pinchY],
        t, seed: 21,
      });
    }

    // Sphincter guard: localized tremor + curved arcs (( )) on L07 -> resigned on L08 -> slides right on breach!
    const strainJitX = inLine(t, 'L07') ? Math.sin(t * 46) * 4.2 : 0;
    const strainJitY = inLine(t, 'L07') ? Math.cos(t * 34) * 2.0 : 0;
    const slideP = eio(seg(t, T_BREACH_MID, T_BREACH_MID + 0.50));
    const gx = lerp(pinchX, pinchX + 265, slideP) + strainJitX;
    const gy = lerp(pinchY + 4, pinchY + 18, slideP) + (isResigned ? 8 : 0) + strainJitY;
    const gRot = lerp(0, 0.24, slideP);

    let gExpr = 'pain';
    if (isResigned) gExpr = 'resigned';
    else if (isBurn) gExpr = t >= L10.t0 ? 'shock' : 'pain';

    const sqV = drawSpeechSquash(valveM, isResigned ? 0.032 : 0.06);
    drawGuardHero(ctx, gx, gy, 300, {
      rot: gRot,
      sx: sqV.sx, sy: sqV.sy,
      expr: gExpr,
      mouth: valveM,
      lookAt: isBreached ? [tubeX, 340] : (isResigned ? [gx + 10, gy + 140] : [pinchX, acidBaseY]),
      doorOpen: slideP * 0.85,
      lidColor: '#D88272',
      t, seed: 31,
    });

    if (inLine(t, 'L07')) {
      drawTremorArcs(ctx, gx, gy + 10, 152, t, RED_ALERT);
      drawSweatDrops(ctx, gx, gy - 90, t, 3, 105);
    }
    if (isResigned) drawGloomAndSigh(ctx, gx, gy - 4, t, t - L08.t0);
    if (inLine(t, 'L09')) drawShockLines(ctx, gx, gy, t, { radius: 175, count: 10, len: 30, color: RED_ALERT, lw: 5 });

    drawComicSmokeCloud(ctx, t, T_BREACH0, T_BREACH1, pinchX, pinchY, 1.05);

    if (isBurn) {
      drawSignpost(ctx, 255, 435, 'แสบร้อนกลางอก!', 'none', -0.05, seg(t, L09.t0, L09.t0 + 0.34), '#FCECE7', 110);
    }
  });

  // Cool blue-grey comic gloom wash + vignette marking L07 -> L08 emotional pivot!
  if (pivotP > 0.01) {
    ctx.save();
    ctx.fillStyle = `rgba(58, 80, 112, ${0.22 * pivotP})`;
    ctx.fillRect(0, 0, W, H);
    const vg = ctx.createRadialGradient(W * 0.5, H * 0.5, 360, W * 0.5, H * 0.5, 1120);
    vg.addColorStop(0, 'rgba(30, 44, 66, 0)');
    vg.addColorStop(1, `rgba(30, 44, 66, ${0.34 * pivotP})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  // Screen-space TIMELINE badge
  drawTimelineBadge(ctx, isBreached ? '00:15 หูรูดแตก!' : '00:15 ดันสุดแรง!', t, isBreached ? RED_ALERT : GOLD, isBreached ? CREAM : INK, T_S3 + 0.04);
}

// ---------- SCENE 4: ACT 3 — LOCKED STATIC TRIPOD + GIANT WHISPER-SYNCED CARDS (L11–L14) ----------
function renderClinic(t) {
  const docM = getMouthLevel(lipsync, 'doctor', t);
  const womanM = getMouthLevel(lipsync, 'main_woman', t);

  // 100% LOCKED STATIC TRIPOD — zero zoom, zero pan, zero drift!
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);
  drawBgCover(ctx, imgs.clinicBg, { scale: 1.0 });

  const docH = 1000;
  const docW = docH * (imgs.doctor.naturalWidth / imgs.doctor.naturalHeight);
  const docRect = { x: -115, y: 535, w: docW, h: docH };
  drawSprite(ctx, imgs.doctor, docRect.x, docRect.y, docRect.w, docRect.h, { pivotX: 0, pivotY: 0 });

  const womH = 1000;
  const womW = womH * (imgs.mainWoman.naturalWidth / imgs.mainWoman.naturalHeight);
  const womRect = { x: 455, y: 565, w: womW, h: womH };
  drawSprite(ctx, imgs.mainWoman, womRect.x + womRect.w * 0.5, womRect.y + womRect.h * 0.5, womRect.w, womRect.h, {
    flipX: true,
  });

  const docEye = [
    docRect.x + anchors.doctor.eyeMidU * docRect.w,
    docRect.y + anchors.doctor.eyeMidV * docRect.h,
  ];
  const womEye = [
    womRect.x + (1 - anchors.main_woman.eyeMidU) * womRect.w,
    womRect.y + anchors.main_woman.eyeMidV * womRect.h,
  ];

  const docExpr = inLine(t, 'L11') ? 'neutral' : 'happy';
  let womExpr = 'neutral';
  if (inLine(t, 'L12')) womExpr = 'confused';
  else if (t >= L13.t0) womExpr = 'happy';

  drawAnchoredFace(ctx, docRect, anchors.doctor, {
    expr: docExpr, mouth: docM, lookAt: womEye, t, seed: 3,
  });
  drawAnchoredFace(ctx, womRect, anchors.main_woman, {
    flipX: true, expr: womExpr, mouth: womanM, lookAt: docEye, t, seed: 9,
  });

  drawBgCover(ctx, imgs.clinicFg, { scale: 1.0, dy: 30 });

  const cardsActive = (t >= T_FLAT - 0.08 && t < L12.t0 - 0.04) || t >= L13.t0 - 0.08;
  if (cardsActive) {
    ctx.save();
    const hg = ctx.createRadialGradient(W * 0.5, 360, 140, W * 0.5, 360, 490);
    hg.addColorStop(0, 'rgba(245, 239, 228, 0.96)');
    hg.addColorStop(0.68, 'rgba(245, 239, 228, 0.86)');
    hg.addColorStop(1, 'rgba(245, 239, 228, 0)');
    ctx.fillStyle = hg;
    ctx.fillRect(0, 90, W, 560);
    ctx.restore();
  }

  const drawFloatTile = (tx, ty, tw, th, rad, fill) => {
    ctx.save();
    ctx.fillStyle = 'rgba(31, 28, 26, 0.16)';
    ctx.beginPath();
    cRoundRect(ctx, tx + 5, ty + 9, tw, th, rad);
    ctx.fill();
    ctx.restore();
    drawInkRoundedRect(ctx, tx, ty, tw, th, rad, fill, 6);
  };

  const drawPopCard = (startT, x, y, w, h, bg, drawContent) => {
    const p = seg(t, startT, startT + 0.26);
    if (p <= 0.01) return;
    const sc = back(p, 1.55);
    const cx = x + w * 0.5;
    const cy = y + h * 0.5;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sc, sc);
    ctx.translate(-cx, -cy);
    drawFloatTile(x, y, w, h, 32, bg);
    drawContent(cx, cy);
    ctx.restore();
  };

  const drawPopArrow = (startT, ax, ay) => {
    const p = seg(t, startT, startT + 0.22);
    if (p <= 0.01) return;
    const sc = back(p, 1.8);
    ctx.save();
    ctx.translate(ax, ay);
    ctx.scale(sc, sc);
    ctx.beginPath();
    ctx.arc(0, 0, 29, 0, Math.PI * 2);
    ctx.fillStyle = GOLD;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.6;
    ctx.stroke();
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-11, 0); ctx.lineTo(11, 0);
    ctx.moveTo(2, -10); ctx.lineTo(12, 0); ctx.lineTo(2, 10);
    ctx.stroke();
    ctx.restore();
  };

  const drawTopPill = (startT, label, w, bg, fg) => {
    const p = seg(t, startT, startT + 0.26);
    if (p <= 0.01) return;
    const sc = back(p, 1.5);
    const y = 138;
    const h = 84;
    ctx.save();
    ctx.translate(W * 0.5, y + h * 0.5);
    ctx.scale(sc, sc);
    ctx.translate(-W * 0.5, -(y + h * 0.5));
    drawInkRoundedRect(ctx, W * 0.5 - w * 0.5, y, w, h, h * 0.5, bg, 6);
    ctx.fillStyle = fg;
    ctx.font = '700 48px Kanit';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, W * 0.5, y + h * 0.5 + 2);
    ctx.restore();
  };

  if (t >= T_FLAT && t < L12.t0 - 0.02) {
    // Beat A (L11) — Giant 3-card chain popping 1-by-1 synced to exact faster-whisper offsets!
    const exitFade = 1 - ss(seg(t, L12.t0 - 0.20, L12.t0 - 0.02));
    ctx.save();
    ctx.globalAlpha = exitFade;

    drawTopPill(T_FLAT, 'ต้นเหตุกรดไหลย้อน!', 540, RED_ALERT, CREAM);

    drawPopCard(T_FLAT, 42, 244, 302, 332, '#FAF3E3', (cx) => {
      drawIconBed(ctx, cx, 360, 56, true);
      ctx.fillStyle = INK;
      ctx.font = '700 48px Kanit';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('นอนราบ', cx, 502);
    });

    drawPopArrow(T_REFLUX, 366, 410);
    drawPopCard(T_REFLUX, 389, 244, 302, 332, '#F4F7DF', (cx) => {
      drawIconAcidWaveUp(ctx, cx, 358, 56);
      ctx.fillStyle = RED_ALERT;
      ctx.font = '700 46px Kanit';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('กรดย้อน ↑', cx, 502);
    });

    drawPopArrow(T_NOMUCUS, 713, 410);
    drawPopCard(T_NOMUCUS, 736, 244, 302, 332, '#FCECE7', (cx) => {
      drawIconFlame(ctx, cx, 358, 56);
      ctx.fillStyle = RED_ALERT;
      ctx.font = '700 46px Kanit';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('ไร้เมือก ✗', cx, 502);
    });

    ctx.restore();
  } else if (t >= L13.t0 - 0.02) {
    // Beat C (L13–L14) — Giant 3 safety tiles popping 1-by-1 synced to exact faster-whisper offsets!
    drawTopPill(L13.t0, 'จำ 3 ข้อนี้!', 500, GOLD, INK);

    drawPopCard(T_HOURS, 42, 244, 302, 332, '#EEF5EE', (cx) => {
      drawIconClock(ctx, cx, 348, 58);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = EMERALD;
      ctx.font = '700 48px Kanit';
      ctx.fillText('2–3 ชม.', cx, 470);
      ctx.fillStyle = INK;
      ctx.font = '700 34px Kanit';
      ctx.fillText('ค่อยนอน', cx, 526);
    });

    drawPopCard(T_SPICY, 389, 244, 302, 332, '#FCECE7', (cx) => {
      drawIconNoSpicy(ctx, cx, 348, 58);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = RED_ALERT;
      ctx.font = '700 44px Kanit';
      ctx.fillText('งดมัน-เผ็ด', cx, 470);
      ctx.fillStyle = INK;
      ctx.font = '700 34px Kanit';
      ctx.fillText('มื้อดึก', cx, 526);
    });

    drawPopCard(T_LEFT, 736, 244, 302, 332, '#FAF3E3', (cx) => {
      drawIconSleepLeft(ctx, cx, 348, 58);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = EMERALD;
      ctx.font = '700 44px Kanit';
      ctx.fillText('ตะแคงซ้าย', cx, 470);
      ctx.fillStyle = INK;
      ctx.font = '700 34px Kanit';
      ctx.fillText('หนุนหัวสูง', cx, 526);
    });
  }
}

function cRoundRect(c, x, y, w, h, r) {
  c.roundRect(x, y, w, h, r);
}

// ---------- Main deterministic render loop ----------
function render(t) {
  if (t < T_S1) renderColdOpen(t);
  else if (t < T_S2) renderStomachFull(t);
  else if (t < T_S3) renderStomachTilt(t);
  else if (t < T_S4) renderEsophagusBreach(t);
  else renderClinic(t);

  drawPaperOverlay(ctx, { alpha: 0.20, seed: 42 });

  // Screen-space locked Top Curiosity Hook Banner (0.0 -> 2.8s)
  drawHookBanner(ctx, 'กินอิ่มแล้วนอนทันที เกิดอะไรขึ้น?!', t, {
    ...HEALTH_HOOK_STYLE,
    tStart: 0,
    tEnd: Math.min(2.8, T_S1),
    tag: 'ใครชอบทำแบบนี้?',
  });

  // Always-On Universal 9:16 Safe-Zone Captions (0:00 -> end)
  drawPopCaption(ctx, timing, t, { y: H * 0.748, x: 490, maxW: 740, size: 78, stroke: INK });
}

// ---------- Rich Synced Comic SFX Map ----------
const EV = [
  // Scene 0: Living Room Sofa Cold Open
  { t: 0.04, type: 'gasp_sting', gain: 0.68 },
  { t: 0.10, type: 'alarm_pulse', d: 0.85, gain: 0.18 },
  { t: T_DIVE0, type: 'whoosh', d: Number((T_S1 - T_DIVE0).toFixed(2)), gain: 0.88 },

  // Scene 1: 00:01 Upright Stomach
  { t: T_S1 + 0.06, type: 'pop', gain: 0.40 },
  { t: T_S1 + 0.48, type: 'splash', gain: 0.72 },
  { t: T_S1 + 0.68, type: 'splash', gain: 0.62 },
  { t: T_S1 + 0.86, type: 'pop', gain: 0.44 },
  { t: L02.t0 + 0.10, type: 'stomach_rumble', d: 1.0, gain: 0.44 },
  { t: L03.t0 - 0.04, type: 'bubbles', d: Number(Math.max(1.0, L04.t0 - L03.t0).toFixed(2)), gain: 0.54 },
  { t: L03.t0 + 0.14, type: 'boing', gain: 0.48 },
  { t: L04.t0 + 0.04, type: 'pop', gain: 0.42 },

  // Scene 2: 00:05 Big Tilt!
  { t: T_S2, type: 'whoosh', d: 0.36, gain: 0.74 },
  { t: T_TILT0, type: 'record_scratch', gain: 0.52 },
  { t: T_TILT0 + 0.14, type: 'whoosh', d: 0.50, gain: 0.80 },
  { t: T_TILT0 + 0.62, type: 'thud', gain: 0.76 },
  { t: L05.t0 + 0.22, type: 'gasp_sting', gain: 0.44 },
  { t: L05.t0 + 0.48, type: 'splash', gain: 0.64 },
  { t: L06.t0 - 0.02, type: 'bubbles', d: Number(Math.max(1.0, T_S3 - L06.t0).toFixed(2)), gain: 0.48 },
  { t: L06.t0 + 0.28, type: 'boing', gain: 0.44 },

  // Scene 3: 00:15 Guard Strain -> Resigned Pivot -> Breach!
  { t: T_S3, type: 'whoosh', d: 0.34, gain: 0.76 },
  { t: L07.t0 + 0.35, type: 'thud', gain: 0.62 },
  { t: L07.t0 + 1.05, type: 'boing', gain: 0.46 },
  { t: L07.t0 + 1.75, type: 'thud', gain: 0.64 },
  { t: T_PIVOT + 0.05, type: 'record_scratch', gain: 0.56 },
  { t: T_PIVOT + 0.16, type: 'slide_whistle_down', d: 0.44, gain: 0.62 },
  { t: T_BREACH0, type: 'smoke_fight', d: Number((T_BREACH1 - T_BREACH0).toFixed(2)), gain: 0.86 },
  { t: T_BREACH_MID, type: 'snap', gain: 0.84 },
  { t: T_BREACH_MID + 0.08, type: 'splash', gain: 0.78 },
  { t: L09.t0 - 0.02, type: 'switch_on', gain: 0.76 },
  { t: L09.t0 + 0.06, type: 'alarm_pulse', d: Number(Math.max(0.8, T_S4 - (L09.t0 + 0.06)).toFixed(2)), gain: 0.28 },
  { t: L10.t0 + 0.12, type: 'record_scratch', gain: 0.48 },
  { t: L10.t0 + 0.24, type: 'gasp_sting', gain: 0.44 },

  // Scene 4: Act 3 Locked Tripod Clinic + EXACT whisper-synced card pops!
  { t: T_S4, type: 'switch_off', gain: 0.65 },
  { t: T_S4 + 0.04, type: 'whoosh', d: 0.34, gain: 0.68 },
  { t: T_FLAT, type: 'page_pop', gain: 0.58 },
  { t: T_REFLUX, type: 'pop', gain: 0.44 },
  { t: T_NOMUCUS, type: 'pop', gain: 0.46 },
  { t: L12.t0 + 0.06, type: 'pop', gain: 0.34 },
  { t: L13.t0, type: 'page_pop', gain: 0.56 },
  { t: T_HOURS, type: 'pop', gain: 0.44 },
  { t: T_SPICY, type: 'pop', gain: 0.44 },
  { t: T_LEFT, type: 'pop', gain: 0.46 },
  { t: L14.t0 + 0.05, type: 'sparkle', gain: 0.38 },
];

// ---------- High-CTR 9:16 Cover Frame (Living Room Sofa + Mascot Duo!) ----------
function drawCover(c) {
  drawBgCover(c, imgs.livingBg, { scale: 1.0 });

  // Soft warm golden halo behind heroes
  c.save();
  const g = c.createRadialGradient(W * 0.5, 920, 90, W * 0.5, 920, 560);
  g.addColorStop(0, 'rgba(255, 240, 194, 0.54)');
  g.addColorStop(1, 'rgba(255, 240, 194, 0)');
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  c.restore();

  // น้องมินต์กุมอกบนโซฟา (calibrated position + soft shadows)
  const wH = 1040;
  const wW = wH * (imgs.womanSofa.naturalWidth / imgs.womanSofa.naturalHeight);
  const wRect = { x: 18, y: 608, w: wW, h: wH };
  c.save();
  c.fillStyle = 'rgba(31, 28, 26, 0.18)';
  c.beginPath();
  c.ellipse(wRect.x + 0.435 * wRect.w, wRect.y + 0.688 * wRect.h, 108, 19, 0.04, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = 'rgba(31, 28, 26, 0.25)';
  c.beginPath();
  c.ellipse(wRect.x + 0.625 * wRect.w, wRect.y + 0.935 * wRect.h, 52, 11, 0, 0, Math.PI * 2);
  c.ellipse(wRect.x + 0.708 * wRect.w, wRect.y + 0.933 * wRect.h, 50, 10, 0, 0, Math.PI * 2);
  c.fill();
  c.restore();
  c.drawImage(imgs.womanSofa, wRect.x, wRect.y, wRect.w, wRect.h);
  drawPainSparks(c, wRect.x + 0.505 * wRect.w, wRect.y + 0.40 * wRect.h, 0.18);
  drawAnchoredFace(c, wRect, WOMAN_SOFA_ANCHOR, {
    expr: 'pain', mouth: 0.42, lookAt: [790, 760], t: 0.2, seed: 9,
  });

  // Hero organ mascot duo on right (cheeky acid goblin + panicked sphincter guard)
  drawAcidHero(c, 795, 760, 325, {
    rot: 0.12, expr: 'smirk', mouth: 0.25, lookAt: [420, 820], t: 0.5, seed: 92, flipX: true,
  });
  drawGuardHero(c, 785, 1065, 290, {
    rot: -0.09, expr: 'shock', mouth: 0.5, lookAt: [795, 760], t: 0.4, seed: 91,
  });

  // Top bold hook card
  drawInkRoundedRect(c, 72, 152, W - 144, 248, 34, CREAM, 8);
  drawInkRoundedRect(c, W * 0.5 - 205, 114, 410, 68, 34, GOLD, 6);
  c.fillStyle = INK;
  c.font = '700 36px Kanit';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('พฤติกรรมใกล้ตัว!', W * 0.5, 149);

  c.font = '700 72px Kanit';
  c.fillStyle = INK;
  c.fillText('กินอิ่มแล้วนอนทันที', W * 0.5, 250);
  c.fillStyle = RED_ALERT;
  c.fillText('แสบอกเพราะอะไร?!', W * 0.5, 338);

  // Bottom safe-zone badge (y <= 1385)
  drawInkRoundedRect(c, 555, 1280, 445, 88, 44, EMERALD, 6);
  c.fillStyle = CREAM;
  c.font = '700 44px Kanit';
  c.fillText('เฉลยใน 59 วินาที!', 777, 1326);

  drawPaperOverlay(c, { alpha: 0.20, seed: 42 });
}

window.DUR = DUR;
window.EV = EV;
window.render = render;
window.drawCover = drawCover;
window.SHOTLIST = () => [
  { name: 'cold_open', t0: 0, t1: T_S1 },
  { name: 'stomach_full', t0: T_S1, t1: T_S2 },
  { name: 'stomach_tilt', t0: T_S2, t1: T_S3 },
  { name: 'esophagus_breach', t0: T_S3, t1: T_S4 },
  { name: 'clinic', t0: T_S4, t1: DUR },
];
window.READY = true;
render(0);
