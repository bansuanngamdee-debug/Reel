// Episode #2 (Style 2B — TED-Ed / Indie Comedy Ink): "ทำไมกินข้าวเสร็จแล้วนอนทันที ถึงเป็นกรดไหลย้อน?"
import {
  W, H, clamp, lerp, seg, ss, eo, ei, eio, back, hash,
  loadFonts, loadAssets, loadJson,
  getMouthLevel,
  drawSprite, drawBgCover, withCamera,
  drawWatercolorWash, drawPaperOverlay, drawAnchoredFace, drawPopCaption,
} from '/engine.js';
import { drawCartoonFace } from '/facerig.js';
import {
  drawComicSmokeCloud, drawShockLines, drawSpeechSquash,
} from '/fx.js';

const cv = document.getElementById('c');
const ctx = cv.getContext('2d');

const INK = '#1F1C1A';
const PAPER = '#F5EFE4';
const STOMACH_PAPER = '#F5EEE0'; // calibrated corner RGB (245, 238, 224)
const CREAM = '#FFFDF7';
const SAGE = '#C4D7C5';
const EMERALD = '#4D8B68';
const OCHRE = '#E9CF97';
const CORAL = '#E8A695';
const PEACH_DOOR = '#F2C4B4';
const RED_ALERT = '#E25546';
const GOLD = '#F2BD4B';
const ACID_MAIN = '#C5D854';
const ACID_HI = '#EBF3A0';
const ACID_DARK = '#9EB13B';

await loadFonts('/fonts/');
const timing = await loadJson('/episode/build/dialogue_timing.json');
const lipsync = await loadJson('/episode/build/lipsync.json');
const anchors = await loadJson('/style-assets/cast/anchors.json');

const imgs = await loadAssets({
  stomachBg: '/style-assets/organs/stomach_cutaway.png',
  stomachMask: '/episode/assets/stomach_cavity_mask.png',
  esophBg: '/episode/assets/esophagus_valve_cutaway.png',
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

  // Horizontal gravity-bound liquid body + subtle crest highlight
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

  // Crisp bright lime top-surface ribbon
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

  // Soft inked waterline crest strictly along the liquid surface
  acidCtx.strokeStyle = INK;
  acidCtx.lineWidth = 4.2;
  acidCtx.beginPath();
  for (let x = -120; x <= W + 120; x += 22) {
    const wy = waveTopY + Math.sin(x * freq - t * speed) * amp;
    if (x === -120) acidCtx.moveTo(x, wy);
    else acidCtx.lineTo(x, wy);
  }
  acidCtx.stroke();

  // Clip strictly inside the transformed organ cavity silhouette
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

// Pre-build feathered offscreen copy of stomach_cutaway so rotating -68° shows ZERO border seam!
const stomachFeathered = (() => {
  const c = document.createElement('canvas');
  c.width = imgs.stomachBg.naturalWidth;
  c.height = imgs.stomachBg.naturalHeight;
  const g = c.getContext('2d');
  g.drawImage(imgs.stomachBg, 0, 0);
  // Radial + edge feather mask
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

const DUR = Number(timing.dur || 72.31);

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
const L15 = lineById('L15');

// Scene & comedy beat cutpoints strictly derived from dialogue_timing.json
const T_S2 = (L03.t1 + L04.t0) * 0.5;
const T_TILT0 = L05.t0 - 0.16;
const T_TILT1 = T_TILT0 + 0.72;
const T_S3 = (L06.t1 + L07.t0) * 0.5;
const T_BREACH0 = L08.t0 - 0.08;
const T_BREACH1 = T_BREACH0 + 0.68;
const T_BREACH_MID = (T_BREACH0 + T_BREACH1) * 0.5;
const T_S4 = (L10.t1 + L11.t0) * 0.5;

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

  // Draw face in non-flipped world space aligned to droplet belly (v=0.60, calibrated smooth center)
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

// Sphincter Guard mascot with solid plump peach-coral door fill inside its hollow ring (calibrated cx=0.499, cy=0.553)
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

  // Inner solid muscular cushion door (slides down slightly / fades on breach so hole shows acid bursting!)
  if (doorOpen < 0.99) {
    c.save();
    c.globalAlpha *= 1 - doorOpen * 0.72;
    c.translate(holeX, holeY + doorOpen * size * 0.08);
    const dr = holeR * (1.03 - doorOpen * 0.16);
    c.beginPath();
    c.arc(0, 0, dr, 0, Math.PI * 2);
    c.fillStyle = PEACH_DOOR;
    c.fill();
    // Subtle inner bevel shade ring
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

  // Main guard ring + security cap sprite
  c.drawImage(imgs.guardRing, -size * 0.5, -size * 0.5, size, size);
  c.restore();

  // Face sits squarely centered on the cushion door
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

// Wooden street signpost with grounded pole, collar, finial, and arrow tip (ZERO nail dots inside Thai text!)
function drawSignpost(c, x, y, label, dir = 'right', rot = 0, popP = 1, accentColor = SAGE, poleH = 128) {
  const p = clamp(popP, 0, 1);
  if (p <= 0.005) return;
  const sY = back(p, 2.0);
  const sX = lerp(0.55, 1.0, eo(p));
  const wobRot = rot + (1 - eo(p)) * (dir === 'left' ? -0.16 : 0.16);

  c.save();
  c.translate(x, y + poleH);
  c.scale(sX, sY);
  c.rotate(wobRot);

  // Base ground mound
  c.beginPath();
  c.ellipse(0, 2, 26, 9, 0, 0, Math.PI * 2);
  c.fillStyle = '#A88255';
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 4;
  c.stroke();

  // Wooden pole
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

  // Pole cap finial
  c.beginPath();
  c.arc(0, pTop - 2, 10.5, 0, Math.PI * 2);
  c.fillStyle = '#D9B17A';
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 4;
  c.stroke();

  // Signboard centered at (0, -poleH)
  c.save();
  c.translate(0, -poleH);
  c.font = '700 44px Kanit';
  const tw = c.measureText(label).width;
  const bw = Math.max(195, tw + 74);
  const bh = 80;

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

// Hand-inked food chunks (ข้าวขาหมู: braised pork, boiled egg, rice mound, chili)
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
    c.fill();
    c.stroke();
    // Fat marbling stripe
    c.fillStyle = '#E8BE96';
    c.beginPath();
    c.roundRect(-sz * 0.48, -sz * 0.30, sz * 0.96, sz * 0.22, sz * 0.1);
    c.fill();
  } else if (type === 'egg') {
    c.fillStyle = CREAM;
    c.beginPath();
    c.ellipse(0, 0, sz * 0.52, sz * 0.40, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillStyle = '#EEB43E';
    c.beginPath();
    c.arc(0, sz * 0.04, sz * 0.22, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  } else if (type === 'rice') {
    c.fillStyle = '#FAF5E6';
    c.beginPath();
    c.ellipse(0, 0, sz * 0.55, sz * 0.36, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    // Grain ticks
    c.strokeStyle = '#D7CEB5';
    c.lineWidth = 2.6;
    c.beginPath();
    c.moveTo(-sz * 0.22, -sz * 0.06); c.lineTo(-sz * 0.08, -sz * 0.1);
    c.moveTo(sz * 0.12, sz * 0.08); c.lineTo(sz * 0.26, sz * 0.04);
    c.stroke();
  } else {
    // Red chili accent
    c.fillStyle = RED_ALERT;
    c.beginPath();
    c.ellipse(0, 0, sz * 0.46, sz * 0.18, 0.2, 0, Math.PI * 2);
    c.fill();
    c.stroke();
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
    c.fill();
    c.stroke();
    c.restore();
  }
}

function drawGloomAndSigh(c, x, y, t, age) {
  // Vertical anime/comic gloom stripes cleanly ABOVE the guard cap
  c.save();
  c.globalAlpha = clamp(age * 2.5, 0, 0.72);
  c.strokeStyle = '#566170';
  c.lineWidth = 5;
  c.lineCap = 'round';
  for (let i = -2; i <= 2; i++) {
    const sx = x + i * 26;
    const h = 44 + (Math.abs(i) % 2) * 18 + Math.sin(t * 2.5 + i) * 5;
    c.beginPath();
    c.moveTo(sx, y - 196);
    c.lineTo(sx, y - 196 + h);
    c.stroke();
  }
  c.restore();

  // Gentle sigh puff drifting out right
  if (age >= 0 && age < 1.8) {
    const u = age / 1.8;
    c.save();
    c.globalAlpha = (1 - u) * 0.85;
    c.fillStyle = CREAM;
    c.strokeStyle = INK;
    c.lineWidth = 3;
    const px = x + 92 + u * 88;
    const py = y + 26 - u * 24;
    const r = 12 + u * 20;
    c.beginPath();
    c.arc(px, py, r, 0, Math.PI * 2);
    c.arc(px + r * 0.72, py + r * 0.25, r * 0.65, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.restore();
  }
}

// ---------- Canvas 2D Vector Icons for Act-3 Cards & Flip Pill ----------
function drawIconBed(c, cx, cy, r = 36, lyingFlat = true) {
  c.save();
  c.translate(cx, cy);
  c.strokeStyle = INK;
  c.lineWidth = 4.2;
  c.lineJoin = 'round';
  c.lineCap = 'round';
  // Bed frame
  c.fillStyle = '#C99A63';
  c.beginPath();
  c.roundRect(-r * 1.15, r * 0.10, r * 2.3, r * 0.34, 6);
  c.fill(); c.stroke();
  // Legs
  c.beginPath();
  c.moveTo(-r * 1.0, r * 0.44); c.lineTo(-r * 1.0, r * 0.78);
  c.moveTo(r * 1.0, r * 0.44); c.lineTo(r * 1.0, r * 0.78);
  c.stroke();
  // Pillow
  c.fillStyle = CREAM;
  c.beginPath();
  c.roundRect(-r * 1.04, -r * 0.22, r * 0.56, r * 0.34, 10);
  c.fill(); c.stroke();
  // Person lying flat under sage blanket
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

function drawIconAcidWaveUp(c, cx, cy, r = 34) {
  c.save();
  c.translate(cx, cy);
  // Upward wavy acid stream
  c.fillStyle = ACID_MAIN;
  c.strokeStyle = INK;
  c.lineWidth = 4.2;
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
  // Small bubble dot
  c.fillStyle = ACID_HI;
  c.beginPath();
  c.arc(-r * 0.12, r * 0.34, r * 0.14, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

function drawIconShield(c, cx, cy, r = 34) {
  c.save();
  c.translate(cx, cy);
  c.fillStyle = SAGE;
  c.strokeStyle = INK;
  c.lineWidth = 4.4;
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(0, -r * 0.88);
  c.lineTo(r * 0.76, -r * 0.55);
  c.quadraticCurveTo(r * 0.72, r * 0.32, 0, r * 0.90);
  c.quadraticCurveTo(-r * 0.72, r * 0.32, -r * 0.76, -r * 0.55);
  c.closePath();
  c.fill(); c.stroke();
  // Check mark inside shield
  c.strokeStyle = EMERALD;
  c.lineWidth = 7.5;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(-r * 0.28, r * 0.02);
  c.lineTo(-r * 0.06, r * 0.26);
  c.lineTo(r * 0.34, -r * 0.24);
  c.stroke();
  c.restore();
}

function drawIconFlame(c, cx, cy, r = 34) {
  c.save();
  c.translate(cx, cy);
  c.fillStyle = RED_ALERT;
  c.strokeStyle = INK;
  c.lineWidth = 4.4;
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(0, -r * 0.92);
  c.bezierCurveTo(r * 0.52, -r * 0.44, r * 0.78, r * 0.05, r * 0.62, r * 0.52);
  c.quadraticCurveTo(r * 0.35, r * 0.90, 0, r * 0.90);
  c.quadraticCurveTo(-r * 0.35, r * 0.90, -r * 0.62, r * 0.52);
  c.bezierCurveTo(-r * 0.78, r * 0.05, -r * 0.52, -r * 0.44, 0, -r * 0.92);
  c.fill(); c.stroke();
  // Inner gold flame
  c.fillStyle = GOLD;
  c.beginPath();
  c.moveTo(0, -r * 0.25);
  c.quadraticCurveTo(r * 0.38, r * 0.28, 0, r * 0.72);
  c.quadraticCurveTo(-r * 0.38, r * 0.28, 0, -r * 0.25);
  c.fill();
  c.restore();
}

function drawIconClock(c, cx, cy, r = 46) {
  c.save();
  c.translate(cx, cy);
  // Warm cream clock body
  c.fillStyle = CREAM;
  c.strokeStyle = INK;
  c.lineWidth = 4.6;
  c.beginPath();
  c.arc(0, 0, r * 0.90, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  // Golden 2–3 hour wedge (12 -> 3 o'clock)
  c.fillStyle = GOLD;
  c.beginPath();
  c.moveTo(0, 0);
  c.arc(0, 0, r * 0.74, -Math.PI * 0.5, 0, false);
  c.closePath();
  c.fill();
  // Subtle hour ticks
  c.strokeStyle = INK;
  c.lineWidth = 3.5;
  c.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI * 0.5;
    c.beginPath();
    c.moveTo(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62);
    c.lineTo(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78);
    c.stroke();
  }
  // Clock hands (12 & 3)
  c.lineWidth = 5.2;
  c.beginPath();
  c.moveTo(0, 0); c.lineTo(0, -r * 0.54);
  c.moveTo(0, 0); c.lineTo(r * 0.44, 0);
  c.stroke();
  c.fillStyle = RED_ALERT;
  c.beginPath();
  c.arc(0, 0, 5.5, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

function drawIconNoSpicy(c, cx, cy, r = 46) {
  c.save();
  c.translate(cx, cy);
  // Stylized red chili pepper body
  c.save();
  c.rotate(-0.45);
  c.fillStyle = RED_ALERT;
  c.strokeStyle = INK;
  c.lineWidth = 4.2;
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(-r * 0.50, -r * 0.14);
  c.quadraticCurveTo(0, -r * 0.34, r * 0.58, r * 0.22);
  c.quadraticCurveTo(r * 0.18, r * 0.56, -r * 0.44, r * 0.16);
  c.closePath();
  c.fill();
  c.stroke();
  // Cute green stem
  c.strokeStyle = EMERALD;
  c.lineWidth = 6.2;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-r * 0.48, -r * 0.04);
  c.quadraticCurveTo(-r * 0.66, -r * 0.34, -r * 0.50, -r * 0.44);
  c.stroke();
  c.restore();
  // Bold prohibition circle + slash
  c.strokeStyle = RED_ALERT;
  c.lineWidth = 8.5;
  c.beginPath();
  c.arc(0, 0, r * 0.88, 0, Math.PI * 2);
  c.stroke();
  c.lineWidth = 8.5;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-r * 0.60, -r * 0.60);
  c.lineTo(r * 0.60, r * 0.60);
  c.stroke();
  c.strokeStyle = INK;
  c.lineWidth = 2.6;
  c.beginPath();
  c.arc(0, 0, r * 0.88 + 4.4, 0, Math.PI * 2);
  c.stroke();
  c.restore();
}

function drawIconSleepLeft(c, cx, cy, r = 46) {
  c.save();
  c.translate(cx, cy);
  c.strokeStyle = INK;
  c.lineWidth = 4.2;
  c.lineJoin = 'round';
  c.lineCap = 'round';
  // Elevated wedge mattress base
  c.fillStyle = '#C99A63';
  c.beginPath();
  c.moveTo(-r * 0.94, r * 0.56);
  c.lineTo(r * 0.94, r * 0.56);
  c.lineTo(r * 0.94, r * 0.28);
  c.lineTo(-r * 0.94, r * 0.28);
  c.closePath();
  c.fill();
  c.stroke();
  // White wedge pillow lifting head on the left
  c.fillStyle = CREAM;
  c.beginPath();
  c.moveTo(-r * 0.90, r * 0.28);
  c.lineTo(-r * 0.90, -r * 0.26);
  c.lineTo(r * 0.16, r * 0.28);
  c.closePath();
  c.fill();
  c.stroke();
  // Cute resting head peeking at top of wedge
  c.fillStyle = '#F2C6B0';
  c.beginPath();
  c.arc(-r * 0.50, -r * 0.26, r * 0.24, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  // Emerald curved arrow pointing left (side-sleep reminder)
  c.strokeStyle = EMERALD;
  c.lineWidth = 6.5;
  c.beginPath();
  c.arc(r * 0.28, -r * 0.22, r * 0.42, -0.35, Math.PI * 0.95, true);
  c.stroke();
  c.fillStyle = EMERALD;
  c.beginPath();
  c.moveTo(r * 0.08, -r * 0.62);
  c.lineTo(r * 0.34, -r * 0.72);
  c.lineTo(r * 0.24, -r * 0.42);
  c.closePath();
  c.fill();
  c.restore();
}

function drawCheckBadge(c, bx, by, r = 28) {
  c.save();
  c.beginPath();
  c.arc(bx, by, r, 0, Math.PI * 2);
  c.fillStyle = EMERALD;
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 4;
  c.stroke();
  c.strokeStyle = CREAM;
  c.lineWidth = 6.5;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(bx - 11, by + 1);
  c.lineTo(bx - 3, by + 10);
  c.lineTo(bx + 12, by - 9);
  c.stroke();
  c.restore();
}

function drawCardArrow(c, ax, ay) {
  c.save();
  c.strokeStyle = INK;
  c.lineWidth = 7.5;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(ax - 22, ay);
  c.lineTo(ax + 22, ay);
  c.moveTo(ax + 6, ay - 16);
  c.lineTo(ax + 22, ay);
  c.lineTo(ax + 6, ay + 16);
  c.stroke();
  c.restore();
}

// ---------- SCENE 1: UPRIGHT STOMACH OVERSTUFFED (L01–L03) ----------
function renderStomachFull(t) {
  const s = 1.05;
  const stM = getMouthLevel(lipsync, 'stomach', t);
  const acidM = getMouthLevel(lipsync, 'acid', t);
  const shake = t < 1.8 ? (1 - t / 1.8) * 11 : (inLine(t, 'L01') ? 4.5 : 1.0);
  const zoom = 1.0 + 0.025 * ss(seg(t, L02.t0, L02.t0 + 0.45));

  ctx.fillStyle = STOMACH_PAPER;
  ctx.fillRect(0, 0, W, H);

  withCamera(ctx, { zoom, x: W * 0.5, y: H * 0.5, shakeAmp: shake, t }, () => {
    drawBgCover(ctx, imgs.stomachBg, { scale: s });

    const [esoX, esoY] = bgPoint(0.411, 0.24, s);
    const [stX, stY] = bgPoint(0.645, 0.425, s);
    const [poolX, poolY] = bgPoint(0.50, 0.625, s);

    // Extra bubbling chartreuse acid overlay strictly clipped inside stomach cavity mask!
    const fillP = ss(seg(t, 0.2, 2.2));
    const waveY = poolY + 46 - fillP * 32;
    drawMaskedAcid(ctx, imgs.stomachMask, {
      cx: W * 0.5, cy: H * 0.5, dw: W * s, dh: H * s, rot: 0,
      waveTopY: waveY, t, amp: 10, freq: 0.028, speed: 5.2, alpha: 0.80,
    });

    // Falling ข้าวขาหมู chunks from top esophagus into pool
    const foods = [
      { t0: 0.08, type: 'pork', tx: poolX - 110, sz: 72, rot: -0.22 },
      { t0: 0.34, type: 'rice', tx: poolX + 18, sz: 76, rot: 0.14 },
      { t0: 0.62, type: 'egg', tx: poolX + 135, sz: 68, rot: 0.25 },
      { t0: 0.88, type: 'pork', tx: poolX - 35, sz: 64, rot: 0.4 },
      { t0: 1.15, type: 'chili', tx: poolX + 82, sz: 58, rot: -0.35 },
    ];
    for (let i = 0; i < foods.length; i++) {
      const f = foods[i];
      if (t < f.t0) continue;
      const dp = seg(t, f.t0, f.t0 + 0.55);
      const fx = lerp(esoX, f.tx, eo(dp));
      let fy;
      if (dp < 1) {
        fy = lerp(-60, waveY + 14, ei(dp));
      } else {
        const bt = t - (f.t0 + 0.55);
        const bounce = Math.abs(Math.sin(bt * 9)) * Math.exp(-bt * 4.5) * 42;
        fy = waveY + 14 - bounce + Math.sin(t * 2.8 + i) * 7;
      }
      drawFoodChunk(ctx, fx, fy, f.type, f.sz, f.rot + Math.sin(t * 2.4 + i) * 0.08);
    }

    // Playful acid party bubbles rising on L02
    if (t >= L02.t0 - 0.15) {
      for (let i = 0; i < 8; i++) {
        const cyc = (t * (0.85 + (i % 3) * 0.2) + i * 0.29) % 1;
        const bx = poolX - 180 + (hash(i * 17) * 380);
        const by = waveY + 35 - cyc * 240;
        const br = 10 + (i % 3) * 6;
        ctx.save();
        ctx.globalAlpha = Math.sin(cyc * Math.PI) * 0.85;
        ctx.fillStyle = ACID_HI;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.restore();
      }
    }

    // Stomach Face on smooth upper-right interior wall
    let stExpr = 'pain';
    if (inLine(t, 'L02')) stExpr = 'shock';
    else if (t >= L03.t0 - 0.05) stExpr = 'angry';

    drawCartoonFace(ctx, {
      x: stX,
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
    if (inLine(t, 'L01')) drawSweatDrops(ctx, stX, stY - 50, t, 3, 120);

    // Lead acid_goblin + 2 mini sidekicks bouncing cheerfully on the acid wave
    const sq = drawSpeechSquash(acidM, 0.07);
    const bounceL = inLine(t, 'L02') ? Math.abs(Math.sin(t * 9.5)) * 42 : Math.sin(t * 3.1) * 10;
    const gx = poolX - 125;
    const gy = waveY - 38 - bounceL;
    drawAcidHero(ctx, poolX + 120, waveY - 12 - Math.abs(Math.sin(t * 7 + 1)) * 22, 145, {
      rot: Math.sin(t * 4) * 0.14, expr: 'happy', mouth: 0, lookAt: [stX, stY], t, seed: 22, flipX: true,
    });
    drawAcidHero(ctx, poolX + 12, waveY + 18 - Math.abs(Math.sin(t * 6.5 + 2)) * 18, 118, {
      rot: -Math.sin(t * 3.8) * 0.12, expr: 'happy', mouth: 0, lookAt: [stX, stY], t, seed: 23,
    });
    drawAcidHero(ctx, gx, gy, 235, {
      rot: Math.sin(t * 3.2) * 0.10,
      sx: sq.sx,
      sy: sq.sy,
      expr: inLine(t, 'L02') ? 'happy' : 'smirk',
      mouth: acidM,
      lookAt: [stX, stY],
      t,
      seed: 21,
    });

    // Sphincter guard perched watchfully at top esophageal entrance
    const guardP = seg(t, 0.35, 0.72);
    if (guardP > 0.02) {
      const gs = back(guardP, 1.8);
      drawGuardHero(ctx, esoX, esoY + 60, 215, {
        sx: gs,
        sy: gs,
        expr: t >= L03.t0 ? 'smirk' : 'neutral',
        mouth: 0,
        lookAt: [gx, gy],
        t,
        seed: 31,
      });
    }
  });
}

// ---------- SCENE 2: THE BIG TILT — LYING DOWN IMMEDIATELY! (L04–L06) ----------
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
  // Soft pastel blush-pink outer watercolor halo
  c.save();
  trace(1.06, 1.07, 4, 8);
  c.fillStyle = 'rgba(232, 166, 149, 0.34)';
  c.fill();
  c.restore();

  // Warm cream cloud fill + delicate hand-inked outline
  c.save();
  trace(1.0, 1.0, 0, 0);
  c.fillStyle = 'rgba(255, 250, 243, 0.94)';
  c.fill();
  // Soft inner blush glow along top-left & bottom
  c.globalAlpha = 0.24;
  trace(0.95, 0.93, 0, 4);
  c.fillStyle = '#F0C6BA';
  c.fill();
  c.restore();

  // Soft dashed sketchbook cloud rim
  c.save();
  c.strokeStyle = 'rgba(196, 126, 114, 0.65)';
  c.lineWidth = 4;
  c.beginPath();
  c.roundRect(cx - rx * 0.86, cy - ry * 0.72, rx * 1.72, ry * 1.44, ry * 0.68);
  c.setLineDash([14, 10]);
  c.stroke();
  c.restore();
}

function renderStomachTilt(t) {
  const valveM = getMouthLevel(lipsync, 'valve', t);
  const acidM = getMouthLevel(lipsync, 'acid', t);
  const tiltP = seg(t, T_TILT0, T_TILT1);
  // Smooth spring tilt counter-clockwise -68° so esophagus turns horizontal on the left!
  const rotDeg = -68 * (tiltP > 0 ? back(tiltP, 1.35) : 0);
  const rot = (rotDeg * Math.PI) / 180;
  const isTilted = tiltP > 0.15;
  const shake = tiltP > 0 && tiltP < 1 ? 10.5 : (inLine(t, 'L05') ? 6.5 : (inLine(t, 'L06') ? 4.8 : 0.6));

  ctx.fillStyle = STOMACH_PAPER;
  ctx.fillRect(0, 0, W, H);

  // Shifted slightly lower & scaled to 0.70 when cloud inset appears so top 1/4 cloud + Safe Zone captions breathe cleanly!
  const shiftP = eio(seg(t, T_TILT0 - 0.10, T_TILT0 + 0.45));
  const cx = W * 0.52;
  const cy = lerp(H * 0.50, H * 0.535, shiftP);
  const drawH = lerp(H * 0.84, H * 0.70, shiftP);
  const drawW = drawH * (stomachFeathered.width / stomachFeathered.height);

  withCamera(ctx, { zoom: 1.0, x: W * 0.5, y: H * 0.5, shakeAmp: shake, t }, () => {
    // Helper: map normalized (u, v) on stomach image into rotated world coords
    const rotPt = (u, v) => {
      const lx = (u - 0.5) * drawW;
      const ly = (v - 0.5) * drawH;
      return [
        cx + lx * Math.cos(rot) - ly * Math.sin(rot),
        cy + lx * Math.sin(rot) + ly * Math.cos(rot),
      ];
    };

    // Draw feathered rotated stomach (ZERO visible borders!)
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.drawImage(stomachFeathered, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
    ctx.restore();

    const [esoX, esoY] = rotPt(0.411, 0.255);
    const [poolX, poolY] = rotPt(0.50, 0.64);
    const [stX, stY] = rotPt(0.64, 0.42);

    // Signpost during L04 (upright boast)
    if (t < T_TILT0 + 0.15) {
      const fadeOut = 1 - seg(t, T_TILT0 - 0.15, T_TILT0 + 0.15);
      ctx.save();
      ctx.globalAlpha = fadeOut;
      drawSignpost(ctx, 795, 295, 'ประตูหูรูด', 'left', 0.03, seg(t - T_S2, 0.05, 0.42), SAGE, 118);
      ctx.restore();
    }

    // Horizontal gravity-bound acid surge strictly masked inside the rotated stomach cavity!
    const surge = eio(seg(t, T_TILT0 + 0.20, T_S3));
    if (surge > 0.02) {
      const waveTopY = lerp(poolY + 18, esoY + 6, surge);
      drawMaskedAcid(ctx, imgs.stomachMask, {
        cx, cy, dw: drawW, dh: drawH, rot,
        waveTopY, t, amp: 12, freq: 0.034, speed: 8.2, alpha: clamp(surge * 1.4, 0, 0.86),
      });
    }

    // Floating food chunks sliding left with the tilted acid surge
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

    // Stomach faint dizzy background face
    drawCartoonFace(ctx, {
      x: stX, y: stY, scale: lerp(0.90, 0.78, shiftP), rot: rot * 0.7, mode: 'organ',
      expr: isTilted ? 'shock' : 'neutral', mouth: 0, lookAt: [esoX, esoY],
      t, seed: 11, eyeGap: 84, eyeRx: 22, eyeRy: 26, mouthY: 58,
      ink: INK, lw: 4.5, inkStyle: 'hand_inked', eyeStyle: 'sclera', blush: true,
    });

    // Surfing acid goblins charging straight LEFT into sphincter guard!
    const sqA = drawSpeechSquash(acidM, 0.06);
    const gStart = [poolX + 20, poolY - 12];
    const gEnd = [esoX + 178, esoY + 22];
    const gX = lerp(gStart[0], gEnd[0], eo(surge));
    const gY = lerp(gStart[1], gEnd[1], eo(surge)) + Math.sin(t * 7.2) * 12;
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

    // Sphincter guard at neck (turns panicked as acid slams into it!)
    const sqV = drawSpeechSquash(valveM, 0.06);
    drawGuardHero(ctx, esoX, esoY + (isTilted ? 8 : 34), lerp(260, 224, shiftP), {
      rot: rot * 0.55,
      sx: sqV.sx, sy: sqV.sy,
      expr: isTilted ? 'shock' : 'smirk',
      mouth: valveM,
      lookAt: [gX, gY],
      t, seed: 31,
    });
    if (isTilted) {
      drawSweatDrops(ctx, esoX - 8, esoY - 68, t, 3, 82);
      drawShockLines(ctx, esoX, esoY, t, { radius: 138, count: 9, len: 24, color: INK, lw: 4.5 });
    }
  });

  // Top 1/4 Pastel Blush-Pink Cloud Inset showing น้องมินต์ lying flat comfortably after eating!
  if (t >= T_TILT0) {
    const cloudP = seg(t, T_TILT0, T_TILT0 + 0.36);
    const cs = back(cloudP, 1.55);
    const cloudCx = W * 0.5;
    const cloudCy = 355;

    // Subtle dashed ink connector linking her tummy down to the tilted stomach below
    const lineP = ss(seg(t, T_TILT0 + 0.22, T_TILT0 + 0.56));
    if (lineP > 0.02) {
      const y0 = 515;
      const y1 = lerp(y0, 695, lineP);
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
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(cloudCx, cloudCy);
    ctx.scale(cs, cs);
    ctx.translate(-cloudCx, -cloudCy);

    drawSoftCloudBubble(ctx, cloudCx, cloudCy, 415, 165, t, 7);

    // น้องมินต์ flopping comfortably onto mattress/pillow inside the cloud
    const flopP = seg(t, T_TILT0 + 0.04, T_TILT0 + 0.48);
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

    // Cute drifting sleepy Z z z letters above her head on the left
    const zAge = t - (T_TILT0 + 0.45);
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

    // Crisp status pill perched on top rim of cloud (cleanly below Reels/Shorts top header!)
    drawInkRoundedRect(ctx, W * 0.5 - 235, 168, 470, 68, 34, RED_ALERT, 5);
    ctx.fillStyle = CREAM;
    ctx.font = '700 38px Kanit';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('กินอิ่ม → นอนราบ!', W * 0.5, 204);
    ctx.restore();
  }
}

// ---------- SCENE 3: ESOPHAGUS & SPHINCTER BREACH (L07–L10) ----------
function renderEsophagusBreach(t) {
  const s = 1.05;
  const valveM = getMouthLevel(lipsync, 'valve', t);
  const acidM = getMouthLevel(lipsync, 'acid', t);
  const isResigned = t >= L08.t0 - 0.04 && t < L09.t0 - 0.04;
  const isBreached = t >= T_BREACH_MID;
  const isBurn = t >= L09.t0 - 0.06;

  const shake = inLine(t, 'L07')
    ? 6.5
    : (t >= T_BREACH0 && t <= T_BREACH1 ? 10.0 : (isBurn ? 4.2 : 0.8));

  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);

  withCamera(ctx, { zoom: isBurn ? 1.03 : 1.0, x: W * 0.5, y: H * 0.5, shakeAmp: shake, t }, () => {
    drawBgCover(ctx, imgs.esophBg, { scale: s });

    const [pinchX, pinchY] = bgPoint(0.526, 0.515, s);
    const [tubeX, tubeTopY] = bgPoint(0.495, 0.25, s);
    const [, acidBaseY] = bgPoint(0.50, 0.78, s);

    // Heartburn crimson-orange inner tube glow & wavy heat lines on L09–L10!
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

      // Wavy comic heat-steam lines rising along esophagus wall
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

    // Dynamic rising bubbling acid strictly masked inside stomach dome below sphincter!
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

    // Acid goblins: ramming BELOW during L07 -> shooting UP into esophagus after breach!
    if (!isBreached) {
      const ram = Math.abs(Math.sin(t * 7.5)) * 45;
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
      // Lead cheeky acid goblin floating right inside the upper-mid esophagus
      drawAcidHero(ctx, lerp(pinchX, tubeX + 4, sp), lerp(pinchY + 90, 295, sp) + Math.sin(t * 3.6) * 12, 222, {
        rot: Math.sin(t * 3.2) * 0.08,
        sx: sqA.sx, sy: sqA.sy,
        expr: t >= L10.t0 ? 'smirk' : 'happy',
        mouth: acidM,
        lookAt: [pinchX + 215, pinchY],
        t, seed: 21,
      });
    }

    // Sphincter guard: straining at center pinch -> slides right tilted with 'resigned' face on breach!
    const slideP = eio(seg(t, T_BREACH_MID, T_BREACH_MID + 0.55));
    const gx = lerp(pinchX, pinchX + 265, slideP);
    const gy = lerp(pinchY + 4, pinchY + 18, slideP) + (isResigned ? 8 : 0);
    const gRot = lerp(0, 0.24, slideP);
    let gExpr = 'pain';
    if (isResigned) gExpr = 'resigned';
    else if (isBurn) gExpr = t >= L10.t0 ? 'shock' : 'pain';

    const sqV = drawSpeechSquash(valveM, 0.06);
    drawGuardHero(ctx, gx, gy, 300, {
      rot: gRot,
      sx: sqV.sx,
      sy: sqV.sy,
      expr: gExpr,
      mouth: valveM,
      lookAt: isBreached ? [tubeX, 340] : [pinchX, acidBaseY],
      doorOpen: slideP * 0.85,
      lidColor: '#D88272',
      t, seed: 31,
    });

    if (inLine(t, 'L07')) drawSweatDrops(ctx, gx, gy - 90, t, 3, 105);
    if (isResigned) drawGloomAndSigh(ctx, gx, gy - 4, t, t - L08.t0);
    if (inLine(t, 'L09')) drawShockLines(ctx, gx, gy, t, { radius: 175, count: 10, len: 30, color: RED_ALERT, lw: 5 });

    // Comic smoke cloud bursting right on sphincter breach
    drawComicSmokeCloud(ctx, t, T_BREACH0, T_BREACH1, pinchX, pinchY, 1.05);

    // Pulsing warning signpost on heartburn beat (L09–L10), safely inside left frame edge
    if (isBurn) {
      drawSignpost(ctx, 255, 435, 'แสบร้อนกลางอก!', 'none', -0.05, seg(t, L09.t0, L09.t0 + 0.34), '#FCECE7', 110);
    }
  });
}

// ---------- SCENE 4: ACT 3 — DOCTOR Q&A CLINIC DESK (Mobile & Senior-Friendly 44–52px Cards!) ----------
function renderClinic(t) {
  const docM = getMouthLevel(lipsync, 'doctor', t);
  const womanM = getMouthLevel(lipsync, 'main_woman', t);

  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);
  drawBgCover(ctx, imgs.clinicBg, { scale: 1.0 });

  // Verified Act-3 Clinic Desk Framing (doctor left, main_woman right facing left)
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

  let docExpr = 'happy';
  if (inLine(t, 'L12') || inLine(t, 'L13')) docExpr = 'neutral';
  if (inLine(t, 'L15')) docExpr = 'happy';

  let womExpr = 'neutral';
  if (inLine(t, 'L11')) womExpr = 'worried';
  else if (inLine(t, 'L14')) womExpr = 'confused';
  else if (t >= L15.t0) womExpr = 'happy';

  drawAnchoredFace(ctx, docRect, anchors.doctor, {
    expr: docExpr, mouth: docM, lookAt: womEye, t, seed: 3,
  });
  drawAnchoredFace(ctx, womRect, anchors.main_woman, {
    flipX: true, expr: womExpr, mouth: womanM, lookAt: docEye, t, seed: 9,
  });

  // Oak wooden foreground desk cleanly hides BOTH torso bottom edges
  drawBgCover(ctx, imgs.clinicFg, { scale: 1.0, dy: 30 });

  // Dual-Layer Act-3 Top Visual Infographics:
  // Airy floating big icons + ultra-short 1–2 word / numeric memory stamps (NO heavy outer card box!)
  // Bottom Safe-Zone pop captions stay ON continuously from 0:00 -> end so muted viewers never lose focus!
  const drawFloatTile = (tx, ty, tw, th, rad, fill) => {
    ctx.save();
    ctx.fillStyle = 'rgba(31, 28, 26, 0.14)';
    ctx.beginPath();
    ctx.roundRect(tx + 5, ty + 8, tw, th, rad);
    ctx.fill();
    ctx.restore();
    drawInkRoundedRect(ctx, tx, ty, tw, th, rad, fill, 5.5);
  };

  if (t >= L12.t0 - 0.04 && t < L13.t0 - 0.04) {
    // Beat A — Floating 2-Tile Mechanism (นอนราบ → กรดย้อน ↑)
    const sc = back(seg(t, L12.t0 - 0.04, L12.t0 + 0.26), 1.5) * (1 - ss(seg(t, L13.t0 - 0.22, L13.t0 - 0.04)));
    if (sc > 0.02) {
      ctx.save();
      ctx.translate(W * 0.5, 346);
      ctx.scale(sc, sc);
      ctx.translate(-W * 0.5, -346);

      drawFloatTile(92, 225, 386, 242, 30, '#FAF3E3');
      drawFloatTile(602, 225, 386, 242, 30, '#F4F7DF');

      // Center gold arrow badge
      ctx.save();
      ctx.beginPath();
      ctx.arc(540, 346, 36, 0, Math.PI * 2);
      ctx.fillStyle = GOLD;
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4.8;
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(525, 346); ctx.lineTo(555, 346);
      ctx.moveTo(543, 333); ctx.lineTo(556, 346); ctx.lineTo(543, 359);
      ctx.stroke();
      ctx.restore();

      drawIconBed(ctx, 285, 312, 54, true);
      drawIconAcidWaveUp(ctx, 795, 310, 52);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '700 48px Kanit';
      ctx.fillStyle = INK;
      ctx.fillText('นอนราบ', 285, 418);
      ctx.fillStyle = RED_ALERT;
      ctx.fillText('กรดย้อน ↑', 795, 418);
      ctx.restore();
    }
  } else if (t >= L13.t0 - 0.04 && t < L14.t0 - 0.08) {
    // Beat B — Floating Comparison (กระเพาะ ✓ vs หลอดอาหาร ✗)
    const sc = back(seg(t, L13.t0 - 0.04, L13.t0 + 0.24), 1.5) * (1 - ss(seg(t, L14.t0 - 0.26, L14.t0 - 0.08)));
    if (sc > 0.02) {
      ctx.save();
      ctx.translate(W * 0.5, 348);
      ctx.scale(sc, sc);
      ctx.translate(-W * 0.5, -348);

      drawFloatTile(92, 215, 386, 266, 30, '#E7F2E8');
      drawFloatTile(602, 215, 386, 266, 30, '#FCECE7');

      // Center gold VS badge
      ctx.save();
      ctx.beginPath();
      ctx.arc(540, 348, 38, 0, Math.PI * 2);
      ctx.fillStyle = GOLD;
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4.8;
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.font = '700 32px Kanit';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('VS', 540, 350);
      ctx.restore();

      drawIconShield(ctx, 285, 294, 50);
      drawIconFlame(ctx, 795, 294, 50);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = INK;
      ctx.font = '700 46px Kanit';
      ctx.fillText('กระเพาะ', 285, 386);
      ctx.font = '700 44px Kanit';
      ctx.fillText('หลอดอาหาร', 795, 386);

      drawInkRoundedRect(ctx, 182, 420, 206, 46, 23, EMERALD, 3.8);
      drawInkRoundedRect(ctx, 702, 420, 186, 46, 23, RED_ALERT, 3.8);
      ctx.fillStyle = CREAM;
      ctx.font = '700 28px Kanit';
      ctx.fillText('มีเมือก ✓', 285, 444);
      ctx.fillText('ไม่มี ✗', 795, 444);
      ctx.restore();
    }
  } else if (t >= L15.t0 - 0.04) {
    // Beat C — 3-Column Progressive Floating Icon Stamps (2–3 ชม. / งดมัน-เผ็ด / ตะแคงซ้าย)
    const hp = back(seg(t, L15.t0 - 0.04, L15.t0 + 0.24), 1.5);
    ctx.save();
    ctx.translate(W * 0.5, 194);
    ctx.scale(hp, hp);
    ctx.translate(-W * 0.5, -194);
    drawInkRoundedRect(ctx, W * 0.5 - 195, 162, 390, 64, 32, GOLD, 5);
    ctx.fillStyle = INK;
    ctx.font = '700 38px Kanit';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('วิธีป้องกัน', W * 0.5, 196);
    ctx.restore();

    const stamps = [
      {
        t0: L15.t0 + 0.20, x: 67, bg: '#EEF5EE',
        drawIcon: () => drawIconClock(ctx, 216, 326, 46),
        title: '2–3 ชม.', tColor: EMERALD, tSize: 48, sub: 'ค่อยนอน',
      },
      {
        t0: L15.t0 + 2.25, x: 391, bg: '#FCECE7',
        drawIcon: () => drawIconNoSpicy(ctx, 540, 326, 46),
        title: 'งดมัน-เผ็ด', tColor: RED_ALERT, tSize: 44, sub: 'มื้อดึก',
      },
      {
        t0: L15.t0 + 4.35, x: 715, bg: '#FAF3E3',
        drawIcon: () => drawIconSleepLeft(ctx, 864, 326, 46),
        title: 'ตะแคงซ้าย', tColor: EMERALD, tSize: 42, sub: 'หนุนหัวสูง',
      },
    ];

    for (const st of stamps) {
      const p = seg(t, st.t0, st.t0 + 0.30);
      if (p <= 0.01) continue;
      const sc = back(p, 1.65);
      const tcx = st.x + 149;
      const tcy = 380;
      ctx.save();
      ctx.translate(tcx, tcy);
      ctx.scale(sc, sc);
      ctx.translate(-tcx, -tcy);

      drawFloatTile(st.x, 248, 298, 264, 28, st.bg);
      st.drawIcon();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = st.tColor;
      ctx.font = `700 ${st.tSize}px Kanit`;
      ctx.fillText(st.title, tcx, 422);
      ctx.fillStyle = INK;
      ctx.font = '700 32px Kanit';
      ctx.fillText(st.sub, tcx, 472);
      ctx.restore();
    }
  }
}

// ---------- Main deterministic render loop ----------
function render(t) {
  if (t < T_S2) renderStomachFull(t);
  else if (t < T_S3) renderStomachTilt(t);
  else if (t < T_S4) renderEsophagusBreach(t);
  else renderClinic(t);

  // Global watercolor paper grain unifying AI art + Canvas Face Rig strokes
  drawPaperOverlay(ctx, { alpha: 0.20, seed: 42 });

  // Universal 9:16 Safe-Zone Kanit Thai pop captions ALWAYS ON (continuous eye focus for muted viewers!)
  drawPopCaption(ctx, timing, t, { y: H * 0.748, x: 490, maxW: 740, size: 78, stroke: INK });
}

// ---------- Rich Synced Comic SFX Map ----------
const EV = [
  // Scene 1: Stomach overstuffed
  { t: 0.14, type: 'whoosh', d: 0.30, gain: 0.58 },
  { t: 0.58, type: 'splash', gain: 0.72 },
  { t: 0.88, type: 'splash', gain: 0.62 },
  { t: 1.15, type: 'pop', gain: 0.45 },
  { t: 1.45, type: 'stomach_rumble', d: 1.15, gain: 0.46 },
  { t: L02.t0 - 0.05, type: 'bubbles', d: Number(Math.max(1.0, L03.t0 - L02.t0).toFixed(2)), gain: 0.55 },
  { t: L02.t0 + 0.12, type: 'boing', gain: 0.48 },
  { t: L03.t0 + 0.04, type: 'pop', gain: 0.40 },

  // Scene 2: Big Tilt!
  { t: T_S2, type: 'whoosh', d: 0.36, gain: 0.74 },
  { t: T_S2 + 0.12, type: 'pop', gain: 0.40 },
  { t: T_TILT0, type: 'record_scratch', gain: 0.52 },
  { t: T_TILT0 + 0.14, type: 'whoosh', d: 0.55, gain: 0.82 },
  { t: T_TILT0 + 0.66, type: 'thud', gain: 0.78 },
  { t: L05.t0 + 0.15, type: 'gasp_sting', gain: 0.46 },
  { t: L05.t0 + 0.42, type: 'splash', gain: 0.66 },
  { t: L06.t0 - 0.04, type: 'bubbles', d: Number(Math.max(1.0, T_S3 - L06.t0).toFixed(2)), gain: 0.48 },
  { t: L06.t0 + 0.30, type: 'boing', gain: 0.44 },

  // Scene 3: Esophagus Breach & Heartburn!
  { t: T_S3, type: 'whoosh', d: 0.34, gain: 0.76 },
  { t: L07.t0 + 0.35, type: 'thud', gain: 0.62 },
  { t: L07.t0 + 1.05, type: 'boing', gain: 0.48 },
  { t: L07.t0 + 1.75, type: 'thud', gain: 0.66 },
  { t: Math.max(T_S3, T_BREACH0 - 0.06), type: 'slide_whistle_down', d: 0.42, gain: 0.56 },
  { t: T_BREACH0, type: 'smoke_fight', d: Number((T_BREACH1 - T_BREACH0).toFixed(2)), gain: 0.84 },
  { t: T_BREACH_MID, type: 'snap', gain: 0.82 },
  { t: T_BREACH_MID + 0.08, type: 'splash', gain: 0.78 },
  { t: L09.t0 - 0.02, type: 'switch_on', gain: 0.76 },
  { t: L09.t0 + 0.06, type: 'alarm_pulse', d: Number(Math.max(0.8, T_S4 - (L09.t0 + 0.06)).toFixed(2)), gain: 0.30 },
  { t: L10.t0 + 0.12, type: 'record_scratch', gain: 0.50 },
  { t: L10.t0 + 0.25, type: 'gasp_sting', gain: 0.46 },

  // Scene 4: Act 3 Clinic Desk (alarm cuts dead at T_S4!)
  { t: T_S4, type: 'switch_off', gain: 0.65 },
  { t: T_S4 + 0.04, type: 'whoosh', d: 0.36, gain: 0.68 },
  { t: L12.t0 + 0.12, type: 'page_pop', gain: 0.56 },
  { t: L13.t0, type: 'page_pop', gain: 0.56 },
  { t: L14.t0 + 0.06, type: 'pop', gain: 0.36 },
  { t: L15.t0 + 0.12, type: 'page_pop', gain: 0.58 },
  { t: L15.t0 + 2.25, type: 'pop', gain: 0.38 },
  { t: L15.t0 + 4.35, type: 'pop', gain: 0.38 },
  { t: Math.max(T_S4, DUR - 0.65), type: 'sparkle', gain: 0.44 },
];

// ---------- High-Impact 9:16 Cover Frame ----------
function drawCover(c) {
  drawWatercolorWash(c, { bg: PAPER, cx: W * 0.5, cy: H * 0.55, r: 470, color: 'rgba(196, 215, 197, 0.58)', seed: 88 });

  // Hero duo: panicked sphincter_guard + cheeky acid_goblin
  drawGuardHero(c, W * 0.34, H * 0.60, 480, {
    rot: -0.09, expr: 'shock', mouth: 0.55, lookAt: [W * 0.72, H * 0.56], t: 0.4, seed: 91,
  });
  drawAcidHero(c, W * 0.71, H * 0.55, 420, {
    rot: 0.10, expr: 'smirk', mouth: 0.25, lookAt: [W * 0.34, H * 0.59], t: 0.5, seed: 92, flipX: true,
  });

  // Top bold title card
  drawInkRoundedRect(c, 74, 152, W - 148, 256, 34, CREAM, 8);
  drawInkRoundedRect(c, W * 0.5 - 210, 114, 420, 68, 34, GOLD, 6);
  c.fillStyle = INK;
  c.font = '700 36px Kanit';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('พฤติกรรมใกล้ตัว!', W * 0.5, 149);

  c.font = '700 72px Kanit';
  c.fillStyle = INK;
  c.fillText('กินอิ่มแล้วนอนทันที', W * 0.5, 252);
  c.fillStyle = RED_ALERT;
  c.fillText('ทำไมเป็นกรดไหลย้อน?', W * 0.5, 342);

  // Bottom pill badge (inside 9:16 safe margin)
  drawInkRoundedRect(c, W * 0.5 - 215, 1385, 430, 88, 44, EMERALD, 6);
  c.fillStyle = CREAM;
  c.font = '700 44px Kanit';
  c.fillText('คำตอบจากคุณหมอ!', W * 0.5, 1431);

  drawPaperOverlay(c, { alpha: 0.20, seed: 42 });
}

window.DUR = DUR;
window.EV = EV;
window.render = render;
window.drawCover = drawCover;
window.SHOTLIST = () => [
  { name: 'stomach_full', t0: 0, t1: T_S2 },
  { name: 'stomach_tilt', t0: T_S2, t1: T_S3 },
  { name: 'esophagus_breach', t0: T_S3, t1: T_S4 },
  { name: 'clinic', t0: T_S4, t1: DUR },
];
window.READY = true;
render(0);
