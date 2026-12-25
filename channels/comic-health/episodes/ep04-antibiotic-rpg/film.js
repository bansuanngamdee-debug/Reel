// Episode #4 — BODY_RPG Format ("หยุดกินยาฆ่าเชื้อเอง = อัปเวลบอสดื้อยา LV.99!")
// Behavioral Bedroom Cold Open + Doctor STOP Cut-In + 2D RPG HUD Arena + Boss LV.99 Evolution
// + GAME OVER Finale with 1-by-1 Giant Spotlight Icons (No Clinic Desk!) + Sentence-Bridge Loop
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
const CREAM = '#FFFDF7';
const SAGE = HEALTH_PALETTE.SAGE;
const EMERALD = HEALTH_PALETTE.EMERALD;
const OCHRE = HEALTH_PALETTE.OCHRE;
const CORAL = HEALTH_PALETTE.CORAL;
const RED_ALERT = HEALTH_PALETTE.ALERT;
const GOLD = HEALTH_PALETTE.GOLD;
const PLUM = '#5C3D5E';
const CRIMSON = '#C44B58';
const SLATE = '#5B6470';
const LIME_GERM = '#9AB85D';

await loadFonts('/fonts/');
const timing = await loadJson('/episode/build/dialogue_timing.json');
const lipsync = await loadJson('/episode/build/lipsync.json');
const anchors = await loadJson('/style-assets/cast/anchors.json');

const imgs = await loadAssets({
  bedroomBg: '/episode/assets/bedroom_nightstand_bg.png',
  guyToss: '/episode/assets/guy_toss_blister.png',
  knight: '/episode/assets/antibiotic_knight.png',
  minion: '/episode/assets/bacteria_minion.png',
  boss: '/episode/assets/bacteria_boss_lv99.png',
  vesselBg: '/style-assets/organs/blood_vessel_cutaway.png',
  doctor: '/style-assets/cast/doctor.png',
});

// PIL-calibrated anchor for guy_toss_blister.png (864x1152)
const GUY_TOSS_ANCHOR = {
  mode: 'human',
  ink: INK,
  inkStyle: 'hand_inked',
  eyeStyle: 'dot',
  blush: true,
  hasGlasses: false,
  eyeMidU: 0.538,
  eyeMidV: 0.336,
  eyeGapU: 0.125,
  eyeRxU: 0.0205,
  eyeRyU: 0.0185,
  browYU: -0.041,
  browWU: 0.027,
  browThick: 1.42,
  mouthXU: 0.008,
  mouthYU: 0.092,
  mouthScale: 0.90,
  lwU: 0.0044,
};

// Map dialogue lines by ID
const L = Object.fromEntries((timing.lines || []).map((ln) => [ln.id, ln]));
const DUR = Number(timing.dur || 54.0);
window.DUR = DUR;

// Exact Whisper + direct audio-audited word offsets (L07 speed=1.26, L11 speed=1.15)
const T_EVOLVE_OFF = 5.42; // relative to L07.t0 ("อัปเวลเป็นบอสดื้อยา เลเวลเก้าสิบเก้า!")
const T_TIP1_OFF = 2.00;   // relative to L11.t0 ("ครบโดส")
const T_TIP2_OFF = 3.04;   // relative to L11.t0 ("ทิ้งยาเหลือ ห้ามเก็บ")
const T_TIP3_OFF = 4.54;   // relative to L11.t0 ("ห้ามซื้อกินเองมั่ว ๆ")

const T_EVOLVE = L.L07.t0 + T_EVOLVE_OFF;
const T_TIP1 = L.L11.t0 + T_TIP1_OFF;
const T_TIP2 = L.L11.t0 + T_TIP2_OFF;
const T_TIP3 = L.L11.t0 + T_TIP3_OFF;

// Exact beat timestamps for Wave 1 slashes (3 weaklings KO'd during L03/L04 + tough survivor tanks L04 blow!)
const T_SLASH_1 = L.L03.t0 + 3.45; // w1 KO during "ล้างบางพวกเชื้ออ่อนแอก่อน!"
const T_SLASH_2 = L.L04.t0 + 0.50; // w2 KO mid-L04 scream
const T_SLASH_3 = L.L04.t0 + 1.80; // w3 KO end of L04 scream
const T_SLASH_4 = L.L04.t0 + 2.20; // tough survivor tanks CRIT! down to HP 10%
const T_KNIGHT_POOF = L.L06.t0 + Math.min(1.55, (L.L06.t1 - L.L06.t0) * 0.58);
const T_CLONE_SPAWN = L.L08.t0 + 0.55;
const T_CLANG_1 = L.L09.t0 + 0.55;
const T_CLANG_2 = L.L09.t0 + 1.15;
const T_CLANG_3 = L.L09.t0 + 1.85;

// Reusable offscreen buffer for soft bottom-faded half-body Doctor bust in Scene 4 Finale
const docBustCanvas = document.createElement('canvas');
docBustCanvas.width = W;
docBustCanvas.height = H;
const docBustCtx = docBustCanvas.getContext('2d');

// Build foreground nightstand + left lamp mask via single source-over union mask -> destination-in ONCE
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

  // Teak nightstand top edge (v=0.7664) + slanted sides down to bottom
  m.beginPath();
  m.moveTo(0, py(0.812));
  m.lineTo(px(0.085), py(0.766));
  m.lineTo(px(0.915), py(0.766));
  m.lineTo(W, py(0.812));
  m.lineTo(W, H);
  m.lineTo(0, H);
  m.closePath();
  m.fill();

  // Protruding left pleated bedside lamp (shade + stem + base)
  m.beginPath();
  m.moveTo(px(0.145), py(0.635));
  m.lineTo(px(0.252), py(0.635));
  m.lineTo(px(0.305), py(0.722));
  m.lineTo(px(0.212), py(0.735));
  m.lineTo(px(0.212), py(0.772));
  m.lineTo(px(0.258), py(0.785));
  m.lineTo(px(0.258), py(0.805));
  m.lineTo(px(0.070), py(0.805));
  m.lineTo(px(0.070), py(0.785));
  m.lineTo(px(0.184), py(0.772));
  m.lineTo(px(0.184), py(0.735));
  m.lineTo(px(0.092), py(0.722));
  m.closePath();
  m.fill();

  g.drawImage(img, dx, dy, dw, dh);
  g.globalCompositeOperation = 'destination-in';
  g.drawImage(maskCanvas, 0, 0);
  g.globalCompositeOperation = 'source-over';
  return c;
})();

// Audio & SFX Events extracted by render.js events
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
  { t: T_SLASH_4, type: 'sword_hit', gain: 0.85 },
  { t: L.L05.t0, type: 'alarm_pulse', d: Math.max(1.2, L.L06.t0 - L.L05.t0), gain: 0.28 },
  { t: L.L06.t0, type: 'gasp_sting', gain: 0.72 },
  { t: T_KNIGHT_POOF, type: 'slide_whistle_down', d: 0.42, gain: 0.9 },
  { t: T_KNIGHT_POOF + 0.04, type: 'pop', gain: 0.85 },
  { t: L.L07.t0, type: 'smoke_fight', d: 0.95, gain: 0.55 },
  { t: T_EVOLVE, type: 'level_up', gain: 1.05 },
  { t: T_EVOLVE + 0.05, type: 'sparkle', gain: 0.85 },
  { t: T_CLONE_SPAWN, type: 'thud', gain: 0.95 },
  { t: T_CLONE_SPAWN + 0.25, type: 'thud', gain: 0.95 },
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
// Drawing Helpers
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

function drawStarburst(c, cx, cy, rOuter, rInner, spikes, fill, stroke = INK, lw = 7, rot = 0) {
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

  // Subtle drop shadow
  c.save();
  c.translate(6, 10);
  oct(r);
  c.fillStyle = 'rgba(31,28,26,0.22)';
  c.fill();
  c.restore();

  oct(r);
  c.fillStyle = '#D93829';
  c.fill();
  c.lineWidth = 10;
  c.strokeStyle = INK;
  c.stroke();

  oct(r * 0.84);
  c.lineWidth = 7;
  c.strokeStyle = CREAM;
  c.stroke();

  c.font = `700 ${Math.round(r * 0.56)}px Kanit`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = CREAM;
  c.fillText('STOP', 0, 6);
  c.restore();
}

// Actor draw wrappers using PIL-calibrated face centers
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

  // PIL-calibrated emerald green cap center: (u=0.482, v=0.415)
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

  // Spinning cartoon stars when defeated/dizzy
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
    c.globalAlpha = tintDark * 0.25;
    c.fillStyle = PLUM;
    c.beginPath();
    c.ellipse(0, 0, w * 0.30, h * 0.38, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  // PIL-calibrated pale center: (u=0.478, v=0.455)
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

  // Optional floating mini HP bar above tough survivor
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

  // PIL-calibrated lavender-cream center: (u=0.490, v=0.460)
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

// Screen-space Mobile-First RPG Top HUD (clear of right rail x <= 875!)
function drawRpgHud(c, mode, hpFrac, t) {
  const isBoss = mode === 'boss';
  const isNoDrug = mode === 'nodrug';
  c.save();

  // Outer inked plaque: x=52, y=162, w=818 -> right edge 870!
  rrect(c, 52, 162, 818, 114, 30);
  c.fillStyle = isBoss ? '#38202B' : '#26342C';
  c.fill();
  c.lineWidth = 8;
  c.strokeStyle = INK;
  c.stroke();

  // Left Stage / Level Badge
  rrect(c, 68, 178, isBoss ? 290 : 250, 82, 22);
  c.fillStyle = isBoss ? CRIMSON : (isNoDrug ? RED_ALERT : EMERALD);
  c.fill();
  c.lineWidth = 5;
  c.strokeStyle = CREAM;
  c.stroke();
  c.font = '700 40px Kanit';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = CREAM;
  const badgeTxt = isBoss ? 'BOSS LV.99' : (isNoDrug ? 'ขาดยา!' : 'WAVE 1');
  c.fillText(badgeTxt, 68 + (isBoss ? 145 : 125), 221);

  // Right Chunky HP Bar (percentage ONLY — zero tiny stat text!)
  const bx = isBoss ? 380 : 340;
  const bw = 466 - (isBoss ? 0 : -0) - (isBoss ? 0 : 0);
  const barW = 848 - bx;
  const barY = 194;
  const barH = 52;
  rrect(c, bx, barY, barW, barH, 26);
  c.fillStyle = '#181615';
  c.fill();
  c.lineWidth = 5;
  c.strokeStyle = CREAM;
  c.stroke();

  const fillW = Math.max(0, (barW - 12) * clamp(hpFrac, 0, 1));
  if (fillW > 8) {
    rrect(c, bx + 6, barY + 6, fillW, barH - 12, 20);
    c.fillStyle = isBoss ? '#E85D4A' : (hpFrac <= 0.2 ? '#FF5238' : '#7BC96F');
    c.fill();
    // gloss stripe
    rrect(c, bx + 14, barY + 11, Math.max(0, fillW - 16), 12, 6);
    c.fillStyle = 'rgba(255,255,255,0.28)';
    c.fill();
  }

  // Segment ticks (4 blocks)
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
  c.lineWidth = 8;
  c.strokeStyle = INK;
  c.strokeText(pct, bx + barW * 0.5, barY + barH * 0.5 + 2);
  c.fillStyle = CREAM;
  c.fillText(pct, bx + barW * 0.5, barY + barH * 0.5 + 2);

  // Subtle flashing edge pulse on low HP or No-Drug warning
  if ((isNoDrug || (mode === 'wave1' && hpFrac <= 0.15)) && Math.sin(t * 14) > 0.2) {
    rrect(c, 52, 162, 818, 114, 30);
    c.lineWidth = 10;
    c.strokeStyle = GOLD;
    c.stroke();
  }
  c.restore();
}

// =========================================================================
// Scene 1: Bedroom Nightstand Cold Open + Doctor STOP Cut-In (L01-L02)
// =========================================================================
function renderScene1(t) {
  const cam = evalCameraTrack([
    { t: 0.0, zoom: 1.00, x: W * 0.5, y: H * 0.5 },
    { t: 0.35, zoom: 1.04, x: W * 0.5, y: H * 0.5 - 12, ease: 'eo' },
    { t: L.L02.t0, zoom: 1.04, x: W * 0.5, y: H * 0.5 - 12 },
    { t: L.L02.t0 + 0.28, zoom: 1.02, x: W * 0.5, y: H * 0.5 - 6, ease: 'eio' },
    { t: L.L03.t0 - 0.32, zoom: 1.02, x: W * 0.5, y: H * 0.5 - 6 },
    { t: L.L03.t0, zoom: 1.48, x: W * 0.5, y: H * 0.5 + 40, ease: 'ei' },
  ], t);

  const docIn = eio(clamp((t - L.L02.t0) / 0.32, 0, 1));
  const guyCx = lerp(W * 0.52, W * 0.30, docIn);
  const docCx = lerp(W + 320, W * 0.72, docIn);
  // Teak nightstand back edge sits at y ≈ 1471px; sprites h=1040 centered at cy=1090 sit cleanly behind (y=570..1610)!
  const gh = 1040;
  const gw = gh * (imgs.guyToss.naturalWidth / imgs.guyToss.naturalHeight);
  const dh = 1080;
  const dw = dh * (imgs.doctor.naturalWidth / imgs.doctor.naturalHeight);
  const guyCy = 1095 + Math.sin(t * 3.0) * 6;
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

    // Main Guy behind nightstand
    const sqG = drawSpeechSquash(talkGuy, 0.024);
    drawSprite(ctx, imgs.guyToss, guyCx, guyCy, gw, gh, { sx: sqG.sx, sy: sqG.sy });
    drawAnchoredFace(ctx, guyRect, GUY_TOSS_ANCHOR, {
      mouth: talkGuy,
      expr: guyExpr,
      lookAt: t >= L.L02.t0 ? [docHeadX, docHeadY] : [W * 0.52, guyHeadY + 120],
      t,
      seed: 7,
    });

    // Doctor enters from RIGHT facing LEFT at matching scale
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

    // Foreground nightstand + bedside lamp cleanly overlapping torsos!
    ctx.drawImage(nightstandFgCanvas, 0, 0);

    // Bold Red Octagonal Traffic STOP Sign in clean upper wall
    if (t >= L.L02.t0 + 0.04) {
      drawStopTrafficSign(ctx, W * 0.49, 410, 128, (t - L.L02.t0 - 0.04) / 0.22);
      if (t < L.L02.t0 + 0.65) {
        drawShockLines(ctx, guyHeadX, guyHeadY - 40, t, {
          radius: 155, count: 9, len: 34, color: RED_ALERT, lw: 7,
        });
      }
    }
  });

  // Top Curiosity Hook Banner (0.0 -> 2.85s, screen-space — closer to character + bigger tag!)
  if (t < 2.85) {
    drawHookBanner(ctx, 'หยุดยาเอง = แจกเวลให้บอส?!', t, {
      ...HEALTH_HOOK_STYLE,
      y: 375,
      size: 58,
      tagSize: 46,
      tStart: 0.0,
      tEnd: 2.85,
      tag: 'ระวัง!',
    });
  }
}

// =========================================================================
// Scene 2: WAVE 1 RPG Battle Arena (L03-L06)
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

  // Squad HP drains cleanly across 3 weakling KOs + survivor CRIT down to 10%!
  let hpFrac = 1.0;
  if (t >= T_SLASH_1 && t < T_SLASH_2) hpFrac = lerp(1.0, 0.72, eo(clamp((t - T_SLASH_1) / 0.28, 0, 1)));
  else if (t >= T_SLASH_2 && t < T_SLASH_3) hpFrac = lerp(0.72, 0.40, eo(clamp((t - T_SLASH_2) / 0.28, 0, 1)));
  else if (t >= T_SLASH_3 && t < T_SLASH_4) hpFrac = lerp(0.40, 0.15, eo(clamp((t - T_SLASH_3) / 0.24, 0, 1)));
  else if (t >= T_SLASH_4) hpFrac = lerp(0.15, 0.10, eo(clamp((t - T_SLASH_4) / 0.24, 0, 1)));

  const talkK = getMouthLevel(lipsync, 'knight', t);
  const talkM = getMouthLevel(lipsync, 'minion', t);
  const talkB = getMouthLevel(lipsync, 'boss', t);

  withCamera(ctx, cam, () => {
    // Rich warm blood vessel backdrop softened gently for RPG arena readability
    ctx.fillStyle = '#F3E5D8';
    ctx.fillRect(-120, -120, W + 240, H + 240);
    drawBgCover(ctx, imgs.vesselBg);
    ctx.fillStyle = 'rgba(245, 239, 228, 0.38)';
    ctx.fillRect(-120, -120, W + 240, H + 240);

    // Subtle ground battle ellipse shadows
    const floorY = 1135;
    ctx.fillStyle = 'rgba(31, 28, 26, 0.18)';
    ctx.beginPath();
    ctx.ellipse(W * 0.52, floorY + 25, 480, 56, 0, 0, Math.PI * 2);
    ctx.fill();

    // 4 Bacteria: 3 bright-lime weaklings (Zephyr screams in L04!) + 1 darker tough survivor (STRICTLY CLOSED until L05 Fenrir!)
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

    // Tough survivor (plum-tinted): mouth strictly CLOSED (talk: 0) throughout L03 & L04; speaks ONLY in L05 (Fenrir)!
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
    // Knight poofs away cleanly when patient stops drug!
    drawComicSmokeCloud(ctx, t, T_KNIGHT_POOF - 0.04, T_KNIGHT_POOF + 0.65, 290, 965, 0.78);

    // Slash arcs & floating RPG damage numbers
    drawSlashArc(ctx, 550, 910, 122, t, T_SLASH_1);
    drawSlashArc(ctx, 615, 1050, 128, t, T_SLASH_2);
    drawSlashArc(ctx, 690, 940, 132, t, T_SLASH_3);
    drawSlashArc(ctx, 800, 985, 142, t, T_SLASH_4);

    drawDamagePop(ctx, 550, 805, '-40!', t, T_SLASH_1 + 0.04, GOLD, 78);
    drawDamagePop(ctx, 615, 925, '-50!', t, T_SLASH_2 + 0.04, GOLD, 78);
    drawDamagePop(ctx, 690, 825, '-50!', t, T_SLASH_3 + 0.04, GOLD, 80);
    drawDamagePop(ctx, 795, 765, 'CRIT!', t, T_SLASH_4 + 0.04, '#FF6B4A', 84);
  });

  // Screen-space Mobile-First RPG HUD
  drawRpgHud(ctx, t >= L.L06.t0 ? 'nodrug' : 'wave1', hpFrac, t);
}

// =========================================================================
// Scene 3: Boss Evolution LV.99 & Immune Counterattack (L07-L09)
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
    // Rich darkened crimson-plum backdrop wash once Boss evolves
    ctx.fillStyle = '#EFE1DD';
    ctx.fillRect(-120, -120, W + 240, H + 240);
    drawBgCover(ctx, imgs.vesselBg);
    ctx.fillStyle = evolved ? 'rgba(92, 61, 94, 0.36)' : 'rgba(245, 239, 228, 0.34)';
    ctx.fillRect(-120, -120, W + 240, H + 240);

    // Golden evolution starburst behind Boss LV.99!
    if (evolved && t < L.L09.t0) {
      drawStarburst(ctx, W * 0.56, 940, 390, 265, 16, 'rgba(255,224,102,0.52)', GOLD, 6, t * 0.85);
    }

    // Battleground shadow
    ctx.fillStyle = 'rgba(31, 28, 26, 0.24)';
    ctx.beginPath();
    ctx.ellipse(W * 0.52, 1175, 480, 62, 0, 0, Math.PI * 2);
    ctx.fill();

    // Transform Minion -> Boss LV.99!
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

    // Transformation Smoke Cloud right on T_EVOLVE
    drawComicSmokeCloud(ctx, t, T_EVOLVE - 0.16, T_EVOLVE + 0.56, 565, 935, 1.15);

    // Bold LEVEL UP! popup banner during L07
    if (evolved && t < L.L08.t0 + 0.4) {
      const lp = back(clamp((t - T_EVOLVE) / 0.24, 0, 1), 2.1);
      ctx.save();
      ctx.translate(W * 0.48, 560);
      ctx.scale(lp, lp);
      ctx.rotate(-0.06);
      rrect(ctx, -290, -68, 580, 136, 34);
      cFillAndStroke(ctx, GOLD, INK, 10);
      ctx.font = '700 72px Kanit';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = RED_ALERT;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 10;
      ctx.strokeText('LEVEL UP!', 0, 4);
      ctx.fillText('LEVEL UP!', 0, 4);
      ctx.restore();
    }

    // Round 2: Antibiotic Knight returns & strikes 0! 0! IMMUNE!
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

      // Shield clang sparks!
      for (const tc of [T_CLANG_1, T_CLANG_2, T_CLANG_3]) {
        if (t >= tc && t < tc + 0.22) {
          drawStarburst(ctx, 510, 935, 72, 26, 8, CREAM, GOLD, 5, t * 8);
        }
      }
      drawDamagePop(ctx, 530, 815, '0!', t, T_CLANG_1, '#D8E3EC', 88);
      drawDamagePop(ctx, 580, 770, '0!', t, T_CLANG_2, '#D8E3EC', 88);
      drawDamagePop(ctx, 520, 720, 'IMMUNE!', t, T_CLANG_3, GOLD, 84);
    }
  });

  drawRpgHud(ctx, evolved ? 'boss' : 'wave1', evolved ? 1.0 : 0.10, t);
}

function cFillAndStroke(c, fill, stroke, lw = 8) {
  c.fillStyle = fill;
  c.fill();
  c.lineWidth = lw;
  c.strokeStyle = stroke;
  c.stroke();
}

// =========================================================================
// Scene 4: GAME OVER Arcade Finale + 1-by-1 Giant Spotlight Icons (L10-L12)
// =========================================================================
function drawTipFullDose(cx, cy, r) {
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

  // Crisp full 2x3 medicine blister pack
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
  // Bold green check badge corner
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

function drawTipNoLeftover(cx, cy, r) {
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

  // Half-empty leftover blister pack
  rrect(ctx, -32, -42, 64, 84, 12);
  cFillAndStroke(ctx, '#DDE3E0', INK, 5);
  rrect(ctx, -22, -28, 18, 13, 6);
  cFillAndStroke(ctx, EMERALD, INK, 3);
  rrect(ctx, 4, -28, 18, 13, 6);
  cFillAndStroke(ctx, '#9BA5A0', INK, 3);
  rrect(ctx, -22, 0, 18, 13, 6);
  cFillAndStroke(ctx, EMERALD, INK, 3);

  // Bold red ban circle + slash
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

function drawTipNoSelfBuy(cx, cy, r) {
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

  // Bold red ban circle + slash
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
  // Locked static tripod (zoom: 1.00) per Director-Grade Finale standard
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);
  // Subtle warm background radial wash
  const bgG = ctx.createRadialGradient(W * 0.5, 520, 80, W * 0.5, 760, 1100);
  bgG.addColorStop(0, '#FFFDF7');
  bgG.addColorStop(1, '#EADEC8');
  ctx.fillStyle = bgG;
  ctx.fillRect(0, 0, W, H);

  // TOP HALF: Retro-Ink GAME OVER Arcade Card (y=162..720)
  const cardP = back(clamp((t - L.L10.t0) / 0.28, 0, 1), 1.6);
  ctx.save();
  ctx.translate(W * 0.5, 440);
  ctx.scale(cardP, cardP);
  rrect(ctx, -470, -275, 940, 550, 44);
  cFillAndStroke(ctx, '#2C2126', INK, 12);

  // Inner soft vignette border
  rrect(ctx, -444, -249, 888, 498, 30);
  ctx.lineWidth = 4;
  ctx.strokeStyle = GOLD;
  ctx.stroke();

  // GAME OVER bold headline
  ctx.font = '700 84px Kanit';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 14;
  ctx.strokeStyle = INK;
  ctx.strokeText('GAME OVER', 0, -162);
  ctx.fillStyle = RED_ALERT;
  ctx.fillText('GAME OVER', 0, -162);

  // Smug Boss LV.99 left vs defeated dizzy Knight right
  drawBossActor(ctx, -195, 75, 345, t, { expr: 'smirk', seed: 43 });
  drawKnightActor(ctx, 215, 92, 290, t, { expr: 'pain', rot: 0.22, dizzy: true, seed: 17 });
  ctx.restore();

  // LOWER BAND (y=750..1395, organically fading above captions at y=1436!):
  // Left: Soft painterly mint watercolor brush wash + FREE half-body Doctor bust (NO circular medallion!)
  const talkDoc = getMouthLevel(lipsync, 'doctor', t);
  ctx.save();
  ctx.translate(242, 1060);
  // Layered organic mint-sage gouache brush strokes (zero hard outline box!)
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
  // Diagonal soft painter brush swipe
  ctx.save();
  ctx.rotate(-0.28);
  ctx.globalAlpha = 0.42;
  ctx.fillStyle = '#C4DFCD';
  rrect(ctx, -255, -75, 495, 120, 60);
  ctx.fill();
  ctx.restore();
  ctx.restore();

  // Render half-body Doctor onto offscreen canvas with soft vertical fade at lower torso (1275 -> 1395)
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
  // Soft vertical bottom fade into cream paper background
  docBustCtx.globalCompositeOperation = 'destination-out';
  const fadeG = docBustCtx.createLinearGradient(0, 1275, 0, 1395);
  fadeG.addColorStop(0.0, 'rgba(0,0,0,0)');
  fadeG.addColorStop(1.0, 'rgba(0,0,0,1)');
  docBustCtx.fillStyle = fadeG;
  docBustCtx.fillRect(0, 1270, W, H - 1270);
  docBustCtx.restore();
  ctx.drawImage(docBustCanvas, 0, 0);

  // Right (cx=748, cy=1000, generous clearance from Doctor face): 1-by-1 Giant Spotlight Icons!
  let activeTip = null;
  if (t >= T_TIP3) {
    activeTip = { t0: T_TIP3, r: 144, label: 'ไม่ซื้อเอง', size: 64, color: RED_ALERT, draw: drawTipNoSelfBuy };
  } else if (t >= T_TIP2) {
    activeTip = { t0: T_TIP2, r: 144, label: 'ไม่เก็บยา', size: 64, color: RED_ALERT, draw: drawTipNoLeftover };
  } else if (t >= T_TIP1) {
    activeTip = { t0: T_TIP1, r: 144, label: 'ครบโดส', size: 66, color: EMERALD, draw: drawTipFullDose };
  } else {
    // Calm warning card during L10 before L11 tips start
    const lp = clamp((t - L.L10.t0) / 0.3, 0, 1);
    ctx.save();
    ctx.globalAlpha = lp;
    ctx.translate(748, 1015);
    rrect(ctx, -170, -102, 340, 204, 34);
    cFillAndStroke(ctx, CREAM, INK, 8);
    ctx.font = '700 52px Kanit';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PLUM;
    ctx.fillText('บอสดื้อยา', 0, -26);
    ctx.fillStyle = RED_ALERT;
    ctx.font = '700 40px Kanit';
    ctx.fillText('ยาเดิมเอาไม่อยู่!', 0, 40);
    ctx.restore();
  }

  if (activeTip) {
    const p = back(clamp((t - activeTip.t0) / 0.24, 0, 1), 2.0);
    ctx.save();
    ctx.translate(748, 1000);
    ctx.scale(p, p);
    ctx.fillStyle = 'rgba(255,253,247,0.85)';
    ctx.beginPath();
    ctx.arc(0, 0, activeTip.r + 18, 0, Math.PI * 2);
    ctx.fill();
    activeTip.draw(0, 0, activeTip.r);
    ctx.font = `700 ${activeTip.size}px Kanit`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 12;
    ctx.strokeStyle = CREAM;
    ctx.strokeText(activeTip.label, 0, activeTip.r + 64);
    ctx.fillStyle = activeTip.color;
    ctx.fillText(activeTip.label, 0, activeTip.r + 64);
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

  drawPaperOverlay(ctx, { alpha: 0.20 });

  // Always-on 9:16 Safe-Zone Pop Captions (0:00 -> end!)
  drawPopCaption(ctx, timing, t, {
    y: H * 0.748,
    x: 490,
    maxW: 740,
    size: 76,
    stroke: INK,
  });
};

// High-impact Viral 9:16 RPG Cover Thumbnail
window.drawCover = function drawCover(c) {
  c.save();
  const bg = c.createRadialGradient(W * 0.5, 860, 120, W * 0.5, 860, 1180);
  bg.addColorStop(0, '#FFF5E0');
  bg.addColorStop(0.55, '#E9CFD0');
  bg.addColorStop(1, '#5C3D5E');
  c.fillStyle = bg;
  c.fillRect(0, 0, W, H);

  drawStarburst(c, W * 0.62, 820, 440, 295, 16, 'rgba(255,224,102,0.48)', GOLD, 6, 0.15);

  // Boss LV.99 dominating right side
  drawBossActor(c, 675, 840, 620, 0, { expr: 'smirk', seed: 43 });
  // Antibiotic Knight left side
  drawKnightActor(c, 275, 965, 420, 0, { expr: 'shock', rot: -0.06, seed: 17 });

  // Bold 0! damage clash badge
  drawStarburst(c, 455, 650, 96, 62, 10, CREAM, RED_ALERT, 7, -0.1);
  c.font = '700 66px Kanit';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineWidth = 10;
  c.strokeStyle = INK;
  c.strokeText('0!', 455, 654);
  c.fillStyle = RED_ALERT;
  c.fillText('0!', 455, 654);

  // Top Headline Pill
  rrect(c, 74, 148, 932, 178, 42);
  cFillAndStroke(c, GOLD, INK, 10);
  c.font = '700 76px Kanit';
  c.lineWidth = 10;
  c.strokeStyle = INK;
  c.strokeText('หยุดยาเอง = อัปเวลบอส!', W * 0.5, 240);
  c.fillStyle = RED_ALERT;
  c.fillText('หยุดยาเอง = อัปเวลบอส!', W * 0.5, 240);

  // BOSS LV.99 badge
  rrect(c, 595, 360, 380, 88, 28);
  cFillAndStroke(c, CRIMSON, INK, 8);
  c.font = '700 48px Kanit';
  c.fillStyle = CREAM;
  c.fillText('BOSS LV.99', 785, 406);

  // Safe Bottom Pill (y <= 1385!)
  rrect(c, 118, 1295, 844, 90, 45);
  cFillAndStroke(c, INK, CREAM, 6);
  c.font = '700 44px Kanit';
  c.fillStyle = GOLD;
  c.fillText('กินยาฆ่าเชื้อไม่ครบโดส เกิดอะไรขึ้น?', W * 0.5, 1342);

  drawPaperOverlay(c, { alpha: 0.16 });
  c.restore();
};

window.SHOTLIST = function SHOTLIST() {
  return [
    { name: 'cold_open_guy', t: 1.2 },
    { name: 'doctor_stop', t: L.L02.t0 + 1.0 },
    { name: 'wave1_slash', t: T_SLASH_2 + 0.12 },
    { name: 'hp10_survivor', t: L.L05.t0 + 1.0 },
    { name: 'knight_poof', t: T_KNIGHT_POOF + 0.16 },
    { name: 'boss_lv99_evolve', t: T_EVOLVE + 0.55 },
    { name: 'clone_army', t: T_CLONE_SPAWN + 0.55 },
    { name: 'immune_zero', t: T_CLANG_3 + 0.18 },
    { name: 'gameover_tip1', t: T_TIP1 + 0.5 },
    { name: 'gameover_tip2', t: T_TIP2 + 0.5 },
    { name: 'gameover_tip3', t: T_TIP3 + 0.5 },
  ];
};

window.READY = true;
