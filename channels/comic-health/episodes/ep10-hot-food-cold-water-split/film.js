// Episode #10 v4 — GROUP B ULTRA-CLEAN FULL-FRAME CARTOON ("กินของร้อน/เผ็ด ซัดน้ำเย็นจัดทันที! เกิดอะไรขึ้น?")
// v4 fix: Round 1 & Verdict use seamless in-row 3/4 molar (mouth_interior_filled.png) with ONLY eyes/brows/mouth
// drawn directly onto the tooth's smooth enamel wall at its exact 3/4 perspective angle (zero loose pasted tooth!).
import {
  W, H, clamp, lerp, eo, ei, eio, back,
  loadFonts, loadAssets, loadJson,
  getMouthLevel,
  drawSprite, drawBgCover, withCamera, evalCameraTrack,
  drawPaperOverlay, drawAnchoredFace, drawPopCaption,
} from '/engine.js';
import { HEALTH_PALETTE } from '/channel/channel.js';
import { drawCartoonFace } from '/facerig.js';
import { drawSpeechSquash } from '/fx.js';

const cv = document.getElementById('c');
const ctx = cv.getContext('2d');

const INK = HEALTH_PALETTE.INK;
const PAPER = HEALTH_PALETTE.PAPER;
const CREAM = '#FFFDF7';
const EMERALD = HEALTH_PALETTE.EMERALD;
const RED_ALERT = HEALTH_PALETTE.ALERT;
const GOLD = HEALTH_PALETTE.GOLD;
const ICE_DARK = '#2B7BBB';
const STEAM_WARM = '#F36D47';

await loadFonts('/fonts/');
const timing = await loadJson('/episode/build/dialogue_timing.json');
const lipsync = await loadJson('/episode/build/lipsync.json');
const anchors = await loadJson('/style-assets/cast/anchors.json');

const imgs = await loadAssets({
  diningBg: '/channel-assets/dining_table_bg.png',
  guyIce: '/episode/assets/guy_spicy_ice.png',
  mainGuy: '/style-assets/cast/main_guy.png',
  doctor: '/style-assets/cast/doctor.png',
  mouthBg: '/episode/assets/mouth_interior_filled.png',
  chili: '/episode/assets/chili_imp.png',
  mookata: '/episode/assets/mookata_grill.png',
  milkGlass: '/episode/assets/milk_glass.png',
  stomachBg: '/style-assets/organs/stomach_cutaway.png',
  stomachMask: '/episode/assets/stomach_cavity_mask.png',
});

const L = Object.fromEntries((timing.lines || []).map((l) => [l.id, l]));
const DUR = Number(timing.dur || 59.263);
window.DUR = DUR;

// Faster-whisper aligned exact beat timestamps (unchanged verified audio!)
const T_VERDICT_A = L.L08.t0 + 0.15;
const T_VERDICT_B = L.L08.t0 + 2.75;
const T_TIP_BLOW = L.L10.t0 + 0.98;
const T_TIP_MILK = L.L10.t0 + 2.86;
const T_TIP_WATER = L.L10.t0 + 5.10;

// Sweeping full-height wave windows
const T_WATER_SURGE = L.L03.t0 + 0.55;
const WATER_DUR = 1.85;
const T_MILK_SURGE = L.L05.t0 + 0.15;
const MILK_DUR = 1.85;

// Rich copyright-free comic SFX timeline
window.EV = [
  { t: 0.02, name: 'whoosh', gain: 0.38 },
  { t: L.L01.t0 + 1.85, name: 'splash', gain: 0.34 },
  { t: L.L01.t0 + 3.45, name: 'sparkle', gain: 0.30 },
  { t: L.L02.t0 - 0.03, name: 'record_scratch', gain: 0.56 },
  { t: L.L02.t0 + 0.10, name: 'thud', gain: 0.42 },
  { t: L.L02.t1 - 0.16, name: 'slice', gain: 0.54 },
  // Round 1: 3/4 Inside the Mouth
  { t: L.L03.t0 + 0.08, name: 'pop', gain: 0.30 },
  { t: T_WATER_SURGE, name: 'splash', gain: 0.52 },
  { t: T_WATER_SURGE + 0.70, name: 'whoosh', gain: 0.38 },
  { t: L.L03.t0 + 3.20, name: 'boing', gain: 0.34 },
  { t: L.L04.t0 + 0.06, name: 'gasp_sting', gain: 0.50 },
  { t: L.L04.t0 + 0.55, name: 'alarm_pulse', gain: 0.28 },
  { t: L.L04.t0 + 2.10, name: 'jab', gain: 0.38 },
  { t: T_MILK_SURGE, name: 'whoosh', gain: 0.48 },
  { t: T_MILK_SURGE + 0.55, name: 'splash', gain: 0.40 },
  { t: L.L05.t0 + 2.40, name: 'sparkle', gain: 0.44 },
  { t: L.L05.t0 + 3.80, name: 'ding', gain: 0.42 },
  // Round 2: Stomach Cutaway
  { t: L.L06.t0 + 0.04, name: 'whoosh', gain: 0.40 },
  { t: L.L06.t0 + 0.30, name: 'splash', gain: 0.48 },
  { t: L.L06.t0 + 1.60, name: 'stomach_rumble', gain: 0.40 },
  { t: L.L06.t0 + 3.60, name: 'alarm_pulse', gain: 0.26 },
  { t: L.L07.t0 + 0.06, name: 'sparkle', gain: 0.34 },
  { t: L.L07.t0 + 1.40, name: 'bubbles', gain: 0.36 },
  { t: L.L07.t0 + 4.00, name: 'ding', gain: 0.36 },
  // Verdict beat (L08)
  { t: T_VERDICT_A, name: 'ding', gain: 0.44 },
  { t: T_VERDICT_B, name: 'thud', gain: 0.46 },
  // Act 3 Full-Frame Cartoon Finale
  { t: L.L09.t0 - 0.02, name: 'whoosh', gain: 0.34 },
  { t: T_TIP_BLOW + 0.05, name: 'pop', gain: 0.24 },
  { t: T_TIP_MILK, name: 'page_pop', gain: 0.46 },
  { t: T_TIP_MILK + 0.14, name: 'sparkle', gain: 0.42 },
  { t: T_TIP_WATER, name: 'ding', gain: 0.48 },
  { t: T_TIP_WATER + 0.10, name: 'sparkle', gain: 0.38 },
];

// ===== PIL-Calibrated Blank-Face Anchors =====
const GUY_ICE_ANCHOR = {
  mode: 'human',
  ink: INK,
  inkStyle: 'hand_inked',
  eyeStyle: 'dot',
  blush: true,
  hasGlasses: false,
  eyeMidU: 0.5380,
  eyeMidV: 0.3368,
  eyeGapU: 0.1250,
  eyeRxU: 0.0205,
  eyeRyU: 0.0185,
  browYU: -0.0410,
  browWU: 0.0270,
  browThick: 1.42,
  mouthXU: 0.008,
  mouthYU: 0.0955,
  mouthScale: 0.90,
  lwU: 0.0044,
};

// Pre-slice foreground oak table strip + PIL-measured water glass on channel dining_table_bg.png
const tableFgCanvas = (() => {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  drawBgCover(g, imgs.diningBg, { scale: 1.0 });

  const cutY = 1423;
  const mask = document.createElement('canvas');
  mask.width = W;
  mask.height = H;
  const m = mask.getContext('2d');
  m.fillStyle = '#000000';
  m.fillRect(0, cutY, W, H - cutY);
  m.beginPath();
  m.moveTo(864, 1340);
  m.lineTo(1016, 1340);
  m.lineTo(1008, 1426);
  m.lineTo(870, 1426);
  m.closePath();
  m.fill();
  m.beginPath();
  m.ellipse(940, 1340, 78, 19, 0, 0, Math.PI * 2);
  m.fill();

  g.globalCompositeOperation = 'destination-in';
  g.drawImage(mask, 0, 0);
  g.globalCompositeOperation = 'source-over';
  return c;
})();

// Reusable offscreen buffer for masked stomach fluids
const fluidLayer = document.createElement('canvas');
fluidLayer.width = W;
fluidLayer.height = H;
const fluidCtx = fluidLayer.getContext('2d');

// PIL-calibrated 3/4 in-row molar tooth coordinates on mouth_interior_filled.png (1344x756)
const TOOTH_FACE_U = 0.397;
const TOOTH_FACE_V = 0.694;
const TOOTH_CROWN_U = 0.388;
const TOOTH_CROWN_V = 0.695;
const TOOTH_WALL_W_U = 0.085;
const TOOTH_SLOPE_Y = -0.26;
const TOOTH_SKEW_X = -0.03;
const TOOTH_FORESHORTEN_X = 0.92;

// Deterministic spicy oil droplets across the 3/4 mouth
const SPICY_SPECKLES = [
  { u: 0.14, v: 0.56, r: 9 }, { u: 0.21, v: 0.66, r: 8 }, { u: 0.25, v: 0.44, r: 10 },
  { u: 0.28, v: 0.78, r: 8 }, { u: 0.49, v: 0.60, r: 9 }, { u: 0.52, v: 0.44, r: 10 },
  { u: 0.57, v: 0.70, r: 9 }, { u: 0.61, v: 0.50, r: 8 }, { u: 0.66, v: 0.74, r: 10 },
  { u: 0.72, v: 0.58, r: 8 }, { u: 0.79, v: 0.68, r: 9 }, { u: 0.85, v: 0.52, r: 11 },
  { u: 0.17, v: 0.40, r: 7 }, { u: 0.50, v: 0.78, r: 8 }, { u: 0.63, v: 0.38, r: 8 },
  { u: 0.89, v: 0.76, r: 9 }, { u: 0.44, v: 0.32, r: 9 }, { u: 0.74, v: 0.36, r: 8 },
  { u: 0.11, v: 0.72, r: 9 }, { u: 0.33, v: 0.28, r: 8 }, { u: 0.92, v: 0.42, r: 8 },
];

// =========================================================================
// Clean Vector Drawing Helpers (Pure Canvas 2D — Zero Raw Emojis, Zero Clutter)
// =========================================================================
function rrect(c, x, y, w, h, r) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  c.beginPath();
  if (typeof c.roundRect === 'function') {
    c.roundRect(x, y, w, h, rad);
  } else {
    c.moveTo(x + rad, y);
    c.arcTo(x + w, y, x + w, y + h, rad);
    c.arcTo(x + w, y + h, x, y + h, rad);
    c.arcTo(x, y + h, x, y, rad);
    c.arcTo(x, y, x + w, y, rad);
    c.closePath();
  }
}

// Smooth rhythmic burst envelope: pulses gently 0 -> 1 -> 0 then rests calmly!
function shiverEnv(t, period = 1.20, duty = 0.40) {
  const ph = (((t / period) % 1) + 1) % 1;
  if (ph > duty) return 0;
  return Math.sin((ph / duty) * Math.PI);
}

// Draw full-bleed 3/4 mouth_interior_filled filling panel stage rect & return molar world coords
function drawMouthBgPanel(c, px, py, pw, ph, alignV = 0.54) {
  const sw = imgs.mouthBg.naturalWidth;
  const sh = imgs.mouthBg.naturalHeight;
  const s = Math.max(pw / sw, ph / sh);
  const dw = sw * s;
  const dh = sh * s;
  const dx = px + (pw - dw) * 0.5;
  const dy = py + (ph - dh) * alignV;
  c.drawImage(imgs.mouthBg, dx, dy, dw, dh);
  return {
    dx, dy, dw, dh,
    faceX: dx + TOOTH_FACE_U * dw,
    faceY: dy + TOOTH_FACE_V * dh,
    crownX: dx + TOOTH_CROWN_U * dw,
    crownY: dy + TOOTH_CROWN_V * dh,
  };
}

function drawStarburst(c, cx, cy, rOut, rIn, pts, fill, stroke, lw, rot = 0) {
  c.save();
  c.translate(cx, cy);
  c.rotate(rot);
  c.beginPath();
  for (let i = 0; i < pts * 2; i++) {
    const a = (i * Math.PI) / pts - Math.PI * 0.5;
    const r = i % 2 === 0 ? rOut : rIn;
    if (i === 0) c.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  if (lw > 0) {
    c.strokeStyle = stroke;
    c.lineWidth = lw;
    c.lineJoin = 'round';
    c.stroke();
  }
  c.restore();
}

function drawStopSign(c, cx, cy, r, p) {
  if (p <= 0) return;
  const sc = back(clamp(p, 0, 1), 1.9);
  c.save();
  c.translate(cx, cy);
  c.scale(sc, sc);

  const oct = (rad) => {
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + Math.PI / 8;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.closePath();
  };

  c.save();
  c.translate(5, 8);
  oct(r);
  c.fillStyle = 'rgba(31,28,26,0.22)';
  c.fill();
  c.restore();

  oct(r);
  c.fillStyle = '#D93829';
  c.fill();
  c.lineWidth = 7;
  c.strokeStyle = INK;
  c.stroke();

  oct(r * 0.87);
  c.lineWidth = 5;
  c.strokeStyle = CREAM;
  c.stroke();

  c.font = '700 62px Kanit';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = CREAM;
  c.fillText('STOP', 0, 4);
  c.restore();
}

function drawSparkle4(c, x, y, r, fill = GOLD, lw = 2.6) {
  if (r <= 1) return;
  c.save();
  c.translate(x, y);
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const rad = i % 2 === 0 ? r : r * 0.30;
    if (i === 0) c.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    else c.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  if (lw > 0) {
    c.lineWidth = lw;
    c.strokeStyle = INK;
    c.lineJoin = 'round';
    c.stroke();
  }
  c.restore();
}

function drawIceCube(c, x, y, sz, rot, alpha = 1.0) {
  if (alpha <= 0.02 || sz <= 2) return;
  c.save();
  c.globalAlpha *= alpha;
  c.translate(x, y);
  c.rotate(rot);
  const hs = sz * 0.5;
  rrect(c, -hs, -hs, sz, sz, sz * 0.22);
  c.fillStyle = 'rgba(222, 246, 255, 0.92)';
  c.fill();
  c.lineWidth = 3.6;
  c.strokeStyle = INK;
  c.stroke();
  rrect(c, -hs + 5, -hs + 5, sz * 0.46, sz * 0.22, 4);
  c.fillStyle = 'rgba(255, 255, 255, 0.95)';
  c.fill();
  c.restore();
}

function drawGrillSteam(c, cx, cy, t, fiery = 1.0) {
  c.save();
  const count = fiery > 0.4 ? 5 : 3;
  for (let i = 0; i < count; i++) {
    const ph = (((t * (fiery > 0.4 ? 0.90 : 0.48) + i * 0.21) % 1) + 1) % 1;
    const xBase = cx + (i - (count - 1) * 0.5) * 54;
    const y0 = cy - ph * (fiery > 0.4 ? 195 : 115);
    const alpha = Math.sin(ph * Math.PI) * (fiery > 0.4 ? 0.68 : 0.34);
    c.globalAlpha = alpha;
    c.strokeStyle = fiery > 0.4 ? (i % 2 === 0 ? STEAM_WARM : '#FFE0BD') : '#FFFFFF';
    c.lineWidth = fiery > 0.4 ? 10.5 : 7;
    c.lineCap = 'round';
    c.beginPath();
    for (let s = 0; s <= 12; s++) {
      const f = s / 12;
      const sx = xBase + Math.sin(f * 5.2 + t * 4.8 + i * 1.9) * (15 * (0.4 + fiery * 0.6));
      const sy = y0 - f * (fiery > 0.4 ? 76 : 46);
      if (s === 0) c.moveTo(sx, sy);
      else c.lineTo(sx, sy);
    }
    c.stroke();
  }
  c.restore();
}

function drawCornerSignBadge(c, cx, cy, isGood, activeAlpha = 1.0) {
  const r = 72;
  c.save();
  c.globalAlpha *= activeAlpha;
  c.save();
  c.translate(4, 6);
  c.beginPath();
  c.arc(cx, cy, r, 0, Math.PI * 2);
  c.fillStyle = 'rgba(31,28,26,0.22)';
  c.fill();
  c.restore();

  c.beginPath();
  c.arc(cx, cy, r, 0, Math.PI * 2);
  c.fillStyle = CREAM;
  c.fill();
  c.lineWidth = 7;
  c.strokeStyle = isGood ? EMERALD : RED_ALERT;
  c.stroke();

  if (isGood) {
    c.save();
    c.translate(cx - 2, cy + 3);
    c.scale(1.28, 1.28);
    c.beginPath();
    c.moveTo(-18, -24);
    c.lineTo(18, -24);
    c.lineTo(14, 24);
    c.lineTo(-14, 24);
    c.closePath();
    c.fillStyle = '#E6F2F8';
    c.fill();
    c.lineWidth = 3.6;
    c.strokeStyle = INK;
    c.stroke();
    c.beginPath();
    c.moveTo(-16, -9);
    c.lineTo(16, -9);
    c.lineTo(13, 22);
    c.lineTo(-13, 22);
    c.closePath();
    c.fillStyle = '#FFFDF5';
    c.fill();
    c.restore();
  } else {
    drawIceCube(c, cx - 2, cy + 3, 54, -0.18, 1.0);
  }

  const bx = cx + 49;
  const by = cy - 46;
  c.beginPath();
  c.arc(bx, by, 27, 0, Math.PI * 2);
  c.fillStyle = isGood ? EMERALD : RED_ALERT;
  c.fill();
  c.lineWidth = 4.5;
  c.strokeStyle = INK;
  c.stroke();

  c.strokeStyle = CREAM;
  c.lineWidth = 6.5;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  if (isGood) {
    c.beginPath();
    c.moveTo(bx - 10, by + 1);
    c.lineTo(bx - 3, by + 10);
    c.lineTo(bx + 12, by - 9);
    c.stroke();
  } else {
    c.beginPath();
    c.moveTo(bx - 9, by - 9);
    c.lineTo(bx + 9, by + 9);
    c.moveTo(bx + 9, by - 9);
    c.lineTo(bx - 9, by + 9);
    c.stroke();
  }
  c.restore();
}

function drawVerdictStampCircle(c, cx, cy, isGood, p) {
  if (p <= 0) return;
  const sc = lerp(1.9, 1.0, eo(clamp(p, 0, 1)));
  const r = 76;
  c.save();
  c.translate(cx, cy);
  c.scale(sc, sc);
  c.globalAlpha = clamp(p * 1.6, 0, 1);

  c.save();
  c.translate(4, 7);
  c.beginPath();
  c.arc(0, 0, r, 0, Math.PI * 2);
  c.fillStyle = 'rgba(31,28,26,0.22)';
  c.fill();
  c.restore();

  c.beginPath();
  c.arc(0, 0, r, 0, Math.PI * 2);
  c.fillStyle = isGood ? EMERALD : RED_ALERT;
  c.fill();
  c.lineWidth = 8;
  c.strokeStyle = INK;
  c.stroke();

  c.strokeStyle = CREAM;
  c.lineWidth = 16;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  if (isGood) {
    c.beginPath();
    c.moveTo(-28, 2);
    c.lineTo(-8, 24);
    c.lineTo(30, -22);
    c.stroke();
  } else {
    c.beginPath();
    c.moveTo(-24, -24);
    c.lineTo(24, 24);
    c.moveTo(24, -24);
    c.lineTo(-24, 24);
    c.stroke();
  }
  c.restore();
}

// Spicy capsaicin oil coating layer (sheen + bright red droplets inside 3/4 mouth!)
function drawSpicyCoating(c, box, spreadP, alpha = 1.0, t = 0) {
  if (alpha <= 0.02) return;
  c.save();
  c.globalAlpha *= alpha;
  const grd = c.createRadialGradient(
    box.crownX + 80, box.crownY - 90, 40,
    box.dx + box.dw * 0.50, box.dy + box.dh * 0.56, lerp(260, 620, spreadP),
  );
  grd.addColorStop(0.0, `rgba(217, 59, 43, ${lerp(0.24, 0.34, spreadP)})`);
  grd.addColorStop(0.55, `rgba(243, 109, 71, ${lerp(0.12, 0.22, spreadP)})`);
  grd.addColorStop(1.0, 'rgba(243, 109, 71, 0)');
  c.fillStyle = grd;
  c.fillRect(0, 0, W, H);

  SPICY_SPECKLES.forEach((sp, i) => {
    const push = spreadP * (i % 2 === 0 ? -0.08 : 0.08);
    const driftY = spreadP * Math.sin(i * 1.9 + t * 3.5) * 0.04;
    const x = box.dx + (sp.u + push) * box.dw;
    const y = box.dy + (sp.v + driftY) * box.dh;
    if (Math.hypot(x - box.crownX, y - box.crownY) < box.dw * 0.088) return;
    const rad = sp.r * lerp(0.95, 1.25, spreadP);
    c.beginPath();
    c.arc(x, y, rad, 0, Math.PI * 2);
    c.fillStyle = i % 3 === 0 ? '#E84A27' : '#D93B2B';
    c.fill();
    c.lineWidth = 2.6;
    c.strokeStyle = INK;
    c.stroke();
    c.fillStyle = 'rgba(255, 224, 180, 0.85)';
    c.beginPath();
    c.arc(x - rad * 0.3, y - rad * 0.3, rad * 0.28, 0, Math.PI * 2);
    c.fill();
  });
  c.restore();
}

// Organic curling foaming cartoon wave (NO hard triangular edges or flat box walls!)
function drawFullSweepWave(c, progress, py, ph, dir = 1, isMilk = false, t = 0) {
  if (progress <= 0 || progress >= 1) return null;
  const waveW = W * 1.15;
  const startCx = dir === 1 ? -waveW * 0.56 : W + waveW * 0.56;
  const endCx = dir === 1 ? W + waveW * 0.56 : -waveW * 0.56;
  const cx = lerp(startCx, endCx, progress);
  const leftEdge = cx - waveW * 0.5;
  const rightEdge = cx + waveW * 0.5;
  const topY = py + ph * 0.04;
  const botY = py + ph + 36;

  const colPeak = isMilk ? 'rgba(255, 252, 240, 0.88)' : 'rgba(84, 184, 248, 0.72)';
  const colMid = isMilk ? 'rgba(250, 244, 226, 0.66)' : 'rgba(60, 158, 232, 0.52)';
  const foamCol = isMilk ? 'rgba(255, 255, 255, 0.96)' : 'rgba(225, 248, 255, 0.92)';
  const streakCol = isMilk ? 'rgba(255, 255, 255, 0.82)' : 'rgba(255, 255, 255, 0.62)';

  const leadX = dir === 1 ? rightEdge : leftEdge;
  const trailX = dir === 1 ? leftEdge : rightEdge;

  c.save();
  // Soft full-height rushing horizontal gradient wash (fades smoothly at both edges — ZERO hard clip walls!)
  const grd = c.createLinearGradient(trailX, 0, leadX, 0);
  grd.addColorStop(0.00, 'rgba(255,255,255,0)');
  grd.addColorStop(0.24, colMid);
  grd.addColorStop(0.68, colPeak);
  grd.addColorStop(0.92, colMid);
  grd.addColorStop(1.00, 'rgba(255,255,255,0)');

  c.beginPath();
  c.moveTo(trailX, botY);
  c.lineTo(trailX, topY);
  // Smooth continuous wavy top crest across the entire wave body
  for (let i = 0; i <= 16; i++) {
    const f = i / 16;
    const x = lerp(trailX, leadX, f);
    const y = topY + Math.sin(f * 8.5 - t * 10) * 18 + 18;
    c.lineTo(x, y);
  }
  c.lineTo(leadX, botY);
  c.closePath();
  c.fillStyle = grd;
  c.fill();

  // Dynamic curved internal rush ribbons inside the wave
  c.save();
  c.clip();
  c.strokeStyle = streakCol;
  c.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const sy = topY + 90 + i * (ph * 0.125);
    const f0 = 0.18 + (i % 3) * 0.10;
    const x0 = lerp(trailX, leadX, f0);
    const x1 = lerp(trailX, leadX, f0 + 0.42);
    c.lineWidth = 8 + (i % 2) * 5;
    c.beginPath();
    c.moveTo(x0, sy);
    c.quadraticCurveTo((x0 + x1) * 0.5, sy - 20 + Math.sin(t * 10 + i) * 12, x1, sy + 4);
    c.stroke();
  }
  c.restore();

  // Frothy foaming curl bubbles trailing near the leading wave crest
  const foamXBase = lerp(trailX, leadX, 0.86);
  for (let k = 0; k < 6; k++) {
    const f = 0.12 + (k / 5) * 0.76;
    const fy = lerp(topY + 46, botY - 64, f) + Math.sin(t * 12 + k * 2.1) * 14;
    const fx = foamXBase + dir * (Math.sin(f * Math.PI) * 34 + (k % 2) * 18);
    const fr = 24 + (k % 3) * 10;
    c.beginPath();
    c.arc(fx, fy, fr, 0, Math.PI * 2);
    c.fillStyle = foamCol;
    c.fill();
    c.lineWidth = 3.2;
    c.strokeStyle = 'rgba(31,28,26,0.42)';
    c.stroke();
  }

  // Water carries tumbling ice cubes; Milk carries glossy creamy bubbles!
  if (!isMilk) {
    drawIceCube(c, cx - dir * 130, topY + ph * 0.36 + Math.sin(t * 6) * 16, 48, t * 4.2, 0.96);
    drawIceCube(c, cx + dir * 120, topY + ph * 0.56 + Math.cos(t * 5) * 18, 42, -t * 3.8, 0.96);
    drawIceCube(c, cx - dir * 10, topY + ph * 0.72 + Math.sin(t * 7) * 12, 36, t * 5.0, 0.96);
  } else {
    for (let b = 0; b < 6; b++) {
      const bx = cx + (b - 2.5) * 105 + Math.sin(t * 5 + b) * 18;
      const by = topY + ph * (0.24 + (b % 3) * 0.24);
      c.beginPath();
      c.arc(bx, by, 14 + (b % 2) * 9, 0, Math.PI * 2);
      c.fillStyle = '#FFFFFF';
      c.fill();
      c.lineWidth = 2.8;
      c.strokeStyle = 'rgba(31,28,26,0.38)';
      c.stroke();
    }
  }
  c.restore();

  return { leadX, leftEdge, rightEdge };
}

// Animated 3/4 perspective face drawn directly onto the native in-row molar's enamel wall!
function drawInRowToothFace(c, box, t, opts = {}) {
  const { talk = 0, expr = 'happy', lookAt = [box.faceX + 260, box.faceY - 80], seed = 41, shiver = 0, frostAlpha = 0 } = opts;
  const jx = shiver > 0 ? Math.sin(t * 50) * shiver : 0;
  const jy = shiver > 0 ? Math.cos(t * 42) * shiver * 0.42 : 0;
  const fx = box.faceX + jx;
  const fy = box.faceY + jy;
  const cx = box.crownX;
  const cy = box.crownY;
  const faceScale = (box.dw * TOOTH_WALL_W_U) / 118;

  if (frostAlpha > 0.02) {
    const radG = c.createRadialGradient(cx, cy, box.dw * 0.022, cx, cy, box.dw * 0.095);
    radG.addColorStop(0, `rgba(140, 228, 255, ${frostAlpha})`);
    radG.addColorStop(1, 'rgba(140, 228, 255, 0)');
    c.fillStyle = radG;
    c.beginPath();
    c.arc(cx, cy, box.dw * 0.095, 0, Math.PI * 2);
    c.fill();
  }

  c.save();
  c.translate(fx, fy);
  c.transform(TOOTH_FORESHORTEN_X, TOOTH_SLOPE_Y, TOOTH_SKEW_X, 1.0, 0, 0);
  const sq = drawSpeechSquash(talk, 0.022);
  c.scale(sq.sx, sq.sy);
  drawCartoonFace(c, {
    x: 0,
    y: 0,
    scale: faceScale,
    eyeGap: 48,
    eyeRx: 14,
    eyeRy: 16,
    mouthY: 31,
    mouthScale: 0.85,
    browY: -24,
    browW: 16,
    browThick: 1.35,
    mouth: talk,
    expr,
    lookAt: [lookAt[0] - fx, lookAt[1] - fy],
    ink: INK,
    inkStyle: 'hand_inked',
    eyeStyle: 'sclera',
    blush: false,
    t,
    seed,
  });
  c.restore();

  return { cx, cy, fx, fy };
}

function drawChiliActor(c, cx, cy, size, t, opts = {}) {
  const { talk = 0, expr = 'smirk', lookAt = [cx - 160, cy], rot = 0, flipX = false, seed = 55 } = opts;
  const sq = drawSpeechSquash(talk, 0.032);
  drawSprite(c, imgs.chili, cx, cy, size, size, { sx: sq.sx, sy: sq.sy, rot, flipX });
  const u = flipX ? (1 - 0.486) : 0.486;
  drawCartoonFace(c, {
    x: cx + (u - 0.5) * size,
    y: cy + (0.422 - 0.5) * size,
    scale: size / 430,
    eyeGap: 48,
    eyeRx: 16,
    eyeRy: 17,
    mouthY: 42,
    mouthScale: 0.96,
    browY: -28,
    browW: 18,
    browThick: 1.45,
    mouth: talk,
    expr,
    lookAt,
    ink: INK,
    inkStyle: 'hand_inked',
    eyeStyle: 'sclera',
    blush: false,
    t,
    seed,
  });
}

// Proportional tremor arcs for tooth crown
function drawTremorArcs(c, cx, cy, rX, rY, t, color = ICE_DARK, intensity = 0.0) {
  if (intensity < 0.08) return;
  const nArcs = intensity >= 0.55 ? 2 : 1;
  const sweep = lerp(0.24, 0.46, intensity);
  const lw = lerp(3.0, 5.6, intensity);
  const alpha = clamp(intensity * 1.15, 0, 0.92);
  const gap = lerp(10, 20, intensity);

  c.save();
  c.globalAlpha *= alpha;
  c.strokeStyle = color;
  c.lineWidth = lw;
  c.lineCap = 'round';
  const pulse = Math.sin(t * 24) * 3.0 * intensity;
  for (const side of [-1, 1]) {
    for (let k = 0; k < nArcs; k++) {
      const rx = rX + k * gap + pulse;
      const ry = rY + k * gap * 0.85 + pulse;
      c.beginPath();
      c.ellipse(cx + side * (rx * 0.08), cy, rx, ry, 0, side === 1 ? -sweep : Math.PI - sweep, side === 1 ? sweep : Math.PI + sweep);
      c.stroke();
    }
  }
  c.restore();
}

// Contour-hugging tremor arcs tightly wrapping the TRUE PIL-measured OUTER edges of stomach_cutaway.png!
function drawStomachTremorArcs(c, sx0, sy0, dw, dh, t, color = ICE_DARK, intensity = 0.0) {
  if (intensity < 0.08) return;
  const nArcs = intensity >= 0.55 ? 2 : 1;
  const lw = lerp(3.0, 5.8, intensity);
  const alpha = clamp(intensity * 1.15, 0, 0.92);
  const pulse = Math.sin(t * 24) * 4.0 * intensity;

  c.save();
  c.globalAlpha *= alpha;
  c.strokeStyle = color;
  c.lineWidth = lw;
  c.lineCap = 'round';

  for (let k = 0; k < nArcs; k++) {
    const off = (0.032 + k * 0.032) * dw + pulse;
    // 1. Right outer greater-curvature dome wall: (0.89, 0.36) -> (0.955, 0.49) -> (0.875, 0.62)
    c.beginPath();
    c.moveTo(sx0 + 0.895 * dw + off * 0.9, sy0 + 0.375 * dh);
    c.quadraticCurveTo(sx0 + 0.985 * dw + off, sy0 + 0.490 * dh, sx0 + 0.878 * dw + off * 0.9, sy0 + 0.615 * dh);
    c.stroke();

    // 2. Left outer lower belly curve: (0.125, 0.53) -> (0.068, 0.615) -> (0.105, 0.695)
    c.beginPath();
    c.moveTo(sx0 + 0.130 * dw - off * 0.8, sy0 + 0.525 * dh);
    c.quadraticCurveTo(sx0 + 0.048 * dw - off, sy0 + 0.615 * dh, sx0 + 0.095 * dw - off * 0.7, sy0 + 0.695 * dh);
    c.stroke();
  }
  c.restore();
}

function drawThermalZaps(c, cx, cy, r, t, intensity = 1.0) {
  if (intensity < 0.30) return;
  c.save();
  c.globalAlpha *= clamp((intensity - 0.25) / 0.55, 0, 1);
  const dirs = [-1.65, -0.78, 0.38, -0.15];
  dirs.forEach((a, i) => {
    const ph = Math.sin(t * 18 + i * 2.1);
    if (ph < 0.0) return;
    const x0 = cx + Math.cos(a) * r;
    const y0 = cy + Math.sin(a) * r;
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    const nx = -dy;
    const ny = dx;
    c.beginPath();
    c.moveTo(x0, y0);
    c.lineTo(x0 + dx * 20 + nx * 11, y0 + dy * 20 + ny * 11);
    c.lineTo(x0 + dx * 36 - nx * 8, y0 + dy * 36 - ny * 8);
    c.lineTo(x0 + dx * 56 + nx * 5, y0 + dy * 56 + ny * 5);
    c.strokeStyle = INK;
    c.lineWidth = 8.0;
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.stroke();
    c.strokeStyle = i % 2 === 0 ? '#FFE14D' : '#8CE4FF';
    c.lineWidth = 4.0;
    c.stroke();
  });
  c.restore();
}

// Active-panel spotlight helper
const A_ACTIVE_SPANS = [
  [L.L05.t0, L.L05.t1],
  [L.L07.t0, L.L07.t1],
  [L.L08.t0, L.L08.t1],
];
const B_ACTIVE_SPANS = [
  [L.L03.t0, L.L04.t1],
  [L.L06.t0, L.L06.t1],
  [L.L08.t0, L.L08.t1],
];

function accumActiveTime(t, spans) {
  let acc = 0;
  for (const [s, e] of spans) {
    if (t <= s) break;
    acc += Math.min(t, e) - s;
  }
  return acc;
}

function panelFocusFactor(t, spans) {
  let best = 0;
  for (const [s, e] of spans) {
    if (t >= s - 0.18 && t <= e + 0.18) {
      const fin = clamp((t - (s - 0.18)) / 0.18, 0, 1);
      const fout = clamp(((e + 0.18) - t) / 0.18, 0, 1);
      best = Math.max(best, Math.min(fin, fout));
    }
  }
  return best;
}

function getSplitY(t) {
  const kf = [
    { t: L.L03.t0, y: 740 },
    { t: L.L05.t0 - 0.10, y: 740 },
    { t: L.L05.t0 + 0.22, y: 980 },
    { t: L.L06.t0 - 0.10, y: 980 },
    { t: L.L06.t0 + 0.22, y: 720 },
    { t: L.L07.t0 - 0.10, y: 720 },
    { t: L.L07.t0 + 0.22, y: 980 },
    { t: L.L08.t0 - 0.10, y: 980 },
    { t: L.L08.t0 + 0.24, y: 800 },
  ];
  if (t <= kf[0].t) return kf[0].y;
  if (t >= kf[kf.length - 1].t) return kf[kf.length - 1].y;
  for (let i = 0; i < kf.length - 1; i++) {
    if (t >= kf[i].t && t <= kf[i + 1].t) {
      return lerp(kf[i].y, kf[i + 1].y, eio((t - kf[i].t) / Math.max(1e-6, kf[i + 1].t - kf[i].t)));
    }
  }
  return 800;
}

// EXACT PIL-measured esophagus-to-CENTER-of-stomach-cavity curve!
function sampleEsophagusLocal(u, impactV) {
  const p0x = 0.418, p0y = 0.220;
  const p1x = 0.430, p1y = 0.320;
  const p2x = 0.580, p2y = 0.385;
  const p3x = 0.655, p3y = impactV;
  const o = 1 - u;
  return [
    o * o * o * p0x + 3 * o * o * u * p1x + 3 * o * u * u * p2x + u * u * u * p3x,
    o * o * o * p0y + 3 * o * o * u * p1y + 3 * o * u * u * p2y + u * u * u * p3y,
  ];
}

// Semi-translucent icy-blue pour down center of stomach (face is drawn AFTER on top!)
function drawMaskedStomachFluid(targetCtx, cx, cy, dw, dh, waveV, t, opts = {}) {
  const {
    colorTop = '#A8DAF5', colorMid = '#64B5E6', colorBot = '#3A82BA',
    foamColor = 'rgba(235, 250, 255, 0.90)',
    pourLocalT = -1,
    amp = 8,
    calm = false,
  } = opts;
  const waveY = cy - dh * 0.5 + waveV * dh;
  const sx0 = cx - dw * 0.5;
  const sy0 = cy - dh * 0.5;

  fluidCtx.save();
  fluidCtx.globalCompositeOperation = 'source-over';
  fluidCtx.clearRect(0, 0, W, H);

  const grd = fluidCtx.createLinearGradient(0, waveY - 12, 0, sy0 + dh * 0.80);
  grd.addColorStop(0.0, colorTop);
  grd.addColorStop(0.45, colorMid);
  grd.addColorStop(1.0, colorBot);
  fluidCtx.fillStyle = grd;
  fluidCtx.beginPath();
  fluidCtx.moveTo(sx0 - 40, sy0 + dh + 40);
  for (let x = sx0 - 40; x <= sx0 + dw + 40; x += 20) {
    fluidCtx.lineTo(x, waveY + Math.sin(x * 0.032 - t * (calm ? 2.8 : 7.8)) * amp);
  }
  fluidCtx.lineTo(sx0 + dw + 40, sy0 + dh + 40);
  fluidCtx.closePath();
  fluidCtx.fill();

  fluidCtx.strokeStyle = foamColor;
  fluidCtx.lineWidth = 6.5;
  fluidCtx.lineCap = 'round';
  fluidCtx.beginPath();
  for (let x = sx0 - 40; x <= sx0 + dw + 40; x += 20) {
    const wy = waveY + Math.sin(x * 0.032 - t * (calm ? 2.8 : 7.8)) * amp + 3;
    if (x === sx0 - 40) fluidCtx.moveTo(x, wy);
    else fluidCtx.lineTo(x, wy);
  }
  fluidCtx.stroke();

  fluidCtx.strokeStyle = INK;
  fluidCtx.lineWidth = 3.6;
  fluidCtx.beginPath();
  for (let x = sx0 - 40; x <= sx0 + dw + 40; x += 20) {
    const wy = waveY + Math.sin(x * 0.032 - t * (calm ? 2.8 : 7.8)) * amp;
    if (x === sx0 - 40) fluidCtx.moveTo(x, wy);
    else fluidCtx.lineTo(x, wy);
  }
  fluidCtx.stroke();

  if (calm) {
    for (let i = 0; i < 6; i++) {
      const ph = (((t * 0.6 + i * 0.19) % 1) + 1) % 1;
      const bx = sx0 + dw * (0.48 + (i % 5) * 0.08) + Math.sin(t * 2.5 + i) * 8;
      const by = waveY + 110 - ph * 95;
      fluidCtx.globalAlpha = Math.sin(ph * Math.PI) * 0.65;
      fluidCtx.fillStyle = '#FFFFFF';
      fluidCtx.beginPath();
      fluidCtx.arc(bx, by, 5 + (i % 3) * 3, 0, Math.PI * 2);
      fluidCtx.fill();
    }
    fluidCtx.globalAlpha = 1.0;
  }

  if (pourLocalT >= 0 && pourLocalT < 3.6) {
    const impactV = waveV + 0.012;
    const impactX = sx0 + 0.655 * dw;

    if (pourLocalT >= 0.22) {
      fluidCtx.save();
      fluidCtx.beginPath();
      fluidCtx.moveTo(sx0 - 40, waveY);
      for (let x = sx0 - 40; x <= sx0 + dw + 40; x += 20) {
        fluidCtx.lineTo(x, waveY + Math.sin(x * 0.032 - t * 7.8) * amp);
      }
      fluidCtx.lineTo(sx0 + dw + 40, sy0 + dh + 40);
      fluidCtx.lineTo(sx0 - 40, sy0 + dh + 40);
      fluidCtx.closePath();
      fluidCtx.clip();

      const sp = eo(clamp((pourLocalT - 0.22) / 0.8, 0, 1));
      const rx = lerp(24, dw * 0.34, sp);
      const ry = lerp(14, dh * 0.11, sp);
      const g2 = fluidCtx.createRadialGradient(impactX, waveY + 24, 8, impactX, waveY + 32, rx);
      g2.addColorStop(0, 'rgba(220, 248, 255, 0.90)');
      g2.addColorStop(0.55, 'rgba(92, 184, 240, 0.62)');
      g2.addColorStop(1, 'rgba(58, 130, 186, 0)');
      fluidCtx.fillStyle = g2;
      fluidCtx.beginPath();
      fluidCtx.ellipse(impactX, waveY + 30, rx, ry, 0, 0, Math.PI * 2);
      fluidCtx.fill();
      fluidCtx.restore();
    }

    // Semi-translucent icy water stream curving down esophagus -> DEAD CENTER of stomach!
    if (pourLocalT < 2.3) {
      const uHead = clamp(pourLocalT / 0.28, 0, 1);
      const uTail = clamp((pourLocalT - 1.80) / 0.50, 0, 1);
      if (uHead > uTail + 0.02) {
        const pts = [];
        for (let i = 0; i <= 20; i++) {
          const u = lerp(uTail, uHead, i / 20);
          const [nu, nv] = sampleEsophagusLocal(u, impactV);
          const wob = Math.sin(u * 14 - t * 24) * 3.5;
          pts.push([sx0 + nu * dw + wob, sy0 + nv * dh]);
        }
        const strokeStream = (col, lw, a = 1.0) => {
          fluidCtx.save();
          fluidCtx.globalAlpha = a;
          fluidCtx.beginPath();
          pts.forEach(([px, py], i) => (i === 0 ? fluidCtx.moveTo(px, py) : fluidCtx.lineTo(px, py)));
          fluidCtx.strokeStyle = col;
          fluidCtx.lineWidth = lw;
          fluidCtx.lineCap = 'round';
          fluidCtx.lineJoin = 'round';
          fluidCtx.stroke();
          fluidCtx.restore();
        };
        strokeStream('rgba(31, 28, 26, 0.45)', 36, 1.0);
        strokeStream('rgba(88, 188, 245, 0.62)', 29, 1.0);
        strokeStream('rgba(225, 248, 255, 0.72)', 12, 1.0);
      }
    }

    const cubes = [
      { t0: 0.14, landOff: -0.10, sz: 28, spin: 7.2 },
      { t0: 0.38, landOff: 0.09, sz: 32, spin: -6.4 },
      { t0: 0.72, landOff: 0.00, sz: 25, spin: 8.0 },
    ];
    cubes.forEach((cb, i) => {
      const ct = pourLocalT - cb.t0;
      if (ct < 0) return;
      let ix, iy, rot;
      if (ct < 0.38) {
        const [nu, nv] = sampleEsophagusLocal(ct / 0.38, waveV);
        // Hide falling cube while crossing directly behind the face region [0.38..0.50] so eyes stay crisp!
        if (nv >= 0.37 && nv <= 0.50) return;
        ix = sx0 + nu * dw;
        iy = sy0 + nv * dh;
        rot = ct * cb.spin;
      } else {
        const bt = ct - 0.38;
        const bp = eo(clamp(bt / 0.45, 0, 1));
        ix = lerp(impactX, impactX + cb.landOff * dw, bp);
        iy = waveY + 6 - Math.abs(Math.sin(bt * 8)) * 18 * Math.exp(-bt * 2.5) + Math.sin(t * 5 + i) * 4;
        rot = 0.38 * cb.spin + bt * 0.9;
      }
      drawIceCube(fluidCtx, ix, iy, cb.sz, rot, 0.90);
    });
  }

  fluidCtx.globalCompositeOperation = 'destination-in';
  fluidCtx.drawImage(imgs.stomachMask, sx0, sy0, dw, dh);
  fluidCtx.restore();

  targetCtx.save();
  targetCtx.drawImage(fluidLayer, 0, 0);
  targetCtx.restore();
}

function drawSeamlessStomachBg(c, cx, cy, dw, dh) {
  drawSprite(c, imgs.stomachBg, cx, cy, dw, dh);
  const lx = cx - dw * 0.5;
  const rx = cx + dw * 0.5;
  const fw = 90;
  const lg = c.createLinearGradient(lx, 0, lx + fw, 0);
  lg.addColorStop(0, '#F5EFE1');
  lg.addColorStop(1, 'rgba(245, 239, 225, 0)');
  c.fillStyle = lg;
  c.fillRect(lx - 4, cy - dh * 0.5 - 4, fw + 4, dh + 8);
  const rg = c.createLinearGradient(rx - fw, 0, rx, 0);
  rg.addColorStop(0, 'rgba(245, 239, 225, 0)');
  rg.addColorStop(1, '#F5EFE1');
  c.fillStyle = rg;
  c.fillRect(rx - fw, cy - dh * 0.5 - 4, fw + 4, dh + 8);
  const by = cy + dh * 0.5;
  const fh = 85;
  const bg = c.createLinearGradient(0, by - fh, 0, by);
  bg.addColorStop(0, 'rgba(245, 239, 225, 0)');
  bg.addColorStop(1, '#F5EFE1');
  c.fillStyle = bg;
  c.fillRect(lx - 4, by - fh, dw + 8, fh + 4);
}

// =========================================================================
// Scene 1: Full-Frame Dining Table Cold Open w/ REAL-LIFE SCALE Mookata Grill!
// =========================================================================
function renderScene1(t) {
  const cam = evalCameraTrack([
    { t: 0.0, zoom: 1.00, x: W * 0.5, y: H * 0.5 },
    { t: 1.9, zoom: 1.09, x: W * 0.5 + 18, y: H * 0.5 - 16, ease: 'eo' },
    { t: L.L01.t1, zoom: 1.12, x: W * 0.5 + 24, y: H * 0.5 - 20, ease: 'eio' },
  ], t);

  const talkG = t <= L.L01.t1 ? getMouthLevel(lipsync, 'main_guy', t) : 0;
  const gh = 1080;
  const gw = gh * (imgs.guyIce.naturalWidth / imgs.guyIce.naturalHeight);
  const gCx = 465;
  const gCy = 1015 + Math.sin(t * 2.8) * 5;
  const gRect = { x: gCx - gw * 0.5, y: gCy - gh * 0.5, w: gw, h: gh };

  withCamera(ctx, cam, () => {
    ctx.fillStyle = PAPER;
    ctx.fillRect(-140, -140, W + 280, H + 280);
    drawBgCover(ctx, imgs.diningBg);

    const sqG = drawSpeechSquash(talkG, 0.025);
    drawSprite(ctx, imgs.guyIce, gCx, gCy, gw, gh, { sx: sqG.sx, sy: sqG.sy });
    drawAnchoredFace(ctx, gRect, GUY_ICE_ANCHOR, {
      mouth: talkG,
      expr: t > L.L01.t0 + 2.8 ? 'happy' : 'excited',
      lookAt: [728, 1020],
      t,
      seed: 11,
    });

    const gx = gRect.x + 0.830 * gw;
    const gy = gRect.y + 0.510 * gh;
    for (let i = 0; i < 4; i++) {
      const ph = (((t * 1.1 + i * 0.25) % 1) + 1) % 1;
      const a = i * 1.55 + Math.sin(t * 2) * 0.2;
      const r = 74 + ph * 46;
      const sx = gx + Math.cos(a) * r;
      const sy = gy + Math.sin(a) * r * 0.85 - ph * 22;
      ctx.save();
      ctx.globalAlpha = Math.sin(ph * Math.PI) * 0.90;
      drawSparkle4(ctx, sx, sy, 14 + (i % 2) * 5, i % 2 === 0 ? '#FFFFFF' : '#B9EBFF', 2.4);
      ctx.restore();
    }

    ctx.drawImage(tableFgCanvas, 0, 0);

    // Real-life scaled Thai Mookata grill pan (560x560!)
    const bx = 290;
    const by = 1665;
    drawSprite(ctx, imgs.mookata, bx, by, 560, 560);
    drawGrillSteam(ctx, bx, by - 130, t, 0.72);
  });
}

// =========================================================================
// Scene 1b: Face-to-Face Doctor Referee Cut-In + STOP Sign (L02)
// =========================================================================
function renderScene1b(t) {
  const lt = t - L.L02.t0;
  const slideP = eo(clamp(lt / 0.34, 0, 1));
  const stopP = back(clamp((lt - 0.08) / 0.24, 0, 1), 1.9);

  const talkD = (t >= L.L02.t0 && t <= L.L02.t1) ? getMouthLevel(lipsync, 'doctor', t) : 0;

  const gh = 1080;
  const gw = gh * (imgs.guyIce.naturalWidth / imgs.guyIce.naturalHeight);
  const gCx = lerp(465, 290, slideP);
  const gCy = 1020 + Math.sin(t * 2.5) * 4;
  const gRect = { x: gCx - gw * 0.5, y: gCy - gh * 0.5, w: gw, h: gh };

  const dh = 1140;
  const dw = dh * (imgs.doctor.naturalWidth / imgs.doctor.naturalHeight);
  const dCx = lerp(1180, 775, slideP);
  const dCy = 1025 + Math.sin(t * 2.4 + 1.0) * 4;
  const dRect = { x: dCx - dw * 0.5, y: dCy - dh * 0.5, w: dw, h: dh };

  const sliceZoom = lt > (L.L02.t1 - L.L02.t0 - 0.16) ? lerp(1.0, 1.06, ei((lt - (L.L02.t1 - L.L02.t0 - 0.16)) / 0.16)) : 1.0;

  withCamera(ctx, { zoom: sliceZoom, x: W * 0.5, y: H * 0.5, t }, () => {
    ctx.fillStyle = PAPER;
    ctx.fillRect(-140, -140, W + 280, H + 280);
    drawBgCover(ctx, imgs.diningBg);

    drawSprite(ctx, imgs.guyIce, gCx, gCy, gw, gh);
    drawAnchoredFace(ctx, gRect, GUY_ICE_ANCHOR, {
      mouth: 0,
      expr: 'shock',
      lookAt: [dCx - 30, dCy - 120],
      t,
      seed: 12,
    });

    const sqD = drawSpeechSquash(talkD, 0.025);
    drawSprite(ctx, imgs.doctor, dCx, dCy, dw, dh, { sx: sqD.sx, sy: sqD.sy, flipX: true });
    drawAnchoredFace(ctx, dRect, anchors.doctor, {
      mouth: talkD,
      expr: 'serious',
      flipX: true,
      lookAt: [gCx + 30, gCy - 140],
      t,
      seed: 22,
    });

    ctx.drawImage(tableFgCanvas, 0, 0);

    drawSprite(ctx, imgs.mookata, 255, 1680, 500, 500);
    drawGrillSteam(ctx, 255, 1560, t, 0.72);
  });

  drawStopSign(ctx, W * 0.5, 292, 98, stopP);

  if (t > L.L02.t1 - 0.14) {
    const sp = clamp((t - (L.L02.t1 - 0.14)) / 0.14, 0, 1);
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 28 * sp;
    ctx.beginPath();
    ctx.moveTo(0, 740);
    ctx.lineTo(W * sp, 740);
    ctx.stroke();
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 10 * sp;
    ctx.beginPath();
    ctx.moveTo(0, 740);
    ctx.lineTo(W * sp, 740);
    ctx.stroke();
    ctx.restore();
  }
}

// =========================================================================
// Split-Screen Round 1 (L03–L05): Anatomically Natural 3/4 MOUTH + IN-ROW MOLAR FACE
// =========================================================================
function drawRound1PanelA(t, tA, topH, isVerdict = false) {
  const box = drawMouthBgPanel(ctx, 0, 0, W, topH, 0.54);

  const milkProg = isVerdict ? 1.0 : clamp((t - T_MILK_SURGE) / MILK_DUR, 0, 1);
  // Strict per-panel mouth gating: Top A Tooth talks ONLY in L05!
  const talkT = (!isVerdict && t >= L.L05.t0 && t <= L.L05.t1) ? getMouthLevel(lipsync, 'tooth', t) : 0;

  // Spicy coating sits on the RIGHT of the milk wave's leading edge -> COMPLETELY WIPED OUT after wave exits!
  const waveLeadX = milkProg <= 0 ? -100 : (milkProg >= 1 ? W + 200 : lerp(-400, W + 400, milkProg));
  if (milkProg < 0.99) {
    ctx.save();
    if (milkProg > 0) {
      ctx.beginPath();
      ctx.rect(Math.max(0, waveLeadX), 0, W, topH);
      ctx.clip();
    }
    drawSpicyCoating(ctx, box, 0.12, 0.95, tA);
    ctx.restore();
  }

  // Chili imp position for mutual eye contact
  const pushP = milkProg < 0.25 ? 0 : ei((milkProg - 0.25) / 0.67);
  const cxCh = lerp(box.dx + box.dw * 0.71, W + 260, pushP);
  const cyCh = box.crownY - 62 + Math.sin(tA * 4.5) * 8;

  // Animated 3/4 face directly on the native in-row molar crown!
  const { cx: tx, cy: ty, fx, fy } = drawInRowToothFace(ctx, box, tA, {
    talk: talkT,
    expr: milkProg >= 0.45 || isVerdict ? 'happy' : 'worried',
    lookAt: (!isVerdict && milkProg < 0.92) ? [cxCh, cyCh] : [box.faceX + 260, box.faceY - 80],
    seed: 41,
  });

  // Chili imp gets swept cleanly off the right edge by the BIG creamy milk wave!
  if (!isVerdict && milkProg < 0.92) {
    drawChiliActor(ctx, cxCh, cyCh, 255, tA, {
      talk: 0,
      expr: milkProg > 0.20 ? 'shock' : 'worried',
      rot: pushP * 1.9,
      lookAt: [fx, fy],
      seed: 55,
    });
  }

  // BIG full-height creamy milk wave sweeps LEFT -> RIGHT across the ENTIRE mouth and EXITS off-screen!
  if (!isVerdict && milkProg > 0 && milkProg < 1) {
    drawFullSweepWave(ctx, milkProg, 0, topH, 1, true, tA);
  }

  // Gleaming sparkles appear once milk sweeps away the spice!
  if (milkProg >= 0.85 || isVerdict) {
    for (let i = 0; i < 5; i++) {
      const a = i * (Math.PI * 2 / 5) + tA * 1.1;
      const r = box.dw * 0.088 + Math.sin(tA * 4 + i) * 10;
      drawSparkle4(ctx, tx + Math.cos(a) * r, ty + Math.sin(a) * r * 0.72, 18, i % 2 === 0 ? GOLD : '#FFFFFF', 2.6);
    }
  }

  drawCornerSignBadge(ctx, 108, 200, true, 1.0);
}

function drawRound1PanelB(t, tB, splitY, isVerdict = false) {
  const botH = H - splitY;
  // Seamless lower pink tongue extension below the 3/4 mouth stage
  ctx.fillStyle = '#EAA99A';
  ctx.fillRect(0, splitY, W, botH);

  const stageH = clamp(botH, 680, 740);
  const box = drawMouthBgPanel(ctx, 0, splitY, W, stageH, 0.54);

  const botEdge = box.dy + box.dh;
  if (botEdge < H) {
    const fg = ctx.createLinearGradient(0, botEdge - 42, 0, botEdge);
    fg.addColorStop(0, 'rgba(234, 169, 154, 0)');
    fg.addColorStop(1, '#EAA99A');
    ctx.fillStyle = fg;
    ctx.fillRect(0, botEdge - 42, W, 46);
  }

  const talkC = (!isVerdict && t >= L.L03.t0 && t <= L.L03.t1) ? getMouthLevel(lipsync, 'chili', t) : 0;
  const talkT = (!isVerdict && t >= L.L04.t0 && t <= L.L04.t1) ? getMouthLevel(lipsync, 'tooth', t) : 0;
  const isPain = t >= L.L04.t0 || isVerdict;

  // HUGE icy-blue water wave sweeps RIGHT -> LEFT across the mouth and EXITS completely off-screen!
  // AFTER the wave exits, spicy red capsaicin coating REMAINS and spreads even wider!
  const waterProg = isVerdict ? 1.0 : clamp((t - T_WATER_SURGE) / WATER_DUR, 0, 1);
  const spreadP = lerp(0.05, 1.0, eo(clamp(waterProg * 1.15, 0, 1)));
  drawSpicyCoating(ctx, box, spreadP, 0.96, tB);

  const shEnv = isPain ? shiverEnv(tB, 1.15, 0.42) : 0;
  const chX = Math.min(W - 190, box.dx + box.dw * 0.71) + Math.sin(tB * 3.8) * 10;
  const chY = box.crownY - 62 + Math.cos(tB * 4.4) * 7;

  const { cx: tx, cy: ty, fx, fy } = drawInRowToothFace(ctx, box, tB, {
    talk: talkT,
    expr: isPain ? 'pain' : 'worried',
    shiver: 2.5 * shEnv,
    frostAlpha: isPain ? 0.34 + 0.22 * shEnv : 0,
    lookAt: [chX, chY],
    seed: 42,
  });

  if (isPain) {
    drawTremorArcs(ctx, tx, ty, box.dw * 0.082, box.dh * 0.115, tB, ICE_DARK, shEnv);
    drawThermalZaps(ctx, tx, ty - 10, box.dw * 0.078, tB, shEnv);
  }

  // Cheeky chili imp standing on the lower-right side inside the mouth!
  drawChiliActor(ctx, chX, chY, 265, tB, {
    talk: talkC,
    expr: isPain ? 'smirk' : 'happy',
    rot: Math.sin(tB * 5.0) * 0.07,
    lookAt: [fx, fy],
    seed: 56,
  });

  // BIG full-height icy-blue water wave sweeps RIGHT -> LEFT and EXITS completely! (No parked water!)
  if (!isVerdict && waterProg > 0 && waterProg < 1) {
    drawFullSweepWave(ctx, waterProg, splitY, stageH, -1, false, tB);
  }

  drawCornerSignBadge(ctx, 108, splitY + 98, false, 1.0);
}

// =========================================================================
// Split-Screen Round 2 (L06–L07): Stomach Centerline Pour + Face ON TOP + Contour Tremor!
// =========================================================================
function drawRound2PanelA(t, tA, topH, isVerdict = false) {
  ctx.fillStyle = '#F5EFE1';
  ctx.fillRect(0, 0, W, topH);

  const dw = 720;
  const dh = dw * (imgs.stomachBg.naturalHeight / imgs.stomachBg.naturalWidth);
  const cx = W * 0.50;
  const cy = clamp(topH * 0.56, 440, 560);
  const sx0 = cx - dw * 0.5;
  const sy0 = cy - dh * 0.5;
  drawSeamlessStomachBg(ctx, cx, cy, dw, dh);

  drawMaskedStomachFluid(ctx, cx, cy, dw, dh, 0.575, tA, {
    colorTop: '#CBEAF9',
    colorMid: '#8ACBE8',
    colorBot: '#5CA9D1',
    foamColor: 'rgba(255,255,255,0.92)',
    amp: 5,
    calm: true,
  });

  // Face overlaid cleanly ON TOP in the center of the stomach dome!
  const talkS = (!isVerdict && t >= L.L07.t0 && t <= L.L07.t1) ? getMouthLevel(lipsync, 'stomach', t) : 0;
  drawCartoonFace(ctx, {
    x: sx0 + 0.655 * dw,
    y: sy0 + 0.450 * dh,
    scale: 1.08,
    eyeGap: 58,
    eyeRx: 15,
    eyeRy: 16,
    mouthY: 42,
    browY: -28,
    browW: 18,
    mouth: talkS,
    expr: 'happy',
    lookAt: [cx, cy - 64],
    ink: INK,
    inkStyle: 'hand_inked',
    eyeStyle: 'sclera',
    blush: false,
    t: tA,
    seed: 71,
  });

  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + tA * 0.9;
    drawSparkle4(ctx, sx0 + 0.655 * dw + Math.cos(a) * 195, sy0 + 0.450 * dh + Math.sin(a) * 145, 17, GOLD, 2.5);
  }

  drawCornerSignBadge(ctx, 108, 200, true, 1.0);
}

function drawRound2PanelB(t, tB, splitY, isVerdict = false) {
  ctx.fillStyle = '#F5EFE1';
  ctx.fillRect(0, splitY, W, H - splitY);

  const dw = 720;
  const dh = dw * (imgs.stomachBg.naturalHeight / imgs.stomachBg.naturalWidth);
  const cx = W * 0.50;
  const cy = clamp(splitY + 365, splitY + 290, 1095);

  const env = isVerdict ? 0 : shiverEnv(tB, 1.35, 0.38);
  const jx = Math.sin(tB * 46) * 2.6 * env;
  const cW = dw * (1 - 0.026 * env);
  const cH = dh * (1 + 0.016 * env);
  const sx0 = (cx + jx) - cW * 0.5;
  const sy0 = cy - cH * 0.5;
  drawSeamlessStomachBg(ctx, cx + jx, cy, cW, cH);

  // Translucent icy-blue pour curving down esophagus -> dead center of stomach cavity!
  const pourLocalT = isVerdict ? 1.8 : Math.max(0, t - L.L06.t0 - 0.12);
  drawMaskedStomachFluid(ctx, cx + jx, cy, cW, cH, 0.560, tB, {
    colorTop: '#9CD7FA',
    colorMid: '#48A2DE',
    colorBot: '#21699E',
    foamColor: 'rgba(224,248,255,0.94)',
    pourLocalT,
    amp: 10,
    calm: false,
  });

  // Face overlaid cleanly ON TOP of translucent pour stream so it is NEVER occluded!
  const talkS = (!isVerdict && t >= L.L06.t0 && t <= L.L06.t1) ? getMouthLevel(lipsync, 'stomach', t) : 0;
  drawCartoonFace(ctx, {
    x: sx0 + 0.655 * cW,
    y: sy0 + 0.450 * cH,
    scale: 1.08,
    eyeGap: 58,
    eyeRx: 15,
    eyeRy: 16,
    mouthY: 42,
    browY: -28,
    browW: 18,
    mouth: talkS,
    expr: 'pain',
    lookAt: [cx, cy + 40],
    ink: INK,
    inkStyle: 'hand_inked',
    eyeStyle: 'sclera',
    blush: false,
    t: tB,
    seed: 72,
  });

  // Contour-hugging tremor arcs wrapping the TRUE PIL-measured OUTER edges of the stomach!
  drawStomachTremorArcs(ctx, sx0, sy0, cW, cH, tB, ICE_DARK, env);
  drawCornerSignBadge(ctx, 108, splitY + 98, false, 1.0);
}

// =========================================================================
// Combined Split-Screen Renderer (L03 -> L08)
// =========================================================================
function renderSplitScenes(t) {
  const isRound2 = t >= L.L06.t0 && t < L.L08.t0;
  const isVerdict = t >= L.L08.t0;
  const splitY = getSplitY(t);
  const tA = 1.0 + accumActiveTime(t, A_ACTIVE_SPANS);
  const tB = 1.0 + accumActiveTime(t, B_ACTIVE_SPANS);
  const focA = isVerdict ? 1.0 : panelFocusFactor(t, A_ACTIVE_SPANS);
  const focB = isVerdict ? 1.0 : panelFocusFactor(t, B_ACTIVE_SPANS);

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, splitY);
  ctx.clip();
  if (isRound2) drawRound2PanelA(t, tA, splitY, false);
  else drawRound1PanelA(t, tA, splitY, isVerdict);
  if (focA < 0.99) {
    ctx.fillStyle = `rgba(36, 33, 30, ${0.34 * (1 - focA)})`;
    ctx.fillRect(0, 0, W, splitY);
  }
  if (focA > 0.2 && !isVerdict) {
    ctx.strokeStyle = EMERALD;
    ctx.lineWidth = 14 * focA;
    ctx.strokeRect(7, 7, W - 14, splitY - 14);
  }
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, splitY, W, H - splitY);
  ctx.clip();
  if (isRound2) drawRound2PanelB(t, tB, splitY, false);
  else drawRound1PanelB(t, tB, splitY, isVerdict);
  if (focB < 0.99) {
    ctx.fillStyle = `rgba(36, 33, 30, ${0.34 * (1 - focB)})`;
    ctx.fillRect(0, splitY, W, H - splitY);
  }
  if (focB > 0.2 && !isVerdict) {
    ctx.strokeStyle = RED_ALERT;
    ctx.lineWidth = 14 * focB;
    ctx.strokeRect(7, splitY + 7, W - 14, H - splitY - 14);
  }
  ctx.restore();

  ctx.fillStyle = INK;
  ctx.fillRect(0, splitY - 11, W, 22);
  ctx.fillStyle = GOLD;
  ctx.fillRect(0, splitY - 3, W, 6);

  drawStarburst(ctx, W * 0.5, splitY, 82, 58, 12, GOLD, INK, 6.5, 0.08);
  ctx.save();
  ctx.font = '700 48px Kanit';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = INK;
  ctx.fillText('VS', W * 0.5, splitY + 3);
  ctx.restore();

  if (isVerdict) {
    const pA = clamp((t - T_VERDICT_A) / 0.24, 0, 1);
    const pB = clamp((t - T_VERDICT_B) / 0.24, 0, 1);
    drawVerdictStampCircle(ctx, 845, 360, true, pA);
    drawVerdictStampCircle(ctx, 905, splitY + 175, false, pB);
  }
}

// =========================================================================
// Scene 5: Group B Full-Frame Cartoon Finale (L09–L11) — Real-Life Scale Mookata!
// =========================================================================
function renderScene5(t) {
  const talkD = (t >= L.L10.t0 && t <= L.L11.t1) ? getMouthLevel(lipsync, 'doctor', t) : 0;
  const talkG = (t >= L.L09.t0 && t <= L.L09.t1) ? getMouthLevel(lipsync, 'main_guy', t) : 0;

  const isCooling = t >= T_TIP_BLOW;
  const isMilk = t >= T_TIP_MILK && t < T_TIP_WATER + 0.15;
  const isWater = t >= T_TIP_WATER;

  const dh = 1140;
  const dw = dh * (imgs.doctor.naturalWidth / imgs.doctor.naturalHeight);
  const dCx = 290;
  const dCy = 1020 + Math.sin(t * 2.2) * 3;
  const dRect = { x: dCx - dw * 0.5, y: dCy - dh * 0.5, w: dw, h: dh };

  const gh = 1080;
  const gw = gh * (imgs.mainGuy.naturalWidth / imgs.mainGuy.naturalHeight);
  const gCx = 760;
  const gCy = 1030 + Math.sin(t * 2.4 + 0.8) * 3;
  const gRect = { x: gCx - gw * 0.5, y: gCy - gh * 0.5, w: gw, h: gh };

  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);
  drawBgCover(ctx, imgs.diningBg);

  const sqD = drawSpeechSquash(talkD, 0.022);
  drawSprite(ctx, imgs.doctor, dCx, dCy, dw, dh, { sx: sqD.sx, sy: sqD.sy });
  drawAnchoredFace(ctx, dRect, anchors.doctor, {
    mouth: talkD,
    expr: t >= L.L10.t0 ? 'happy' : 'neutral',
    lookAt: isMilk ? [540, 560] : isWater ? [940, 1340] : [gCx - 40, gCy - 140],
    t,
    seed: 25,
  });

  const nodLean = (t >= T_TIP_BLOW && t < T_TIP_BLOW + 1.4)
    ? Math.sin(clamp((t - T_TIP_BLOW) / 1.4, 0, 1) * Math.PI) * -0.025
    : 0;
  const sqG = drawSpeechSquash(talkG, 0.022);
  drawSprite(ctx, imgs.mainGuy, gCx, gCy, gw, gh, { sx: sqG.sx, sy: sqG.sy, flipX: true, rot: nodLean });
  drawAnchoredFace(ctx, gRect, anchors.main_guy, {
    mouth: talkG,
    expr: t >= T_TIP_WATER ? 'happy' : (t < L.L10.t0 ? 'confused' : 'happy'),
    flipX: true,
    lookAt: isMilk ? [540, 560] : (isWater ? [940, 1340] : (t >= T_TIP_BLOW && t < T_TIP_MILK ? [540, 1520] : [dCx + 40, dCy - 140])),
    t,
    seed: 15,
  });

  ctx.drawImage(tableFgCanvas, 0, 0);

  // Real-life scaled Thai Mookata grill pan centerpiece (520x520!)
  const bx = 535;
  const by = 1665;
  drawSprite(ctx, imgs.mookata, bx, by, 520, 520);

  const fiery = !isCooling ? 0.90 : lerp(0.90, 0.14, eo(clamp((t - T_TIP_BLOW) / 1.0, 0, 1)));
  drawGrillSteam(ctx, bx, by - 125, t, fiery);

  if (isMilk) {
    const mp = clamp((t - T_TIP_MILK) / 0.24, 0, 1);
    const outP = t >= T_TIP_WATER - 0.12 ? clamp((t - (T_TIP_WATER - 0.12)) / 0.24, 0, 1) : 0;
    const sc = back(mp, 2.0) * (1 - outP);
    if (sc > 0.02) {
      const mx = 535;
      const my = 470 + Math.sin(t * 3.5) * 10;
      ctx.save();
      ctx.translate(mx, my);
      ctx.scale(sc, sc);
      const hg = ctx.createRadialGradient(0, 0, 30, 0, 0, 175);
      hg.addColorStop(0, 'rgba(255, 252, 232, 0.90)');
      hg.addColorStop(1, 'rgba(255, 252, 232, 0)');
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(0, 0, 175, 0, Math.PI * 2);
      ctx.fill();
      drawSprite(ctx, imgs.milkGlass, 0, 0, 290, 290);
      drawSparkle4(ctx, -118, -82, 22, GOLD, 2.8);
      drawSparkle4(ctx, 114, -46, 18, '#FFFFFF', 2.4);
      drawSparkle4(ctx, 98, 86, 15, GOLD, 2.2);
      ctx.restore();
    }
  }

  if (isWater) {
    const wp = clamp((t - T_TIP_WATER) / 0.28, 0, 1);
    const pulse = 1 + Math.sin(t * 6.5) * 0.07;
    ctx.save();
    ctx.globalAlpha = eo(wp);
    ctx.strokeStyle = EMERALD;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.ellipse(940, 1428, 108 * pulse, 128 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();

    const ay = 1235 + Math.sin(t * 7.5) * 14;
    ctx.beginPath();
    ctx.moveTo(940, ay + 54);
    ctx.lineTo(906, ay + 12);
    ctx.lineTo(926, ay + 12);
    ctx.lineTo(926, ay - 24);
    ctx.lineTo(954, ay - 24);
    ctx.lineTo(954, ay + 12);
    ctx.lineTo(974, ay + 12);
    ctx.closePath();
    ctx.fillStyle = EMERALD;
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = INK;
    ctx.lineJoin = 'round';
    ctx.stroke();

    drawSparkle4(ctx, 855, 1345, 20, GOLD, 2.6);
    drawSparkle4(ctx, 1020, 1365, 16, '#FFFFFF', 2.4);
    ctx.restore();
  }
}

function render(tRaw) {
  const t = clamp(tRaw, 0, DUR);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);

  if (t < L.L02.t0) {
    renderScene1(t);
  } else if (t < L.L03.t0) {
    renderScene1b(t);
  } else if (t < L.L09.t0) {
    renderSplitScenes(t);
  } else {
    renderScene5(t);
  }

  drawPaperOverlay(ctx, { alpha: 0.20, seed: 42 });
  drawPopCaption(ctx, timing, t, {
    y: H * 0.748,
    x: 490,
    maxW: 740,
    size: 78,
    stroke: INK,
  });

  ctx.restore();
}

window.render = render;
window.READY = true;
render(0);
