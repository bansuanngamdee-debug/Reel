// Comic Health - Eng — EP 03: "Never Open or Chew a Capsule Before Swallowing!"
// Format C: SPLIT_TEST (Top-vs-Bottom Live Comparison + Referee Cut-In + Verdict Scoreboard + Non-Desk Finale + Loop)
import {
  W, H, clamp, lerp, seg, ss, eo, ei, eio, back, hash,
  loadFonts, loadAssets, loadJson,
  getMouthLevel,
  drawSprite, drawBgCover, withCamera, evalCameraTrack,
  drawPaperOverlay, drawAnchoredFace, drawPopCaption, drawHookBanner,
} from '/engine.js';
import {
  CHANNEL_ID, EN_PALETTE, EN_FORMATS, EN_HOOK_STYLE, drawMinimalCard, drawMinimalPill,
} from '/channel/channel.js';
import { drawCartoonFace } from '/facerig.js';
import {
  drawComicSmokeCloud, drawShockLines, drawSpeechSquash,
} from '/fx.js';

void CHANNEL_ID;
void EN_FORMATS;

const cv = document.getElementById('c');
const ctx = cv.getContext('2d');

const INK = EN_PALETTE.INK;
const PAPER = EN_PALETTE.PAPER;
const CREAM = EN_PALETTE.CREAM;
const EMERALD = EN_PALETTE.EMERALD;
const GOLD = EN_PALETTE.GOLD;
const RED_ALERT = EN_PALETTE.ALERT;

await loadFonts('/fonts/');
const timing = await loadJson('/episode/build/dialogue_timing.json');
const lipsync = await loadJson('/episode/build/lipsync.json');
const anchors = await loadJson('/channel-assets/cast/anchors.json');

const imgs = await loadAssets({
  diningBg: '/episode/assets/dining_table_bg.png',
  elderPull: '/episode/assets/elder_pull_capsule.png',
  capsule: '/episode/assets/capsule.png',
  powderB: '/episode/assets/capsule_cracked_powder.png',
  acidGoblin: '/episode/assets/acid_goblin.png',
  esophBg: '/style-assets/organs/esophagus_valve_cutaway.png',
  stomachBg: '/style-assets/organs/stomach_cutaway.png',
  stomachMask: '/episode/assets/stomach_cavity_mask.png',
  intestineBg: '/style-assets/organs/intestine_cutaway.png',
  vesselBg: '/style-assets/organs/blood_vessel_cutaway.png',
  doctor: '/channel-assets/cast/doctor.png',
});

// PIL-calibrated anchor for Western Arthur elder_pull_capsule.png (864x1152)
const ELDER_PULL_ANCHOR = {
  mode: 'human',
  ink: INK,
  inkStyle: 'hand_inked',
  eyeStyle: 'sclera',
  blush: false,
  hasGlasses: true,
  eyeMidU: 0.5714,
  eyeMidV: 0.3686,
  eyeGapU: 0.1622,
  eyeRxU: 0.0290,
  eyeRyU: 0.0275,
  browYU: -0.0720,
  browWU: 0.0310,
  browThick: 1.48,
  mouthXU: -0.0060,
  mouthYU: 0.1290,
  mouthScale: 0.88,
  lwU: 0.0046,
};

// Offscreen masked acid canvas (reused for Round 2 stomach panels)
const acidLayer = document.createElement('canvas');
acidLayer.width = W;
acidLayer.height = H;
const acidCtx = acidLayer.getContext('2d');

// Reusable offscreen buffer for soft bottom-faded half-body Dr. Sam bust in Scene 5 Finale
const docBustCanvas = document.createElement('canvas');
docBustCanvas.width = W;
docBustCanvas.height = H;
const docBustCtx = docBustCanvas.getContext('2d');

// Pre-slice foreground light-oak table strip + right water glass silhouette from dining_table_bg.png
// Uses a single offscreen maskCanvas (source-over union) so destination-in runs ONCE cleanly!
const tableFgCanvas = (() => {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  drawBgCover(g, imgs.diningBg, { scale: 1.0 });
  const cutY = 1336; // PIL-measured exact light-oak table back edge (v=0.6958)

  const mask = document.createElement('canvas');
  mask.width = W;
  mask.height = H;
  const m = mask.getContext('2d');
  m.fillStyle = '#000000';
  // 1. Full oak dining table below cutY (includes spoon + bottom of water glass)
  m.fillRect(0, cutY, W, H - cutY);
  // 2. Clear water glass rising above table back edge (PIL-measured contour in 1080x1920)
  m.beginPath();
  m.moveTo(849, 1228);
  m.lineTo(1011, 1228);
  m.lineTo(999, 1344);
  m.lineTo(860, 1344);
  m.closePath();
  m.fill();
  m.beginPath();
  m.ellipse(930, 1228, 81, 19, 0, 0, Math.PI * 2);
  m.fill();

  g.globalCompositeOperation = 'destination-in';
  g.drawImage(mask, 0, 0);
  g.globalCompositeOperation = 'source-over';
  return c;
})();

const L = {};
for (const ln of timing.lines) L[ln.id] = ln;
const DUR = Number(timing.dur || 57.5);
window.DUR = DUR;

// Exact faster-whisper word offsets calibrated directly on stitched vo.wav (L10 & L11)
const T_STAMP_WIN = L.L10.t0 + 0.84;
const T_STAMP_LOSE = L.L10.t0 + 1.48;
const T_TIP_LIQUID = L.L11.t0 + 2.36;
const T_TIP_CHEW = L.L11.t0 + 2.86;
const T_TIP_NO_OPEN = L.L11.t0 + 3.90;

// Rich comic SFX timeline (using `type` field matching audio.py!)
window.EV = [
  { t: 0.02, type: 'whoosh', gain: 0.42 },
  { t: L.L01.t0 + 0.14, type: 'page_pop', gain: 0.30 },
  { t: L.L01.t0 + 1.25, type: 'boing', gain: 0.32 },
  { t: L.L02.t0 - 0.04, type: 'record_scratch', gain: 0.56 },
  { t: L.L02.t0 + 0.08, type: 'alarm_pulse', d: 0.9, gain: 0.28 },
  { t: L.L02.t0 + 0.45, type: 'thud', gain: 0.44 },
  { t: L.L02.t1 - 0.16, type: 'slice', d: 0.32, gain: 0.52 },
  { t: L.L03.t0, type: 'whoosh', gain: 0.44 },
  { t: L.L03.t0 + 0.52, type: 'sparkle', gain: 0.44 },
  { t: L.L03.t0 + 1.85, type: 'ding', gain: 0.36 },
  { t: L.L04.t0 + 0.04, type: 'record_scratch', gain: 0.32 },
  { t: L.L04.t0 + 0.95, type: 'splash', gain: 0.45 },
  { t: L.L04.t0 + 2.10, type: 'alarm_pulse', d: 1.4, gain: 0.28 },
  { t: L.L05.t0 - 0.05, type: 'whoosh', gain: 0.46 },
  { t: L.L05.t0 + 0.30, type: 'bubbles', d: 2.0, gain: 0.44 },
  { t: L.L05.t0 + 1.75, type: 'jab', gain: 0.40 },
  { t: L.L06.t0 + 0.08, type: 'smoke_fight', d: 1.25, gain: 0.52 },
  { t: L.L06.t0 + 1.20, type: 'alarm_pulse', d: 1.6, gain: 0.32 },
  { t: L.L06.t0 + 2.10, type: 'bubbles', d: 1.4, gain: 0.34 },
  { t: L.L07.t0 + 0.08, type: 'sparkle', gain: 0.42 },
  { t: L.L07.t0 + 0.85, type: 'boing', gain: 0.56 },
  { t: L.L07.t0 + 1.35, type: 'ding', gain: 0.48 },
  { t: L.L08.t0 - 0.05, type: 'whoosh', gain: 0.46 },
  { t: L.L08.t0 + 0.35, type: 'sparkle', gain: 0.46 },
  { t: L.L08.t0 + 1.65, type: 'ding', gain: 0.40 },
  { t: L.L09.t0 + 0.14, type: 'blood_rush', d: 3.4, gain: 0.42 },
  { t: L.L09.t0 + 1.15, type: 'alarm_pulse', d: 1.8, gain: 0.38 },
  { t: L.L09.t0 + 2.25, type: 'slide_whistle_down', gain: 0.44 },
  { t: L.L10.t0 - 0.05, type: 'whoosh', gain: 0.48 },
  { t: T_STAMP_WIN, type: 'thud', gain: 0.52 },
  { t: T_STAMP_WIN + 0.04, type: 'ding', gain: 0.44 },
  { t: T_STAMP_LOSE, type: 'thud', gain: 0.54 },
  { t: T_TIP_LIQUID, type: 'page_pop', gain: 0.48 },
  { t: T_TIP_CHEW, type: 'page_pop', gain: 0.48 },
  { t: T_TIP_NO_OPEN, type: 'pop', gain: 0.52 },
];

// =========================================================================
// Helper Draw Primitives (Pure Canvas 2D — Minimalist Western Editorial!)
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

function drawVectorCheck(cx, cy, r, color = CREAM, lw = 6) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.55, cy + r * 0.05);
  ctx.lineTo(cx - r * 0.12, cy + r * 0.48);
  ctx.lineTo(cx + r * 0.62, cy - r * 0.42);
  ctx.stroke();
  ctx.restore();
}

function drawVectorCross(cx, cy, r, color = CREAM, lw = 6) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.45, cy - r * 0.45);
  ctx.lineTo(cx + r * 0.45, cy + r * 0.45);
  ctx.moveTo(cx + r * 0.45, cy - r * 0.45);
  ctx.lineTo(cx - r * 0.45, cy + r * 0.45);
  ctx.stroke();
  ctx.restore();
}

function drawShieldHalo(cx, cy, rx, ry, t, alpha = 1) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  const pulse = 1 + Math.sin(t * 6.5) * 0.035;
  ctx.translate(cx, cy);
  ctx.scale(pulse, pulse);

  const grd = ctx.createRadialGradient(0, 0, Math.min(rx, ry) * 0.55, 0, 0, Math.max(rx, ry) * 1.15);
  grd.addColorStop(0.0, 'rgba(47, 143, 107, 0.04)');
  grd.addColorStop(0.76, 'rgba(47, 143, 107, 0.22)');
  grd.addColorStop(1.0, 'rgba(255, 216, 77, 0.48)');
  ctx.fillStyle = grd;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = EMERALD;
  ctx.lineWidth = 5.5;
  ctx.setLineDash([18, 10]);
  ctx.lineDashOffset = -t * 36;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = 'rgba(255,253,248,0.85)';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(0, 0, Math.min(rx, ry) * 0.92, -Math.PI * 0.85, -Math.PI * 0.35);
  ctx.stroke();
  ctx.restore();
}

function drawWaterDrops(cx, cy, count, t, spreadX = 110, spreadY = 120) {
  ctx.save();
  for (let i = 0; i < count; i++) {
    const seed = i * 1.9 + 0.7;
    const dx = Math.sin(seed * 3.1 + t * 2.2) * spreadX * (0.45 + hash(seed) * 0.55);
    const dy = ((t * 145 + i * 73) % (spreadY * 2)) - spreadY;
    const r = 9 + hash(seed + 4) * 9;
    ctx.globalAlpha = 0.58 + 0.3 * Math.sin(t * 5 + i);
    ctx.fillStyle = '#9ED8F0';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(cx + dx, cy + dy - r * 1.35);
    ctx.quadraticCurveTo(cx + dx + r * 1.05, cy + dy + r * 0.25, cx + dx, cy + dy + r);
    ctx.quadraticCurveTo(cx + dx - r * 1.05, cy + dy + r * 0.25, cx + dx, cy + dy - r * 1.35);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(cx + dx - r * 0.25, cy + dy + r * 0.1, r * 0.26, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPowderPuffs(cx, cy, t, spread = 130) {
  ctx.save();
  for (let i = 0; i < 8; i++) {
    const ang = i * 0.8 + t * 1.1;
    const dist = 35 + ((t * 60 + i * 31) % spread);
    const px = cx + Math.cos(ang) * dist;
    const py = cy + Math.sin(ang * 1.2) * dist * 0.65 - 12;
    const pr = 11 + (i % 3) * 6;
    ctx.globalAlpha = clamp(1 - dist / (spread + 40), 0.18, 0.78);
    ctx.fillStyle = '#F7F1E2';
    ctx.strokeStyle = '#9C8D73';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawStarburst(cx, cy, rOuter, rInner, spikes, fill, stroke = INK, lw = 5) {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? rOuter : rInner;
    const a = (i * Math.PI) / spikes - Math.PI / 2;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = lw;
  ctx.strokeStyle = stroke;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

function drawStrainArcs(cx, cy, r, t, color = RED_ALERT) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  const vib = Math.sin(t * 28) * 5;
  for (let s = -1; s <= 1; s += 2) {
    for (let k = 0; k < 2; k++) {
      const rr = r + k * 20 + vib * 0.5;
      const a0 = s < 0 ? Math.PI * 0.72 : -Math.PI * 0.28;
      const a1 = s < 0 ? Math.PI * 1.28 : Math.PI * 0.28;
      ctx.beginPath();
      ctx.arc(cx + s * 4, cy, rr, a0, a1);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawSafetyMeter(x, y, w, pct, isGood) {
  const h = 58;
  ctx.save();
  ctx.save();
  ctx.translate(4, 5);
  ctx.globalAlpha *= 0.20;
  rrect(ctx, x, y, w, h, 29);
  ctx.fillStyle = INK;
  ctx.fill();
  ctx.restore();

  rrect(ctx, x, y, w, h, 29);
  ctx.fillStyle = CREAM;
  ctx.fill();
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = INK;
  ctx.stroke();

  const pad = 7;
  const fw = Math.max(0, (w - pad * 2) * clamp(pct / 100, 0, 1));
  const barColor = isGood ? EMERALD : (pct > 55 ? '#E69F3D' : RED_ALERT);
  if (fw > 6) {
    ctx.save();
    rrect(ctx, x + pad, y + pad, fw, h - pad * 2, 22);
    ctx.fillStyle = barColor;
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    rrect(ctx, x + pad + 6, y + pad + 4, Math.max(0, fw - 12), 11, 5);
    ctx.fill();
    ctx.restore();
  }

  ctx.strokeStyle = 'rgba(31,28,26,0.18)';
  ctx.lineWidth = 3;
  for (let i = 1; i <= 3; i++) {
    const tx = x + pad + ((w - pad * 2) * i) / 4;
    ctx.beginPath();
    ctx.moveTo(tx, y + pad + 4);
    ctx.lineTo(tx, y + h - pad - 4);
    ctx.stroke();
  }

  ctx.font = '700 38px Kanit';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  const label = `${Math.round(pct)}%`;
  ctx.lineWidth = 7;
  ctx.strokeStyle = INK;
  ctx.lineJoin = 'round';
  ctx.strokeText(label, x + w * 0.5, y + h * 0.5 + 1.5);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(label, x + w * 0.5, y + h * 0.5 + 1.5);
  ctx.restore();
}

function drawCapsuleActor(cx, cy, h, t, opts = {}) {
  const {
    talk = 0, expr = 'happy', lookAt = null, rot = 0,
    shield = false, seed = 11, squashAmt = 0.05, flipX = false,
  } = opts;
  const aspect = imgs.capsule.naturalWidth / imgs.capsule.naturalHeight;
  const w = h * aspect;
  const sq = drawSpeechSquash ? drawSpeechSquash(talk, squashAmt) : { sx: 1, sy: 1 };

  ctx.save();
  ctx.translate(cx, cy);
  if (rot) ctx.rotate(rot);
  if (shield) {
    drawShieldHalo(0, 0, w * 0.25 + 48, h * 0.38 + 26, t, 0.95);
  }
  drawSprite(ctx, imgs.capsule, 0, 0, w, h, { sx: sq.sx, sy: sq.sy, flipX });
  const fx = 0;
  const fy = h * 0.135;
  drawCartoonFace(ctx, {
    x: fx, y: fy,
    eyeGap: h * 0.118,
    eyeRx: h * 0.031,
    eyeRy: h * 0.033,
    browY: -h * 0.044,
    browW: h * 0.034,
    mouthY: h * 0.068,
    mouthScale: (h / 340) * 0.90,
    mouth: talk,
    expr,
    lookAt: lookAt ? [lookAt[0] - cx, lookAt[1] - (cy + fy)] : null,
    t, seed,
    ink: INK,
    lw: Math.max(3.5, h * 0.013),
    inkStyle: 'hand_inked',
    eyeStyle: 'sclera',
    blush: false,
    mode: 'organ',
  });
  ctx.restore();
}

function drawPowderActor(cx, cy, h, t, opts = {}) {
  const {
    talk = 0, expr = 'shock', lookAt = null, rot = 0,
    seed = 23, shake = 0, flipX = false, alpha = 1,
  } = opts;
  const w = h;
  const ox = shake ? Math.sin(t * 58) * shake : 0;
  const oy = shake ? Math.cos(t * 49) * shake * 0.7 : 0;
  const sq = drawSpeechSquash ? drawSpeechSquash(talk, 0.07) : { sx: 1, sy: 1 };

  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(cx + ox, cy + oy);
  if (rot) ctx.rotate(rot);
  drawSprite(ctx, imgs.powderB, 0, 0, w, h, { sx: sq.sx, sy: sq.sy, flipX });
  const fx = -w * 0.004;
  const fy = -h * 0.018;
  drawCartoonFace(ctx, {
    x: fx, y: fy,
    eyeGap: w * 0.160,
    eyeRx: w * 0.042,
    eyeRy: w * 0.044,
    browY: -h * 0.066,
    browW: w * 0.046,
    mouthY: h * 0.095,
    mouthScale: (h / 320) * 0.96,
    mouth: talk,
    expr,
    lookAt: lookAt ? [lookAt[0] - (cx + ox), lookAt[1] - (cy + oy + fy)] : null,
    t, seed,
    ink: INK,
    lw: Math.max(3.5, h * 0.014),
    inkStyle: 'hand_inked',
    eyeStyle: 'sclera',
    blush: false,
    mode: 'organ',
  });
  ctx.restore();
}

function drawAcidGoblinActor(cx, cy, h, t, opts = {}) {
  const { talk = 0, expr = 'smirk', rot = 0, flipX = false, seed = 31 } = opts;
  const w = h;
  const sq = drawSpeechSquash ? drawSpeechSquash(talk, 0.08) : { sx: 1, sy: 1 };
  ctx.save();
  ctx.translate(cx, cy);
  if (rot) ctx.rotate(rot);
  drawSprite(ctx, imgs.acidGoblin, 0, 0, w, h, { sx: sq.sx, sy: sq.sy, flipX });
  drawCartoonFace(ctx, {
    x: -w * 0.010,
    y: h * 0.032,
    eyeGap: w * 0.168,
    eyeRx: w * 0.044,
    eyeRy: w * 0.046,
    browY: -h * 0.064,
    browW: w * 0.050,
    mouthY: h * 0.102,
    mouthScale: (h / 280) * 0.95,
    mouth: talk,
    expr,
    t, seed,
    ink: INK,
    lw: Math.max(3.2, h * 0.015),
    inkStyle: 'hand_inked',
    eyeStyle: 'sclera',
    blush: false,
    mode: 'organ',
  });
  ctx.restore();
}

function drawMaskedAcidInPanel(targetCtx, bx, by, bw, bh, waveTopY, t, amp = 10, speed = 6.2) {
  acidCtx.save();
  acidCtx.globalCompositeOperation = 'source-over';
  acidCtx.clearRect(0, 0, W, H);
  const grd = acidCtx.createLinearGradient(0, waveTopY - 15, 0, waveTopY + 340);
  grd.addColorStop(0.0, '#CBD95B');
  grd.addColorStop(0.4, '#BFCF48');
  grd.addColorStop(1.0, '#9FB237');
  acidCtx.fillStyle = grd;
  acidCtx.beginPath();
  acidCtx.moveTo(-40, H + 40);
  for (let x = -40; x <= W + 40; x += 20) {
    acidCtx.lineTo(x, waveTopY + Math.sin(x * 0.03 - t * speed) * amp);
  }
  acidCtx.lineTo(W + 40, H + 40);
  acidCtx.closePath();
  acidCtx.fill();

  acidCtx.strokeStyle = 'rgba(244,250,188,0.9)';
  acidCtx.lineWidth = 6;
  acidCtx.beginPath();
  for (let x = -40; x <= W + 40; x += 20) {
    const wy = waveTopY + Math.sin(x * 0.03 - t * speed) * amp + 3;
    if (x === -40) acidCtx.moveTo(x, wy);
    else acidCtx.lineTo(x, wy);
  }
  acidCtx.stroke();

  acidCtx.strokeStyle = INK;
  acidCtx.lineWidth = 3.5;
  acidCtx.beginPath();
  for (let x = -40; x <= W + 40; x += 20) {
    const wy = waveTopY + Math.sin(x * 0.03 - t * speed) * amp;
    if (x === -40) acidCtx.moveTo(x, wy);
    else acidCtx.lineTo(x, wy);
  }
  acidCtx.stroke();

  acidCtx.globalCompositeOperation = 'destination-in';
  acidCtx.drawImage(imgs.stomachMask, bx, by, bw, bh);
  acidCtx.restore();

  targetCtx.save();
  targetCtx.globalAlpha *= 0.85;
  targetCtx.drawImage(acidLayer, 0, 0);
  targetCtx.restore();
}

function drawMiniGraph(x, y, w, h, isGood, t) {
  ctx.save();
  ctx.translate(x, y);
  drawMinimalCard(ctx, 0, 0, w, h, 24, {
    fill: CREAM,
    stroke: isGood ? EMERALD : RED_ALERT,
    lw: 5,
    shadowOffset: 6,
  });

  if (isGood) {
    ctx.fillStyle = 'rgba(47, 143, 107, 0.16)';
    ctx.fillRect(10, h * 0.34, w - 20, h * 0.34);
    ctx.strokeStyle = 'rgba(47, 143, 107, 0.45)';
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(18, h * 0.34); ctx.lineTo(w - 18, h * 0.34);
    ctx.moveTo(18, h * 0.68); ctx.lineTo(w - 18, h * 0.68);
    ctx.stroke();
    ctx.setLineDash([]);
  } else {
    ctx.fillStyle = 'rgba(230, 72, 51, 0.14)';
    rrect(ctx, 6, 6, w - 12, h * 0.38 - 6, 18);
    ctx.fill();
    ctx.strokeStyle = RED_ALERT;
    ctx.lineWidth = 3.5;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.moveTo(18, h * 0.38); ctx.lineTo(w - 18, h * 0.38);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.beginPath();
  const pts = 32;
  for (let i = 0; i <= pts; i++) {
    const u = i / pts;
    const px = 22 + u * (w - 44);
    let py;
    if (isGood) {
      py = h * 0.56 - Math.sin(u * Math.PI) * h * 0.12 + Math.sin(u * 10 - t * 4) * 3;
    } else {
      const spike = Math.exp(-Math.pow((u - 0.34) / 0.12, 2)) * h * 0.68;
      const tail = u > 0.34 ? h * 0.14 * Math.exp(-(u - 0.34) * 3.2) : 0;
      py = h * 0.80 - spike - tail + (u > 0.2 && u < 0.5 ? Math.sin(t * 36 + i) * 3 : 0);
    }
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.strokeStyle = isGood ? EMERALD : RED_ALERT;
  ctx.lineWidth = 8.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();

  if (isGood) {
    const cx = w - 48;
    const cy = 46;
    ctx.fillStyle = EMERALD;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawVectorCheck(cx, cy, 20, CREAM, 7);
  } else {
    const pulse = 1 + Math.sin(t * 10) * 0.08;
    ctx.save();
    ctx.translate(w - 50, 48);
    ctx.scale(pulse, pulse);
    ctx.beginPath();
    ctx.moveTo(0, -32);
    ctx.lineTo(35, 28);
    ctx.lineTo(-35, 28);
    ctx.closePath();
    ctx.fillStyle = RED_ALERT;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.5;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.fillStyle = CREAM;
    rrect(ctx, -4.5, -14, 9, 22, 4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 16, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

// Tip Vector Icons (Scene 5 — scaled proportionally inside ctx.scale, labels drawn OUTSIDE!)
function drawTipSyrupIcon(cx, cy, r) {
  ctx.save();
  ctx.translate(cx, cy);
  const s = r / 76;
  ctx.fillStyle = '#E6F3EE';
  ctx.strokeStyle = EMERALD;
  ctx.lineWidth = 7 * s;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.scale(s, s);
  rrect(ctx, -26, -24, 52, 66, 12);
  ctx.fillStyle = '#D98A46';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.fillStyle = CREAM;
  ctx.fillRect(-19, -4, 38, 28);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(-19, -4, 38, 28);
  ctx.fillStyle = EMERALD;
  ctx.fillRect(-3.5, 2, 7, 16);
  ctx.fillRect(-8, 6.5, 16, 7);
  ctx.fillStyle = '#C97B37';
  ctx.fillRect(-14, -36, 28, 14);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  ctx.strokeRect(-14, -36, 28, 14);
  rrect(ctx, -18, -48, 36, 14, 5);
  ctx.fillStyle = CREAM;
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawTipChewIcon(cx, cy, r) {
  ctx.save();
  ctx.translate(cx, cy);
  const s = r / 76;
  ctx.fillStyle = '#FFF7DE';
  ctx.strokeStyle = '#C78A28';
  ctx.lineWidth = 7 * s;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.scale(s, s);
  ctx.fillStyle = '#F7C957';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.arc(-4, 4, 36, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-26, -12);
  ctx.lineTo(18, 20);
  ctx.stroke();
  drawStarburst(30, -28, 13, 5, 4, GOLD, INK, 2.5);
  drawStarburst(-30, -24, 9, 3.5, 4, '#FFFFFF', INK, 2.2);
  ctx.restore();
}

function drawTipNoOpenIcon(cx, cy, r) {
  ctx.save();
  ctx.translate(cx, cy);
  const s = r / 76;
  ctx.fillStyle = '#FCEAE7';
  ctx.strokeStyle = 'rgba(230, 72, 51, 0.32)';
  ctx.lineWidth = 4 * s;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.scale(s, s);
  ctx.save();
  ctx.rotate(-0.6);
  rrect(ctx, -34, -15, 34, 30, 14);
  ctx.fillStyle = '#E87362';
  ctx.fill();
  rrect(ctx, 0, -15, 34, 30, 14);
  ctx.fillStyle = CREAM;
  ctx.fill();
  rrect(ctx, -34, -15, 68, 30, 15);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -15);
  ctx.lineTo(0, 15);
  ctx.stroke();
  ctx.restore();

  ctx.strokeStyle = RED_ALERT;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(0, 0, 55, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-38, -38);
  ctx.lineTo(38, 38);
  ctx.stroke();
  ctx.restore();
}

function drawTrafficStopSign(cx, cy, r, scale = 1) {
  const octPath = (rad) => {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + Math.PI / 8;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  };
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  ctx.save();
  ctx.translate(7, 10);
  ctx.globalAlpha *= 0.24;
  octPath(r);
  ctx.fillStyle = INK;
  ctx.fill();
  ctx.restore();

  octPath(r);
  ctx.fillStyle = '#D93829';
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.strokeStyle = INK;
  ctx.lineJoin = 'round';
  ctx.stroke();

  octPath(r * 0.87);
  ctx.lineWidth = 10;
  ctx.strokeStyle = CREAM;
  ctx.lineJoin = 'round';
  ctx.stroke();

  ctx.font = '700 76px Kanit';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = CREAM;
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(31,28,26,0.22)';
  ctx.strokeText('STOP', 0, 4);
  ctx.fillText('STOP', 0, 4);
  ctx.restore();
}

function drawHudBadge(x, y, w, h, bg, text, isGood, fontSize = 36) {
  ctx.save();
  ctx.save();
  ctx.translate(4, 6);
  ctx.globalAlpha *= 0.22;
  rrect(ctx, x, y, w, h, h * 0.5);
  ctx.fillStyle = INK;
  ctx.fill();
  ctx.restore();

  rrect(ctx, x, y, w, h, h * 0.5);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = INK;
  ctx.stroke();

  const icx = x + 36;
  const icy = y + h * 0.5;
  ctx.fillStyle = CREAM;
  ctx.beginPath();
  ctx.arc(icx, icy, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = INK;
  ctx.stroke();
  if (isGood) drawVectorCheck(icx, icy, 14, EMERALD, 6);
  else drawVectorCross(icx, icy, 12, RED_ALERT, 6);

  ctx.font = `700 ${fontSize}px Kanit`;
  ctx.fillStyle = CREAM;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(31,28,26,0.20)';
  ctx.strokeText(text, x + 70, y + h * 0.5 + 2);
  ctx.fillText(text, x + 70, y + h * 0.5 + 2);
  ctx.restore();
}

// =========================================================================
// Scene 1: Minimalist Western Dining Table Cold Open + Dr. Sam STOP! (0 -> L03.t0)
// =========================================================================
const camScene1 = [
  { t: 0.0, zoom: 1.00, x: W * 0.5, y: H * 0.5, ease: 'linear' },
  { t: 0.35, zoom: 1.06, x: W * 0.5, y: H * 0.5, ease: 'eo' },
  { t: L.L01.t1 - 0.1, zoom: 1.12, x: W * 0.5, y: H * 0.5, ease: 'eio' },
  { t: L.L02.t0 - 0.02, zoom: 1.00, x: W * 0.5, y: H * 0.5, ease: 'eo' },
  { t: L.L02.t1, zoom: 1.00, x: W * 0.5, y: H * 0.5, ease: 'linear' },
];

function renderScene1(t) {
  const cam = evalCameraTrack(camScene1, t);
  const inStop = t >= L.L02.t0 - 0.04;
  const stopP = inStop ? eo(clamp((t - L.L02.t0 + 0.04) / 0.24, 0, 1)) : 0;

  withCamera(ctx, cam, () => {
    ctx.fillStyle = PAPER;
    ctx.fillRect(-160, -160, W + 320, H + 320);
    drawBgCover(ctx, imgs.diningBg, { scale: 1.0 });

    if (inStop) {
      ctx.save();
      ctx.fillStyle = `rgba(31, 28, 26, ${0.12 * stopP})`;
      ctx.fillRect(-160, -160, W + 320, H + 320);
      ctx.restore();
    }

    // Arthur slides left smoothly when Dr. Sam enters from the RIGHT (face-to-face!)
    const elderH = 1140;
    const elderW = elderH * (imgs.elderPull.naturalWidth / imgs.elderPull.naturalHeight);
    const ex = inStop ? lerp(108, -110, stopP) : 108;
    const ey = 300; // bottom = 1440 > 1336 table back edge; capsule = 1002 (clear above captions!)
    const talkE = getMouthLevel(lipsync, 'elder', t);
    const strainVib = (!inStop && t >= L.L01.t0) ? Math.sin(t * 28) * 3.2 : 0;

    drawSprite(ctx, imgs.elderPull, ex + elderW * 0.5 + strainVib, ey + elderH * 0.5, elderW, elderH, {
      sx: 1 + talkE * 0.015,
      sy: 1 - talkE * 0.012,
    });
    drawAnchoredFace(ctx, { x: ex + strainVib, y: ey, w: elderW, h: elderH }, ELDER_PULL_ANCHOR, {
      mouth: inStop ? 0 : talkE,
      expr: inStop ? 'shock' : 'angry',
      lookAt: inStop ? [760, 740] : [ex + 0.584 * elderW, ey + 0.616 * elderH],
      t, seed: 5,
    });

    if (!inStop) {
      const capX = ex + 0.584 * elderW + strainVib;
      const capY = ey + 0.616 * elderH;
      drawStrainArcs(capX, capY, 64, t, RED_ALERT);
    }

    // Dr. Sam enters from RIGHT flipped LEFT, matching Arthur's scale face-to-face!
    if (inStop) {
      const docSlide = lerp(W + 120, 395, back(stopP, 1.3));
      const docH = 1140;
      const docW = docH * (imgs.doctor.naturalWidth / imgs.doctor.naturalHeight);
      const docY = 290; // bottom = 1430 > 1336 table back edge!
      const talkD = getMouthLevel(lipsync, 'doctor', t);
      drawSprite(ctx, imgs.doctor, docSlide + docW * 0.5, docY + docH * 0.5, docW, docH, {
        flipX: true,
      });
      drawAnchoredFace(ctx, { x: docSlide, y: docY, w: docW, h: docH }, anchors.doctor, {
        flipX: true,
        mouth: talkD,
        expr: 'angry',
        lookAt: [330, 720],
        t, seed: 1,
      });
    }

    // Light-oak dining table foreground strip + right water glass (union mask!)
    ctx.drawImage(tableFgCanvas, 0, 0);
  });

  // Giant Red Octagonal Traffic STOP Sign centered in open cream upper wall
  if (inStop) {
    const signPop = back(clamp((t - L.L02.t0 - 0.10) / 0.24, 0, 1), 1.9);
    drawTrafficStopSign(W * 0.5, 295, 130, signPop);

    if (t >= L.L02.t1 - 0.22) {
      const wp = eo(clamp((t - (L.L02.t1 - 0.22)) / 0.22, 0, 1));
      ctx.save();
      ctx.fillStyle = INK;
      ctx.fillRect(0, 845 - 12 * wp, W * wp, 24 * wp);
      ctx.fillStyle = GOLD;
      ctx.fillRect(0, 845 - 4 * wp, W * wp, 8 * wp);
      ctx.restore();
    }
  }

  // Screen-space Top Curiosity Hook Banner (minimalist EN_HOOK_STYLE, clear above hair y=470)
  drawHookBanner(ctx, 'WHOLE PILL VS\nOPEN POWDER!', t, {
    ...EN_HOOK_STYLE,
    tStart: 0,
    tEnd: Math.min(2.85, L.L02.t0 - 0.06),
    tag: 'SPLIT TEST!',
    tagSize: 44,
    size: 52,
    y: 252,
  });
}

// =========================================================================
// Scenes 2–4: LIVE TOP-VS-BOTTOM SPLIT SCREEN (L03.t0 -> L10.t0)
// =========================================================================
function getSplitState(t) {
  let splitY = 840;
  if (t < L.L04.t0) splitY = lerp(840, 920, eio(clamp((t - L.L03.t0) / 0.3, 0, 1)));
  else if (t < L.L05.t0) splitY = lerp(920, 725, eio(clamp((t - L.L04.t0) / 0.3, 0, 1)));
  else if (t < L.L07.t0) splitY = 725;
  else if (t < L.L08.t0) splitY = lerp(725, 920, eio(clamp((t - L.L07.t0) / 0.3, 0, 1)));
  else if (t < L.L09.t0) splitY = lerp(920, 910, eio(clamp((t - L.L08.t0) / 0.3, 0, 1)));
  else splitY = lerp(910, 720, eio(clamp((t - L.L09.t0) / 0.3, 0, 1)));

  let meterB = 100;
  if (t >= L.L04.t0 && t < L.L05.t0) meterB = lerp(100, 62, eio(clamp((t - L.L04.t0) / 1.4, 0, 1)));
  else if (t >= L.L05.t0 && t < L.L08.t0) meterB = lerp(62, 26, eio(clamp((t - L.L05.t0) / 2.6, 0, 1)));
  else if (t >= L.L08.t0 && t < L.L09.t0) meterB = 26;
  else if (t >= L.L09.t0) meterB = lerp(26, 0, eio(clamp((t - L.L09.t0) / 1.6, 0, 1)));

  return { splitY, meterB };
}

const A_ACTIVE_SPANS = [
  [L.L03.t0, L.L04.t0],
  [L.L07.t0, L.L09.t0],
];
const B_ACTIVE_SPANS = [
  [L.L04.t0, L.L07.t0],
  [L.L09.t0, L.L10.t0],
];

function accumActiveTime(t, spans) {
  let acc = 0;
  for (const [s0, s1] of spans) {
    if (t <= s0) break;
    acc += Math.min(t, s1) - s0;
  }
  return acc;
}

function isSpanActive(t, spans) {
  for (const [s0, s1] of spans) {
    if (t >= s0 && t < s1) return true;
  }
  return false;
}

function smoothDim(t, spans, maxDim = 0.34, fade = 0.18) {
  let activeAmt = 0;
  for (const [s0, s1] of spans) {
    if (t >= s0 - fade && t <= s1 + fade) {
      const enter = clamp((t - (s0 - fade)) / fade, 0, 1);
      const exit = clamp(((s1 + fade) - t) / fade, 0, 1);
      activeAmt = Math.max(activeAmt, Math.min(enter, exit));
    }
  }
  return (1 - eio(activeAmt)) * maxDim;
}

function renderSplitRound(t) {
  const { splitY, meterB } = getSplitState(t);
  const topFocusY = Math.max(415, splitY * 0.56);
  const botFocusY = splitY + clamp((1340 - splitY) * 0.54, 240, 325);

  const actA = isSpanActive(t, A_ACTIVE_SPANS);
  const actB = isSpanActive(t, B_ACTIVE_SPANS);
  const dimA = smoothDim(t, A_ACTIVE_SPANS, 0.34, 0.18);
  const dimB = smoothDim(t, B_ACTIVE_SPANS, 0.34, 0.18);
  const tA = 0.45 + accumActiveTime(t, A_ACTIVE_SPANS);
  const tB = 0.30 + accumActiveTime(t, B_ACTIVE_SPANS);

  const talkA = actA ? getMouthLevel(lipsync, 'cap_a', t) : 0;
  const talkB = actB ? getMouthLevel(lipsync, 'powder_b', t) : 0;
  const talkAcid = actB ? getMouthLevel(lipsync, 'acid', t) : 0;

  const isR1 = t < L.L05.t0;
  const isR2 = t >= L.L05.t0 && t < L.L08.t0;

  // -------------------- PANEL A (TOP — WHOLE PILL ✓) --------------------
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, splitY);
  ctx.clip();
  // Slightly varied mint-sea wash hue vs Thai EP 3
  ctx.fillStyle = '#E0F1EB';
  ctx.fillRect(0, 0, W, splitY);

  if (isR1) {
    const bgH = 1920 * 0.96;
    const bgW = bgH * (imgs.esophBg.naturalWidth / imgs.esophBg.naturalHeight);
    const by = topFocusY - bgH * 0.28;
    ctx.drawImage(imgs.esophBg, (W - bgW) * 0.5, by, bgW, bgH);
    ctx.fillStyle = 'rgba(47,143,107,0.13)';
    ctx.fillRect(0, 0, W, splitY);
    drawWaterDrops(W * 0.5, topFocusY, 10, tA, 95, 220);

    const p = clamp((t - L.L03.t0) / Math.max(1, L.L03.t1 - L.L03.t0), 0, 1);
    const cy = lerp(topFocusY - 120, topFocusY + 75, eio(p)) + Math.sin(tA * 5) * 10;
    drawCapsuleActor(W * 0.5, cy, 380, tA, {
      talk: talkA, expr: 'happy', shield: true, rot: Math.sin(tA * 3) * 0.06,
    });
  } else if (isR2) {
    const bgW = 1080 * 0.98;
    const bgH = bgW * (imgs.stomachBg.naturalHeight / imgs.stomachBg.naturalWidth);
    const bx = (W - bgW) * 0.5;
    const by = topFocusY - bgH * 0.56;
    ctx.drawImage(imgs.stomachBg, bx, by, bgW, bgH);
    drawMaskedAcidInPanel(ctx, bx, by, bgW, bgH, topFocusY + 120, tA, 9, 4.8);

    const capX = W * 0.65;
    const capY = topFocusY + 25 + Math.sin(tA * 4.5) * 12;
    const cycle = (tA % 1.45) / 1.45;
    const bounceX = cycle < 0.45
      ? lerp(W * 0.40, W * 0.50, ei(cycle / 0.45))
      : lerp(W * 0.50, W * 0.39, eo((cycle - 0.45) / 0.55));
    const gobRot = cycle < 0.45 ? 0.14 : -0.32 * (1 - cycle);

    drawAcidGoblinActor(bounceX, topFocusY + 75, 210, tA, {
      talk: 0,
      expr: cycle > 0.44 && cycle < 0.68 ? 'shock' : 'angry',
      rot: gobRot,
    });
    if (cycle > 0.43 && cycle < 0.58) {
      drawShockLines(ctx, W * 0.53, topFocusY + 35, tA, {
        radius: 85, count: 8, len: 30, color: GOLD, lw: 6, alpha: 1 - (cycle - 0.43) / 0.15,
      });
    }
    drawCapsuleActor(capX, capY, 330, tA, {
      talk: talkA, expr: t >= L.L07.t0 ? 'smirk' : 'happy', shield: true,
      lookAt: [bounceX, topFocusY + 75],
    });
  } else {
    const bgW = 1080;
    const bgH = bgW * (imgs.intestineBg.naturalHeight / imgs.intestineBg.naturalWidth);
    const by = topFocusY - bgH * 0.50;
    ctx.drawImage(imgs.intestineBg, 0, by, bgW, bgH);
    ctx.fillStyle = 'rgba(200,219,201,0.14)';
    ctx.fillRect(0, 0, W, splitY);

    for (let i = 0; i < 6; i++) {
      const u = (tA * 0.22 + i / 6) % 1;
      const ox = lerp(80, W - 80, u);
      const oy = topFocusY + 22 - Math.sin(u * Math.PI * 1.15 - 0.2) * 58;
      ctx.save();
      ctx.fillStyle = GOLD;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(ox, oy, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ox - 6, oy - 6, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    drawCapsuleActor(W * 0.26, topFocusY - 20 + Math.sin(tA * 5) * 8, 300, tA, {
      talk: talkA, expr: 'happy', shield: true,
    });
    drawMiniGraph(600, topFocusY - 110, 420, 210, true, tA);
  }

  if (dimA > 0.005) {
    ctx.fillStyle = `rgba(36, 33, 30, ${dimA.toFixed(3)})`;
    ctx.fillRect(0, 0, W, splitY);
  }

  ctx.strokeStyle = actA ? EMERALD : 'rgba(47,143,107,0.22)';
  ctx.lineWidth = actA ? 14 : 8;
  ctx.strokeRect(actA ? 7 : 4, actA ? 7 : 4, W - (actA ? 14 : 8), splitY - (actA ? 14 : 8));
  ctx.restore();

  // -------------------- PANEL B (BOTTOM — OPEN POWDER ✗) --------------------
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, splitY, W, H - splitY);
  ctx.clip();
  // Slightly varied warm terracotta-rose tint vs Thai EP 3
  ctx.fillStyle = '#F9E7E1';
  ctx.fillRect(0, splitY, W, H - splitY);

  if (isR1) {
    const bgH = 1920 * 0.96;
    const bgW = bgH * (imgs.esophBg.naturalWidth / imgs.esophBg.naturalHeight);
    const by = botFocusY - bgH * 0.28;
    ctx.drawImage(imgs.esophBg, (W - bgW) * 0.5, by, bgW, bgH);
    ctx.fillStyle = `rgba(230,72,51,${0.17 + 0.08 * Math.sin(tB * 14)})`;
    ctx.fillRect(0, splitY, W, H - splitY);
    drawPowderPuffs(W * 0.5, botFocusY, tB, 145);

    const activeB = t >= L.L04.t0;
    drawPowderActor(W * 0.5, botFocusY + 12, activeB ? 290 : 250, tB, {
      talk: talkB,
      expr: 'pain',
      shake: actB ? 4.5 : 0,
      rot: Math.sin(tB * 16) * 0.08,
    });
  } else if (isR2) {
    const bgW = 1080 * 0.98;
    const bgH = bgW * (imgs.stomachBg.naturalHeight / imgs.stomachBg.naturalWidth);
    const bx = (W - bgW) * 0.5;
    const by = botFocusY - bgH * 0.56;
    ctx.drawImage(imgs.stomachBg, bx, by, bgW, bgH);
    ctx.fillStyle = `rgba(230,72,51,${0.14 + 0.08 * Math.sin(tB * 12)})`;
    ctx.fillRect(0, splitY, W, H - splitY);
    drawMaskedAcidInPanel(ctx, bx, by, bgW, bgH, botFocusY + 85, tB, 14, 7.8);

    const inFight = t >= L.L06.t0 && t < L.L06.t0 + 1.25;
    if (inFight) {
      drawComicSmokeCloud(ctx, t, L.L06.t0, L.L06.t0 + 1.25, W * 0.54, botFocusY + 25, 0.92);
    }
    const gobX = W * 0.42 + Math.sin(tB * 9) * 16;
    const px = W * 0.65;
    const py = botFocusY + 20 + Math.sin(tB * 18) * 6;
    drawAcidGoblinActor(gobX, botFocusY + 46, 220, tB, {
      talk: talkAcid, expr: 'smirk', rot: 0.10,
    });
    drawPowderActor(px, py, 268, tB, {
      talk: talkB, expr: t >= L.L06.t0 ? 'pain' : 'shock',
      shake: actB ? (t >= L.L06.t0 ? 5.5 : 2.5) : 0,
      lookAt: [gobX, botFocusY + 46],
    });
  } else {
    const bgW = 1080 * 1.05;
    const bgH = bgW * (imgs.vesselBg.naturalHeight / imgs.vesselBg.naturalWidth);
    const by = botFocusY - bgH * 0.46;
    ctx.drawImage(imgs.vesselBg, -25, by, bgW, bgH);
    ctx.fillStyle = `rgba(230,72,51,${0.17 + 0.10 * Math.sin(tB * 18)})`;
    ctx.fillRect(0, splitY, W, H - splitY);

    for (let i = 0; i < 12; i++) {
      const speed = 0.52 + (i % 3) * 0.14;
      const u = (tB * speed + i / 12) % 1;
      const baseX = lerp(740, 495, u) + Math.sin(u * Math.PI) * 55;
      const baseY = lerp(splitY + 95, botFocusY + 260, u);
      const laneOff = ((i % 3) - 1) * 44;
      const ox = baseX + laneOff + Math.sin(tB * 8 + i) * 10;
      const oy = baseY + Math.cos(tB * 7 + i * 1.7) * 8;
      ctx.save();
      ctx.fillStyle = i % 2 === 0 ? RED_ALERT : '#FF8A75';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(ox, oy, 17 + (i % 3) * 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.beginPath();
      ctx.arc(ox - 5, oy - 5, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    drawMiniGraph(36, botFocusY - 100, 395, 195, false, tB);
    drawPowderActor(W * 0.64, botFocusY + 18, 265, tB, {
      talk: talkB, expr: 'shock', shake: actB && t >= L.L09.t0 ? 5 : 0,
    });
  }

  if (dimB > 0.005) {
    ctx.fillStyle = `rgba(36, 33, 30, ${dimB.toFixed(3)})`;
    ctx.fillRect(0, splitY, W, H - splitY);
  }

  ctx.strokeStyle = actB ? RED_ALERT : 'rgba(230,72,51,0.22)';
  ctx.lineWidth = actB ? 14 : 8;
  ctx.strokeRect(actB ? 7 : 4, splitY + (actB ? 7 : 4), W - (actB ? 14 : 8), H - splitY - (actB ? 14 : 8));
  ctx.restore();

  // -------------------- SCREEN-SPACE SPLIT CHROME --------------------
  ctx.save();
  ctx.fillStyle = INK;
  ctx.fillRect(0, splitY - 12, W, 24);
  ctx.fillStyle = GOLD;
  ctx.fillRect(0, splitY - 4, W, 8);
  ctx.restore();

  const vsPulse = 1 + Math.sin(t * 7) * 0.045;
  ctx.save();
  ctx.translate(W * 0.5, splitY);
  ctx.scale(vsPulse, vsPulse);
  drawStarburst(0, 0, 94, 68, 10, GOLD, INK, 6.5);
  ctx.font = '700 58px Kanit';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = RED_ALERT;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 7;
  ctx.strokeText('VS', 0, 3);
  ctx.fillText('VS', 0, 3);
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 1 - dimA * 0.85;
  drawHudBadge(34, 140, 420, 72, EMERALD, 'SWALLOW WHOLE', true, 32);
  drawSafetyMeter(570, 147, 300, 100, true);
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 1 - dimB * 0.85;
  drawHudBadge(34, splitY + 42, 392, 72, RED_ALERT, 'OPEN POWDER', false, 32);
  drawSafetyMeter(570, splitY + 49, 300, meterB, false);
  ctx.restore();
}

// =========================================================================
// Scene 5: Verdict Scoreboard + Free Half-Body Dr. Sam & 1-by-1 Giant Icons
// =========================================================================
function renderScene5(t) {
  ctx.fillStyle = '#E8F2EC';
  ctx.fillRect(0, 0, W * 0.5, H);
  ctx.fillStyle = '#FBECE7';
  ctx.fillRect(W * 0.5, 0, W * 0.5, H);
  ctx.strokeStyle = 'rgba(31,28,26,0.16)';
  ctx.lineWidth = 4;
  ctx.setLineDash([14, 12]);
  ctx.beginPath();
  ctx.moveTo(W * 0.5, 0);
  ctx.lineTo(W * 0.5, 770);
  ctx.stroke();
  ctx.setLineDash([]);

  const cardY = 152;
  const cardH = 580;

  // Left Emerald Verdict Card (Side A — Winner!)
  drawMinimalCard(ctx, 38, cardY, 482, cardH, 34, {
    fill: CREAM,
    stroke: EMERALD,
    lw: 6.5,
    shadowOffset: 8,
  });
  drawHudBadge(76, cardY + 28, 406, 70, EMERALD, 'SWALLOW WHOLE', true, 29);
  drawCapsuleActor(279, cardY + 275, 315, t, { talk: 0, expr: 'happy', shield: true });

  if (t >= T_STAMP_WIN) {
    const sp = back(clamp((t - T_STAMP_WIN) / 0.22, 0, 1), 2.1);
    ctx.save();
    ctx.translate(279, cardY + 492);
    ctx.scale(sp, sp);
    ctx.rotate(-0.07);
    drawMinimalPill(ctx, 0, 0, 'SAFE 100%', {
      w: 396, h: 90, fill: EMERALD, textColor: CREAM, stroke: INK, lw: 6, font: '700 48px Kanit', shadowOffset: 6,
    });
    ctx.restore();
  }

  // Right Coral Verdict Card (Side B — Failed!)
  drawMinimalCard(ctx, 560, cardY, 482, cardH, 34, {
    fill: CREAM,
    stroke: RED_ALERT,
    lw: 6.5,
    shadowOffset: 8,
  });
  drawHudBadge(598, cardY + 28, 406, 70, RED_ALERT, 'OPEN POWDER', false, 29);
  drawPowderActor(801, cardY + 278, 290, t, { talk: 0, expr: 'pain', shake: 0 });

  if (t >= T_STAMP_LOSE) {
    const sp = back(clamp((t - T_STAMP_LOSE) / 0.22, 0, 1), 2.1);
    ctx.save();
    ctx.translate(801, cardY + 492);
    ctx.scale(sp, sp);
    ctx.rotate(0.07);
    drawMinimalPill(ctx, 0, 0, 'WRECKED!', {
      w: 396, h: 90, fill: RED_ALERT, textColor: CREAM, stroke: INK, lw: 6, font: '700 50px Kanit', shadowOffset: 6,
    });
    ctx.restore();
  }

  // Lower Host Zone (y = 750..1395): Organic soft mint watercolor wash + Free Half-Body Dr. Sam
  ctx.save();
  ctx.translate(242, 1060);
  ctx.globalAlpha = 0.72;
  ctx.fillStyle = '#DCEEE2';
  ctx.beginPath();
  ctx.ellipse(-6, 12, 232, 265, -0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.68;
  ctx.fillStyle = '#C7E3D0';
  ctx.beginPath();
  ctx.ellipse(22, -24, 195, 190, 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = '#B4D9C1';
  ctx.beginPath();
  ctx.ellipse(-34, 72, 178, 128, -0.32, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.rotate(-0.28);
  ctx.globalAlpha = 0.42;
  ctx.fillStyle = '#C4DFCD';
  rrect(ctx, -255, -75, 495, 120, 60);
  ctx.fill();
  ctx.restore();
  ctx.restore();

  docBustCtx.save();
  docBustCtx.globalCompositeOperation = 'source-over';
  docBustCtx.clearRect(0, 0, W, H);
  const bustH = 790;
  const bustW = bustH * (imgs.doctor.naturalWidth / imgs.doctor.naturalHeight);
  const bustCx = 238;
  const bustCy = 1140 + Math.sin(t * 2.4) * 4;
  const dRect = { x: bustCx - bustW * 0.5, y: bustCy - bustH * 0.5, w: bustW, h: bustH };
  const talkD = getMouthLevel(lipsync, 'doctor', t);
  drawSprite(docBustCtx, imgs.doctor, bustCx, bustCy, bustW, bustH);
  drawAnchoredFace(docBustCtx, dRect, anchors.doctor, {
    mouth: talkD,
    expr: t >= L.L12.t0 ? 'happy' : 'neutral',
    lookAt: [748, 1000],
    t, seed: 1,
  });
  docBustCtx.globalCompositeOperation = 'destination-out';
  const fadeG = docBustCtx.createLinearGradient(0, 1275, 0, 1395);
  fadeG.addColorStop(0.0, 'rgba(0,0,0,0)');
  fadeG.addColorStop(1.0, 'rgba(0,0,0,1)');
  docBustCtx.fillStyle = fadeG;
  docBustCtx.fillRect(0, 1270, W, H - 1270);
  docBustCtx.restore();
  ctx.drawImage(docBustCanvas, 0, 0);

  // ONE GIANT SPOTLIGHT ICON AT A TIME (cx=748, cy=1000, r=152; labels drawn UNSCALED outside ctx.scale!)
  let activeTip = null;
  if (t >= T_TIP_NO_OPEN) {
    activeTip = { t0: T_TIP_NO_OPEN, label: "DON'T OPEN", color: RED_ALERT, r: 152, size: 54, draw: drawTipNoOpenIcon };
  } else if (t >= T_TIP_CHEW) {
    activeTip = { t0: T_TIP_CHEW, label: 'CHEWABLE', color: '#B87A1F', r: 152, size: 58, draw: drawTipChewIcon };
  } else if (t >= T_TIP_LIQUID) {
    activeTip = { t0: T_TIP_LIQUID, label: 'LIQUID', color: EMERALD, r: 152, size: 62, draw: drawTipSyrupIcon };
  }

  if (activeTip) {
    const p = back(clamp((t - activeTip.t0) / 0.24, 0, 1), 2.0);
    ctx.save();
    ctx.translate(748, 1000);
    ctx.scale(p, p);
    ctx.fillStyle = 'rgba(255,253,248,0.88)';
    ctx.beginPath();
    ctx.arc(0, 0, activeTip.r + 18, 0, Math.PI * 2);
    ctx.fill();
    activeTip.draw(0, 0, activeTip.r);
    // Label drawn OUTSIDE any inner icon ctx.scale() so font size stays exact!
    ctx.font = `700 ${activeTip.size}px Kanit`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 12;
    ctx.strokeStyle = CREAM;
    ctx.strokeText(activeTip.label, 0, activeTip.r + 62);
    ctx.fillStyle = activeTip.color;
    ctx.fillText(activeTip.label, 0, activeTip.r + 62);
    ctx.restore();
  }
}

// =========================================================================
// Main Render Loop
// =========================================================================
function render(t) {
  ctx.clearRect(0, 0, W, H);
  if (t < L.L03.t0) {
    renderScene1(t);
  } else if (t < L.L10.t0) {
    renderSplitRound(t);
  } else {
    renderScene5(t);
  }

  drawPaperOverlay(ctx, { alpha: 0.20, seed: 42 });

  drawPopCaption(ctx, timing, t, {
    y: H * 0.748,
    x: 490,
    maxW: 740,
    size: 70,
    stroke: INK,
  });
}

// High-CTR Minimalist English Split-Screen 9:16 Cover
function drawCover(c) {
  c.save();
  const gA = c.createRadialGradient(W * 0.5, 560, 80, W * 0.5, 560, 580);
  gA.addColorStop(0, '#F4FBF6');
  gA.addColorStop(1, '#B8DEC8');
  c.fillStyle = gA;
  c.fillRect(0, 0, W, 940);

  const gB = c.createRadialGradient(W * 0.5, 1340, 80, W * 0.5, 1340, 620);
  gB.addColorStop(0, '#FFF1EC');
  gB.addColorStop(1, '#F2B9AA');
  c.fillStyle = gB;
  c.fillRect(0, 940, W, H - 940);

  // Shielded Capsule A (top)
  const capAspect = imgs.capsule.naturalWidth / imgs.capsule.naturalHeight;
  const ch = 465;
  const cw = ch * capAspect;
  c.save();
  c.translate(W * 0.5, 588);
  c.fillStyle = 'rgba(47,143,107,0.20)';
  c.strokeStyle = EMERALD;
  c.lineWidth = 8;
  c.beginPath();
  c.ellipse(0, 0, 200, 240, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.drawImage(imgs.capsule, -cw * 0.5, -ch * 0.5, cw, ch);
  drawCartoonFace(c, {
    x: 0, y: ch * 0.135, eyeGap: ch * 0.118, eyeRx: ch * 0.031, eyeRy: ch * 0.033,
    browY: -ch * 0.044, browW: ch * 0.034, mouthY: ch * 0.068, mouthScale: 1.25,
    mouth: 0.35, expr: 'happy', t: 0, seed: 11, ink: INK, lw: 5.5, inkStyle: 'hand_inked', eyeStyle: 'sclera', blush: false,
  });
  c.restore();

  // Panicked Powder B + Acid Goblin (bottom — clear of VS starburst AND clear above y=1380 pill!)
  const ph = 325;
  c.save();
  c.translate(725, 1178);
  c.drawImage(imgs.powderB, -ph * 0.5, -ph * 0.5, ph, ph);
  drawCartoonFace(c, {
    x: -2, y: -6, eyeGap: ph * 0.160, eyeRx: ph * 0.042, eyeRy: ph * 0.044,
    browY: -ph * 0.066, browW: ph * 0.046, mouthY: ph * 0.095, mouthScale: 1.05,
    mouth: 0.45, expr: 'shock', t: 0, seed: 23, ink: INK, lw: 5, inkStyle: 'hand_inked', eyeStyle: 'sclera', blush: false,
  });
  c.restore();

  const gh = 278;
  c.save();
  c.translate(290, 1172);
  c.drawImage(imgs.acidGoblin, -gh * 0.5, -gh * 0.5, gh, gh);
  drawCartoonFace(c, {
    x: -3, y: 9, eyeGap: gh * 0.168, eyeRx: gh * 0.044, eyeRy: gh * 0.046,
    browY: -gh * 0.064, browW: gh * 0.050, mouthY: gh * 0.102, mouthScale: 1.0,
    mouth: 0.65, expr: 'smirk', t: 0, seed: 31, ink: INK, lw: 5, inkStyle: 'hand_inked', eyeStyle: 'sclera', blush: false,
  });
  c.restore();

  // Divider bar + VS Starburst
  c.fillStyle = INK;
  c.fillRect(0, 926, W, 28);
  c.fillStyle = GOLD;
  c.fillRect(0, 935, W, 10);

  c.beginPath();
  for (let i = 0; i < 20; i++) {
    const r = i % 2 === 0 ? 110 : 80;
    const a = (i * Math.PI) / 10 - Math.PI / 2;
    const x = W * 0.5 + Math.cos(a) * r;
    const y = 940 + Math.sin(a) * r;
    if (i === 0) c.moveTo(x, y);
    else c.lineTo(x, y);
  }
  c.closePath();
  c.fillStyle = GOLD;
  c.fill();
  c.lineWidth = 8;
  c.strokeStyle = INK;
  c.stroke();
  c.font = '700 68px Kanit';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.strokeStyle = INK;
  c.lineWidth = 10;
  c.strokeText('VS', W * 0.5, 944);
  c.fillStyle = RED_ALERT;
  c.fillText('VS', W * 0.5, 944);

  // Top Minimalist Headline Card
  drawMinimalCard(c, 72, 146, W - 144, 170, 30, { fill: GOLD, stroke: INK, lw: 7, shadowOffset: 8 });
  c.font = '700 66px Kanit';
  c.fillStyle = RED_ALERT;
  c.strokeStyle = INK;
  c.lineWidth = 8;
  c.lineJoin = 'round';
  c.strokeText('NEVER OPEN A CAPSULE!', W * 0.5, 232);
  c.fillText('NEVER OPEN A CAPSULE!', W * 0.5, 232);

  // Minimalist Side Badges (cleanly clear of ovals & mascots!)
  drawMinimalPill(c, 198, 404, 'WHOLE PILL ✓', {
    w: 312, h: 68, fill: EMERALD, textColor: CREAM, stroke: INK, lw: 5.5, font: '700 32px Kanit', shadowOffset: 5,
  });
  drawMinimalPill(c, 854, 1016, 'OPEN POWDER ✗', {
    w: 344, h: 68, fill: RED_ALERT, textColor: CREAM, stroke: INK, lw: 5.5, font: '700 32px Kanit', shadowOffset: 5,
  });

  // Bottom safe-zone badge (y <= 1385!)
  drawMinimalPill(c, W * 0.5, 1380, 'SPLIT TEST: SAFE VS WRECKED!', {
    w: 790, h: 78, fill: INK, textColor: GOLD, stroke: CREAM, lw: 5, font: '700 37px Kanit', shadowOffset: 0,
  });

  drawPaperOverlay(c, { alpha: 0.16, seed: 42 });
  c.restore();
}

window.render = render;
window.drawCover = drawCover;
window.SHOTLIST = function SHOTLIST() {
  return [
    { name: 'cold_open_arthur', t: 1.2 },
    { name: 'referee_stop', t: L.L02.t0 + 1.2 },
    { name: 'r1_esoph_a', t: L.L03.t0 + 1.2 },
    { name: 'r1_esoph_b', t: L.L04.t0 + 1.4 },
    { name: 'r2_stomach_acid', t: L.L05.t0 + 1.2 },
    { name: 'r2_smoke_fight', t: L.L06.t0 + 0.6 },
    { name: 'r2_shield_boing', t: L.L07.t0 + 1.0 },
    { name: 'r3_intestine_a', t: L.L08.t0 + 1.4 },
    { name: 'r3_overdose_b', t: L.L09.t0 + 1.6 },
    { name: 'verdict_stamps', t: T_STAMP_LOSE + 0.8 },
    { name: 'verdict_tips', t: T_TIP_NO_OPEN + 0.8 },
    { name: 'loop_end', t: DUR - 0.35 },
  ];
};

window.READY = true;
render(0);
