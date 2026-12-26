// Comic Health - Eng — EP 06: "Why Does Rice Shoot Up Your Nose When You Laugh?"
// Format G: BODY_MYSTERY (Dining Cold Open + 3D Detective Study + Throat Cutaway Reenactment + CASE CLOSED! + Non-Desk Finale + Loop)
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
import { drawShockLines, drawSpeechSquash, samplePolyline } from '/fx.js';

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
const WALNUT_DARK = '#2C2126';
const CRIMSON = '#D0312D';
const YARN_RED = '#C83B2E';
const WIND_BLUE = '#58A8D8';
const RICE_CREAM = '#FAF5E8';
const RICE_EDGE = '#D8C7A4';

await loadFonts('/fonts/');
const timing = await loadJson('/episode/build/dialogue_timing.json');
const lipsync = await loadJson('/episode/build/lipsync.json');
const anchors = await loadJson('/channel-assets/cast/anchors.json');

const imgs = await loadAssets({
  diningBg: '/channel-assets/dining_table_bg.png',
  guyRice: '/episode/assets/guy_rice_sneeze.png',
  boardBg: '/episode/assets/detective_board_bg.png',
  throatBg: '/style-assets/organs/throat_nasal_cutaway.png',
  detectiveBrain: '/episode/assets/detective_brain.png',
  riceWitness: '/episode/assets/rice_witness.png',
  uvulaGuard: '/episode/assets/uvula_gatekeeper.png',
  doctor: '/channel-assets/cast/doctor.png',
});

const DUR = Number(timing.dur || 55.0);
const L = Object.fromEntries((timing.lines || []).map((l) => [l.id, l]));

// Exact faster-whisper aligned comedic beat offsets directly on stitched vo.wav
const T_COUGH = L.L01.t0 + 2.35;       // "Ack—" -> choke puff + nose rice launch!
const T_BLAST_POP = L.L01.t0 + 3.88;   // "shoot out my nose?!" -> second blast!
const T_X1 = L.L04.t0 + 2.81;          // "Ruled out!" on suspect #1
const T_X2 = L.L05.t0 + 2.90;          // "Ruled out too!" on suspect #2
const T_GATE_CLOSE = L.L06.t0 + 2.23;  // "soft palate and uvula slam the nasal door shut."
const T_WIND_START = L.L07.t0 + 2.41;  // "laughed mid-bite, and lung air blasted straight up!"
const T_GATE_BLOW = L.L08.t0 + 0.31;   // "nasal trapdoor flew wide open"
const T_RICE_ROCKET = L.L08.t0 + 2.57; // "rice grain rocketed up the express lane!"
const T_CASE_CLOSED = L.L09.t0 + 4.62; // "Case closed!"
const T_TIP1 = L.L11.t0 + 0.89;        // "Blow gently one side"
const T_TIP2 = L.L11.t0 + 2.35;        // "skip talking while chewing"
const T_TIP3 = L.L11.t0 + 3.89;        // "swallow before laughing"

// Scene cut boundaries
const T_S2 = L.L02.t0; // Detective board HQ
const T_S3 = L.L06.t0; // Throat-nasal cross-section reenactment
const T_S4 = L.L09.t0; // Case closed reveal back on detective board
const T_S5 = L.L10.t0; // Dossier card + universal non-desk finale host

// ===== PIL-Calibrated Blank-Face Anchors (Western sclera eyes, blush: false) =====
// guy_rice_sneeze.png (864x1152) — Max facing LEFT, nose tip (0.544, 0.415), fork rice (0.391, 0.482)
const GUY_RICE_ANCHOR = {
  mode: 'human',
  ink: INK,
  inkStyle: 'hand_inked',
  eyeStyle: 'sclera',
  blush: false,
  hasGlasses: false,
  eyeMidU: 0.610,
  eyeMidV: 0.360,
  eyeGapU: 0.112,
  eyeRxU: 0.025,
  eyeRyU: 0.023,
  browYU: -0.045,
  browWU: 0.027,
  browThick: 1.40,
  mouthXU: -0.025,
  mouthYU: 0.118,
  mouthScale: 0.86,
  lwU: 0.0046,
};

// detective_brain.png (1024x1024)
const BRAIN_ANCHOR = {
  mode: 'mascot',
  ink: INK,
  inkStyle: 'hand_inked',
  eyeStyle: 'sclera',
  blush: false,
  eyeMidU: 0.480,
  eyeMidV: 0.455,
  eyeGapU: 0.155,
  eyeRxU: 0.028,
  eyeRyU: 0.026,
  browYU: -0.056,
  browWU: 0.032,
  browThick: 1.65,
  mouthXU: 0.0,
  mouthYU: 0.090,
  mouthScale: 0.96,
  lwU: 0.0048,
};

// rice_witness.png (1024x1024)
const RICE_ANCHOR = {
  mode: 'mascot',
  ink: INK,
  inkStyle: 'hand_inked',
  eyeStyle: 'sclera',
  blush: false,
  eyeMidU: 0.495,
  eyeMidV: 0.415,
  eyeGapU: 0.145,
  eyeRxU: 0.028,
  eyeRyU: 0.026,
  browYU: -0.054,
  browWU: 0.030,
  browThick: 1.50,
  mouthXU: 0.0,
  mouthYU: 0.092,
  mouthScale: 0.92,
  lwU: 0.0048,
};

// uvula_gatekeeper.png (1024x1024) — face cleanly between cap brim (v=0.25) and whistle lanyard (v=0.49)
const UVULA_ANCHOR = {
  mode: 'mascot',
  ink: INK,
  inkStyle: 'hand_inked',
  eyeStyle: 'sclera',
  blush: false,
  eyeMidU: 0.498,
  eyeMidV: 0.375,
  eyeGapU: 0.138,
  eyeRxU: 0.026,
  eyeRyU: 0.024,
  browYU: -0.048,
  browWU: 0.028,
  browThick: 1.50,
  mouthXU: 0.0,
  mouthYU: 0.074,
  mouthScale: 0.80,
  lwU: 0.0046,
};

// Throat-nasal cutaway calibrated 1080x1920 paths (identical pixel layout to style asset)
const FLAP_PIVOT = { x: 492, y: 1034 };
const FLAP_CLOSED = { x: 584, y: 986 };
const FLAP_OPEN = { x: 536, y: 1126 };

const SWALLOW_PATH = [
  [240, 1082],
  [370, 1064],
  [485, 1068],
  [578, 1112],
  [605, 1215],
  [635, 1345],
  [668, 1495],
];

const WIND_PATH = [
  [568, 1510],
  [542, 1380],
  [554, 1225],
  [582, 1105],
  [596, 1020],
  [578, 960],
  [445, 932],
  [280, 934],
  [145, 954],
  [30, 898],
];

const NOSE_EXPRESSWAY = [
  [360, 1068],
  [495, 1068],
  [586, 1030],
  [576, 958],
  [445, 932],
  [280, 934],
  [150, 954],
  [-30, 888],
];

// Build source-over union mask for Western dining_table_bg.png foreground
// PIL-calibrated: light-oak table back edge y=1336 (v=0.6958) + right clear water glass
const tableFgCanvas = document.createElement('canvas');
tableFgCanvas.width = W;
tableFgCanvas.height = H;
{
  const g = tableFgCanvas.getContext('2d');
  drawBgCover(g, imgs.diningBg, { scale: 1.0 });
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = W;
  maskCanvas.height = H;
  const mg = maskCanvas.getContext('2d');
  mg.fillStyle = '#000';
  // 1) Full oak tabletop below back edge y=1336
  mg.fillRect(0, 1336, W, H - 1336);
  // 2) Clear water glass rising above table back edge (PIL-measured contour in 1080x1920)
  mg.beginPath();
  mg.moveTo(849, 1228);
  mg.lineTo(1011, 1228);
  mg.lineTo(999, 1344);
  mg.lineTo(860, 1344);
  mg.closePath();
  mg.fill();
  mg.beginPath();
  mg.ellipse(930, 1228, 81, 19, 0, 0, Math.PI * 2);
  mg.fill();
  g.globalCompositeOperation = 'destination-in';
  g.drawImage(maskCanvas, 0, 0);
  g.globalCompositeOperation = 'source-over';
}

// Reusable offscreen canvas for Free Half-Body Dr. Sam Bust (Universal Non-Desk Finale Host Standard)
const docBustCanvas = document.createElement('canvas');
docBustCanvas.width = W;
docBustCanvas.height = H;

// ===== Camera Tracks (Motivated, Held-Still, Strictly Pan-Clamped) =====
const CAM_S1 = [
  { t: L.L01.t0, x: W * 0.5, y: H * 0.5, zoom: 1.04 },
  { t: L.L01.t0 + 0.55, x: W * 0.5, y: H * 0.49, zoom: 1.08 },
  { t: T_COUGH - 0.08, x: W * 0.5, y: H * 0.49, zoom: 1.08 },
  { t: T_COUGH + 0.14, x: W * 0.5 - 24, y: H * 0.46, zoom: 1.20 },
  { t: T_BLAST_POP - 0.12, x: W * 0.5 - 24, y: H * 0.46, zoom: 1.20 },
  { t: T_BLAST_POP + 0.12, x: W * 0.5 - 16, y: H * 0.46, zoom: 1.14 },
  { t: T_S2, x: W * 0.5 - 16, y: H * 0.46, zoom: 1.14 },
];

const CAM_S2 = [
  { t: T_S2, x: W * 0.5, y: H * 0.5, zoom: 1.02 },
  { t: L.L02.t0 + 0.35, x: W * 0.5, y: H * 0.5, zoom: 1.00 },
  { t: L.L03.t0 - 0.05, x: W * 0.5, y: H * 0.5, zoom: 1.00 },
  { t: L.L03.t0 + 0.24, x: W * 0.5 + 22, y: H * 0.50, zoom: 1.06 },
  { t: L.L04.t0 - 0.06, x: W * 0.5 + 22, y: H * 0.50, zoom: 1.06 },
  { t: L.L04.t0 + 0.22, x: W * 0.5 - 18, y: H * 0.48, zoom: 1.05 },
  { t: L.L05.t0 - 0.06, x: W * 0.5 - 18, y: H * 0.48, zoom: 1.05 },
  { t: L.L05.t0 + 0.22, x: W * 0.5, y: H * 0.48, zoom: 1.04 },
  { t: T_S3, x: W * 0.5, y: H * 0.48, zoom: 1.04 },
];

const CAM_S3 = [
  { t: T_S3, x: W * 0.5, y: H * 0.5, zoom: 1.02 },
  { t: L.L06.t0 + 0.30, x: W * 0.5, y: H * 0.5, zoom: 1.06 },
  { t: L.L07.t0 - 0.05, x: W * 0.5, y: H * 0.5, zoom: 1.06 },
  { t: L.L07.t0 + 0.25, x: W * 0.5 + 24, y: H * 0.53, zoom: 1.14 },
  { t: L.L08.t0 - 0.05, x: W * 0.5 + 24, y: H * 0.53, zoom: 1.14 },
  { t: L.L08.t0 + 0.24, x: W * 0.5 - 12, y: H * 0.49, zoom: 1.05 },
  { t: T_S4, x: W * 0.5 - 12, y: H * 0.49, zoom: 1.05 },
];

const CAM_S4 = [
  { t: T_S4, x: W * 0.5, y: H * 0.5, zoom: 1.00 },
  { t: T_CASE_CLOSED - 0.10, x: W * 0.5, y: H * 0.5, zoom: 1.02 },
  { t: T_CASE_CLOSED + 0.12, x: W * 0.5, y: H * 0.49, zoom: 1.06 },
  { t: T_S5, x: W * 0.5, y: H * 0.49, zoom: 1.06 },
];

// ===== Shared Helper Drawers =====
function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
}

function drawShadowOval(c, cx, cy, rx, ry, alpha = 0.22) {
  c.save();
  c.fillStyle = `rgba(31, 28, 26, ${alpha})`;
  c.beginPath();
  c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

function drawStarburst(c, cx, cy, rOuter, rInner, points, fill, stroke = INK, lw = 7) {
  c.save();
  c.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const rad = i % 2 === 0 ? rOuter : rInner;
    const ang = (i * Math.PI) / points - Math.PI / 2;
    const px = cx + Math.cos(ang) * rad;
    const py = cy + Math.sin(ang) * rad;
    if (i === 0) c.moveTo(px, py);
    else c.lineTo(px, py);
  }
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  if (lw > 0) {
    c.lineWidth = lw;
    c.strokeStyle = stroke;
    c.lineJoin = 'round';
    c.stroke();
  }
  c.restore();
}

function drawDizzyStars(c, cx, cy, rx, t, count = 3) {
  c.save();
  for (let i = 0; i < count; i++) {
    const ang = t * 4.2 + (i * Math.PI * 2) / count;
    const px = cx + Math.cos(ang) * rx;
    const py = cy + Math.sin(ang) * (rx * 0.28);
    drawStarburst(c, px, py, 16, 7, 5, GOLD, INK, 3);
  }
  c.restore();
}

function drawMiniRiceGrain(c, cx, cy, scale = 1, rot = 0, scared = false) {
  c.save();
  c.translate(cx, cy);
  c.rotate(rot);
  c.scale(scale, scale);
  c.fillStyle = RICE_CREAM;
  c.strokeStyle = INK;
  c.lineWidth = 4.2;
  c.beginPath();
  c.ellipse(0, 0, 17, 29, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.fillStyle = RICE_EDGE;
  c.beginPath();
  c.ellipse(5, 4, 8, 19, 0.1, 0, Math.PI * 2);
  c.globalAlpha = 0.45;
  c.fill();
  c.globalAlpha = 1;
  if (scared) {
    // Cute panicked rice-grain face: wide separated eyes + tiny worried mouth + motion tuft
    c.fillStyle = INK;
    c.beginPath(); c.arc(-6, -7, 3.0, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(6, -7, 3.0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = INK; c.lineWidth = 2.6;
    c.beginPath(); c.ellipse(0, 6, 4.6, 5.8, 0, 0, Math.PI * 2); c.stroke();
    // Little waving arms back
    c.lineCap = 'round';
    c.beginPath(); c.moveTo(-16, -2); c.lineTo(-24, -10); c.stroke();
    c.beginPath(); c.moveTo(16, -2); c.lineTo(24, -10); c.stroke();
  }
  c.restore();
}

// Opaque union sneeze/smoke puff (scale-fade out, NEVER per-circle globalAlpha!)
function drawSneezePuff(c, cx, cy, p, dirX = -1, dirY = -0.35) {
  if (p <= 0 || p >= 1) return;
  const pop = p < 0.22 ? eo(p / 0.22) : Math.max(0.01, 1 - ei((p - 0.22) / 0.78));
  c.save();
  const dist = eo(p) * 165;
  const baseR = lerp(18, 44, eo(p)) * pop;
  const puffs = [
    { ox: dist * 0.50, oy: dist * -0.06, r: baseR * 0.86 },
    { ox: dist * 0.85, oy: dist * 0.12, r: baseR * 0.70 },
    { ox: dist * 1.15, oy: dist * -0.18, r: baseR * 0.54 },
  ];
  c.fillStyle = INK;
  for (const pf of puffs) {
    c.beginPath();
    c.arc(cx + pf.ox * dirX, cy + pf.oy + dist * dirY, pf.r + 5, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = CREAM;
  for (const pf of puffs) {
    c.beginPath();
    c.arc(cx + pf.ox * dirX, cy + pf.oy + dist * dirY, pf.r, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

function drawBadgePill(c, text, cx, cy, bg, fg = CREAM, size = 34, px = 26, h = 62) {
  drawMinimalPill(c, cx, cy, text, {
    h,
    fill: bg,
    textColor: fg,
    stroke: INK,
    lw: 5,
    font: `800 ${size}px Kanit, sans-serif`,
    padX: px,
    shadowOffset: 5,
    shadowColor: 'rgba(31,28,26,0.22)',
  });
}

function drawPolaroidCard(c, cx, cy, w, h, opts = {}) {
  const {
    rot = 0, tag = '#1', label = '', iconFn = null,
    crossP = 0, glowGold = false, revealed = false, revealT = 0,
    scale = 1.0, dim = 0.0,
  } = opts;
  c.save();
  c.translate(cx, cy);
  c.rotate(rot);
  c.scale(scale, scale);

  // Drop shadow
  c.fillStyle = 'rgba(31,28,26,0.28)';
  rr(c, -w * 0.5 + 7, -h * 0.5 + 10, w, h, 14); c.fill();

  // Optional gold suspect spotlight glow
  if (glowGold) {
    c.save();
    c.strokeStyle = GOLD;
    c.lineWidth = 16;
    rr(c, -w * 0.5 - 5, -h * 0.5 - 5, w + 10, h + 10, 18); c.stroke();
    c.restore();
  }

  // Polaroid card frame
  c.fillStyle = CREAM;
  c.strokeStyle = INK;
  c.lineWidth = 6;
  rr(c, -w * 0.5, -h * 0.5, w, h, 13); c.fill(); c.stroke();

  // Inner photo box
  const pad = 13;
  const imgH = h - 86;
  c.fillStyle = revealed ? '#FBE3DA' : glowGold ? '#FFF4C8' : '#ECE3D3';
  c.strokeStyle = INK;
  c.lineWidth = 4;
  rr(c, -w * 0.5 + pad, -h * 0.5 + pad + 18, w - pad * 2, imgH, 8); c.fill(); c.stroke();

  if (iconFn) {
    c.save();
    c.translate(0, -h * 0.5 + pad + 18 + imgH * 0.5);
    c.scale(w / 254, w / 254);
    iconFn(c, revealT);
    c.restore();
  }

  // Tag pill at top center (cleanly visible, thumbtack sits ABOVE it!)
  c.fillStyle = glowGold || revealed ? CRIMSON : '#3E3630';
  c.strokeStyle = INK;
  c.lineWidth = 4;
  rr(c, -42, -h * 0.5 - 10, 84, 36, 18); c.fill(); c.stroke();
  c.fillStyle = CREAM;
  c.font = '800 24px Kanit, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(tag, 0, -h * 0.5 + 9);

  // Red thumbtack cleanly ABOVE tag pill so #1/#2/#3 stay 100% readable
  c.fillStyle = '#D93829';
  c.strokeStyle = INK;
  c.lineWidth = 3.5;
  c.beginPath(); c.arc(0, -h * 0.5 - 23, 11, 0, Math.PI * 2); c.fill(); c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.6)';
  c.beginPath(); c.arc(-3, -h * 0.5 - 26, 3.5, 0, Math.PI * 2); c.fill();

  // Bottom label
  c.fillStyle = INK;
  c.font = '800 26px Kanit, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(label, 0, h * 0.5 - 32);

  // Double red marker X cross-out slash + RULED OUT! pill
  if (crossP > 0) {
    const p1 = clamp(crossP / 0.5, 0, 1);
    const p2 = clamp((crossP - 0.45) / 0.55, 0, 1);
    const xr = w * 0.36;
    const yr = h * 0.32;
    c.save();
    c.lineCap = 'round';
    c.strokeStyle = 'rgba(255,253,247,0.82)';
    c.lineWidth = 24;
    if (p1 > 0) {
      c.beginPath();
      c.moveTo(-xr, -yr);
      c.lineTo(lerp(-xr, xr, eo(p1)), lerp(-yr, yr, eo(p1)));
      c.stroke();
    }
    if (p2 > 0) {
      c.beginPath();
      c.moveTo(xr, -yr);
      c.lineTo(lerp(xr, -xr, eo(p2)), lerp(-yr, yr, eo(p2)));
      c.stroke();
    }
    c.strokeStyle = CRIMSON;
    c.lineWidth = 15;
    if (p1 > 0) {
      c.beginPath();
      c.moveTo(-xr, -yr);
      c.lineTo(lerp(-xr, xr, eo(p1)), lerp(-yr, yr, eo(p1)));
      c.stroke();
    }
    if (p2 > 0) {
      c.beginPath();
      c.moveTo(xr, -yr);
      c.lineTo(lerp(xr, -xr, eo(p2)), lerp(-yr, yr, eo(p2)));
      c.stroke();
    }
    if (crossP > 0.72) {
      const sp = back(clamp((crossP - 0.72) / 0.28, 0, 1));
      c.save();
      c.scale(sp, sp);
      c.rotate(-0.14);
      drawBadgePill(c, 'RULED OUT!', 0, 10, CRIMSON, CREAM, 22, 16, 44);
      c.restore();
    }
    c.restore();
  }

  // Soft warm-grey dim overlay when card is inactive
  if (dim > 0.01) {
    c.fillStyle = `rgba(62, 52, 42, ${clamp(dim, 0, 0.55)})`;
    rr(c, -w * 0.5 - 2, -h * 0.5 - 2, w + 4, h + 4, 14); c.fill();
  }
  c.restore();
}

function drawSuspect1Icon(c) {
  c.save();
  c.lineCap = 'round'; c.lineJoin = 'round';
  // Top nose profile
  c.fillStyle = '#F2C1A8'; c.strokeStyle = INK; c.lineWidth = 5;
  c.beginPath();
  c.moveTo(-18, -72);
  c.quadraticCurveTo(-52, -32, -46, -14);
  c.quadraticCurveTo(-24, -6, 12, -16);
  c.lineTo(12, -72);
  c.closePath();
  c.fill(); c.stroke();
  c.fillStyle = INK;
  c.beginPath(); c.ellipse(-26, -24, 6, 4.5, 0.2, 0, Math.PI * 2); c.fill();

  // Bottom mouth
  c.fillStyle = '#E87E78'; c.strokeStyle = INK; c.lineWidth = 5;
  c.beginPath(); c.ellipse(-8, 52, 42, 22, 0, 0, Math.PI * 2); c.fill(); c.stroke();
  c.fillStyle = '#C94E4A';
  c.beginPath(); c.ellipse(-8, 54, 24, 10, 0, 0, Math.PI * 2); c.fill();

  // Jagged red leak connecting nose <-> mouth
  c.strokeStyle = CRIMSON; c.lineWidth = 7;
  c.beginPath();
  c.moveTo(-10, -10); c.lineTo(6, 6); c.lineTo(-16, 18); c.lineTo(0, 32);
  c.stroke();

  // Yellow ? badge
  c.fillStyle = GOLD; c.strokeStyle = INK; c.lineWidth = 4.5;
  c.beginPath(); c.arc(48, -22, 24, 0, Math.PI * 2); c.fill(); c.stroke();
  c.fillStyle = INK; c.font = '900 32px Kanit, sans-serif';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('?', 48, -20);
  c.restore();
}

function drawSuspect2Icon(c) {
  c.save();
  c.lineCap = 'round'; c.lineJoin = 'round';
  // Esophagus tube
  c.fillStyle = '#F2C1A8'; c.strokeStyle = INK; c.lineWidth = 5;
  rr(c, -30, -68, 60, 140, 16); c.fill(); c.stroke();
  // Chunky dark red blockage plug
  c.fillStyle = CRIMSON; c.strokeStyle = INK; c.lineWidth = 4.5;
  c.beginPath(); c.ellipse(0, 14, 28, 22, 0, 0, Math.PI * 2); c.fill(); c.stroke();
  c.strokeStyle = CREAM; c.lineWidth = 6;
  c.beginPath(); c.moveTo(-12, 14); c.lineTo(12, 14); c.stroke();
  // Bouncing white rice grain
  drawMiniRiceGrain(c, 0, -32, 0.72, -0.35, true);
  c.strokeStyle = CRIMSON; c.lineWidth = 6;
  c.beginPath(); c.moveTo(-36, -12); c.quadraticCurveTo(-56, -42, -32, -62); c.stroke();
  c.beginPath(); c.moveTo(-44, -56); c.lineTo(-30, -64); c.lineTo(-28, -48); c.stroke();
  c.restore();
}

function drawSuspect3MysteryIcon(c) {
  c.fillStyle = '#3B2F34'; c.strokeStyle = INK; c.lineWidth = 5;
  rr(c, -52, -68, 104, 136, 12); c.fill(); c.stroke();
  c.fillStyle = GOLD;
  c.font = '900 96px Kanit, sans-serif';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('?', 0, 6);
}

function drawSuspect3RevealedIcon(c, t) {
  c.strokeStyle = WIND_BLUE; c.lineWidth = 7; c.lineCap = 'round';
  const wy = Math.sin(t * 7) * 6;
  c.beginPath(); c.moveTo(-48, 56 + wy); c.quadraticCurveTo(-58, -10, -24, -56); c.stroke();
  c.beginPath(); c.moveTo(-36, -42); c.lineTo(-22, -58); c.lineTo(-10, -38); c.stroke();
  drawSprite(c, imgs.uvulaGuard, 16, 4, 152, 152);
  drawAnchoredFace(c, { x: 16 - 76, y: 4 - 76, w: 152, h: 152 }, UVULA_ANCHOR, {
    mouth: 0.35, expr: 'shock', browTilt: -0.2,
  });
}

function drawRedYarn(c, x1, y1, x2, y2, sag = 28, p = 1, pulse = 0) {
  if (p <= 0) return;
  const mx = (x1 + x2) * 0.5;
  const my = (y1 + y2) * 0.5 + sag;
  c.save();
  c.strokeStyle = INK;
  c.lineWidth = 10 + pulse * 4;
  c.lineCap = 'round';
  c.globalAlpha = 0.25;
  c.beginPath();
  c.moveTo(x1, y1 + 8);
  c.quadraticCurveTo(mx, my + 8, lerp(x1, x2, p), lerp(y1, y2, p) + 8);
  c.stroke();

  c.globalAlpha = 1;
  c.strokeStyle = pulse > 0.2 ? '#FF4D3A' : YARN_RED;
  c.lineWidth = 6.5 + pulse * 3;
  c.beginPath();
  c.moveTo(x1, y1);
  c.quadraticCurveTo(mx, my, lerp(x1, x2, p), lerp(y1, y2, p));
  c.stroke();
  c.restore();
}

function drawCaseClosedStamp(c, cx, cy, p) {
  if (p <= 0) return;
  const slam = p < 0.25 ? lerp(2.2, 0.94, eo(p / 0.25)) : lerp(0.94, 1.0, back(clamp((p - 0.25) / 0.2, 0, 1)));
  c.save();
  c.translate(cx, cy);
  c.rotate(-0.12);
  c.scale(slam, slam);
  c.globalAlpha = clamp(p / 0.12, 0, 0.94);

  const bw = 590, bh = 166;
  c.fillStyle = 'rgba(255, 252, 244, 0.90)';
  rr(c, -bw * 0.5, -bh * 0.5, bw, bh, 20); c.fill();

  c.strokeStyle = CRIMSON;
  c.lineWidth = 12;
  rr(c, -bw * 0.5, -bh * 0.5, bw, bh, 20); c.stroke();
  c.lineWidth = 5;
  rr(c, -bw * 0.5 + 15, -bh * 0.5 + 15, bw - 30, bh - 30, 12); c.stroke();

  c.fillStyle = CRIMSON;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = '900 72px Kanit, sans-serif';
  c.fillText('CASE CLOSED!', 0, 4);
  c.restore();
}

// ===== Universal Non-Desk Finale Spotlight Icons (cx=748, cy=1000, r=144) =====
// Labels are strictly UNSCALED and drawn OUTSIDE ctx.scale!
function drawTipLabel(c, text, cx, cy, r, fill, size = 54) {
  c.save();
  c.font = `900 ${size}px Kanit, sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.strokeStyle = INK;
  c.lineWidth = 9;
  c.strokeText(text, cx, cy + r + 62);
  c.fillStyle = fill;
  c.fillText(text, cx, cy + r + 62);
  c.restore();
}

function drawTipIcon1(c, cx, cy, r, p) {
  if (p <= 0) return;
  const pop = back(clamp(p / 0.32, 0, 1));
  const s = pop * (r / 76);
  c.save(); c.translate(cx, cy); c.scale(s, s);
  c.fillStyle = '#E6F4EC'; c.strokeStyle = INK; c.lineWidth = 5;
  c.beginPath(); c.arc(0, 0, 74, 0, Math.PI * 2); c.fill(); c.stroke();
  // Soft mint tissue box
  c.fillStyle = '#9BC8AE'; c.strokeStyle = INK; c.lineWidth = 4;
  rr(c, -38, 12, 76, 30, 8); c.fill(); c.stroke();
  // Wavy tissue sheet
  c.fillStyle = CREAM; c.strokeStyle = INK; c.lineWidth = 4;
  c.beginPath();
  c.moveTo(-22, 16);
  c.quadraticCurveTo(-30, -18, -10, -34);
  c.quadraticCurveTo(4, -22, 16, -38);
  c.quadraticCurveTo(28, -12, 22, 16);
  c.closePath();
  c.fill(); c.stroke();
  c.strokeStyle = '#CFC7B8'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(-4, -18); c.quadraticCurveTo(2, 0, 0, 12); c.stroke();
  // Gentle breeze arcs
  c.strokeStyle = WIND_BLUE; c.lineWidth = 4.5; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-44, -12); c.quadraticCurveTo(-56, -24, -44, -36); c.stroke();
  c.beginPath(); c.moveTo(44, -12); c.quadraticCurveTo(56, -24, 44, -36); c.stroke();
  c.restore();
  if (pop > 0.2) drawTipLabel(c, 'BLOW GENTLY', cx, cy, r, EMERALD, 50);
}

function drawTipIcon2(c, cx, cy, r, p) {
  if (p <= 0) return;
  const pop = back(clamp(p / 0.32, 0, 1));
  const s = pop * (r / 76);
  c.save(); c.translate(cx, cy); c.scale(s, s);
  c.fillStyle = '#FDEAE6'; c.strokeStyle = INK; c.lineWidth = 5;
  c.beginPath(); c.arc(0, 0, 74, 0, Math.PI * 2); c.fill(); c.stroke();
  // Speech bubble inside
  c.fillStyle = CREAM; c.strokeStyle = INK; c.lineWidth = 4;
  rr(c, -34, -34, 68, 46, 16); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(-10, 12); c.lineTo(-22, 28); c.lineTo(6, 12); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = INK;
  c.beginPath(); c.arc(-14, -11, 5, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(0, -11, 5, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(14, -11, 5, 0, Math.PI * 2); c.fill();
  // Red prohibition slash
  c.strokeStyle = CRIMSON; c.lineWidth = 10; c.lineCap = 'round';
  c.beginPath(); c.arc(0, 0, 62, 0, Math.PI * 2); c.stroke();
  c.beginPath(); c.moveTo(-42, -42); c.lineTo(42, 42); c.stroke();
  c.restore();
  if (pop > 0.2) drawTipLabel(c, 'NO TALKING', cx, cy, r, CRIMSON, 52);
}

function drawTipIcon3(c, cx, cy, r, p) {
  if (p <= 0) return;
  const pop = back(clamp(p / 0.32, 0, 1));
  const s = pop * (r / 76);
  c.save(); c.translate(cx, cy); c.scale(s, s);
  c.fillStyle = '#E6F4EC'; c.strokeStyle = INK; c.lineWidth = 5;
  c.beginPath(); c.arc(0, 0, 74, 0, Math.PI * 2); c.fill(); c.stroke();
  // Emerald checkmark
  c.strokeStyle = EMERALD; c.lineWidth = 15; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(-34, 4); c.lineTo(-8, 30); c.lineTo(38, -28); c.stroke();
  // Golden swallow dot
  c.fillStyle = GOLD; c.strokeStyle = INK; c.lineWidth = 3.5;
  c.beginPath(); c.arc(-34, -28, 12, 0, Math.PI * 2); c.fill(); c.stroke();
  c.restore();
  if (pop > 0.2) drawTipLabel(c, 'SWALLOW FIRST', cx, cy, r, EMERALD, 48);
}

// ===== Scene Drawers =====
function renderScene1(t) {
  const cam = evalCameraTrack(CAM_S1, t);
  const coughShake = t >= T_COUGH && t < T_COUGH + 0.55
    ? Math.sin(t * 72) * 14 * (1 - (t - T_COUGH) / 0.55)
    : 0;
  const mouth = getMouthLevel(lipsync, 'guy', t);

  withCamera(ctx, { ...cam, shakeAmp: 0, t }, () => {
    drawBgCover(ctx, imgs.diningBg);

    // Max (facing LEFT!) behind Western light-oak table + right water glass foreground union mask
    const gh = 1160;
    const gw = gh * (864 / 1152);
    const gcx = W * 0.54 + coughShake;
    const gcy = 995 + Math.sin(t * 2.8) * 3;
    const sq = drawSpeechSquash(mouth, 0.025);
    const rect = { x: gcx - gw * 0.5, y: gcy - gh * 0.5, w: gw, h: gh };

    ctx.save();
    ctx.translate(gcx, gcy + gh * 0.35);
    ctx.scale(sq.sx, sq.sy);
    ctx.translate(-gcx, -(gcy + gh * 0.35));
    drawSprite(ctx, imgs.guyRice, gcx, gcy, gw, gh);

    const isCoughing = t >= T_COUGH && t < T_COUGH + 0.65;
    const isShocked = t >= T_COUGH + 0.65;
    drawAnchoredFace(ctx, rect, GUY_RICE_ANCHOR, {
      mouth: isCoughing ? Math.max(mouth, 0.85) : mouth,
      expr: isCoughing ? 'pain' : isShocked ? 'shock' : 'happy',
      browTilt: isShocked ? -0.35 : 0.12,
      lookAt: isShocked ? [160, 680] : [rect.x + 0.391 * rect.w, rect.y + 0.482 * rect.h],
    });
    ctx.restore();

    // Foreground light-oak table + protruding right water glass (source-over union mask)
    ctx.drawImage(tableFgCanvas, 0, 0);

    // Nose sneeze puff + parabolic flying white rice grain launching LEFT-UP cleanly clear of eye!
    const noseX = rect.x + 0.526 * rect.w + coughShake;
    const noseY = rect.y + 0.428 * rect.h;
    if (t >= T_COUGH) {
      const p1 = (t - T_COUGH) / 0.85;
      drawSneezePuff(ctx, noseX, noseY, p1, -1, -0.30);
      const gp = clamp((t - T_COUGH) / 1.15, 0, 1);
      if (gp > 0 && gp < 1) {
        const gx = lerp(noseX - 25, noseX - 445, eo(gp));
        const gy = lerp(noseY - 5, noseY - 195, eo(gp)) + Math.pow(gp, 2) * 320;
        drawMiniRiceGrain(ctx, gx, gy, 1.48, -gp * 9.5, true);
      }
      if (t >= T_COUGH && t < T_COUGH + 0.7) {
        drawShockLines(ctx, noseX - 90, noseY - 22, t, { count: 9, rIn: 96, rOut: 175, color: RED_ALERT, lw: 6 });
      }
    }
    if (t >= T_BLAST_POP) {
      const p2 = (t - T_BLAST_POP) / 0.75;
      drawSneezePuff(ctx, noseX, noseY, p2, -1, -0.36);
      const gp2 = clamp((t - T_BLAST_POP) / 0.95, 0, 1);
      if (gp2 > 0 && gp2 < 1) {
        const gx = lerp(noseX - 20, noseX - 395, eo(gp2));
        const gy = lerp(noseY - 10, noseY - 220, eo(gp2)) + Math.pow(gp2, 2) * 210;
        drawMiniRiceGrain(ctx, gx, gy, 1.56, gp2 * 10, true);
      }
      drawShockLines(ctx, rect.x + 0.61 * rect.w, rect.y + 0.30 * rect.h, t, { count: 12, rIn: 215, rOut: 325, color: GOLD, lw: 6 });
    }
  });

  // Minimalist Western Hook Banner (bold tag!)
  drawHookBanner(ctx, 'WHY DOES RICE SHOOT UP YOUR NOSE?!', t, {
    ...EN_HOOK_STYLE,
    tag: 'MYSTERY!',
    y: 355,
    maxW: 880,
    size: 50,
    tagSize: 44,
    tStart: 0.0,
    tEnd: T_S2 - 0.04,
  });
}

function renderDetectiveBoard(t, isFinalReveal = false) {
  const cam = evalCameraTrack(isFinalReveal ? CAM_S4 : CAM_S2, t);
  const detMouth = getMouthLevel(lipsync, 'detective', t);
  const riceMouth = getMouthLevel(lipsync, 'rice', t);

  const shake = isFinalReveal && t >= T_CASE_CLOSED && t < T_CASE_CLOSED + 0.35
    ? 14 * (1 - (t - T_CASE_CLOSED) / 0.35)
    : 0;

  withCamera(ctx, { ...cam, shakeAmp: shake, t }, () => {
    drawBgCover(ctx, imgs.boardBg);

    // Elevated 3D corkboard inner box: x=[192..896], y=[442..938]
    const c1 = { x: 308, y: 710, w: 212, h: 286 };
    const c2 = { x: 544, y: 702, w: 212, h: 286 };
    const c3 = { x: 780, y: 712, w: 212, h: 286 };

    const x1P = isFinalReveal ? 1 : clamp((t - T_X1) / 0.48, 0, 1);
    const x2P = isFinalReveal ? 1 : clamp((t - T_X2) / 0.48, 0, 1);
    const glow3 = isFinalReveal || t >= T_X2 + 0.30;

    let focusIdx = 0;
    if (!isFinalReveal) {
      if (t >= L.L04.t0 && t < L.L05.t0) focusIdx = 1;
      else if (t >= L.L05.t0 && t < T_X2 + 0.30) focusIdx = 2;
      else if (t >= T_X2 + 0.30) focusIdx = 3;
    }

    const cardDefs = [
      {
        idx: 1, c: c1, rot: -0.04, tag: '#1', label: 'HOLE?', iconFn: drawSuspect1Icon, crossP: x1P,
        glowGold: focusIdx === 1,
        scale: focusIdx === 1 ? 1.12 : (focusIdx > 0 ? 0.94 : 1.0),
        dim: focusIdx === 0 || focusIdx === 1 ? 0 : 0.38,
      },
      {
        idx: 2, c: c2, rot: 0.025, tag: '#2', label: 'BLOCKED?', iconFn: drawSuspect2Icon, crossP: x2P,
        glowGold: focusIdx === 2,
        scale: focusIdx === 2 ? 1.12 : (focusIdx > 0 ? 0.94 : 1.0),
        dim: focusIdx === 0 || focusIdx === 2 ? 0 : 0.38,
      },
      {
        idx: 3, c: c3, rot: -0.02, tag: '#3', label: isFinalReveal ? 'UVULA!' : '???',
        iconFn: isFinalReveal ? drawSuspect3RevealedIcon : drawSuspect3MysteryIcon,
        glowGold: glow3,
        revealed: isFinalReveal,
        revealT: t,
        scale: focusIdx === 3 ? 1.12 : (focusIdx > 0 ? 0.94 : 1.0),
        dim: focusIdx === 0 || focusIdx === 3 ? 0 : 0.38,
      },
    ];

    // Draw inactive cards first, spotlighted active card LAST (on top!)
    const ordered = [...cardDefs].sort((a, b) => (a.idx === focusIdx ? 1 : 0) - (b.idx === focusIdx ? 1 : 0));
    for (const d of ordered) {
      drawPolaroidCard(ctx, d.c.x, d.c.y, d.c.w, d.c.h, d);
    }

    // Sagging red yarn strings ON TOP connecting elevated thumbtacks
    const sP = isFinalReveal ? 1 : clamp((t - (T_S2 + 0.25)) / 0.5, 0, 1);
    const pulse3 = isFinalReveal || t >= T_X2 + 0.35 ? 0.5 + 0.5 * Math.sin(t * 9) : 0;
    drawRedYarn(ctx, c1.x - 5, c1.y - c1.h * 0.5 - 23, c2.x + 4, c2.y - c2.h * 0.5 - 23, -36, sP, 0);
    drawRedYarn(ctx, c2.x + 4, c2.y - c2.h * 0.5 - 23, c3.x - 3, c3.y - c3.h * 0.5 - 23, -32, sP, pulse3);

    // ===== Grounded Cast Standing ON Oak Desk Stage (feet y ≈ 1302–1304, clear above 2-line captions!) =====
    const detH = 380;
    const detCx = 362;
    const detFootY = 1304;
    const detCy = detFootY - detH * 0.41 + Math.sin(t * 2.5) * 3;
    const detSq = drawSpeechSquash(detMouth, 0.032);
    drawShadowOval(ctx, detCx, detFootY + 4, 92, 18, 0.30);
    ctx.save();
    ctx.translate(detCx, detFootY);
    ctx.scale(detSq.sx, detSq.sy);
    ctx.translate(-detCx, -detFootY);
    drawSprite(ctx, imgs.detectiveBrain, detCx, detCy, detH, detH);
    drawAnchoredFace(ctx, { x: detCx - detH * 0.5, y: detCy - detH * 0.5, w: detH, h: detH }, BRAIN_ANCHOR, {
      mouth: detMouth,
      expr: isFinalReveal ? 'happy' : 'neutral',
      browTilt: isFinalReveal ? 0.14 : -0.18,
      lookAt: t >= L.L03.t0 && t < L.L04.t0 ? [742, 1140] : (focusIdx === 1 ? [c1.x, c1.y] : focusIdx === 2 ? [c2.x, c2.y] : [c3.x, c3.y]),
    });
    ctx.restore();

    const riceIn = isFinalReveal ? 1 : back(clamp((t - L.L03.t0) / 0.32, 0, 1));
    if (riceIn > 0.01) {
      const rH = 335 * riceIn;
      const rCx = 742;
      const rFootY = 1302;
      const rJitter = (!isFinalReveal && t >= L.L03.t0 && t < L.L04.t0) ? Math.sin(t * 36) * 4 : 0;
      const rCy = rFootY - rH * 0.42 + Math.sin(t * 3.1 + 1) * 3;
      const rSq = drawSpeechSquash(riceMouth, 0.035);
      drawShadowOval(ctx, rCx, rFootY + 4, 72 * riceIn, 15 * riceIn, 0.30);
      ctx.save();
      ctx.translate(rCx + rJitter, rFootY);
      ctx.scale(rSq.sx, rSq.sy);
      ctx.translate(-(rCx + rJitter), -rFootY);
      drawSprite(ctx, imgs.riceWitness, rCx + rJitter, rCy, rH, rH);
      drawAnchoredFace(ctx, { x: rCx + rJitter - rH * 0.5, y: rCy - rH * 0.5, w: rH, h: rH }, RICE_ANCHOR, {
        mouth: riceMouth,
        expr: isFinalReveal ? 'happy' : (t >= L.L03.t0 && t < L.L04.t0 ? 'shock' : 'worried'),
        browTilt: isFinalReveal ? 0.12 : -0.26,
        lookAt: [detCx, detCy - 20],
      });
      if (!isFinalReveal && t >= L.L03.t0 && t < L.L04.t0) {
        drawDizzyStars(ctx, rCx, rCy - rH * 0.42, 64, t, 3);
      }
      ctx.restore();
    }

    if (isFinalReveal && t >= T_CASE_CLOSED) {
      drawCaseClosedStamp(ctx, 544, 688, clamp((t - T_CASE_CLOSED) / 0.55, 0, 1));
    }
  });

  // Top plaque cleanly above walnut corkboard frame
  const titleText = isFinalReveal ? 'MYSTERY SOLVED!' : 'CASE: RICE UP NOSE';
  drawBadgePill(ctx, titleText, W * 0.5, 290, isFinalReveal ? CRIMSON : '#3E3630', GOLD, 42, 42, 76);
}

function renderScene3ThroatCutaway(t) {
  const cam = evalCameraTrack(CAM_S3, t);
  const uvulaMouth = getMouthLevel(lipsync, 'uvula', t);

  let flapClosed = 0;
  if (t >= T_GATE_CLOSE && t < T_GATE_BLOW) {
    flapClosed = eio(clamp((t - T_GATE_CLOSE) / 0.35, 0, 1));
  } else if (t >= T_GATE_BLOW) {
    flapClosed = 1 - eo(clamp((t - T_GATE_BLOW) / 0.18, 0, 1));
  }
  const flapRattle = (t >= T_WIND_START && t < T_GATE_BLOW)
    ? Math.sin(t * 58) * 10
    : 0;
  const tipX = lerp(FLAP_OPEN.x, FLAP_CLOSED.x, flapClosed) + flapRattle;
  const tipY = lerp(FLAP_OPEN.y, FLAP_CLOSED.y, flapClosed) - Math.abs(flapRattle) * 0.3;

  withCamera(ctx, { ...cam, shakeAmp: t >= T_GATE_BLOW && t < T_GATE_BLOW + 0.35 ? 10 * (1 - (t - T_GATE_BLOW) / 0.35) : 0, t }, () => {
    drawBgCover(ctx, imgs.throatBg);

    if (flapClosed > 0.65 && t < T_WIND_START) {
      ctx.save();
      ctx.fillStyle = EMERALD;
      ctx.globalAlpha = 0.22 * flapClosed;
      ctx.beginPath(); ctx.ellipse(545, 965, 68, 36, -0.35, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // Animated soft-palate / uvula trapdoor flap
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 34;
    ctx.beginPath();
    ctx.moveTo(FLAP_PIVOT.x, FLAP_PIVOT.y);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();
    ctx.strokeStyle = flapClosed > 0.6 ? '#E88B80' : '#F29F91';
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(FLAP_PIVOT.x, FLAP_PIVOT.y);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();
    ctx.fillStyle = GOLD; ctx.strokeStyle = INK; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(FLAP_PIVOT.x, FLAP_PIVOT.y, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    if (flapClosed > 0.85 && t < T_WIND_START) {
      ctx.fillStyle = EMERALD; ctx.strokeStyle = INK; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(544, 928, 25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = CREAM; ctx.lineWidth = 6.5;
      ctx.beginPath(); ctx.moveTo(532, 929); ctx.lineTo(541, 938); ctx.lineTo(557, 918); ctx.stroke();
    }
    ctx.restore();

    // L06: Normal calm swallow glide
    if (t >= T_GATE_CLOSE + 0.15 && t < L.L07.t0 + 0.2) {
      const sp = clamp(((t - (T_GATE_CLOSE + 0.15)) % 1.9) / 1.75, 0, 1);
      const [sx, sy] = samplePolyline(SWALLOW_PATH, eio(sp));
      drawMiniRiceGrain(ctx, sx, sy, 0.96, sp * 2.2, false);
    }

    // L07-L08: Upward blue wind ribbons + arrowheads
    if (t >= T_WIND_START) {
      const wIntensity = clamp((t - T_WIND_START) / 0.28, 0, 1);
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.globalAlpha = wIntensity * 0.32;
      ctx.strokeStyle = WIND_BLUE;
      ctx.lineWidth = 44;
      ctx.beginPath();
      WIND_PATH.forEach(([px, py], i) => {
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();

      for (let i = 0; i < 6; i++) {
        const u = (((t * 1.15 - i * 0.165) % 1) + 1) % 1;
        const [wx, wy] = samplePolyline(WIND_PATH, u);
        const [wx0, wy0] = samplePolyline(WIND_PATH, Math.max(0, u - 0.11));
        const ang = Math.atan2(wy - wy0, wx - wx0);
        ctx.globalAlpha = wIntensity * 0.92;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 17;
        ctx.beginPath(); ctx.moveTo(wx0, wy0); ctx.lineTo(wx, wy); ctx.stroke();
        ctx.strokeStyle = WIND_BLUE;
        ctx.lineWidth = 10;
        ctx.beginPath(); ctx.moveTo(wx0, wy0); ctx.lineTo(wx, wy); ctx.stroke();
        ctx.save();
        ctx.translate(wx, wy);
        ctx.rotate(ang);
        ctx.fillStyle = WIND_BLUE;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(14, 0); ctx.lineTo(-10, -13); ctx.lineTo(-4, 0); ctx.lineTo(-10, 13); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }

    // L08: Red dashed expressway + repeating terrified rice-grain rocket!
    if (t >= T_GATE_BLOW) {
      const arrowA = clamp((t - T_GATE_BLOW) / 0.25, 0, 1);
      ctx.save();
      ctx.globalAlpha = arrowA * 0.85;
      ctx.strokeStyle = CRIMSON;
      ctx.lineWidth = 10;
      ctx.setLineDash([22, 16]);
      ctx.lineDashOffset = -t * 140;
      ctx.beginPath();
      NOSE_EXPRESSWAY.forEach(([px, py], i) => {
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    if (t >= T_RICE_ROCKET) {
      const rLoop = ((t - T_RICE_ROCKET) % 1.25) / 1.25;
      const [rx, ry] = samplePolyline(NOSE_EXPRESSWAY, lerp(0.08, 0.92, eio(rLoop)));
      drawMiniRiceGrain(ctx, rx, ry, 1.38, -rLoop * 8, true);
      if (rLoop > 0.62) {
        drawShockLines(ctx, 145, 945, t, { count: 9, rIn: 40, rOut: 120, color: CRIMSON, lw: 5 });
      }
    }

    // Pop-in Uvula Gatekeeper mascot spotlight (bottom-right, L07-L08)
    const uvIn = back(clamp((t - L.L07.t0) / 0.30, 0, 1));
    if (uvIn > 0.01) {
      const uH = 385 * uvIn;
      const uCx = 822;
      const uCy = 1235 + Math.sin(t * 4.5) * 4;
      const uJit = t >= T_WIND_START ? Math.sin(t * 44) * 5 : 0;
      const uSq = drawSpeechSquash(uvulaMouth, 0.036);
      drawShadowOval(ctx, uCx, 1396, 86 * uvIn, 18 * uvIn, 0.25);
      ctx.save();
      ctx.fillStyle = 'rgba(255, 252, 244, 0.78)';
      ctx.strokeStyle = INK; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(uCx, uCy + 10, 162 * uvIn, 178 * uvIn, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.translate(uCx + uJit, uCy + uH * 0.4);
      ctx.scale(uSq.sx, uSq.sy);
      ctx.translate(-(uCx + uJit), -(uCy + uH * 0.4));
      drawSprite(ctx, imgs.uvulaGuard, uCx + uJit, uCy, uH, uH);
      drawAnchoredFace(ctx, { x: uCx + uJit - uH * 0.5, y: uCy - uH * 0.5, w: uH, h: uH }, UVULA_ANCHOR, {
        mouth: uvulaMouth,
        expr: t >= T_GATE_BLOW ? 'shock' : 'worried',
        browTilt: -0.28,
        lookAt: [FLAP_PIVOT.x + 60, FLAP_PIVOT.y],
      });
      ctx.restore();
    }
  });

  // Top badge (CASE FILE #1) + status badge
  drawBadgePill(ctx, 'CASE FILE #1', 215, 198, CRIMSON, CREAM, 34, 30, 68);
  if (t >= T_GATE_CLOSE && t < T_WIND_START) {
    drawBadgePill(ctx, 'GATE SHUT ✓', 760, 198, EMERALD, CREAM, 34, 28, 68);
  } else if (t >= T_WIND_START && t < T_GATE_BLOW) {
    drawBadgePill(ctx, 'LAUGH AIR ↑', 758, 198, WIND_BLUE, CREAM, 34, 28, 68);
  } else if (t >= T_GATE_BLOW) {
    drawBadgePill(ctx, 'DOOR OPEN!', 762, 198, CRIMSON, GOLD, 36, 28, 68);
  }
}

function renderScene5Finale(t) {
  // 100% locked static tripod finale (zoom = 1.00)
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.fillStyle = '#EFE5D4';
  ctx.beginPath(); ctx.ellipse(W * 0.5, 440, 560, 340, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // ===== TOP HALF (y=162..710): Dark Walnut Dossier Card =====
  const cardX = 56, cardY = 162, cardW = 968, cardH = 548;
  drawMinimalCard(ctx, cardX, cardY, cardW, cardH, 32, {
    fill: WALNUT_DARK,
    stroke: INK,
    lw: 8,
    shadowOffset: 10,
    shadowColor: 'rgba(31,28,26,0.28)',
  });
  ctx.save();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 4;
  rr(ctx, cardX + 16, cardY + 16, cardW - 32, cardH - 32, 22); ctx.stroke();

  ctx.fillStyle = GOLD;
  ctx.font = '900 42px Kanit, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('CASE CLOSED! TRAPDOOR POPPED OPEN', cardX + cardW * 0.5, cardY + 74);

  const bx = 262, by = 456, bh = 328;
  drawSprite(ctx, imgs.detectiveBrain, bx, by, bh, bh);
  drawAnchoredFace(ctx, { x: bx - bh * 0.5, y: by - bh * 0.5, w: bh, h: bh }, BRAIN_ANCHOR, {
    mouth: 0.16, expr: 'happy', browTilt: 0.12,
  });
  const rx = 540, ry = 468, rh = 305;
  drawSprite(ctx, imgs.riceWitness, rx, ry, rh, rh);
  drawAnchoredFace(ctx, { x: rx - rh * 0.5, y: ry - rh * 0.5, w: rh, h: rh }, RICE_ANCHOR, {
    mouth: 0.20, expr: 'happy',
  });
  const ux = 816, uy = 464, uh = 315;
  drawSprite(ctx, imgs.uvulaGuard, ux, uy, uh, uh);
  drawAnchoredFace(ctx, { x: ux - uh * 0.5, y: uy - uh * 0.5, w: uh, h: uh }, UVULA_ANCHOR, {
    mouth: 0.12, expr: 'resigned', browTilt: -0.15,
  });
  ctx.restore();

  // ===== LOWER BAND (y=750..1395): Universal Non-Desk Finale Host Standard =====
  ctx.save();
  const washes = [
    { x: 248, y: 1095, rx: 285, ry: 225, rot: -0.16, col: '#DCEEE2', a: 0.90 },
    { x: 228, y: 1055, rx: 230, ry: 175, rot: 0.12, col: '#C7E3D0', a: 0.78 },
    { x: 290, y: 1140, rx: 210, ry: 155, rot: -0.08, col: '#B4D9C1', a: 0.65 },
  ];
  for (const ws of washes) {
    ctx.save();
    ctx.translate(ws.x, ws.y);
    ctx.rotate(ws.rot);
    ctx.globalAlpha = ws.a;
    ctx.fillStyle = ws.col;
    ctx.beginPath(); ctx.ellipse(0, 0, ws.rx, ws.ry, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Free Half-Body Dr. Sam (Western cast!) with soft fade cleared ALL THE WAY TO H!
  const docMouth = getMouthLevel(lipsync, 'doctor', t);
  const bustH = 790;
  const bustW = bustH * (864 / 1152);
  const bustCx = 238;
  const bustCy = 1140 + Math.sin(t * 2.4) * 4;
  const dg = docBustCanvas.getContext('2d');
  dg.clearRect(0, 0, W, H);
  dg.globalCompositeOperation = 'source-over';
  drawSprite(dg, imgs.doctor, bustCx, bustCy, bustW, bustH);
  const docRect = { x: bustCx - bustW * 0.5, y: bustCy - bustH * 0.5, w: bustW, h: bustH };
  drawAnchoredFace(dg, docRect, anchors.doctor, {
    mouth: docMouth,
    expr: 'happy',
    lookAt: [748, 1000],
  });
  dg.globalCompositeOperation = 'destination-out';
  const fade = dg.createLinearGradient(0, 1275, 0, 1395);
  fade.addColorStop(0, 'rgba(0,0,0,0)');
  fade.addColorStop(1, 'rgba(0,0,0,1)');
  dg.fillStyle = fade;
  dg.fillRect(0, 1275, W, H - 1275);
  dg.globalCompositeOperation = 'source-over';
  ctx.drawImage(docBustCanvas, 0, 0);

  // Right-shifted 1-by-1 Giant Spotlight Icons (cx=748, cy=1000, r=144) — UNSCALED labels!
  if (t >= T_TIP1 && t < T_TIP2) {
    drawTipIcon1(ctx, 748, 1000, 144, t - T_TIP1);
  } else if (t >= T_TIP2 && t < T_TIP3) {
    drawTipIcon2(ctx, 748, 1000, 144, t - T_TIP2);
  } else if (t >= T_TIP3) {
    drawTipIcon3(ctx, 748, 1000, 144, t - T_TIP3);
  }
}

// ===== Main Render Loop =====
function render(t) {
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);

  if (t < T_S2) {
    renderScene1(t);
  } else if (t < T_S3) {
    renderDetectiveBoard(t, false);
  } else if (t < T_S4) {
    renderScene3ThroatCutaway(t);
  } else if (t < T_S5) {
    renderDetectiveBoard(t, true);
  } else {
    renderScene5Finale(t);
  }

  drawPaperOverlay(ctx, { alpha: 0.16 });

  drawPopCaption(ctx, timing, t, {
    y: H * 0.748,
    x: 490,
    maxW: 740,
  });
}

// Export exact required audio/timeline globals (using `type:` NOT `name:`!)
window.DUR = DUR;
window.EV = [
  { t: 0.02, type: 'whoosh', d: 0.28, gain: 0.70 },
  { t: T_COUGH, type: 'snap', gain: 0.90 },
  { t: T_COUGH + 0.06, type: 'boing', gain: 0.85 },
  { t: T_BLAST_POP, type: 'pop', gain: 0.90 },
  { t: T_BLAST_POP + 0.05, type: 'gasp_sting', gain: 0.75 },
  { t: T_S2, type: 'mystery_sting', gain: 0.95 },
  { t: L.L03.t0, type: 'boing', gain: 0.72 },
  { t: T_X1, type: 'cross_out', gain: 0.95 },
  { t: T_X2, type: 'cross_out', gain: 0.95 },
  { t: T_X2 + 0.34, type: 'ding', gain: 0.82 },
  { t: T_S3, type: 'whoosh', d: 0.30, gain: 0.78 },
  { t: T_GATE_CLOSE + 0.15, type: 'switch_off', gain: 0.75 },
  { t: L.L07.t0 + 0.04, type: 'boing', gain: 0.78 },
  { t: T_WIND_START, type: 'wind', d: 2.2, gain: 0.88 },
  { t: T_WIND_START + 0.10, type: 'alarm_pulse', d: 1.9, gain: 0.34 },
  { t: T_GATE_BLOW, type: 'snap', gain: 0.95 },
  { t: T_GATE_BLOW + 0.08, type: 'whoosh', d: 0.38, gain: 0.92 },
  { t: T_RICE_ROCKET + 0.15, type: 'boing', gain: 0.85 },
  { t: T_S4, type: 'whoosh', d: 0.25, gain: 0.70 },
  { t: T_CASE_CLOSED, type: 'case_closed', gain: 0.98 },
  { t: T_S5, type: 'sparkle', gain: 0.72 },
  { t: T_TIP1, type: 'page_pop', gain: 0.88 },
  { t: T_TIP2, type: 'page_pop', gain: 0.88 },
  { t: T_TIP3, type: 'page_pop', gain: 0.92 },
];

// High-impact Viral 9:16 English Detective Mystery Cover Thumbnail
window.drawCover = function drawCover(c) {
  c.save();
  drawBgCover(c, imgs.boardBg);
  c.fillStyle = 'rgba(255,248,232,0.12)';
  c.fillRect(0, 0, W, H);

  // Suspect Polaroid cards neatly inside elevated walnut corkboard
  drawPolaroidCard(c, 308, 706, 212, 286, { rot: -0.04, tag: '#1', label: 'HOLE?', iconFn: drawSuspect1Icon, crossP: 1 });
  drawPolaroidCard(c, 544, 698, 212, 286, { rot: 0.025, tag: '#2', label: 'BLOCKED?', iconFn: drawSuspect2Icon, crossP: 1 });
  drawPolaroidCard(c, 780, 708, 212, 286, { rot: -0.02, tag: '#3', label: '???', iconFn: drawSuspect3MysteryIcon, glowGold: true });
  drawRedYarn(c, 303, 540, 548, 532, -36, 1, 0);
  drawRedYarn(c, 548, 532, 777, 542, -32, 1, 1);

  // Grounded Detective Brain & Rice Witness standing ON oak desk surface (feet y ≈ 1304)
  const dH = 395;
  const dCx = 364, dCy = 1304 - dH * 0.41;
  drawShadowOval(c, dCx, 1308, 96, 18, 0.30);
  drawSprite(c, imgs.detectiveBrain, dCx, dCy, dH, dH);
  drawAnchoredFace(c, { x: dCx - dH * 0.5, y: dCy - dH * 0.5, w: dH, h: dH }, BRAIN_ANCHOR, {
    mouth: 0.18, expr: 'angry', browTilt: -0.22, lookAt: [744, 1140],
  });
  const rH = 350;
  const rCx = 744, rCy = 1302 - rH * 0.42;
  drawShadowOval(c, rCx, 1306, 76, 15, 0.30);
  drawSprite(c, imgs.riceWitness, rCx, rCy, rH, rH);
  drawAnchoredFace(c, { x: rCx - rH * 0.5, y: rCy - rH * 0.5, w: rH, h: rH }, RICE_ANCHOR, {
    mouth: 0.65, expr: 'shock', browTilt: -0.32, lookAt: [dCx, dCy],
  });

  // Top Headline Pill
  c.fillStyle = GOLD;
  c.strokeStyle = INK;
  c.lineWidth = 10;
  rr(c, 58, 178, 964, 176, 42); c.fill(); c.stroke();
  c.font = '900 66px Kanit, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.lineWidth = 7;
  c.strokeStyle = INK;
  c.strokeText('RICE UP YOUR NOSE?!', W * 0.5, 266);
  c.fillStyle = CRIMSON;
  c.fillText('RICE UP YOUR NOSE?!', W * 0.5, 266);

  // Safe Bottom Pill (y <= 1385!) sitting cleanly on desk front
  c.fillStyle = INK;
  c.strokeStyle = CREAM;
  c.lineWidth = 6;
  rr(c, 86, 1368, 908, 88, 44); c.fill(); c.stroke();
  c.font = '800 40px Kanit, sans-serif';
  c.fillStyle = GOLD;
  c.fillText('BODY MYSTERY: WHO FIRED IT UP?', W * 0.5, 1413);

  drawPaperOverlay(c, { alpha: 0.16 });
  c.restore();
};

window.SHOTLIST = function SHOTLIST() {
  return [
    { name: 'cold_open_dining', t: 1.0 },
    { name: 'nose_rice_blast', t: T_COUGH + 0.28 },
    { name: 'board_hq_intro', t: T_S2 + 1.4 },
    { name: 'rice_witness', t: L.L03.t0 + 1.4 },
    { name: 'suspect1_crossout', t: T_X1 + 0.55 },
    { name: 'suspect2_crossout', t: T_X2 + 0.55 },
    { name: 'throat_gate_closed', t: T_GATE_CLOSE + 0.8 },
    { name: 'throat_wind_uvula', t: T_WIND_START + 0.8 },
    { name: 'throat_rice_rocket', t: T_RICE_ROCKET + 0.72 },
    { name: 'case_closed_stamp', t: T_CASE_CLOSED + 0.35 },
    { name: 'finale_tip1', t: T_TIP1 + 0.5 },
    { name: 'finale_tip2', t: T_TIP2 + 0.5 },
    { name: 'finale_tip3', t: T_TIP3 + 0.5 },
  ];
};

window.render = render;
window.renderFrame = render;
window.READY = true;
render(0);
