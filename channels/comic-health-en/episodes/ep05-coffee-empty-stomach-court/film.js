// Comic Health - Eng — EP 05: ORGAN_COURT Format
// "Stomach Sues Iced Coffee! Drinking on an Empty Stomach"
// Western minimalist morning office cold open + Judge Brain courtroom (PLAINTIFF Stomach vs DEFENDANT Iced Coffee)
// + Exhibit #1 Empty Stomach Acid Cutaway (flowing iced-coffee pour, swirls, ice cubes, splash)
// + Witness Heart (121 BPM ECG) + Cortisol Stress Bar + GUILTY! Stamp
// + Dark Walnut Verdict Card + Universal Non-Desk Finale (Dr. Sam + Mint Wash + Right Giant Icons) + Loop
import {
  W, H, clamp, lerp, eo, ei, eio, back,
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
  drawShockLines, drawComicSmokeCloud, drawSpeechSquash,
} from '/fx.js';

const cv = document.getElementById('c');
const ctx = cv.getContext('2d');

const INK = EN_PALETTE.INK;
const PAPER = EN_PALETTE.PAPER;
const CREAM = EN_PALETTE.CREAM;
const SAGE = EN_PALETTE.SAGE;
const EMERALD = EN_PALETTE.EMERALD;
const OCHRE = EN_PALETTE.OCHRE;
const CORAL = EN_PALETTE.CORAL;
const RED_ALERT = EN_PALETTE.ALERT;
const GOLD = EN_PALETTE.GOLD;
const WALNUT = '#5D3C27';
const WALNUT_DARK = '#3E2617';
const WALNUT_LIGHT = '#8A5D3B';
const COFFEE_BROWN = '#6B4226';
const HEART_RED = '#D95D5D';
const WATER_BLUE = '#2E7DAF';
const SUN_AMBER = '#C87628';

await loadFonts('/fonts/');
const timing = await loadJson('/episode/build/dialogue_timing.json');
const lipsync = await loadJson('/episode/build/lipsync.json');
const anchors = await loadJson('/channel-assets/cast/anchors.json');

const imgs = await loadAssets({
  officeBg: '/episode/assets/office_morning_bg.png',
  womanSip: '/episode/assets/woman_sip_coffee.png',
  courtBg: '/episode/assets/courtroom_bg.png',
  judgeBrain: '/episode/assets/judge_brain.png',
  stomachP: '/episode/assets/stomach_plaintiff.png',
  coffeeD: '/episode/assets/coffee_defendant.png',
  heartW: '/episode/assets/heart_witness.png',
  stomachBg: '/style-assets/organs/stomach_cutaway.png',
  stomachMask: '/episode/assets/stomach_cavity_mask.png',
  doctor: '/channel-assets/cast/doctor.png',
});

const DUR = Number(timing.dur || 57.78);
const L = Object.fromEntries((timing.lines || []).map((l) => [l.id, l]));

// Exact faster-whisper aligned L11 offsets (scaled by speed 1.20)
// "eat first" ~ 1.05s | "sip water alongside" ~ 1.73s | "wait one hour after waking" ~ 3.03s
const T_TIP1 = L.L11.t0 + 1.05;
const T_TIP2 = L.L11.t0 + 1.73;
const T_TIP3 = L.L11.t0 + 3.03;

// Key comedic courtroom beats aligned with faster-whisper
const T_GAVEL_OPEN = L.L02.t0 + 0.08;
const T_GAVEL_OPEN2 = L.L02.t0 + 0.28;
const T_COFFEE_SPLASH = L.L04.t0 + 0.22;
const T_OBJECTION = L.L05.t0 + 0.04;
const T_WITNESS_POP = L.L07.t0 + 0.06;
const T_VERDICT_SLAM = L.L09.t0 + 3.85; // whisper: "guilty" at 3.85s

// Calibrated Western blank-face anchor for woman_sip_coffee.png (864x1152)
// Skin u=[0.39..0.67] v=[0.27..0.54], nose dark curve centered around (0.60, 0.43), bottom v=0.455
const WOMAN_SIP_ANCHOR = {
  mode: 'human',
  ink: INK,
  inkStyle: 'hand_inked',
  eyeStyle: 'sclera',
  blush: false,
  hasGlasses: false,
  eyeMidU: 0.548,
  eyeMidV: 0.376,
  eyeGapU: 0.118,
  eyeRxU: 0.025,
  eyeRyU: 0.023,
  browYU: -0.048,
  browWU: 0.027,
  browThick: 1.28,
  mouthXU: 0.008,
  mouthYU: 0.104,
  mouthScale: 0.80,
  lwU: 0.0044,
};

// Offscreen foreground masks built with source-over union mask -> SINGLE destination-in!
// 1. office_morning_bg.png: desk back edge v=0.7262 (y=1394 on 1080x1920), laptop corner left top y=1151
const officeFgCanvas = (() => {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  drawBgCover(g, imgs.officeBg);

  const mask = document.createElement('canvas');
  mask.width = W; mask.height = H;
  const mg = mask.getContext('2d');
  mg.fillStyle = '#000';
  mg.fillRect(0, 1394, W, H - 1394);
  // Subtle laptop corner on far left edge rising above desk back edge
  mg.fillRect(0, 1150, 260, 250);

  g.globalCompositeOperation = 'destination-in';
  g.drawImage(mask, 0, 0);
  return c;
})();

// 2. courtroom_bg.png: Bench-Only Mask! Top rail v=0.4531 (y=870 on 1080x1920)
// Excludes resting wall gavel above rail so Judge Brain's wig is NEVER sliced!
const benchFgCanvas = (() => {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  drawBgCover(g, imgs.courtBg);

  const mask = document.createElement('canvas');
  mask.width = W; mask.height = H;
  const mg = mask.getContext('2d');
  mg.fillStyle = '#000';
  mg.fillRect(72, 870, 938, 378);

  g.globalCompositeOperation = 'destination-in';
  g.drawImage(mask, 0, 0);
  return c;
})();

// 3. Offscreen acid & coffee fluid clipping buffer for Exhibit #1 (stomach_cavity_mask.png)
const fluidLayer = document.createElement('canvas');
fluidLayer.width = W; fluidLayer.height = H;
const fluidCtx = fluidLayer.getContext('2d');

// 4. Offscreen half-body Dr. Sam bust buffer (Universal Non-Desk Finale Host Standard)
const docBustCanvas = document.createElement('canvas');
docBustCanvas.width = W; docBustCanvas.height = H;
const docBustCtx = docBustCanvas.getContext('2d');

// Window DUR & EV exported for audio.py (CRITICAL: use 'type:', NOT 'name:'!)
window.DUR = DUR;
window.EV = [
  { t: 0.0, type: 'whoosh', d: 0.28, gain: 0.50 },
  { t: T_GAVEL_OPEN, type: 'gavel_bang', gain: 0.95 },
  { t: L.L03.t0 - 0.06, type: 'whoosh', d: 0.26, gain: 0.52 },
  { t: L.L04.t0 - 0.04, type: 'whoosh', d: 0.24, gain: 0.50 },
  { t: T_COFFEE_SPLASH, type: 'splash', gain: 0.85 },
  { t: T_COFFEE_SPLASH + 0.12, type: 'bubbles', d: Math.max(1.2, L.L05.t0 - T_COFFEE_SPLASH - 0.15), gain: 0.52 },
  { t: T_OBJECTION, type: 'objection_hit', gain: 0.96 },
  { t: L.L06.t0 - 0.04, type: 'whoosh', d: 0.24, gain: 0.48 },
  { t: L.L06.t0 + 2.65, type: 'pop', gain: 0.60 },
  { t: T_WITNESS_POP, type: 'boing', gain: 0.72 },
  { t: L.L07.t0 + 0.08, type: 'heartbeat_fast', d: Math.max(1.5, L.L08.t0 - L.L07.t0 - 0.08), gain: 0.82 },
  { t: L.L08.t0 + 0.10, type: 'slide_whistle_down', d: 0.44, gain: 0.64 },
  { t: L.L09.t0 + 0.08, type: 'gavel_bang', gain: 0.88 },
  { t: T_VERDICT_SLAM, type: 'verdict_stamp', gain: 0.98 },
  { t: L.L10.t0 + 0.04, type: 'page_pop', gain: 0.65 },
  { t: T_TIP1, type: 'page_pop', gain: 0.78 },
  { t: T_TIP2, type: 'page_pop', gain: 0.78 },
  { t: T_TIP3, type: 'page_pop', gain: 0.80 },
  { t: T_TIP3 + 0.22, type: 'sparkle', gain: 0.52 },
];

// =========================================================================
// Drawing Helpers (Minimalist Western Editorial Ink)
// =========================================================================
function rrect(c, x, y, w, h, r) {
  const rr = Math.min(r, w * 0.5, h * 0.5);
  c.beginPath();
  c.moveTo(x + rr, y);
  c.lineTo(x + w - rr, y);
  c.quadraticCurveTo(x + w, y, x + w, y + rr);
  c.lineTo(x + w, y + h - rr);
  c.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  c.lineTo(x + rr, y + h);
  c.quadraticCurveTo(x, y + h, x, y + h - rr);
  c.lineTo(x, y + rr);
  c.quadraticCurveTo(x, y, x + rr, y);
  c.closePath();
}

function cFillAndStroke(c, fill, stroke, lw = 5) {
  c.fillStyle = fill;
  c.fill();
  c.lineWidth = lw;
  c.lineJoin = 'round';
  c.strokeStyle = stroke;
  c.stroke();
}

function drawStarburst(c, cx, cy, rOut, rIn, pts, fill, stroke, lw = 6, rot = 0) {
  c.save();
  c.translate(cx, cy);
  c.rotate(rot);
  c.beginPath();
  for (let i = 0; i < pts * 2; i++) {
    const a = (i * Math.PI) / pts - Math.PI * 0.5;
    const r = i % 2 === 0 ? rOut : rIn;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) c.moveTo(px, py);
    else c.lineTo(px, py);
  }
  c.closePath();
  cFillAndStroke(c, fill, stroke, lw);
  c.restore();
}

function drawWoodPodium(c, cx, topY, w, h, label, accentColor) {
  c.save();
  // Soft floor contact shadow
  c.fillStyle = 'rgba(31,28,26,0.18)';
  c.beginPath();
  c.ellipse(cx, topY + h + 8, w * 0.52, 20, 0, 0, Math.PI * 2);
  c.fill();

  // Main wooden front body
  rrect(c, cx - w * 0.44, topY + 24, w * 0.88, h - 24, 14);
  cFillAndStroke(c, WALNUT, INK, 6);

  // Recessed inner panel
  rrect(c, cx - w * 0.34, topY + 54, w * 0.68, h - 82, 10);
  cFillAndStroke(c, WALNUT_DARK, INK, 4);

  // Overhanging podium top ledge
  rrect(c, cx - w * 0.50, topY, w, 34, 10);
  cFillAndStroke(c, WALNUT_LIGHT, INK, 6);

  // Crisp minimalist editorial role plaque (PLAINTIFF / DEFENDANT / WITNESS)
  drawMinimalPill(c, cx, topY + 97, label, {
    w: Math.min(w * 0.90, 256),
    h: 64,
    fill: accentColor || CREAM,
    textColor: INK,
    stroke: INK,
    lw: 5,
    font: '700 32px Kanit',
    shadowOffset: 0,
  });
  c.restore();
}

function drawComicStamp(c, cx, cy, text, p, opts = {}) {
  const {
    angle = -0.11,
    color = '#C9302C',
    bg = 'rgba(255,253,248,0.94)',
    fontSize = 72,
    padX = 40,
    padY = 20,
  } = opts;
  const s = p <= 0 ? 0 : (p < 1 ? lerp(2.2, 1.0, eo(p)) : 1.0);
  if (s <= 0) return;
  c.save();
  c.translate(cx, cy);
  c.rotate(angle);
  c.scale(s, s);
  c.globalAlpha = clamp(p * 1.4, 0, 1);

  c.font = `700 ${fontSize}px Kanit`;
  const tw = c.measureText(text).width;
  const bw = tw + padX * 2;
  const bh = fontSize + padY * 2;

  rrect(c, -bw * 0.5, -bh * 0.5, bw, bh, 18);
  c.fillStyle = bg;
  c.fill();
  c.lineWidth = 10;
  c.strokeStyle = color;
  c.stroke();

  rrect(c, -bw * 0.5 + 12, -bh * 0.5 + 12, bw - 24, bh - 24, 10);
  c.lineWidth = 3.5;
  c.strokeStyle = color;
  c.stroke();

  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = color;
  c.fillText(text, 0, 3);
  c.restore();
}

function drawSweatDrop(c, x, y, sc = 1.0) {
  c.save();
  c.translate(x, y);
  c.scale(sc, sc);
  c.beginPath();
  c.moveTo(0, -18);
  c.quadraticCurveTo(15, 2, 0, 18);
  c.quadraticCurveTo(-15, 2, 0, -18);
  c.closePath();
  cFillAndStroke(c, '#AEE2F7', INK, 4.2);
  c.fillStyle = '#FFFFFF';
  c.beginPath();
  c.ellipse(-4, 2, 3, 6, 0.2, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

function drawDizzyStars(c, cx, cy, t, rX = 78, rY = 22) {
  c.save();
  for (let i = 0; i < 3; i++) {
    const a = t * 4.2 + (i * Math.PI * 2) / 3;
    const sx = cx + Math.cos(a) * rX;
    const sy = cy + Math.sin(a) * rY;
    drawStarburst(c, sx, sy, 15, 7, 5, GOLD, INK, 3.2, t * 2 + i);
  }
  c.restore();
}

function drawMaskedFluid(targetCtx, maskImg, waveTopY, t, opts = {}) {
  const {
    cx, cy, dw, dh,
    colorTop = '#CBD95B', colorMid = '#BFCF48', colorBot = '#9FB237',
    foamColor = 'rgba(245, 250, 190, 0.90)',
    amp = 12, freq = 0.028, speed = 6.2, alpha = 0.88,
  } = opts;
  fluidCtx.save();
  fluidCtx.globalCompositeOperation = 'source-over';
  fluidCtx.clearRect(0, 0, W, H);

  const grd = fluidCtx.createLinearGradient(0, waveTopY - 20, 0, waveTopY + 540);
  grd.addColorStop(0.0, colorTop);
  grd.addColorStop(0.38, colorMid);
  grd.addColorStop(1.0, colorBot);
  fluidCtx.fillStyle = grd;
  fluidCtx.beginPath();
  fluidCtx.moveTo(-120, H + 120);
  for (let x = -120; x <= W + 120; x += 22) {
    fluidCtx.lineTo(x, waveTopY + Math.sin(x * freq - t * speed) * amp);
  }
  fluidCtx.lineTo(W + 120, H + 120);
  fluidCtx.closePath();
  fluidCtx.fill();

  fluidCtx.strokeStyle = foamColor;
  fluidCtx.lineWidth = 9;
  fluidCtx.lineCap = 'round';
  fluidCtx.beginPath();
  for (let x = -120; x <= W + 120; x += 22) {
    const wy = waveTopY + Math.sin(x * freq - t * speed) * amp + 3;
    if (x === -120) fluidCtx.moveTo(x, wy);
    else fluidCtx.lineTo(x, wy);
  }
  fluidCtx.stroke();

  fluidCtx.strokeStyle = INK;
  fluidCtx.lineWidth = 4.2;
  fluidCtx.beginPath();
  for (let x = -120; x <= W + 120; x += 22) {
    const wy = waveTopY + Math.sin(x * freq - t * speed) * amp;
    if (x === -120) fluidCtx.moveTo(x, wy);
    else fluidCtx.lineTo(x, wy);
  }
  fluidCtx.stroke();

  fluidCtx.globalCompositeOperation = 'destination-in';
  fluidCtx.drawImage(maskImg, cx - dw * 0.5, cy - dh * 0.5, dw, dh);
  fluidCtx.restore();

  targetCtx.save();
  targetCtx.globalAlpha *= alpha;
  targetCtx.drawImage(fluidLayer, 0, 0);
  targetCtx.restore();
}

// =========================================================================
// Character Actors (Sprite + Calibrated Canvas 2D Face Rig — eyeStyle: 'sclera')
// =========================================================================
function drawJudgeActor(c, cx, cy, size, t, opts = {}) {
  const { talk = 0, expr = 'serious', lookAt = [cx, cy + 200], gavelSwing = 0, seed = 21 } = opts;
  const sq = drawSpeechSquash(talk, 0.025);
  const rot = gavelSwing;
  drawSprite(c, imgs.judgeBrain, cx, cy, size, size, { sx: sq.sx, sy: sq.sy, rot });
  const fx = cx + (0.506 - 0.5) * size;
  const fy = cy + (0.495 - 0.5) * size;
  drawCartoonFace(c, {
    x: fx,
    y: fy,
    scale: size / 370,
    eyeGap: 50,
    eyeRx: 11.5,
    eyeRy: 11,
    mouthY: 42,
    mouthScale: 1.0,
    browY: -24,
    browW: 16,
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

function drawStomachActor(c, cx, cy, size, t, opts = {}) {
  const { talk = 0, expr = 'angry', lookAt = [cx + 220, cy], rot = 0, flipX = false, seed = 31 } = opts;
  const sq = drawSpeechSquash(talk, 0.032);
  drawSprite(c, imgs.stomachP, cx, cy, size, size, { sx: sq.sx, sy: sq.sy, rot, flipX });
  const u = flipX ? (1 - 0.530) : 0.530;
  const fx = cx + (u - 0.5) * size;
  const fy = cy + (0.460 - 0.5) * size;
  drawCartoonFace(c, {
    x: fx,
    y: fy,
    scale: size / 390,
    eyeGap: 48,
    eyeRx: 11.5,
    eyeRy: 11,
    mouthY: 44,
    mouthScale: 1.02,
    browY: -24,
    browW: 15.5,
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

function drawCoffeeActor(c, cx, cy, size, t, opts = {}) {
  const { talk = 0, expr = 'smirk', lookAt = [cx - 220, cy], rot = 0, dizzy = false, seed = 41 } = opts;
  const sq = drawSpeechSquash(talk, 0.028);
  drawSprite(c, imgs.coffeeD, cx, cy, size, size, { sx: sq.sx, sy: sq.sy, rot });
  // Kraft cardboard sleeve calibrated center: (0.495, 0.605) (shifted slightly left/down to center on front face)
  const fx = cx + (0.495 - 0.5) * size;
  const fy = cy + (0.605 - 0.5) * size;
  drawCartoonFace(c, {
    x: fx,
    y: fy,
    scale: size / 390,
    eyeGap: 48,
    eyeRx: 11.5,
    eyeRy: 11,
    mouthY: 36,
    mouthScale: 0.96,
    browY: -23,
    browW: 15,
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
  if (dizzy) drawDizzyStars(c, fx, cy - size * 0.34, t, size * 0.21, 20);
}

function drawHeartActor(c, cx, cy, size, t, opts = {}) {
  const { talk = 0, expr = 'shock', lookAt = [cx, cy - 160], rot = 0, seed = 51 } = opts;
  const sq = drawSpeechSquash(talk, 0.036);
  drawSprite(c, imgs.heartW, cx, cy, size, size, { sx: sq.sx, sy: sq.sy, rot });
  const fx = cx + (0.498 - 0.5) * size;
  const fy = cy + (0.490 - 0.5) * size;
  drawCartoonFace(c, {
    x: fx,
    y: fy,
    scale: size / 380,
    eyeGap: 50,
    eyeRx: 12,
    eyeRy: 11.5,
    mouthY: 40,
    mouthScale: 1.0,
    browY: -25,
    browW: 16,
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

// Shared courtroom interior renderer (Scenes 2 & 4)
function drawCourtroomStage(c, t, opts = {}) {
  const {
    talkJudge = 0, exprJudge = 'serious', gavelSwing = 0,
    talkStom = 0, exprStom = 'angry', stomScale = 1.0, stomLook = [790, 1080],
    talkCof = 0, exprCof = 'smirk', cofScale = 1.0, cofLook = [285, 1080], cofSweat = false,
    showWitness = false, talkHeart = 0, heartPop = 0,
    judgeLook = [W * 0.5, 1120],
  } = opts;

  c.fillStyle = '#6B4930';
  c.fillRect(-140, -140, W + 280, H + 280);
  drawBgCover(c, imgs.courtBg);

  // Judge Brain behind bench (bench top rail sits at y=870)
  const judgeSize = 372;
  const judgeCy = 768 + Math.sin(t * 2.2) * 3;
  drawJudgeActor(c, W * 0.5, judgeCy, judgeSize, t, {
    talk: talkJudge,
    expr: exprJudge,
    gavelSwing,
    lookAt: judgeLook,
  });

  // Bench-Only foreground mask cleanly overlapping Judge's lower robe (NEVER clips wig!)
  c.drawImage(benchFgCanvas, 0, 0);

  // Plaintiff Stomach (left)
  const stomBaseX = 278;
  const stomY = 1095 + Math.sin(t * 3.0 + 0.4) * 4;
  drawStomachActor(c, stomBaseX, stomY, 415 * stomScale, t, {
    talk: talkStom,
    expr: exprStom,
    lookAt: stomLook,
  });
  drawWoodPodium(c, stomBaseX, 1208, 290, 222, 'PLAINTIFF', '#FFF4DA');

  // Defendant Iced Coffee (right)
  const cofBaseX = 804;
  const cofY = 1066 + Math.sin(t * 2.8 + 1.5) * 4;
  drawCoffeeActor(c, cofBaseX, cofY, 440 * cofScale, t, {
    talk: talkCof,
    expr: exprCof,
    lookAt: cofLook,
  });
  if (cofSweat) {
    const sy = 945 + ((t * 50) % 28);
    drawSweatDrop(c, cofBaseX + 94, sy, 1.05);
  }
  drawWoodPodium(c, cofBaseX, 1208, 290, 222, 'DEFENDANT', '#FBE2DC');

  // Optional center-front Witness Stand (Heart!)
  if (showWitness && heartPop > 0.01) {
    const hp = back(clamp(heartPop, 0, 1), 1.6);
    const beatPulse = 1.0 + Math.pow(Math.abs(Math.sin(t * Math.PI * 2.13)), 3) * 0.095;
    const tx = Math.sin(t * 48) * 5;
    const ty = lerp(420, 0, hp);
    c.save();
    c.translate(0, ty);
    drawHeartActor(c, W * 0.5 + tx, 1085, 390 * beatPulse, t, {
      talk: talkHeart,
      expr: 'shock',
      lookAt: [W * 0.5, 760],
      rot: Math.sin(t * 32) * 0.04,
    });
    if (Math.sin(t * 18) > -0.2) {
      drawShockLines(c, W * 0.5 + tx, 1065, t * 2.2, {
        radius: 178, count: 10, len: 34, color: GOLD, lw: 6.5,
      });
    }
    drawSweatDrop(c, W * 0.5 - 125, 965 + ((t * 68) % 24), 0.95);
    drawSweatDrop(c, W * 0.5 + 128, 975 + ((t * 74 + 12) % 24), 0.95);
    drawWoodPodium(c, W * 0.5, 1196, 268, 210, 'WITNESS', '#FFE8EA');
    c.restore();
  }
}

// Mobile-first Witness 121 BPM ECG Plaque (Screen-Space, Minimalist Western Editorial)
function drawHeartRatePlaque(c, t) {
  c.save();
  const px = 140;
  const py = 166;
  const pw = 700;
  const ph = 112;
  drawMinimalCard(c, px, py, pw, ph, 26, {
    fill: '#2B2326', stroke: INK, lw: 5, shadowOffset: 6,
  });
  rrect(c, px + 8, py + 8, pw - 16, ph - 16, 20);
  c.lineWidth = 3;
  c.strokeStyle = HEART_RED;
  c.stroke();

  // Pulsing red heart icon
  const hb = 1.0 + Math.pow(Math.abs(Math.sin(t * Math.PI * 2.13)), 3) * 0.22;
  c.save();
  c.translate(px + 68, py + ph * 0.5 + 4);
  c.scale(hb, hb);
  c.beginPath();
  c.moveTo(0, 20);
  c.bezierCurveTo(-30, -4, -30, -28, -12, -28);
  c.bezierCurveTo(-3, -28, 0, -20, 0, -14);
  c.bezierCurveTo(0, -20, 3, -28, 12, -28);
  c.bezierCurveTo(30, -28, 30, -4, 0, 20);
  c.closePath();
  cFillAndStroke(c, HEART_RED, CREAM, 4);
  c.restore();

  // Animated crisp ECG trace line (positive JS modulo!)
  c.save();
  c.beginPath();
  const ex0 = px + 128;
  const ew = 310;
  const ey = py + ph * 0.5 + 4;
  c.strokeStyle = '#6CE689';
  c.lineWidth = 5.5;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  for (let i = 0; i <= 44; i++) {
    const u = i / 44;
    const x = ex0 + u * ew;
    const phase = (((u * 2.5 - t * 2.13) % 1) + 1) % 1;
    let dy = 0;
    if (phase > 0.36 && phase < 0.42) dy = -12;
    else if (phase >= 0.42 && phase < 0.47) dy = 16;
    else if (phase >= 0.47 && phase < 0.53) dy = -34;
    else if (phase >= 0.53 && phase < 0.58) dy = 22;
    else if (phase >= 0.58 && phase < 0.64) dy = -6;
    if (i === 0) c.moveTo(x, ey + dy);
    else c.lineTo(x, ey + dy);
  }
  c.stroke();
  c.restore();

  // Bold 121 BPM target readout
  const bpm = 121 + Math.round(Math.sin(t * 8) * 3);
  c.font = '700 46px Kanit';
  c.textAlign = 'right';
  c.textBaseline = 'middle';
  c.fillStyle = GOLD;
  c.fillText(`${bpm} BPM`, px + pw - 32, py + ph * 0.5 + 3);
  c.restore();
}

function drawCortisolPlaque(c, bp) {
  c.save();
  const px = 140;
  const py = 166;
  const pw = 700;
  const ph = 108;
  drawMinimalCard(c, px, py, pw, ph, 26, {
    fill: '#2B2326', stroke: INK, lw: 5, shadowOffset: 6,
  });
  rrect(c, px + 8, py + 8, pw - 16, ph - 16, 20);
  c.lineWidth = 3;
  c.strokeStyle = GOLD;
  c.stroke();

  c.font = '700 40px Kanit';
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  c.fillStyle = GOLD;
  c.fillText('CORTISOL ↑', px + 34, py + ph * 0.5 + 2);

  const bx = px + 292;
  const bw = 370;
  const by = py + 30;
  const bh = 48;
  rrect(c, bx, by, bw, bh, 24);
  c.fillStyle = '#181615';
  c.fill();
  c.lineWidth = 4;
  c.strokeStyle = CREAM;
  c.stroke();

  const fw = Math.max(24, (bw - 10) * clamp(bp, 0, 1));
  rrect(c, bx + 5, by + 5, fw, bh - 10, 19);
  c.fillStyle = RED_ALERT;
  c.fill();
  c.restore();
}

// =========================================================================
// Scene 1: Minimalist Western Morning Office Cold Open (0.0 -> L02.t0)
// =========================================================================
function renderScene1(t) {
  const cam = evalCameraTrack([
    { t: 0.0, zoom: 1.00, x: W * 0.5, y: H * 0.5 },
    { t: 0.36, zoom: 1.05, x: W * 0.5, y: H * 0.5 - 12, ease: 'eo' },
    { t: L.L02.t0 - 0.28, zoom: 1.05, x: W * 0.5, y: H * 0.5 - 12 },
    { t: L.L02.t0, zoom: 1.42, x: W * 0.5, y: H * 0.5 + 30, ease: 'ei' },
  ], t);

  // Desk edge sits at y=1394. Position Chloe so cup (v=0.54..0.84) floats HIGH above captions (y<1330)
  // while waist/sweater bottom tucks naturally behind desk edge!
  const wh = 1040;
  const ww = wh * (imgs.womanSip.naturalWidth / imgs.womanSip.naturalHeight);
  const wCx = W * 0.51;
  const wCy = 955 + Math.sin(t * 2.8) * 4;
  const wRect = { x: wCx - ww * 0.5, y: wCy - wh * 0.5, w: ww, h: wh };
  const talkW = getMouthLevel(lipsync, 'woman', t);

  withCamera(ctx, cam, () => {
    ctx.fillStyle = PAPER;
    ctx.fillRect(-120, -120, W + 240, H + 240);
    drawBgCover(ctx, imgs.officeBg);

    const sqW = drawSpeechSquash(talkW, 0.022);
    drawSprite(ctx, imgs.womanSip, wCx, wCy, ww, wh, { sx: sqW.sx, sy: sqW.sy });
    drawAnchoredFace(ctx, wRect, WOMAN_SIP_ANCHOR, {
      mouth: talkW * 0.72,
      expr: 'happy',
      lookAt: [W * 0.56, wCy + 40],
      t,
      seed: 19,
    });

    // Subtle chill morning mist puffs near iced coffee cup
    for (let i = 0; i < 3; i++) {
      const ph = (t * 0.9 + i * 0.33) % 1;
      const sx = wCx - 52 + (i - 1) * 32;
      const sy = wCy + 110 - ph * 80;
      ctx.save();
      ctx.globalAlpha = Math.sin(ph * Math.PI) * 0.50;
      ctx.fillStyle = CREAM;
      ctx.beginPath();
      ctx.arc(sx, sy, 9 + ph * 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Foreground light-oak desk + far-left laptop corner overlapping lower torso cleanly!
    ctx.drawImage(officeFgCanvas, 0, 0);
  });

  // Screen-space Top Curiosity Hook Banner (outside withCamera!)
  if (t < 2.85) {
    drawHookBanner(ctx, 'ICED COFFEE ON AN EMPTY STOMACH?!', t, {
      ...EN_HOOK_STYLE,
      y: 350,
      maxW: 880,
      size: 46,
      tagSize: 38,
      tStart: 0.0,
      tEnd: 2.85,
      tag: 'ORGAN COURT!',
    });
  }
}

// =========================================================================
// Scene 2: Courtroom Opens + Plaintiff Stomach Accuses (L02 -> L04.t0)
// =========================================================================
function renderScene2(t) {
  const cam = evalCameraTrack([
    { t: L.L02.t0, zoom: 1.04, x: W * 0.5, y: H * 0.5 },
    { t: L.L02.t0 + 0.28, zoom: 1.00, x: W * 0.5, y: H * 0.5, ease: 'eo' },
    { t: L.L03.t0, zoom: 1.00, x: W * 0.5, y: H * 0.5 },
    // Clamped: at zoom=1.24, max |dx| = 1080*(1-1/1.24)*0.5 = 104.5 -> use -92!
    { t: L.L03.t0 + 0.26, zoom: 1.24, x: W * 0.5 - 92, y: H * 0.5 + 88, ease: 'eio' },
    { t: L.L04.t0, zoom: 1.24, x: W * 0.5 - 92, y: H * 0.5 + 88 },
  ], t);

  const talkJ = getMouthLevel(lipsync, 'judge', t);
  const talkS = getMouthLevel(lipsync, 'stomach', t);
  const isBang1 = t >= T_GAVEL_OPEN && t < T_GAVEL_OPEN + 0.16;
  const isBang2 = t >= T_GAVEL_OPEN2 && t < T_GAVEL_OPEN2 + 0.18;
  const gavelSwing = (isBang1 || isBang2) ? 0.16 : 0.0;

  withCamera(ctx, cam, () => {
    drawCourtroomStage(ctx, t, {
      talkJudge: talkJ,
      exprJudge: t < L.L03.t0 ? 'angry' : 'serious',
      gavelSwing,
      judgeLook: t < L.L03.t0 ? [W * 0.5, 1180] : [278, 1080],
      talkStom: talkS,
      exprStom: t >= L.L03.t0 ? 'angry' : 'worried',
      talkCof: 0,
      exprCof: 'smirk',
    });

    // Opening gavel BANG! starburst (positioned clear of Judge Brain's face!)
    if (t >= T_GAVEL_OPEN && t < T_GAVEL_OPEN + 1.05) {
      const bp = back(clamp((t - T_GAVEL_OPEN) / 0.18, 0, 1), 2.1);
      ctx.save();
      ctx.translate(W * 0.5 + 255, 620);
      ctx.scale(bp, bp);
      drawStarburst(ctx, 0, 0, 134, 88, 10, GOLD, INK, 7, -0.08);
      ctx.font = '700 46px Kanit';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 9;
      ctx.strokeStyle = INK;
      ctx.strokeText('BANG!', 0, 3);
      ctx.fillStyle = RED_ALERT;
      ctx.fillText('BANG!', 0, 3);
      ctx.restore();
      if (t < T_GAVEL_OPEN + 0.48) {
        drawShockLines(ctx, W * 0.5 + 168, 665, t, { radius: 88, count: 7, len: 26, color: GOLD, lw: 5.5 });
      }
    }
  });
}

// Helper: translucent tumbling ice cube
function drawIceCube(c, x, y, sz, rot, alpha = 1.0) {
  if (alpha <= 0.02 || sz <= 2) return;
  c.save();
  c.globalAlpha *= alpha;
  c.translate(x, y);
  c.rotate(rot);
  const hs = sz * 0.5;
  rrect(c, -hs, -hs, sz, sz, sz * 0.22);
  c.fillStyle = 'rgba(232, 248, 255, 0.88)';
  c.fill();
  c.lineWidth = 3.5;
  c.strokeStyle = INK;
  c.stroke();
  rrect(c, -hs + 5, -hs + 5, sz * 0.44, sz * 0.24, 4);
  c.fillStyle = 'rgba(255, 255, 255, 0.95)';
  c.fill();
  c.restore();
}

// Calibrated esophagus-to-pool cubic bezier stream strictly inside stomach_cavity_mask.png
function sampleCoffeeStream(u, impactY) {
  const omt = 1 - u;
  const x = omt * omt * omt * 448 + 3 * omt * omt * u * 468 + 3 * omt * u * u * 548 + u * u * u * 618;
  const y = omt * omt * omt * 420 + 3 * omt * omt * u * 565 + 3 * omt * u * u * 695 + u * u * u * impactY;
  return [x, y];
}

// Flowing iced-coffee pour, cream swirls, tumbling ice cubes, radial splash crown & 10 droplets
// strictly clipped below waterline & inside stomach_cavity_mask.png (qa_gates #22!)
function drawCoffeePourAndSplash(targetCtx, maskImg, cx, cy, dw, dh, localT, waveY, t) {
  if (localT < 0 || localT > 2.2) return;
  const impactX = 618;
  fluidCtx.save();
  fluidCtx.globalCompositeOperation = 'source-over';
  fluidCtx.clearRect(0, 0, W, H);

  // 1. Expanding creamy-espresso swirl dispersion STRICTLY BELOW rising liquid waterline waveY!
  if (localT >= 0.22) {
    const dt = localT - 0.22;
    const spread = eo(clamp(dt / 0.85, 0, 1));
    const fade = 1.0 - clamp((dt - 0.95) / 0.95, 0, 1);
    const rx = lerp(42, 340, spread);
    const ry = lerp(24, 150, spread);
    fluidCtx.save();
    fluidCtx.beginPath();
    fluidCtx.moveTo(0, waveY - 2);
    for (let x = 0; x <= W; x += 28) {
      fluidCtx.lineTo(x, waveY + Math.sin(x * 0.025 - t * 7.2) * 14);
    }
    fluidCtx.lineTo(W, H);
    fluidCtx.lineTo(0, H);
    fluidCtx.closePath();
    fluidCtx.clip();

    fluidCtx.globalAlpha = 0.90 * fade;
    const swG = fluidCtx.createRadialGradient(impactX, waveY + 42, 16, impactX, waveY + 58, rx);
    swG.addColorStop(0.0, '#4E2A14');
    swG.addColorStop(0.45, '#7E4D29');
    swG.addColorStop(0.76, '#C79A6B');
    swG.addColorStop(1.0, 'rgba(199, 154, 107, 0)');
    fluidCtx.fillStyle = swG;
    fluidCtx.beginPath();
    fluidCtx.ellipse(impactX, waveY + 52, rx, ry, 0.04, 0, Math.PI * 2);
    fluidCtx.fill();

    // Ribbons of swirling cream inside pool
    fluidCtx.strokeStyle = 'rgba(244, 218, 178, 0.78)';
    fluidCtx.lineWidth = 10 * fade;
    fluidCtx.lineCap = 'round';
    for (let r = -1; r <= 1; r++) {
      fluidCtx.beginPath();
      const oy = waveY + 40 + r * 28;
      const hw = rx * (0.56 - Math.abs(r) * 0.14);
      fluidCtx.moveTo(impactX - hw, oy + Math.sin(t * 7 + r) * 8);
      fluidCtx.quadraticCurveTo(impactX, oy + (r === 0 ? -16 : 16), impactX + hw, oy - Math.sin(t * 7 + r) * 8);
      fluidCtx.stroke();
    }
    fluidCtx.restore();
  }

  // 2. Flowing Iced-Coffee Stream
  if (localT < 1.38) {
    const uHead = clamp(localT / 0.26, 0, 1);
    const uTail = clamp((localT - 1.00) / 0.38, 0, 1);
    if (uHead > uTail + 0.02) {
      const steps = 22;
      const pts = [];
      for (let i = 0; i <= steps; i++) {
        const u = lerp(uTail, uHead, i / steps);
        const [px, py] = sampleCoffeeStream(u, waveY + 18);
        const wob = Math.sin(u * 14 - t * 24) * (3 + u * 4);
        pts.push([px + wob, py]);
      }
      const strokeStream = (color, width) => {
        fluidCtx.beginPath();
        pts.forEach(([px, py], i) => (i === 0 ? fluidCtx.moveTo(px, py) : fluidCtx.lineTo(px, py)));
        fluidCtx.strokeStyle = color;
        fluidCtx.lineWidth = width;
        fluidCtx.lineCap = 'round';
        fluidCtx.lineJoin = 'round';
        fluidCtx.stroke();
      };
      strokeStream(INK, 44);
      strokeStream('#5A3219', 36);
      strokeStream('#8A542E', 24);
      fluidCtx.save();
      fluidCtx.setLineDash([28, 22]);
      fluidCtx.lineDashOffset = -t * 280;
      strokeStream('#E8C99B', 8);
      fluidCtx.restore();
    }
  }

  // 3. Radial Splash Crown & 10 Parabolic Droplets
  if (localT >= 0.22 && localT < 1.45) {
    const dt = localT - 0.22;
    const crownP = clamp(dt / 0.45, 0, 1);
    const crownFade = 1.0 - clamp((dt - 0.32) / 0.55, 0, 1);

    if (crownFade > 0.02) {
      fluidCtx.save();
      fluidCtx.globalAlpha = crownFade;
      const ch = lerp(22, 118, eo(crownP)) * (1.0 - clamp((dt - 0.28) / 0.65, 0, 0.55));
      const cw = lerp(28, 134, eo(crownP));
      fluidCtx.beginPath();
      fluidCtx.moveTo(impactX - cw, waveY + 14);
      fluidCtx.quadraticCurveTo(impactX - cw * 0.95, waveY - ch * 0.72, impactX - cw * 0.62, waveY - ch);
      fluidCtx.quadraticCurveTo(impactX - cw * 0.36, waveY - ch * 0.26, impactX - cw * 0.16, waveY - ch * 0.78);
      fluidCtx.quadraticCurveTo(impactX, waveY - ch * 0.22, impactX + cw * 0.22, waveY - ch * 0.88);
      fluidCtx.quadraticCurveTo(impactX + cw * 0.42, waveY - ch * 0.30, impactX + cw * 0.70, waveY - ch * 0.96);
      fluidCtx.quadraticCurveTo(impactX + cw * 1.02, waveY - ch * 0.58, impactX + cw * 1.08, waveY + 14);
      fluidCtx.closePath();
      fluidCtx.fillStyle = '#6B3E21';
      fluidCtx.fill();
      fluidCtx.lineWidth = 5;
      fluidCtx.strokeStyle = INK;
      fluidCtx.stroke();
      fluidCtx.restore();
    }

    const drops = [
      { vx: -250, vy: -310, r: 15, c: '#5A3219' },
      { vx: -180, vy: -395, r: 12, c: '#E8C99B' },
      { vx: -120, vy: -280, r: 18, c: '#7A4826' },
      { vx: -55,  vy: -365, r: 11, c: '#E8C99B' },
      { vx: 22,   vy: -415, r: 13, c: '#5A3219' },
      { vx: 95,   vy: -345, r: 17, c: '#E8C99B' },
      { vx: 165,  vy: -405, r: 12, c: '#6B3E21' },
      { vx: 220,  vy: -305, r: 19, c: '#5A3219' },
      { vx: 290,  vy: -250, r: 14, c: '#C79A6B' },
      { vx: -295, vy: -215, r: 13, c: '#8A542E' },
    ];
    const gAcc = 860;
    const dropFade = 1.0 - clamp((dt - 0.55) / 0.65, 0, 1);
    if (dropFade > 0.02) {
      fluidCtx.save();
      fluidCtx.globalAlpha = dropFade;
      drops.forEach((d) => {
        const dx = impactX + d.vx * dt;
        const dy = waveY - 12 + d.vy * dt + 0.5 * gAcc * dt * dt;
        fluidCtx.beginPath();
        fluidCtx.arc(dx, dy, d.r, 0, Math.PI * 2);
        fluidCtx.fillStyle = d.c;
        fluidCtx.fill();
        fluidCtx.lineWidth = 4;
        fluidCtx.strokeStyle = INK;
        fluidCtx.stroke();
      });
      fluidCtx.restore();
    }
  }

  // 4. Three tumbling translucent ice cubes
  const cubes = [
    { t0: 0.08, landX: 555, sz: 34, spin: 7.5 },
    { t0: 0.24, landX: 695, sz: 38, spin: -6.5 },
    { t0: 0.44, landX: 622, sz: 31, spin: 8.2 },
  ];
  cubes.forEach((cb, i) => {
    const ct = localT - cb.t0;
    if (ct < 0 || ct > 1.55) return;
    let ix, iy, rot, alpha = 1.0;
    if (ct < 0.34) {
      const u = ct / 0.34;
      [ix, iy] = sampleCoffeeStream(u, waveY + 6);
      rot = ct * cb.spin;
    } else {
      const bt = ct - 0.34;
      const bp = eo(clamp(bt / 0.42, 0, 1));
      const [sx0] = sampleCoffeeStream(1.0, waveY + 6);
      ix = lerp(sx0, cb.landX, bp);
      iy = waveY + 8 - Math.abs(Math.sin(bt * 9.5)) * 26 * Math.exp(-bt * 2.2) + Math.sin(t * 6 + i) * 5;
      rot = 0.34 * cb.spin + bt * 1.4;
      alpha = 1.0 - clamp((bt - 0.65) / 0.55, 0, 1);
    }
    drawIceCube(fluidCtx, ix, iy, cb.sz, rot, alpha);
  });

  // 5. Fizzing foam bubbles rising across pool
  if (localT >= 0.36) {
    fluidCtx.save();
    for (let i = 0; i < 9; i++) {
      const ph = ((localT * 0.95 + i * 0.23) % 1);
      const bx = 370 + (i * 58) + Math.sin(t * 4 + i * 2) * 14;
      const by = waveY + 120 - ph * 118;
      fluidCtx.globalAlpha = Math.sin(ph * Math.PI) * 0.78;
      fluidCtx.fillStyle = i % 2 === 0 ? 'rgba(245, 224, 185, 0.92)' : 'rgba(235, 245, 160, 0.88)';
      fluidCtx.beginPath();
      fluidCtx.arc(bx, by, 7 + (i % 3) * 4, 0, Math.PI * 2);
      fluidCtx.fill();
      fluidCtx.lineWidth = 2.5;
      fluidCtx.strokeStyle = INK;
      fluidCtx.stroke();
    }
    fluidCtx.restore();
  }

  // Strictly clip ALL liquid/swirl/ice/droplet layers INSIDE stomach_cavity_mask.png!
  fluidCtx.globalCompositeOperation = 'destination-in';
  fluidCtx.drawImage(maskImg, cx - dw * 0.5, cy - dh * 0.5, dw, dh);
  fluidCtx.restore();

  targetCtx.save();
  targetCtx.drawImage(fluidLayer, 0, 0);
  targetCtx.restore();
}

// =========================================================================
// Scene 3: Evidence Exhibit #1 — Empty Stomach Acid Burn (L04 -> L05.t0)
// =========================================================================
function renderScene3(t) {
  const cam = evalCameraTrack([
    { t: L.L04.t0, zoom: 1.05, x: W * 0.5, y: H * 0.5 },
    { t: L.L04.t0 + 0.28, zoom: 1.02, x: W * 0.5, y: H * 0.5, ease: 'eo' },
    { t: L.L04.t0 + 2.2, zoom: 1.02, x: W * 0.5, y: H * 0.5 },
    // Clamped: at zoom=1.12, max |dx| = 1080*(1-1/1.12)*0.5 = 57.8 -> use +40!
    { t: L.L04.t0 + 2.55, zoom: 1.12, x: W * 0.5 + 40, y: H * 0.5 + 28, ease: 'eio' },
  ], t);

  const talkS = getMouthLevel(lipsync, 'stomach', t);
  const localT = t - L.L04.t0;
  const acidRise = eo(clamp((localT - 0.12) / 1.5, 0, 1));
  const waveY = lerp(1240, 915, acidRise);

  const iw = imgs.stomachBg.naturalWidth;
  const ih = imgs.stomachBg.naturalHeight;
  const sc = Math.max(W / iw, H / ih);
  const dw = iw * sc;
  const dh = ih * sc;

  withCamera(ctx, cam, () => {
    ctx.fillStyle = '#F5EEE0';
    ctx.fillRect(-120, -120, W + 240, H + 240);
    drawBgCover(ctx, imgs.stomachBg);

    const coffeeMix = 1.0 - clamp((localT - 0.55) / 1.45, 0, 1);
    drawMaskedFluid(ctx, imgs.stomachMask, waveY, t, {
      cx: W * 0.5, cy: H * 0.5, dw, dh,
      colorTop: coffeeMix > 0.35 ? '#9D6D3F' : '#CBD95B',
      colorMid: coffeeMix > 0.35 ? '#7E4D29' : '#B9B542',
      colorBot: coffeeMix > 0.2 ? '#5A3219' : '#8B5A2B',
      foamColor: coffeeMix > 0.35 ? 'rgba(244, 224, 190, 0.94)' : 'rgba(245, 250, 190, 0.90)',
      amp: 14 + (localT > 0.22 && localT < 1.35 ? 10 : 0),
      freq: 0.025,
      speed: 7.2,
      alpha: 0.92,
    });

    drawCoffeePourAndSplash(ctx, imgs.stomachMask, W * 0.5, H * 0.5, dw, dh, localT, waveY, t);

    const stingPulse = 0.55 + 0.45 * Math.sin(t * 16);
    if (acidRise > 0.25) {
      ctx.save();
      ctx.globalAlpha = stingPulse;
      drawShockLines(ctx, 290, 1085, t * 1.8, { radius: 66, count: 6, len: 24, color: RED_ALERT, lw: 6 });
      drawShockLines(ctx, 695, 1140, t * 2.1, { radius: 62, count: 6, len: 22, color: RED_ALERT, lw: 6 });
      ctx.restore();
    }

    const shakeX = Math.sin(t * 36) * 5;
    drawCartoonFace(ctx, {
      x: 690 + shakeX,
      y: 745,
      scale: 1.44,
      eyeGap: 52,
      mouthY: 42,
      mouth: talkS,
      expr: 'pain',
      ink: INK,
      inkStyle: 'hand_inked',
      eyeStyle: 'sclera',
      blush: false,
      t,
      seed: 31,
    });
  });

  // Screen-space EXHIBIT #1 minimalist badge (top-left safe zone!)
  ctx.save();
  const tagP = back(clamp(localT / 0.24, 0, 1), 1.8);
  ctx.translate(238, 198);
  ctx.scale(tagP, tagP);
  drawMinimalPill(ctx, 0, 0, 'EXHIBIT #1', {
    w: 344, h: 92, fill: RED_ALERT, textColor: CREAM, stroke: INK, lw: 6,
    font: '700 44px Kanit', shadowOffset: 6,
  });
  ctx.restore();
}

// =========================================================================
// Scene 4: OBJECTION! -> Witness Heart (121 BPM) -> GUILTY! Stamp (L05 -> L10.t0)
// =========================================================================
function renderScene4(t) {
  const cam = evalCameraTrack([
    // zoom=1.28 max |dx| = 1080*(1-1/1.28)*0.5 = 118.1 -> use +102 / -92!
    { t: L.L05.t0, zoom: 1.28, x: W * 0.5 + 102, y: H * 0.5 + 88 },
    { t: L.L06.t0, zoom: 1.28, x: W * 0.5 + 102, y: H * 0.5 + 88 },
    { t: L.L06.t0 + 0.26, zoom: 1.24, x: W * 0.5 - 92, y: H * 0.5 + 86, ease: 'eio' },
    { t: L.L07.t0, zoom: 1.24, x: W * 0.5 - 92, y: H * 0.5 + 86 },
    { t: L.L07.t0 + 0.24, zoom: 1.08, x: W * 0.5, y: H * 0.5 + 78, ease: 'eio' },
    { t: L.L08.t0, zoom: 1.08, x: W * 0.5, y: H * 0.5 + 78 },
    { t: L.L08.t0 + 0.26, zoom: 1.26, x: W * 0.5 + 96, y: H * 0.5 + 88, ease: 'eio' },
    { t: L.L09.t0, zoom: 1.26, x: W * 0.5 + 96, y: H * 0.5 + 88 },
    { t: L.L09.t0 + 0.24, zoom: 1.28, x: W * 0.5, y: H * 0.5 - 115, ease: 'eio' },
  ], t);

  const talkJ = getMouthLevel(lipsync, 'judge', t);
  const talkS = getMouthLevel(lipsync, 'stomach', t);
  const talkC = getMouthLevel(lipsync, 'coffee', t);
  const talkH = getMouthLevel(lipsync, 'heart', t);

  const inL07 = t >= L.L07.t0 && t < L.L08.t0;
  const inL08 = t >= L.L08.t0 && t < L.L09.t0;
  const inL09 = t >= L.L09.t0;
  const gavelSlam = (inL09 && t < L.L09.t0 + 0.24) ? 0.20 : 0.0;

  let exprCof = 'smirk';
  if (inL08) exprCof = 'worried';
  else if (inL09) exprCof = 'shock';

  withCamera(ctx, cam, () => {
    drawCourtroomStage(ctx, t, {
      talkJudge: talkJ,
      exprJudge: inL09 ? 'angry' : 'serious',
      gavelSwing: gavelSlam,
      judgeLook: t < L.L06.t0 ? [804, 1080] : (inL07 ? [W * 0.5, 1100] : [804, 1080]),
      talkStom: talkS,
      exprStom: t >= L.L06.t0 && t < L.L09.t0 ? 'angry' : 'happy',
      talkCof: talkC,
      exprCof,
      cofScale: inL08 ? 0.90 : 1.0,
      cofSweat: inL08 || inL09,
      showWitness: inL07,
      talkHeart: talkH,
      heartPop: inL07 ? (t - T_WITNESS_POP) / 0.26 : 0,
    });
  });

  // Screen-Space Giant "OBJECTION!" Comic Burst on L05 (sits cleanly above Judge Brain!)
  if (t >= T_OBJECTION && t < T_OBJECTION + 1.35) {
    const p = back(clamp((t - T_OBJECTION) / 0.18, 0, 1), 2.1);
    ctx.save();
    ctx.translate(540, 385);
    ctx.rotate(-0.05);
    ctx.scale(p, p);
    ctx.save();
    ctx.scale(1.10, 0.62);
    drawStarburst(ctx, 0, 0, 290, 200, 14, GOLD, INK, 9, 0.04);
    ctx.restore();
    ctx.font = '700 70px Kanit';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 13;
    ctx.strokeStyle = INK;
    ctx.strokeText('OBJECTION!', 0, 4);
    ctx.fillStyle = RED_ALERT;
    ctx.fillText('OBJECTION!', 0, 4);
    ctx.restore();
  }

  // Screen-Space 121 BPM ECG Plaque during L07 Witness Heart
  if (inL07) {
    drawHeartRatePlaque(ctx, t);
  }

  // Screen-Space CORTISOL ↑ Stress Plaque during L08
  if (inL08) {
    const bp = eo(clamp((t - L.L08.t0) / 1.4, 0, 1));
    drawCortisolPlaque(ctx, bp);
  }

  // Screen-Space Giant Crimson "GUILTY!" Stamp Slam during L09
  if (t >= T_VERDICT_SLAM) {
    const p = clamp((t - T_VERDICT_SLAM) / 0.22, 0, 1);
    drawComicStamp(ctx, W * 0.5, 540, 'GUILTY!', p, {
      angle: -0.10,
      color: '#C9302C',
      fontSize: 102,
      padX: 56,
      padY: 26,
    });
    if (p < 0.85) {
      drawShockLines(ctx, W * 0.5, 540, t, { radius: 245, count: 12, len: 46, color: GOLD, lw: 7 });
    }
  }
}

// =========================================================================
// Scene 5: Verdict Card + Universal Non-Desk Finale Host (Dr. Sam, L10 -> end)
// =========================================================================
function drawTipBreakfast(cx, cy, r) {
  const s = r / 76;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.fillStyle = '#E8F4E9';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, 0, 74, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Warm toast slice
  rrect(ctx, -36, -24, 72, 62, 16);
  cFillAndStroke(ctx, '#E9B96E', INK, 5.5);
  rrect(ctx, -26, -12, 52, 42, 10);
  ctx.fillStyle = '#FFF0CC';
  ctx.fill();
  rrect(ctx, -14, 0, 28, 22, 5);
  cFillAndStroke(ctx, GOLD, INK, 4);
  // Check badge
  ctx.fillStyle = EMERALD;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.arc(38, -32, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = CREAM;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(29, -32);
  ctx.lineTo(36, -24);
  ctx.lineTo(48, -39);
  ctx.stroke();
  ctx.restore();
}

function drawTipWater(cx, cy, r) {
  const s = r / 76;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.fillStyle = '#E5F2FA';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, 0, 74, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-28, -34);
  ctx.lineTo(28, -34);
  ctx.lineTo(20, 42);
  ctx.lineTo(-20, 42);
  ctx.closePath();
  cFillAndStroke(ctx, CREAM, INK, 5.5);

  ctx.beginPath();
  ctx.moveTo(-23, -4);
  ctx.lineTo(23, -4);
  ctx.lineTo(17, 37);
  ctx.lineTo(-17, 37);
  ctx.closePath();
  ctx.fillStyle = '#68B6E5';
  ctx.fill();

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-12, 8);
  ctx.lineTo(-10, 28);
  ctx.stroke();
  ctx.restore();
}

function drawTipWait1Hour(cx, cy, r) {
  const s = r / 76;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.fillStyle = '#FDF1D6';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, 0, 74, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = CREAM;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.arc(0, 4, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = SUN_AMBER;
  ctx.beginPath();
  ctx.arc(-32, -32, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(32, -32, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = SUN_AMBER;
  ctx.lineWidth = 6.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 4);
  ctx.lineTo(0, -24);
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.beginPath();
  ctx.moveTo(0, 4);
  ctx.lineTo(20, -6);
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(0, 4, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function renderScene5(t) {
  // Locked static tripod (zoom: 1.00) per Universal Non-Desk Finale Host Standard
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);
  const bgG = ctx.createRadialGradient(W * 0.5, 520, 80, W * 0.5, 760, 1100);
  bgG.addColorStop(0, '#FFFDF8');
  bgG.addColorStop(1, '#EADEC8');
  ctx.fillStyle = bgG;
  ctx.fillRect(0, 0, W, H);

  // TOP HALF: Dark Walnut-Ink Courtroom Verdict Card (y=162..715)
  const cardP = back(clamp((t - L.L10.t0) / 0.28, 0, 1), 1.6);
  ctx.save();
  ctx.translate(W * 0.5, 440);
  ctx.scale(cardP, cardP);
  rrect(ctx, -470, -275, 940, 550, 40);
  cFillAndStroke(ctx, '#2C2126', INK, 10);
  rrect(ctx, -444, -249, 888, 498, 28);
  ctx.lineWidth = 4;
  ctx.strokeStyle = GOLD;
  ctx.stroke();

  ctx.font = '700 72px Kanit';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 12;
  ctx.strokeStyle = INK;
  ctx.strokeText('VERDICT: GUILTY!', 0, -166);
  ctx.fillStyle = RED_ALERT;
  ctx.fillText('VERDICT: GUILTY!', 0, -166);

  // Defeated Coffee Defendant left vs Happy Stomach & Heart right
  drawCoffeeActor(ctx, -235, 86, 300, t, { expr: 'resigned', rot: -0.14, dizzy: true, seed: 41 });
  drawStomachActor(ctx, 130, 84, 280, t, { expr: 'happy', lookAt: [-235, 86], seed: 31 });
  drawHeartActor(ctx, 325, 118, 200, t, { expr: 'happy', lookAt: [130, 84], seed: 51 });
  ctx.restore();

  // LOWER BAND (y=750..1395): Soft painterly mint watercolor wash + FREE Half-Body Dr. Sam!
  const talkDoc = getMouthLevel(lipsync, 'doctor', t);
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

  // Offscreen half-body Dr. Sam bust with vertical bottom fade cleared ALL THE WAY TO H!
  docBustCtx.save();
  docBustCtx.globalCompositeOperation = 'source-over';
  docBustCtx.clearRect(0, 0, W, H);
  const bustH = 790;
  const bustW = bustH * (imgs.doctor.naturalWidth / imgs.doctor.naturalHeight);
  const bustCx = 238;
  const bustCy = 1140 + Math.sin(t * 2.4) * 4;
  const dRect = { x: bustCx - bustW * 0.5, y: bustCy - bustH * 0.5, w: bustW, h: bustH };
  drawSprite(docBustCtx, imgs.doctor, bustCx, bustCy, bustW, bustH);
  drawAnchoredFace(docBustCtx, dRect, anchors.doctor, {
    mouth: talkDoc,
    expr: t >= L.L11.t0 ? 'happy' : 'worried',
    lookAt: [748, 1005],
    t,
    seed: 13,
  });
  docBustCtx.globalCompositeOperation = 'destination-out';
  const fadeG = docBustCtx.createLinearGradient(0, 1275, 0, 1395);
  fadeG.addColorStop(0.0, 'rgba(0,0,0,0)');
  fadeG.addColorStop(1.0, 'rgba(0,0,0,1)');
  docBustCtx.fillStyle = fadeG;
  docBustCtx.fillRect(0, 1270, W, H - 1270);
  docBustCtx.restore();
  ctx.drawImage(docBustCanvas, 0, 0);

  // Right (cx=748, cy=1000, r=144): 1-by-1 Giant Spotlight Icons!
  let activeTip = null;
  if (t >= T_TIP3) {
    activeTip = { t0: T_TIP3, r: 144, label: 'WAIT 1 HR', size: 58, color: SUN_AMBER, draw: drawTipWait1Hour };
  } else if (t >= T_TIP2) {
    activeTip = { t0: T_TIP2, r: 144, label: 'SIP WATER', size: 58, color: WATER_BLUE, draw: drawTipWater };
  } else if (t >= T_TIP1) {
    activeTip = { t0: T_TIP1, r: 144, label: 'EAT FIRST', size: 58, color: EMERALD, draw: drawTipBreakfast };
  } else {
    const lp = clamp((t - L.L10.t0) / 0.3, 0, 1);
    ctx.save();
    ctx.globalAlpha = lp;
    drawMinimalCard(ctx, 748 - 178, 1015 - 104, 356, 208, 30, {
      fill: CREAM, stroke: INK, lw: 6, shadowOffset: 6,
    });
    ctx.font = '700 40px Kanit';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = COFFEE_BROWN;
    ctx.fillText('COFFEE IS FINE', 748, 985);
    ctx.fillStyle = RED_ALERT;
    ctx.font = '700 36px Kanit';
    ctx.fillText('NOT ON EMPTY!', 748, 1052);
    ctx.restore();
  }

  // CRITICAL: icon text labels drawn OUTSIDE ctx.scale(r / 76, r / 76)!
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
    ctx.restore();

    // Unscaled bold label right below giant icon (kept safe above y=1436 captions)
    ctx.save();
    ctx.globalAlpha = clamp((t - activeTip.t0) / 0.14, 0, 1);
    ctx.font = `700 ${activeTip.size}px Kanit`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 12;
    ctx.strokeStyle = CREAM;
    ctx.strokeText(activeTip.label, 748, 1000 + activeTip.r + 64);
    ctx.fillStyle = activeTip.color;
    ctx.fillText(activeTip.label, 748, 1000 + activeTip.r + 64);
    ctx.restore();
  }
}

// =========================================================================
// Main Render Loop
// =========================================================================
window.render = function render(t) {
  ctx.clearRect(0, 0, W, H);
  if (t < L.L02.t0) {
    renderScene1(t);
  } else if (t < L.L04.t0) {
    renderScene2(t);
  } else if (t < L.L05.t0) {
    renderScene3(t);
  } else if (t < L.L10.t0) {
    renderScene4(t);
  } else {
    renderScene5(t);
  }

  drawPaperOverlay(ctx, { alpha: 0.20, seed: 42 });

  // Always-on 9:16 Safe-Zone Pop Captions (0:00 -> end)
  drawPopCaption(ctx, timing, t, {
    y: H * 0.748,
    x: 490,
    maxW: 740,
    size: 66,
    stroke: INK,
  });
};

// High-impact Viral 9:16 Courtroom Cover Thumbnail
window.drawCover = function drawCover(c) {
  c.save();
  drawBgCover(c, imgs.courtBg);
  c.fillStyle = 'rgba(255,248,236,0.22)';
  c.fillRect(0, 0, W, H);

  drawJudgeActor(c, W * 0.5, 620, 315, 0, { expr: 'angry', lookAt: [W * 0.5, 1080] });
  c.drawImage(benchFgCanvas, 0, 0);

  drawStomachActor(c, 285, 1000, 460, 0, { expr: 'angry', lookAt: [785, 980] });
  drawCoffeeActor(c, 790, 985, 470, 0, { expr: 'shock', lookAt: [285, 1000] });

  // Giant crimson verdict stamp
  drawComicStamp(c, W * 0.5, 760, 'GUILTY!', 1.0, {
    angle: -0.09, color: '#C9302C', fontSize: 92, padX: 46, padY: 20,
  });

  // Top Headline Pill
  drawMinimalCard(c, 68, 148, 944, 178, 36, {
    fill: GOLD, stroke: INK, lw: 8, shadowOffset: 8,
  });
  c.font = '700 62px Kanit';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineWidth = 9;
  c.strokeStyle = INK;
  c.strokeText('STOMACH SUES ICED COFFEE!', W * 0.5, 238);
  c.fillStyle = RED_ALERT;
  c.fillText('STOMACH SUES ICED COFFEE!', W * 0.5, 238);

  // Safe Bottom Pill (y <= 1385)
  drawMinimalPill(c, W * 0.5, 1340, 'Empty-Stomach Coffee Trial', {
    w: 780, h: 86, fill: INK, textColor: GOLD, stroke: CREAM, lw: 6,
    font: '700 42px Kanit', shadowOffset: 0,
  });

  drawPaperOverlay(c, { alpha: 0.16, seed: 42 });
  c.restore();
};

window.SHOTLIST = function SHOTLIST() {
  return [
    { name: 'cold_open_office', t: 1.4 },
    { name: 'court_gavel_open', t: T_GAVEL_OPEN + 0.16 },
    { name: 'stomach_accuse', t: L.L03.t0 + 1.5 },
    { name: 'exhibit1_pour', t: L.L04.t0 + 0.65 },
    { name: 'exhibit1_acid', t: L.L04.t0 + 2.2 },
    { name: 'coffee_objection', t: T_OBJECTION + 0.22 },
    { name: 'witness_heart_bpm', t: L.L07.t0 + 1.3 },
    { name: 'coffee_cortisol', t: L.L08.t0 + 1.5 },
    { name: 'verdict_stamp', t: T_VERDICT_SLAM + 0.24 },
    { name: 'finale_tip1', t: T_TIP1 + 0.45 },
    { name: 'finale_tip2', t: T_TIP2 + 0.45 },
    { name: 'finale_tip3', t: T_TIP3 + 0.45 },
  ];
};

window.READY = true;
