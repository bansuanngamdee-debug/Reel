// Comic Health - Eng — EP 04: "Stopping Antibiotics Early = Boss Level 99!"
// Format E: BODY_RPG | Parallel English sister edition to comic-health ep04-antibiotic-rpg
// Western stylized cast (Max & Dr. Sam), minimalist editorial graphics, mobile-first RPG HUD,
// strict 4-actor crowd/survivor sync, GAME OVER + Non-Desk Finale Host, seamless 0-15ms loop.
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
  drawComicSmokeCloud, drawShockLines, drawSpeechSquash,
} from '/fx.js';

const cv = document.getElementById('c');
const ctx = cv.getContext('2d');

const INK = EN_PALETTE.INK;
const PAPER = EN_PALETTE.PAPER;
const CREAM = EN_PALETTE.CREAM;
const SAGE = EN_PALETTE.SAGE;
const EMERALD = EN_PALETTE.EMERALD;
const OCHRE = EN_PALETTE.OCHRE;
const RED_ALERT = EN_PALETTE.ALERT;
const GOLD = EN_PALETTE.GOLD;
const SLATE = EN_PALETTE.SLATE;
const PLUM = '#5C3D5E';
const CRIMSON = '#C44B58';

// Keep references active for lint clarity
void CHANNEL_ID;
void EN_FORMATS;

await loadFonts('/fonts/');
const timing = await loadJson('/episode/build/dialogue_timing.json');
const lipsync = await loadJson('/episode/build/lipsync.json');
const anchors = await loadJson('/channel-assets/cast/anchors.json');

const imgs = await loadAssets({
  bedroomBg: '/episode/assets/bedroom_nightstand_bg.png',
  guyToss: '/episode/assets/guy_toss_blister.png',
  knight: '/episode/assets/antibiotic_knight.png',
  minion: '/episode/assets/bacteria_minion.png',
  boss: '/episode/assets/bacteria_boss_lv99.png',
  vesselBg: '/style-assets/organs/blood_vessel_cutaway.png',
  doctor: '/channel-assets/cast/doctor.png',
});

// PIL-calibrated anchor for Western Max guy_toss_blister.png (864x1152)
// Skin at eye height v=0.34: u=[0.405..0.645], nose bridge u=0.560 curving to tip v=0.435, chin v=0.515..0.525
const GUY_TOSS_ANCHOR = {
  mode: 'human',
  ink: INK,
  inkStyle: 'hand_inked',
  eyeStyle: 'sclera',
  blush: false,
  hasGlasses: false,
  eyeMidU: 0.538,
  eyeMidV: 0.340,
  eyeGapU: 0.106,
  eyeRxU: 0.023,
  eyeRyU: 0.022,
  browYU: -0.044,
  browWU: 0.026,
  browThick: 1.40,
  mouthXU: 0.002,
  mouthYU: 0.125,
  mouthScale: 0.86,
  lwU: 0.0044,
};

// Map dialogue lines by ID
const L = Object.fromEntries((timing.lines || []).map((ln) => [ln.id, ln]));
const DUR = Number(timing.dur || 56.212);
window.DUR = DUR;

// Syllable-locked faster-whisper timestamps (adjusted for per-line speed!)
const T_EVOLVE_OFF = 3.92; // L07: "evolving to boss level ninety-nine!"
const T_TIP1_OFF = 0.98;   // L11: "finish the full dose"
const T_TIP2_OFF = 2.30;   // L11: "toss any leftovers"
const T_TIP3_OFF = 3.74;   // L11: "never self-medicate"

const T_EVOLVE = L.L07.t0 + T_EVOLVE_OFF;
const T_TIP1 = L.L11.t0 + T_TIP1_OFF;
const T_TIP2 = L.L11.t0 + T_TIP2_OFF;
const T_TIP3 = L.L11.t0 + T_TIP3_OFF;

// Combat & evolution beat timestamps synced to L03, L04, L06, L08, L09 Whisper alignment
const T_SLASH_1 = L.L03.t0 + 2.75; // "weak germs first!" -> w1 KO
const T_SLASH_2 = L.L04.t0 + 0.65; // "Way too much" -> w2 KO
const T_SLASH_3 = L.L04.t0 + 1.85; // "not gonna" -> w3 KO
const T_SLASH_4 = L.L04.t0 + 2.55; // "make it!" -> survivor tanks CRIT! down to HP 10%
const T_KNIGHT_POOF = L.L06.t0 + Math.min(1.65, (L.L06.t1 - L.L06.t0) * 0.56);
const T_CLONE_SPAWN = L.L08.t0 + 0.42; // "clone a whole squad"
const T_CLANG_1 = L.L09.t0 + 1.35; // "zero" -> 0!
const T_CLANG_2 = L.L09.t0 + 1.99; // "damage!" -> 0!
const T_CLANG_3 = L.L09.t0 + 3.22; // "immune!" -> IMMUNE!

// Reusable offscreen buffer for soft bottom-faded half-body Dr. Sam bust in Scene 4 Finale
const docBustCanvas = document.createElement('canvas');
docBustCanvas.width = W;
docBustCanvas.height = H;
const docBustCtx = docBustCanvas.getContext('2d');

// Foreground light-oak nightstand + left drum-shade lamp via SINGLE source-over union mask -> destination-in ONCE
const nightstandFgCanvas = (() => {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  const img = imgs.bedroomBg;
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  const s = Math.max(W / iw, H / ih);
  const dw = iw * s;
  const dh = ih * s;
  const dx = (W - dw) * 0.5;
  const dy = (H - dh) * 0.5;
  const px = (u) => dx + u * dw;
  const py = (v) => dy + v * dh;

  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = W;
  maskCanvas.height = H;
  const m = maskCanvas.getContext('2d');
  m.fillStyle = '#000';

  // Light-oak nightstand top back edge (v=0.7685, u=0.140..0.860) slanting out cleanly to sides & bottom
  m.beginPath();
  m.moveTo(px(0.025), py(0.840));
  m.lineTo(px(0.140), py(0.768));
  m.lineTo(px(0.860), py(0.768));
  m.lineTo(px(0.972), py(0.840));
  m.lineTo(W, py(0.845));
  m.lineTo(W, H);
  m.lineTo(0, H);
  m.lineTo(0, py(0.845));
  m.closePath();
  m.fill();

  // Protruding left drum-shade lamp (exact PIL-calibrated silhouette: shade + stem + round wooden base)
  m.beginPath();
  m.moveTo(px(0.142), py(0.574));
  m.quadraticCurveTo(px(0.238), py(0.562), px(0.334), py(0.574));
  m.lineTo(px(0.362), py(0.688));
  m.quadraticCurveTo(px(0.238), py(0.706), px(0.106), py(0.688));
  m.closePath();
  m.fill();

  // Lamp stem + circular wood base
  m.fillRect(px(0.220), py(0.684), px(0.256) - px(0.220), py(0.785) - py(0.684));
  m.beginPath();
  m.ellipse(px(0.238), py(0.784), (px(0.320) - px(0.156)) * 0.5, (py(0.806) - py(0.762)) * 0.5, 0, 0, Math.PI * 2);
  m.fill();

  g.drawImage(img, dx, dy, dw, dh);
  g.globalCompositeOperation = 'destination-in';
  g.drawImage(maskCanvas, 0, 0);
  g.globalCompositeOperation = 'source-over';
  return c;
})();

// Audio & SFX Events extracted by reel.py prep (MUST use type: NOT name:!)
window.EV = [
  { t: 0.08, type: 'pop', gain: 0.85 },
  { t: L.L02.t0, type: 'record_scratch', gain: 0.95 },
  { t: L.L02.t0 + 0.08, type: 'gasp_sting', gain: 0.78 },
  { t: Math.max(0, L.L03.t0 - 0.16), type: 'whoosh', d: 0.36, gain: 0.95 },
  { t: T_SLASH_1, type: 'sword_hit', gain: 1.0 },
  { t: T_SLASH_1 + 0.14, type: 'pop', gain: 0.72 },
  { t: T_SLASH_2, type: 'sword_hit', gain: 1.0 },
  { t: T_SLASH_2 + 0.14, type: 'pop', gain: 0.76 },
  { t: T_SLASH_3, type: 'sword_hit', gain: 1.05 },
  { t: T_SLASH_3 + 0.16, type: 'pop', gain: 0.80 },
  { t: T_SLASH_4, type: 'sword_hit', gain: 0.88 },
  { t: L.L05.t0, type: 'alarm_pulse', d: Math.max(1.2, L.L06.t0 - L.L05.t0), gain: 0.28 },
  { t: L.L06.t0, type: 'gasp_sting', gain: 0.72 },
  { t: T_KNIGHT_POOF, type: 'slide_whistle_down', d: 0.42, gain: 0.90 },
  { t: T_KNIGHT_POOF + 0.04, type: 'pop', gain: 0.85 },
  { t: L.L07.t0, type: 'smoke_fight', d: 0.90, gain: 0.50 },
  { t: T_EVOLVE, type: 'level_up', gain: 1.05 },
  { t: T_EVOLVE + 0.05, type: 'sparkle', gain: 0.85 },
  { t: T_CLONE_SPAWN, type: 'thud', gain: 0.95 },
  { t: T_CLONE_SPAWN + 0.24, type: 'thud', gain: 0.95 },
  { t: L.L09.t0, type: 'whoosh', d: 0.28, gain: 0.85 },
  { t: T_CLANG_1, type: 'shield_clang', gain: 1.0 },
  { t: T_CLANG_2, type: 'shield_clang', gain: 1.0 },
  { t: T_CLANG_3, type: 'shield_clang', gain: 1.08 },
  { t: L.L10.t0, type: 'game_over', gain: 1.05 },
  { t: T_TIP1, type: 'page_pop', gain: 0.95 },
  { t: T_TIP2, type: 'page_pop', gain: 0.95 },
  { t: T_TIP3, type: 'page_pop', gain: 0.95 },
  { t: L.L12.t0, type: 'ding', gain: 0.65 },
];

// =========================================================================
// Minimalist Western Editorial Drawing Helpers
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

function cFillAndStroke(c, fill, stroke, lw = 7) {
  c.fillStyle = fill;
  c.fill();
  c.lineWidth = lw;
  c.strokeStyle = stroke;
  c.stroke();
}

function drawStarburst(c, cx, cy, rOuter, rInner, spikes, fill, stroke = INK, lw = 6, rot = 0) {
  c.save();
  c.translate(cx, cy);
  c.rotate(rot);
  c.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? rOuter : rInner;
    const a = (i * Math.PI) / spikes - Math.PI / 2;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) c.moveTo(px, py);
    else c.lineTo(px, py);
  }
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  c.lineWidth = lw;
  c.strokeStyle = stroke;
  c.lineJoin = 'round';
  c.stroke();
  c.restore();
}

function drawStopTrafficSign(c, cx, cy, r, p) {
  if (p <= 0.01) return;
  const sc = back(clamp(p, 0, 1), 2.1);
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
  c.translate(6, 9);
  oct(r);
  c.fillStyle = 'rgba(31,28,26,0.18)';
  c.fill();
  c.restore();

  oct(r);
  c.fillStyle = '#D93829';
  c.fill();
  c.lineWidth = 9;
  c.strokeStyle = INK;
  c.stroke();

  oct(r * 0.84);
  c.lineWidth = 6.5;
  c.strokeStyle = CREAM;
  c.stroke();

  c.font = `700 ${Math.round(r * 0.56)}px Kanit`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = CREAM;
  c.fillText('STOP', 0, 6);
  c.restore();
}

// Actor draw wrappers using calibrated face centers (sclera eyes + blush: false for crisp global look)
function drawKnightActor(c, cx, cy, size, t, opts = {}) {
  const { talk = 0, expr = 'happy', rot = 0, flipX = false, lookAt = null, alpha = 1, seed = 17, dizzy = false } = opts;
  const sq = drawSpeechSquash(talk, 0.05);
  const w = size;
  const h = size;
  c.save();
  c.globalAlpha *= alpha;
  c.translate(cx, cy);
  c.rotate(rot);
  c.scale((flipX ? -1 : 1) * sq.sx, sq.sy);
  c.drawImage(imgs.knight, -w * 0.5, -h * 0.5, w, h);

  const fx = (0.482 - 0.5) * w;
  const fy = (0.415 - 0.5) * h;
  const worldLook = lookAt ? [flipX ? (cx - (lookAt[0] - cx)) : lookAt[0], lookAt[1]] : null;
  drawCartoonFace(c, {
    x: fx,
    y: fy,
    mode: 'organ',
    expr,
    mouth: talk,
    lookAt: worldLook ? [worldLook[0] - cx, worldLook[1] - cy] : null,
    t,
    seed,
    eyeGap: w * 0.115,
    eyeRx: w * 0.031,
    eyeRy: w * 0.035,
    browY: -w * 0.050,
    browW: w * 0.038,
    browThick: 1.45,
    mouthX: 0,
    mouthY: w * 0.068,
    mouthScale: Math.max(0.75, w / 340),
    ink: INK,
    lw: Math.max(3.6, w * 0.013),
    inkStyle: 'hand_inked',
    eyeStyle: 'sclera',
    scleraColor: CREAM,
    blush: false,
  });

  if (dizzy) {
    for (let i = 0; i < 3; i++) {
      const a = t * 5.2 + (i * Math.PI * 2) / 3;
      const sx = Math.cos(a) * w * 0.24;
      const sy = -h * 0.36 + Math.sin(a) * w * 0.065;
      drawStarburst(c, sx, sy, 18, 8, 5, GOLD, INK, 3.2, a);
    }
  }
  c.restore();
}

function drawMinionActor(c, cx, cy, size, t, opts = {}) {
  const { talk = 0, expr = 'neutral', rot = 0, flipX = false, alpha = 1, seed = 29, tintDark = 0, hpFrac = null } = opts;
  const sq = drawSpeechSquash(talk, 0.06);
  const w = size;
  const h = size;
  c.save();
  c.globalAlpha *= alpha;
  c.translate(cx, cy);
  c.rotate(rot);
  c.scale((flipX ? -1 : 1) * sq.sx, sq.sy);
  c.drawImage(imgs.minion, -w * 0.5, -h * 0.5, w, h);

  if (tintDark > 0) {
    c.save();
    c.globalAlpha = tintDark * 0.26;
    c.fillStyle = PLUM;
    c.beginPath();
    c.ellipse(0, 0, w * 0.30, h * 0.38, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  const fx = (0.478 - 0.5) * w;
  const fy = (0.455 - 0.5) * h;
  drawCartoonFace(c, {
    x: fx,
    y: fy,
    mode: 'organ',
    expr,
    mouth: talk,
    t,
    seed,
    eyeGap: w * 0.135,
    eyeRx: w * 0.036,
    eyeRy: w * 0.038,
    browY: -w * 0.056,
    browW: w * 0.044,
    browThick: 1.5,
    mouthX: 0,
    mouthY: w * 0.088,
    mouthScale: Math.max(0.7, w / 300),
    ink: INK,
    lw: Math.max(3.6, w * 0.015),
    inkStyle: 'hand_inked',
    eyeStyle: 'sclera',
    scleraColor: CREAM,
    blush: false,
  });
  c.restore();

  if (hpFrac !== null) {
    const bw = Math.max(150, size * 0.62);
    const bh = 28;
    const bx = cx - bw * 0.5;
    const by = cy - size * 0.50;
    c.save();
    rrect(c, bx, by, bw, bh, 14);
    c.fillStyle = INK;
    c.fill();
    c.lineWidth = 4;
    c.strokeStyle = CREAM;
    c.stroke();
    const innerW = (bw - 10) * clamp(hpFrac, 0, 1);
    if (innerW > 2) {
      rrect(c, bx + 5, by + 5, innerW, bh - 10, 9);
      c.fillStyle = Math.sin(t * 14) > 0 ? '#FF5E4A' : RED_ALERT;
      c.fill();
    }
    c.font = '700 32px Kanit';
    c.textAlign = 'center';
    c.textBaseline = 'bottom';
    c.lineWidth = 8;
    c.strokeStyle = INK;
    c.strokeText(`HP ${Math.round(hpFrac * 100)}%`, cx, by - 6);
    c.fillStyle = GOLD;
    c.fillText(`HP ${Math.round(hpFrac * 100)}%`, cx, by - 6);
    c.restore();
  }
}

function drawBossActor(c, cx, cy, size, t, opts = {}) {
  const { talk = 0, expr = 'smirk', rot = 0, flipX = false, alpha = 1, seed = 43, scaleX = 1, scaleY = 1 } = opts;
  const sq = drawSpeechSquash(talk, 0.05);
  const w = size;
  const h = size;
  c.save();
  c.globalAlpha *= alpha;
  c.translate(cx, cy);
  c.rotate(rot);
  c.scale((flipX ? -1 : 1) * sq.sx * scaleX, sq.sy * scaleY);
  c.drawImage(imgs.boss, -w * 0.5, -h * 0.5, w, h);

  const fx = (0.490 - 0.5) * w;
  const fy = (0.460 - 0.5) * h;
  drawCartoonFace(c, {
    x: fx,
    y: fy,
    mode: 'organ',
    expr,
    mouth: talk,
    t,
    seed,
    eyeGap: w * 0.140,
    eyeRx: w * 0.036,
    eyeRy: w * 0.034,
    browY: -w * 0.058,
    browW: w * 0.048,
    browThick: 1.85,
    mouthX: 0,
    mouthY: w * 0.095,
    mouthScale: Math.max(0.85, w / 340),
    ink: INK,
    lw: Math.max(4.0, w * 0.013),
    inkStyle: 'hand_inked',
    eyeStyle: 'sclera',
    scleraColor: CREAM,
    blush: false,
  });
  c.restore();
}

function drawDamagePop(c, cx, cy, label, t, t0, color = GOLD, size = 76) {
  if (t < t0 || t > t0 + 1.05) return;
  const age = t - t0;
  const p = clamp(age / 0.18, 0, 1);
  const sc = age < 0.18 ? back(p, 2.2) : 1.0;
  const alpha = age > 0.72 ? clamp(1 - (age - 0.72) / 0.33, 0, 1) : 1.0;
  const floatY = -eo(clamp(age / 0.9, 0, 1)) * 95;
  c.save();
  c.globalAlpha *= alpha;
  c.translate(cx, cy + floatY);
  c.scale(sc, sc);
  c.rotate(label === 'IMMUNE!' ? -0.08 : 0.05);
  c.font = `700 ${size}px Kanit`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.lineWidth = 14;
  c.strokeStyle = INK;
  c.strokeText(label, 0, 0);
  c.fillStyle = color;
  c.fillText(label, 0, 0);
  c.restore();
}

function drawSlashArc(c, cx, cy, r, t, t0) {
  if (t < t0 || t > t0 + 0.24) return;
  const u = (t - t0) / 0.24;
  c.save();
  c.translate(cx, cy);
  c.rotate(-0.5 + u * 1.15);
  c.globalAlpha *= 1 - ei(u);
  c.strokeStyle = CREAM;
  c.lineWidth = 22 * (1 - u * 0.5);
  c.lineCap = 'round';
  c.beginPath();
  c.arc(0, 0, r, -1.0, 1.1);
  c.stroke();
  c.strokeStyle = GOLD;
  c.lineWidth = 10 * (1 - u * 0.5);
  c.stroke();
  c.restore();
}

// Screen-space Mobile-First Minimalist RPG Top HUD (clear of right rail x <= 875!)
function drawRpgHud(c, mode, hpFrac, t) {
  const isBoss = mode === 'boss';
  const isNoDrug = mode === 'nodrug';
  c.save();

  drawMinimalCard(c, 52, 162, 818, 114, 28, {
    fill: isBoss ? '#2E2333' : '#24352E',
    stroke: INK,
    lw: 6,
    shadowOffset: 6,
    shadowColor: 'rgba(31, 28, 26, 0.22)',
  });

  // Left Stage / Level Badge
  const badgeW = isBoss ? 290 : 254;
  const badgeFill = isBoss ? CRIMSON : (isNoDrug ? RED_ALERT : EMERALD);
  const badgeTxt = isBoss ? 'BOSS LV.99' : (isNoDrug ? 'NO MEDS!' : 'WAVE 1');
  drawMinimalPill(c, 68 + badgeW * 0.5, 219, badgeTxt, {
    w: badgeW,
    h: 78,
    fill: badgeFill,
    textColor: CREAM,
    stroke: CREAM,
    lw: 4,
    font: '700 38px Kanit',
    shadowOffset: 0,
  });

  // Right Chunky HP Bar (% ONLY)
  const bx = isBoss ? 380 : 344;
  const barW = 846 - bx;
  const barY = 193;
  const barH = 52;
  rrect(c, bx, barY, barW, barH, 26);
  c.fillStyle = '#181615';
  c.fill();
  c.lineWidth = 4;
  c.strokeStyle = CREAM;
  c.stroke();

  const fillW = Math.max(0, (barW - 12) * clamp(hpFrac, 0, 1));
  if (fillW > 8) {
    rrect(c, bx + 6, barY + 6, fillW, barH - 12, 20);
    c.fillStyle = isBoss ? '#E85D4A' : (hpFrac <= 0.2 ? '#FF5238' : '#7BC96F');
    c.fill();
    rrect(c, bx + 14, barY + 11, Math.max(0, fillW - 16), 12, 6);
    c.fillStyle = 'rgba(255,255,255,0.28)';
    c.fill();
  }

  // Subtle 4-segment ticks
  c.strokeStyle = 'rgba(31,28,26,0.45)';
  c.lineWidth = 4;
  for (let i = 1; i <= 3; i++) {
    const tx = bx + (barW * i) / 4;
    c.beginPath();
    c.moveTo(tx, barY + 8);
    c.lineTo(tx, barY + barH - 8);
    c.stroke();
  }

  const pct = `${Math.round(clamp(hpFrac, 0, 1) * 100)}%`;
  c.font = '700 34px Kanit';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineWidth = 8;
  c.strokeStyle = INK;
  c.strokeText(pct, bx + barW * 0.5, barY + barH * 0.5 + 2);
  c.fillStyle = CREAM;
  c.fillText(pct, bx + barW * 0.5, barY + barH * 0.5 + 2);

  if ((isNoDrug || (mode === 'wave1' && hpFrac <= 0.15)) && Math.sin(t * 14) > 0.2) {
    rrect(c, 52, 162, 818, 114, 28);
    c.lineWidth = 9;
    c.strokeStyle = GOLD;
    c.stroke();
  }
  c.restore();
}

// =========================================================================
// Scene 1: Minimalist Western Bedroom Cold Open + Dr. Sam STOP Cut-In (L01-L02)
// =========================================================================
function renderScene1(t) {
  const cam = evalCameraTrack([
    { t: 0.0, zoom: 1.00, x: W * 0.5, y: H * 0.5 },
    { t: 0.35, zoom: 1.04, x: W * 0.5, y: H * 0.5 - 10, ease: 'eo' },
    { t: L.L02.t0, zoom: 1.04, x: W * 0.5, y: H * 0.5 - 10 },
    { t: L.L02.t0 + 0.28, zoom: 1.02, x: W * 0.5, y: H * 0.5 - 4, ease: 'eio' },
    { t: L.L03.t0 - 0.32, zoom: 1.02, x: W * 0.5, y: H * 0.5 - 4 },
    { t: L.L03.t0, zoom: 1.48, x: W * 0.5, y: H * 0.5 + 40, ease: 'ei' },
  ], t);

  const docIn = eio(clamp((t - L.L02.t0) / 0.32, 0, 1));
  // Keep Max comfortably clear of left lamp during L01, then slide slightly left as Dr. Sam enters right
  const guyCx = lerp(W * 0.55, W * 0.35, docIn);
  const docCx = lerp(W + 320, W * 0.74, docIn);
  // Light-oak nightstand back edge sits at y ≈ 1475px; h=1040 centered at cy=1075 -> y=555..1595 (blister pack high at ~630..800!)
  const gh = 1040;
  const gw = gh * (imgs.guyToss.naturalWidth / imgs.guyToss.naturalHeight);
  const dh = 1080;
  const dw = dh * (imgs.doctor.naturalWidth / imgs.doctor.naturalHeight);
  const guyCy = 1075 + Math.sin(t * 3.0) * 5;
  const docCy = 1085 + Math.sin(t * 2.8 + 1.2) * 5;

  const talkGuy = getMouthLevel(lipsync, 'guy', t);
  const talkDoc = getMouthLevel(lipsync, 'doctor', t);
  const guyExpr = t < L.L02.t0 ? 'happy' : 'shock';

  const guyRect = { x: guyCx - gw * 0.5, y: guyCy - gh * 0.5, w: gw, h: gh };
  const docRect = { x: docCx - dw * 0.5, y: docCy - dh * 0.5, w: dw, h: dh };
  const guyHeadX = guyRect.x + GUY_TOSS_ANCHOR.eyeMidU * gw;
  const guyHeadY = guyRect.y + GUY_TOSS_ANCHOR.eyeMidV * gh;
  const docHeadX = docRect.x + (1 - anchors.doctor.eyeMidU) * dw;
  const docHeadY = docRect.y + anchors.doctor.eyeMidV * dh;

  withCamera(ctx, cam, () => {
    ctx.fillStyle = PAPER;
    ctx.fillRect(-120, -120, W + 240, H + 240);
    drawBgCover(ctx, imgs.bedroomBg);

    // Max behind light-oak nightstand
    const sqG = drawSpeechSquash(talkGuy, 0.024);
    drawSprite(ctx, imgs.guyToss, guyCx, guyCy, gw, gh, { sx: sqG.sx, sy: sqG.sy });
    drawAnchoredFace(ctx, guyRect, GUY_TOSS_ANCHOR, {
      mouth: talkGuy,
      expr: guyExpr,
      lookAt: t >= L.L02.t0 ? [docHeadX, docHeadY] : [W * 0.56, guyHeadY + 90],
      t,
      seed: 7,
    });

    // Subtle golden ring around raised half-finished blister pack during L01
    if (t < L.L02.t0) {
      const bpX = guyRect.x + 0.236 * gw;
      const bpY = guyRect.y + 0.156 * gh;
      ctx.save();
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 6;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.arc(bpX, bpY, 92 + Math.sin(t * 10) * 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Dr. Sam enters from RIGHT facing LEFT at matching scale
    if (t >= L.L02.t0 - 0.05) {
      const sqD = drawSpeechSquash(talkDoc, 0.022);
      drawSprite(ctx, imgs.doctor, docCx, docCy, dw, dh, { flipX: true, sx: sqD.sx, sy: sqD.sy });
      drawAnchoredFace(ctx, docRect, anchors.doctor, {
        mouth: talkDoc,
        expr: 'angry',
        lookAt: [guyHeadX, guyHeadY],
        flipX: true,
        t,
        seed: 13,
      });
    }

    // Foreground nightstand + left bedside lamp cleanly in front of torsos!
    ctx.drawImage(nightstandFgCanvas, 0, 0);

    // Bold Red Octagonal Traffic STOP Sign in clean upper wall
    if (t >= L.L02.t0 + 0.04) {
      drawStopTrafficSign(ctx, W * 0.51, 395, 128, (t - L.L02.t0 - 0.04) / 0.22);
      if (t < L.L02.t0 + 0.65) {
        drawShockLines(ctx, guyHeadX, guyHeadY - 40, t, {
          radius: 150, count: 9, len: 34, color: RED_ALERT, lw: 7,
        });
      }
    }
  });

  // Top Curiosity Hook Banner (screen-space, outside withCamera)
  if (t < 2.85) {
    drawHookBanner(ctx, 'STOPPING ANTIBIOTICS EARLY?!', t, {
      ...EN_HOOK_STYLE,
      y: 360,
      size: 50,
      tagSize: 42,
      tStart: 0.0,
      tEnd: 2.85,
      tag: 'WARNING!',
    });
  }
}

// =========================================================================
// Scene 2: WAVE 1 RPG Battle Arena (L03-L06)
// Distinct cool-mint editorial wash over blood vessel cutaway (varied from Thai EP4)
// =========================================================================
function renderScene2(t) {
  const cam = evalCameraTrack([
    { t: L.L03.t0, zoom: 1.06, x: W * 0.5, y: H * 0.5 },
    { t: L.L03.t0 + 0.30, zoom: 1.02, x: W * 0.5, y: H * 0.5, ease: 'eo' },
    { t: L.L05.t0, zoom: 1.02, x: W * 0.5, y: H * 0.5 },
    { t: L.L05.t0 + 0.28, zoom: 1.28, x: W * 0.5 + 115, y: H * 0.5 + 32, ease: 'eio' },
    { t: L.L06.t0, zoom: 1.28, x: W * 0.5 + 115, y: H * 0.5 + 32 },
    { t: L.L06.t0 + 0.26, zoom: 1.04, x: W * 0.5, y: H * 0.5, ease: 'eio' },
  ], t);

  let hpFrac = 1.0;
  if (t >= T_SLASH_1 && t < T_SLASH_2) hpFrac = lerp(1.0, 0.72, eo(clamp((t - T_SLASH_1) / 0.28, 0, 1)));
  else if (t >= T_SLASH_2 && t < T_SLASH_3) hpFrac = lerp(0.72, 0.40, eo(clamp((t - T_SLASH_2) / 0.28, 0, 1)));
  else if (t >= T_SLASH_3 && t < T_SLASH_4) hpFrac = lerp(0.40, 0.15, eo(clamp((t - T_SLASH_3) / 0.24, 0, 1)));
  else if (t >= T_SLASH_4) hpFrac = lerp(0.15, 0.10, eo(clamp((t - T_SLASH_4) / 0.24, 0, 1)));

  const talkK = getMouthLevel(lipsync, 'knight', t);
  const talkM = getMouthLevel(lipsync, 'minion', t);
  const talkB = getMouthLevel(lipsync, 'boss', t);

  withCamera(ctx, cam, () => {
    ctx.fillStyle = '#E8F0EB';
    ctx.fillRect(-120, -120, W + 240, H + 240);
    drawBgCover(ctx, imgs.vesselBg);
    // Cool-sage editorial wash differentiating EN Act 2 from Thai EP 4's warm cream
    ctx.fillStyle = 'rgba(214, 232, 224, 0.42)';
    ctx.fillRect(-120, -120, W + 240, H + 240);

    // Subtle ground battle ellipse shadow
    const floorY = 1135;
    ctx.fillStyle = 'rgba(31, 28, 26, 0.18)';
    ctx.beginPath();
    ctx.ellipse(W * 0.52, floorY + 25, 480, 56, 0, 0, Math.PI * 2);
    ctx.fill();

    // STRICT 4-ACTOR SYNC (qa_gates.md #20):
    // 3 bright-lime weaklings scream (Zephyr) & KO during L03-L04;
    // 1 darker plum-tinted survivor keeps talk: 0 (mouth CLOSED!) until L05 (Fenrir)!
    const w1Alive = t < T_SLASH_1 + 0.18;
    const w2Alive = t < T_SLASH_2 + 0.18;
    const w3Alive = t < T_SLASH_3 + 0.20;
    const survX = 805;
    const survY = 990;

    if (w1Alive) {
      drawMinionActor(ctx, 550, 915 + Math.sin(t * 6.0) * 8, 215, t, {
        talk: talkM, expr: t >= T_SLASH_1 ? 'pain' : 'worried', seed: 21,
      });
    }
    if (w2Alive) {
      const w2Expr = t >= T_SLASH_2 ? 'pain' : (t >= L.L04.t0 ? 'shock' : 'worried');
      drawMinionActor(ctx, 615, 1055 + Math.cos(t * 5.6) * 8, 225, t, {
        talk: talkM, expr: w2Expr, seed: 23,
      });
      if (t >= L.L04.t0 && t < T_SLASH_2) {
        drawShockLines(ctx, 615, 1015, t, { radius: 108, count: 6, len: 22, color: RED_ALERT, lw: 5 });
      }
    }
    if (w3Alive) {
      const w3Expr = t >= T_SLASH_3 ? 'pain' : (t >= L.L04.t0 ? 'shock' : 'worried');
      drawMinionActor(ctx, 690, 945 + Math.sin(t * 6.4 + 1.1) * 8, 230, t, {
        talk: talkM, expr: w3Expr, seed: 27,
      });
      if (t >= L.L04.t0 && t < T_SLASH_3) {
        drawShockLines(ctx, 690, 905, t, { radius: 112, count: 6, len: 24, color: RED_ALERT, lw: 5 });
      }
    }

    const tough = t >= L.L05.t0;
    const sShake = (t >= T_SLASH_4 && t < T_SLASH_4 + 0.30) ? Math.sin(t * 60) * 14 : 0;
    drawMinionActor(ctx, survX + sShake, survY + (tough ? 0 : Math.sin(t * 4.8 + 0.6) * 6), tough ? 305 : 270, t, {
      talk: tough ? talkB : 0,
      expr: tough ? 'smirk' : (t >= T_SLASH_4 ? 'angry' : 'neutral'),
      seed: 29,
      tintDark: tough ? 0.95 : 0.72,
      hpFrac: t >= T_SLASH_4 ? 0.10 : null,
    });

    // Smoke puffs on weakling KOs
    drawComicSmokeCloud(ctx, t, T_SLASH_1 + 0.08, T_SLASH_1 + 0.62, 550, 915, 0.48);
    drawComicSmokeCloud(ctx, t, T_SLASH_2 + 0.08, T_SLASH_2 + 0.62, 615, 1055, 0.50);
    drawComicSmokeCloud(ctx, t, T_SLASH_3 + 0.10, T_SLASH_3 + 0.64, 690, 945, 0.52);

    // Antibiotic Knight dashes in from left & slashes!
    if (t < T_KNIGHT_POOF + 0.08) {
      const dashIn = eo(clamp((t - L.L03.t0) / 0.45, 0, 1));
      let kx = lerp(-210, 290, dashIn);
      if (t >= T_SLASH_1 && t < T_SLASH_1 + 0.28) kx += Math.sin(((t - T_SLASH_1) / 0.28) * Math.PI) * 125;
      if (t >= T_SLASH_2 && t < T_SLASH_2 + 0.28) kx += Math.sin(((t - T_SLASH_2) / 0.28) * Math.PI) * 145;
      if (t >= T_SLASH_3 && t < T_SLASH_3 + 0.28) kx += Math.sin(((t - T_SLASH_3) / 0.28) * Math.PI) * 165;
      if (t >= T_SLASH_4 && t < T_SLASH_4 + 0.26) kx += Math.sin(((t - T_SLASH_4) / 0.26) * Math.PI) * 180;
      const ky = 975 + Math.sin(t * 7.2) * 12;
      const kExpr = t >= L.L06.t0 ? 'shock' : 'happy';
      const kAlpha = t >= T_KNIGHT_POOF - 0.06 ? clamp(1 - (t - (T_KNIGHT_POOF - 0.06)) / 0.14, 0, 1) : 1;

      drawKnightActor(ctx, kx, ky, 370, t, {
        talk: talkK,
        expr: kExpr,
        rot: t >= L.L06.t0 ? Math.sin(t * 24) * 0.08 : 0.04,
        alpha: kAlpha,
        seed: 17,
      });

      if (t >= L.L06.t0 && t < T_KNIGHT_POOF) {
        drawShockLines(ctx, kx, ky - 40, t, {
          radius: 175, count: 10, len: 36, color: RED_ALERT, lw: 7,
        });
      }
    }
    drawComicSmokeCloud(ctx, t, T_KNIGHT_POOF - 0.04, T_KNIGHT_POOF + 0.65, 290, 965, 0.78);

    drawSlashArc(ctx, 550, 910, 122, t, T_SLASH_1);
    drawSlashArc(ctx, 615, 1050, 128, t, T_SLASH_2);
    drawSlashArc(ctx, 690, 940, 132, t, T_SLASH_3);
    drawSlashArc(ctx, 800, 985, 142, t, T_SLASH_4);

    drawDamagePop(ctx, 550, 805, '-40!', t, T_SLASH_1 + 0.04, GOLD, 78);
    drawDamagePop(ctx, 615, 925, '-50!', t, T_SLASH_2 + 0.04, GOLD, 78);
    drawDamagePop(ctx, 690, 825, '-50!', t, T_SLASH_3 + 0.04, GOLD, 80);
    drawDamagePop(ctx, 795, 765, 'CRIT!', t, T_SLASH_4 + 0.04, '#FF6B4A', 84);
  });

  drawRpgHud(ctx, t >= L.L06.t0 ? 'nodrug' : 'wave1', hpFrac, t);
}

// =========================================================================
// Scene 3: Boss Evolution LV.99 & Immune Counterattack (L07-L09)
// Deep slate-indigo editorial wash once Boss evolves
// =========================================================================
function renderScene3(t) {
  const evolved = t >= T_EVOLVE;
  const cam = evalCameraTrack([
    { t: L.L07.t0, zoom: 1.04, x: W * 0.5, y: H * 0.5 },
    { t: T_EVOLVE, zoom: 1.14, x: W * 0.5 + 15, y: H * 0.5 + 15, ease: 'ei' },
    { t: T_EVOLVE + 0.30, zoom: 1.04, x: W * 0.5, y: H * 0.5, ease: 'eo' },
    { t: L.L09.t0, zoom: 1.04, x: W * 0.5, y: H * 0.5 },
    { t: L.L09.t0 + 0.25, zoom: 1.06, x: W * 0.5 - 10, y: H * 0.5 + 10, ease: 'eio' },
  ], t);

  const talkB = getMouthLevel(lipsync, 'boss', t);
  const talkK = getMouthLevel(lipsync, 'knight', t);

  withCamera(ctx, cam, () => {
    ctx.fillStyle = '#E4E7EC';
    ctx.fillRect(-120, -120, W + 240, H + 240);
    drawBgCover(ctx, imgs.vesselBg);
    // Distinct slate-indigo mood wash on evolution (varied from Thai EP 4 plum)
    ctx.fillStyle = evolved ? 'rgba(43, 48, 58, 0.44)' : 'rgba(220, 232, 226, 0.36)';
    ctx.fillRect(-120, -120, W + 240, H + 240);

    if (evolved && t < L.L09.t0) {
      drawStarburst(ctx, W * 0.56, 940, 390, 265, 16, 'rgba(255,216,77,0.48)', GOLD, 6, t * 0.85);
    }

    ctx.fillStyle = 'rgba(31, 28, 26, 0.24)';
    ctx.beginPath();
    ctx.ellipse(W * 0.52, 1175, 480, 62, 0, 0, Math.PI * 2);
    ctx.fill();

    const bossX = t >= L.L09.t0 ? 690 : 565;
    const bossY = 935;
    if (!evolved) {
      drawMinionActor(ctx, 565, 965 + Math.sin(t * 9) * 10, 330, t, {
        talk: talkB, expr: 'smirk', seed: 29, tintDark: 1.0, hpFrac: 0.10,
      });
    } else {
      const popP = clamp((t - T_EVOLVE) / 0.34, 0, 1);
      const bScale = back(popP, 2.0);
      drawBossActor(ctx, bossX, bossY + Math.sin(t * 4.2) * 10, 500 * bScale, t, {
        talk: talkB,
        expr: t >= L.L09.t0 ? 'smirk' : 'happy',
        seed: 43,
      });

      // Spawn 2 armored mini-boss clones marching forward during L08
      if (t >= T_CLONE_SPAWN) {
        const cp = back(clamp((t - T_CLONE_SPAWN) / 0.28, 0, 1), 1.8);
        const hop1 = Math.abs(Math.sin(t * 6.5)) * 18;
        const hop2 = Math.abs(Math.sin(t * 6.5 + 1.4)) * 18;
        const c1x = t >= L.L09.t0 ? 880 : 275;
        const c2x = t >= L.L09.t0 ? 885 : 815;
        if (t < L.L09.t0) {
          drawBossActor(ctx, c1x, 1020 - hop1, 300 * cp, t, { expr: 'angry', seed: 51 });
        }
        drawBossActor(ctx, c2x, 1075 - hop2, (t >= L.L09.t0 ? 235 : 285) * cp, t, { expr: 'angry', seed: 53 });
      }
    }

    drawComicSmokeCloud(ctx, t, T_EVOLVE - 0.16, T_EVOLVE + 0.56, 565, 935, 1.15);

    // Bold minimalist LEVEL UP! badge on evolution
    if (evolved && t < L.L08.t0 + 0.55) {
      const lp = back(clamp((t - T_EVOLVE) / 0.24, 0, 1), 2.1);
      ctx.save();
      ctx.translate(W * 0.48, 548);
      ctx.scale(lp, lp);
      ctx.rotate(-0.05);
      drawMinimalCard(ctx, -280, -64, 560, 128, 30, {
        fill: GOLD, stroke: INK, lw: 8, shadowOffset: 8, shadowColor: 'rgba(31,28,26,0.28)',
      });
      ctx.font = '700 70px Kanit';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 10;
      ctx.strokeStyle = INK;
      ctx.strokeText('LEVEL UP!', 0, 4);
      ctx.fillStyle = RED_ALERT;
      ctx.fillText('LEVEL UP!', 0, 4);
      ctx.restore();
    }

    // Round 2: Knight strikes 3x -> 0! / 0! / IMMUNE! + shield_clang
    if (t >= L.L09.t0) {
      const rin = eo(clamp((t - L.L09.t0) / 0.28, 0, 1));
      let kx = lerp(-200, 295, rin);
      const bump = (tt) => (t >= tt && t < tt + 0.26) ? Math.sin(((t - tt) / 0.26) * Math.PI) : 0;
      kx += bump(T_CLANG_1) * 145 + bump(T_CLANG_2) * 145 + bump(T_CLANG_3) * 130;
      if (t >= T_CLANG_3 + 0.12) {
        kx -= eo(clamp((t - (T_CLANG_3 + 0.12)) / 0.35, 0, 1)) * 75;
      }
      const dizzy = t >= T_CLANG_3 + 0.14;
      drawKnightActor(ctx, kx, 995 + Math.sin(t * 7) * 8, 355, t, {
        talk: talkK,
        expr: dizzy ? 'pain' : 'angry',
        rot: dizzy ? -0.18 : 0.05,
        dizzy,
        seed: 17,
      });

      for (const tc of [T_CLANG_1, T_CLANG_2, T_CLANG_3]) {
        if (t >= tc && t < tc + 0.22) {
          drawStarburst(ctx, 510, 935, 72, 26, 8, CREAM, GOLD, 5, t * 8);
        }
      }
      drawDamagePop(ctx, 530, 815, '0!', t, T_CLANG_1, '#D8E3EC', 88);
      drawDamagePop(ctx, 580, 770, '0!', t, T_CLANG_2, '#D8E3EC', 88);
      drawDamagePop(ctx, 520, 715, 'IMMUNE!', t, T_CLANG_3, GOLD, 84);
    }
  });

  drawRpgHud(ctx, evolved ? 'boss' : 'wave1', evolved ? 1.0 : 0.10, t);
}

// =========================================================================
// Scene 4: GAME OVER Arcade Finale + Universal Non-Desk Dr. Sam Host (L10-L12)
// =========================================================================
function drawTipFinishDose(cx, cy, r) {
  const s = r / 76;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.fillStyle = EMERALD;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, 0, 74, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Crisp full 2x3 antibiotic blister pack
  rrect(ctx, -34, -44, 68, 88, 12);
  cFillAndStroke(ctx, '#E8ECEA', INK, 5);
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 2; col++) {
      const px = -15 + col * 30;
      const py = -25 + row * 25;
      rrect(ctx, px - 10, py - 7, 20, 14, 7);
      cFillAndStroke(ctx, GOLD, INK, 3.2);
    }
  }
  ctx.fillStyle = CREAM;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(34, 34, 21, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = EMERALD;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(25, 34);
  ctx.lineTo(32, 41);
  ctx.lineTo(44, 26);
  ctx.stroke();
  ctx.restore();
}

function drawTipNoLeftovers(cx, cy, r) {
  const s = r / 76;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.fillStyle = '#FCE6E2';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, 0, 74, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Half-empty blister pack
  rrect(ctx, -32, -42, 64, 84, 12);
  cFillAndStroke(ctx, '#DDE3E0', INK, 5);
  rrect(ctx, -22, -28, 18, 13, 6);
  cFillAndStroke(ctx, EMERALD, INK, 3);
  rrect(ctx, 4, -28, 18, 13, 6);
  cFillAndStroke(ctx, '#9BA5A0', INK, 3);
  rrect(ctx, -22, 0, 18, 13, 6);
  cFillAndStroke(ctx, EMERALD, INK, 3);

  ctx.strokeStyle = RED_ALERT;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-39, -39);
  ctx.lineTo(39, 39);
  ctx.stroke();
  ctx.restore();
}

function drawTipNoSelfMed(cx, cy, r) {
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

  // Pill bottle vector
  rrect(ctx, -24, -20, 48, 56, 10);
  cFillAndStroke(ctx, OCHRE, INK, 5);
  rrect(ctx, -28, -36, 56, 18, 6);
  cFillAndStroke(ctx, '#D98A46', INK, 4.5);
  rrect(ctx, -16, -4, 32, 24, 5);
  ctx.fillStyle = CREAM;
  ctx.fill();

  ctx.strokeStyle = RED_ALERT;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-39, -39);
  ctx.lineTo(39, 39);
  ctx.stroke();
  ctx.restore();
}

function renderScene4(t) {
  // Locked static tripod (zoom: 1.00)
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);
  const bgG = ctx.createRadialGradient(W * 0.5, 520, 80, W * 0.5, 760, 1100);
  bgG.addColorStop(0, CREAM);
  bgG.addColorStop(1, '#E8DFD0');
  ctx.fillStyle = bgG;
  ctx.fillRect(0, 0, W, H);

  // TOP HALF: Retro-Ink Dark GAME OVER Arcade Card (y=162..715)
  const cardP = back(clamp((t - L.L10.t0) / 0.28, 0, 1), 1.6);
  ctx.save();
  ctx.translate(W * 0.5, 438);
  ctx.scale(cardP, cardP);
  drawMinimalCard(ctx, -470, -275, 940, 550, 40, {
    fill: '#2B222C', stroke: INK, lw: 10, shadowOffset: 10, shadowColor: 'rgba(31,28,26,0.22)',
  });

  rrect(ctx, -444, -249, 888, 498, 28);
  ctx.lineWidth = 4;
  ctx.strokeStyle = GOLD;
  ctx.stroke();

  ctx.font = '700 84px Kanit';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 14;
  ctx.strokeStyle = INK;
  ctx.strokeText('GAME OVER', 0, -162);
  ctx.fillStyle = RED_ALERT;
  ctx.fillText('GAME OVER', 0, -162);

  drawBossActor(ctx, -195, 76, 345, t, { expr: 'smirk', seed: 43 });
  drawKnightActor(ctx, 215, 92, 290, t, { expr: 'pain', rot: 0.22, dizzy: true, seed: 17 });
  ctx.restore();

  // LOWER BAND: Free Half-Body Dr. Sam on soft painterly mint watercolor wash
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

  // Dr. Sam offscreen bust + soft fade cleared ALL THE WAY TO H (qa_gates.md #31!)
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
    lookAt: [748, 1000],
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

  // Right-shifted 1-by-1 Giant Spotlight Icons (cx=748, cy=1000, r=144 — labels UNSCALED outside ctx.scale!)
  let activeTip = null;
  if (t >= T_TIP3) {
    activeTip = { t0: T_TIP3, r: 144, label: 'NO SELF-MED', size: 50, color: RED_ALERT, draw: drawTipNoSelfMed };
  } else if (t >= T_TIP2) {
    activeTip = { t0: T_TIP2, r: 144, label: 'NO LEFTOVERS', size: 48, color: RED_ALERT, draw: drawTipNoLeftovers };
  } else if (t >= T_TIP1) {
    activeTip = { t0: T_TIP1, r: 144, label: 'FINISH DOSE', size: 52, color: EMERALD, draw: drawTipFinishDose };
  } else {
    const lp = clamp((t - L.L10.t0) / 0.3, 0, 1);
    ctx.save();
    ctx.globalAlpha = lp;
    ctx.translate(748, 1010);
    drawMinimalCard(ctx, -182, -104, 364, 208, 30, {
      fill: CREAM, stroke: INK, lw: 6, shadowOffset: 6,
    });
    ctx.font = '700 46px Kanit';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PLUM;
    ctx.fillText('SUPERBUG', 0, -26);
    ctx.fillStyle = RED_ALERT;
    ctx.font = '700 36px Kanit';
    ctx.fillText('OLD MEDS FAIL!', 0, 38);
    ctx.restore();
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
    ctx.restore();

    // Draw label cleanly OUTSIDE internal icon scale block (qa_gates.md #26)
    ctx.save();
    ctx.translate(748, 1000 + (activeTip.r + 64) * p);
    ctx.scale(p, p);
    ctx.font = `700 ${activeTip.size}px Kanit`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 12;
    ctx.strokeStyle = CREAM;
    ctx.strokeText(activeTip.label, 0, 0);
    ctx.fillStyle = activeTip.color;
    ctx.fillText(activeTip.label, 0, 0);
    ctx.restore();
  }
}

// =========================================================================
// Main Render Loop
// =========================================================================
window.render = function render(t) {
  ctx.clearRect(0, 0, W, H);
  if (t < L.L03.t0) {
    renderScene1(t);
  } else if (t < L.L07.t0) {
    renderScene2(t);
  } else if (t < L.L10.t0) {
    renderScene3(t);
  } else {
    renderScene4(t);
  }

  drawPaperOverlay(ctx, { alpha: 0.20, seed: 42 });

  // Always-on 9:16 Safe-Zone Pop Captions (0:00 -> end, full timing object!)
  drawPopCaption(ctx, timing, t, {
    y: H * 0.748,
    x: 490,
    maxW: 740,
    size: 70,
    stroke: INK,
  });
};

// High-impact Viral 9:16 English RPG Cover Thumbnail
window.drawCover = function drawCover(c) {
  c.save();
  const bg = c.createRadialGradient(W * 0.5, 860, 120, W * 0.5, 860, 1180);
  bg.addColorStop(0, '#FFF6E2');
  bg.addColorStop(0.55, '#E4DAE2');
  bg.addColorStop(1, SLATE);
  c.fillStyle = bg;
  c.fillRect(0, 0, W, H);

  drawStarburst(c, W * 0.62, 820, 440, 295, 16, 'rgba(255,216,77,0.48)', GOLD, 6, 0.15);

  drawBossActor(c, 675, 845, 620, 0, { expr: 'smirk', seed: 43 });
  drawKnightActor(c, 275, 965, 420, 0, { expr: 'shock', rot: -0.06, seed: 17 });

  drawStarburst(c, 455, 650, 96, 62, 10, CREAM, RED_ALERT, 7, -0.1);
  c.font = '700 68px Kanit';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineWidth = 10;
  c.strokeStyle = INK;
  c.strokeText('0!', 455, 654);
  c.fillStyle = RED_ALERT;
  c.fillText('0!', 455, 654);

  // Top Headline Card
  drawMinimalCard(c, 64, 148, 952, 178, 36, {
    fill: GOLD, stroke: INK, lw: 9, shadowOffset: 9,
  });
  c.font = '700 62px Kanit';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineWidth = 10;
  c.strokeStyle = INK;
  c.strokeText('QUIT MEDS EARLY = BOSS LV.99!', W * 0.5, 240);
  c.fillStyle = RED_ALERT;
  c.fillText('QUIT MEDS EARLY = BOSS LV.99!', W * 0.5, 240);

  // BOSS LV.99 pill
  drawMinimalPill(c, 780, 404, 'BOSS LV.99', {
    w: 370, h: 86, fill: CRIMSON, textColor: CREAM, stroke: INK, lw: 7, font: '700 46px Kanit', shadowOffset: 6,
  });

  // Safe Bottom Pill (y <= 1385!)
  drawMinimalPill(c, W * 0.5, 1338, 'WHY YOU MUST FINISH ANTIBIOTICS', {
    w: 880, h: 90, fill: INK, textColor: GOLD, stroke: CREAM, lw: 6, font: '700 42px Kanit', shadowOffset: 6,
  });

  drawPaperOverlay(c, { alpha: 0.16, seed: 42 });
  c.restore();
};

window.SHOTLIST = function SHOTLIST() {
  return [
    { name: 'cold_open_max', t: 1.2 },
    { name: 'dr_sam_stop', t: L.L02.t0 + 1.1 },
    { name: 'wave1_slash', t: T_SLASH_2 + 0.12 },
    { name: 'hp10_survivor', t: L.L05.t0 + 1.1 },
    { name: 'knight_poof', t: T_KNIGHT_POOF + 0.18 },
    { name: 'boss_lv99_evolve', t: T_EVOLVE + 0.65 },
    { name: 'clone_army', t: T_CLONE_SPAWN + 0.60 },
    { name: 'immune_zero', t: T_CLANG_3 + 0.18 },
    { name: 'gameover_warn', t: L.L10.t0 + 1.2 },
    { name: 'gameover_tip1', t: T_TIP1 + 0.5 },
    { name: 'gameover_tip2', t: T_TIP2 + 0.5 },
    { name: 'gameover_tip3', t: T_TIP3 + 0.5 },
  ];
};

window.READY = true;
