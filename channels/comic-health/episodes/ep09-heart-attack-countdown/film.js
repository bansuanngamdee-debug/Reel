// Episode #9 v2 — SURVIVAL_COUNTDOWN Format (Tone I-A: Emergency Golden Hour)
// "วินาทีที่หัวใจเริ่มขาดเลือด! นับถอยหลังก่อนกล้ามเนื้อหัวใจพังถาวร"
// v2 Upgrades:
// - Dedicated coronary_vessel_bg feeding the Heart + bumpy golden cholesterol/calcium clot_blocker rolling wall-to-wall!
// - Scene 3 focuses HUGE on heart_hero with progressive source-atop myocardial tissue damage (healthy -> blue-grey ischemic -> dark necrotic -> expanding ⚡ arrhythmia) + pointer callouts + zoomed cameo!
// - Scene 4 uses FULL-BODY doctor_standing.png grounded firmly on living-room wood floor at matching human scale!
import {
  W, H, clamp, lerp, eo, ei, eio, back,
  loadFonts, loadAssets, loadJson,
  getMouthLevel,
  drawSprite, drawBgCover, withCamera, evalCameraTrack,
  drawWatercolorWash, drawPaperOverlay, drawAnchoredFace, drawPopCaption, drawHookBanner,
} from '/engine.js';
import { HEALTH_PALETTE, HEALTH_HOOK_STYLE } from '/channel/channel.js';
import {
  drawShockLines, drawComicSmokeCloud, drawSpeechSquash,
} from '/fx.js';

const cv = document.getElementById('c');
const ctx = cv.getContext('2d');

const INK = HEALTH_PALETTE.INK;
const PAPER = HEALTH_PALETTE.PAPER;
const CREAM = '#FFFDF7';
const EMERALD = HEALTH_PALETTE.EMERALD;
const GOLD = HEALTH_PALETTE.GOLD;
const CRIMSON = '#C92A2A';
const STOP_RED = '#D93829';
const SLATE_DARK = '#241C22';
const O2_BLUE = '#3EA6E6';
const O2_LIGHT = '#B8E5FF';
const PLAQUE_GOLD = '#E8BE4A';
const ECG_GREEN = '#58F08D';
const ECG_AMBER = '#FFD166';
const ECG_RED = '#FF4D4D';

await loadFonts('/fonts/');
const timing = await loadJson('/episode/build/dialogue_timing.json');
const lipsync = await loadJson('/episode/build/lipsync.json');
const anchors = await loadJson('/style-assets/cast/anchors.json');

const imgs = await loadAssets({
  sofaBg: '/channel-assets/living_room_sofa.png',
  coronaryBg: '/episode/assets/coronary_vessel_bg.png',
  roomBg: '/episode/assets/heart_room_bg.png',
  elderClutch: '/episode/assets/elder_chest_clutch.png',
  heart: '/episode/assets/heart_hero.png',
  clot: '/episode/assets/clot_blocker.png',
  doctor: '/style-assets/cast/doctor.png',
  doctorStanding: '/channel-assets/doctor_standing.png',
});

const DUR = Number(timing.dur || 59.11);
const L = Object.fromEntries((timing.lines || []).map((l) => [l.id, l]));

// Scene boundaries
const T_S2 = L.L02.t0; // Dedicated Coronary Artery blockage
const T_S3 = L.L03.t0; // Giant Heart Focus Countdown (00:10 -> 00:30 -> 01:00 -> 02:00)
const T_S4 = L.L07.t0; // Full-body standing Doctor STOP! cut-in inside living room
const T_S5 = L.L09.t0; // SAVE POINT 90m card + Universal Non-Desk Finale Host

// Action beats
const T_CLOT_SLAM = L.L02.t0 + 1.25;
const T_SYMPTOM_CLOUD = L.L04.t0 + 1.00;
const T_CELL_DEATH = L.L05.t0 + 1.15;
const T_CRITICAL_STAMP = L.L06.t0 + 1.55;
const T_NO_SLEEP_PILL = L.L07.t0 + 1.35;
const T_NO_DRIVE_PILL = L.L07.t0 + 2.75;

// Exact faster-whisper aligned finale icon beats on sped-up vo.wav L10 slice
const T_TIP1 = L.L10.t0 + 1.52; // "1. หยุดพักนั่งนิ่ง ๆ"
const T_TIP2 = L.L10.t0 + 3.26; // "2. โทร 1669 ทันที"
const T_TIP3 = L.L10.t0 + 5.18; // "3. ห้ามขับรถเอง!"

// ===== PIL-Calibrated Blank-Face Anchors =====
// elder_chest_clutch.png (864x1152)
const ELDER_CLUTCH_ANCHOR = {
  mode: 'human', ink: INK, inkStyle: 'hand_inked', eyeStyle: 'dot', blush: true, hasGlasses: true,
  eyeMidU: 0.516, eyeMidV: 0.219, eyeGapU: 0.092, eyeRxU: 0.017, eyeRyU: 0.015,
  browYU: -0.044, browWU: 0.024, browThick: 1.42, mouthXU: 0.008, mouthYU: 0.068, mouthScale: 0.80, lwU: 0.0042,
};

// doctor_standing.png (864x1152, footV=0.9661 — calibrated from EP 7)
const DOCTOR_STANDING_ANCHOR = {
  mode: 'human', ink: INK, inkStyle: 'hand_inked', eyeStyle: 'dot', blush: true, hasGlasses: true,
  eyeMidU: 0.518, eyeMidV: 0.193, eyeGapU: 0.078, eyeRxU: 0.0125, eyeRyU: 0.0108,
  browYU: -0.029, browWU: 0.016, browThick: 1.38, mouthXU: 0.004, mouthYU: 0.056, mouthScale: 0.56, lwU: 0.0028,
};

// heart_hero.png (1024x1024) — uniform coral-crimson front, headband bot v=0.324, feet v=0.936
const HEART_ANCHOR = {
  mode: 'mascot', ink: INK, inkStyle: 'hand_inked', eyeStyle: 'sclera', blush: false, hasGlasses: false,
  eyeMidU: 0.500, eyeMidV: 0.452, eyeGapU: 0.165, eyeRxU: 0.036, eyeRyU: 0.033,
  browYU: -0.068, browWU: 0.044, browThick: 1.65, mouthXU: 0.0, mouthYU: 0.112, mouthScale: 1.00, lwU: 0.0054,
};

// NEW golden cholesterol/calcified plaque clot_blocker.png (1024x1024)
// Smooth golden front u=[0.355..0.643] mid=0.499, wide palm span=0.859, feet v=0.919
const CLOT_ANCHOR = {
  mode: 'mascot', ink: INK, inkStyle: 'hand_inked', eyeStyle: 'sclera', blush: false, hasGlasses: false,
  eyeMidU: 0.499, eyeMidV: 0.425, eyeGapU: 0.118, eyeRxU: 0.029, eyeRyU: 0.026,
  browYU: -0.056, browWU: 0.036, browThick: 1.68, mouthXU: 0.0, mouthYU: 0.105, mouthScale: 0.88, lwU: 0.0048,
};

// Calibrated heart_room_bg coordinates (1080x1920 cover)
const ECG_RECT = { x: 706, y: 546, w: 268, h: 214 };
const NOZZLE_TIP = { x: 325, y: 799 };
const DECK_TOP_Y = 1272;
const FLOOR_FEET_Y = 1296;

// Calibrated coronary_vessel_bg.png lumen centerline & pinch choke point (1080x1920)
const CORONARY_PTS = [
  [180, 610],
  [335, 720],
  [455, 830],
  [562, 955], // narrowest choke point between golden plaque bumps!
  [642, 1110],
  [705, 1280],
];
const BLOCK_X = 562;
const BLOCK_Y = 955;

// Reusable offscreen canvases
const docBustCanvas = document.createElement('canvas');
docBustCanvas.width = W; docBustCanvas.height = H;
const docBustCtx = docBustCanvas.getContext('2d');

const heartCanvas = document.createElement('canvas');
heartCanvas.width = W; heartCanvas.height = H;
const heartCtx = heartCanvas.getContext('2d');

// ===== Helpers =====
function posMod(n, m) { return ((n % m) + m) % m; }
function mouthAt(speaker, t) { return clamp(getMouthLevel(lipsync, speaker, t) || 0, 0, 1); }
function easePop(t, t0, dur = 0.28) { return t < t0 ? 0 : back(clamp((t - t0) / dur, 0, 1)); }
function samplePoly(pts, u) {
  const uu = clamp(u, 0, 1) * (pts.length - 1);
  const i = Math.min(pts.length - 2, Math.floor(uu));
  const f = uu - i;
  return [lerp(pts[i][0], pts[i + 1][0], f), lerp(pts[i][1], pts[i + 1][1], f)];
}

function drawRoundedRect(c, x, y, w, h, r) {
  const rr = Math.min(r, w * 0.5, h * 0.5);
  c.beginPath();
  c.moveTo(x + rr, y);
  c.arcTo(x + w, y, x + w, y + h, rr);
  c.arcTo(x + w, y + h, x, y + h, rr);
  c.arcTo(x, y + h, x, y, rr);
  c.arcTo(x, y, x + w, y, rr);
  c.closePath();
}

function drawBadgePill(c, text, cx, cy, bg, fg, size = 36, padY = 12, padX = 28, opts = {}) {
  c.save();
  c.font = `800 ${size}px Kanit, sans-serif`;
  const tw = c.measureText(text).width;
  const pw = tw + padX * 2;
  const ph = size + padY * 2;
  const x = cx - pw * 0.5;
  const y = cy - ph * 0.5;
  if (opts.shadow !== false) {
    drawRoundedRect(c, x + 4, y + 6, pw, ph, ph * 0.5);
    c.fillStyle = 'rgba(31,28,26,0.22)';
    c.fill();
  }
  drawRoundedRect(c, x, y, pw, ph, ph * 0.5);
  c.fillStyle = bg;
  c.fill();
  c.strokeStyle = opts.border || INK;
  c.lineWidth = opts.lw || 5;
  c.stroke();
  c.fillStyle = fg;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, cx, cy + 2);
  c.restore();
}

function drawShoeShadows(c, cx, feetY, spanW, ry = 11, alpha = 0.26) {
  c.save();
  c.fillStyle = `rgba(31,28,26,${alpha})`;
  for (const dir of [-1, 1]) {
    c.beginPath();
    c.ellipse(cx + dir * spanW * 0.28, feetY, spanW * 0.22, ry, 0, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

function drawGroundedMascot(c, img, anchor, feetV, cx, feetY, size, talk, faceOpts = {}) {
  const sq = drawSpeechSquash(talk, faceOpts.squashAmt ?? 0.030);
  const w = size * sq.sx;
  const h = size * sq.sy;
  const cy = feetY - (feetV - 0.5) * h;
  const rect = { x: cx - w * 0.5, y: cy - h * 0.5, w, h };
  drawSprite(c, img, cx, cy, w, h, { flipX: !!faceOpts.flipX, rot: faceOpts.rot || 0 });
  drawAnchoredFace(c, rect, anchor, {
    mouth: talk, expr: faceOpts.expr, smile: faceOpts.smile, lookAt: faceOpts.lookAt,
    flipX: !!faceOpts.flipX, t: faceOpts.t || 0, seed: faceOpts.seed || 1,
  });
  return rect;
}

function drawSweatDrop(c, x, y, sc = 1) {
  c.save();
  c.translate(x, y);
  c.scale(sc, sc);
  c.beginPath();
  c.moveTo(0, -24);
  c.quadraticCurveTo(18, 2, 13, 15);
  c.arc(0, 14, 13, 0.08, Math.PI - 0.08);
  c.quadraticCurveTo(-18, 2, 0, -24);
  c.closePath();
  c.fillStyle = '#9ED8F5';
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 4;
  c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.85)';
  c.beginPath();
  c.ellipse(-4, 7, 3.5, 6, -0.2, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

function drawO2Orb(c, x, y, r = 24, faded = false) {
  c.save();
  c.translate(x, y);
  if (faded) c.globalAlpha = 0.42;
  c.fillStyle = O2_BLUE;
  c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fill();
  c.strokeStyle = INK; c.lineWidth = Math.max(3, r * 0.16); c.stroke();
  c.fillStyle = O2_LIGHT;
  c.beginPath(); c.ellipse(-r * 0.28, -r * 0.30, r * 0.28, r * 0.18, -0.5, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#FFFFFF';
  c.font = `900 ${Math.round(r * 0.88)}px Kanit, sans-serif`;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('O₂', 0, 2);
  c.restore();
}

function drawStopSign(c, cx, cy, r = 104, sc = 1) {
  if (sc <= 0) return;
  c.save();
  c.translate(cx, cy);
  c.scale(sc, sc);
  const drawOct = (rad) => {
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = Math.PI / 8 + (i * Math.PI) / 4;
      const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
      if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.closePath();
  };
  drawOct(r + 6); c.fillStyle = 'rgba(31,28,26,0.22)'; c.fill();
  drawOct(r); c.fillStyle = STOP_RED; c.fill(); c.strokeStyle = INK; c.lineWidth = 7; c.stroke();
  drawOct(r - 12); c.strokeStyle = CREAM; c.lineWidth = 6; c.stroke();
  c.fillStyle = CREAM; c.font = '900 60px Kanit, sans-serif';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('STOP', 0, 4);
  c.restore();
}

function drawUnionCloud(c, circles, fill = CREAM, stroke = INK, lw = 6) {
  c.save();
  c.fillStyle = stroke;
  for (const [x, y, r] of circles) { c.beginPath(); c.arc(x, y, r + lw, 0, Math.PI * 2); c.fill(); }
  c.fillStyle = fill;
  for (const [x, y, r] of circles) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
  c.restore();
}

// Hand-inked curved pointer arrow with crisp arrowhead
function drawPointerArrow(c, x0, y0, x1, y1, color = CRIMSON, lw = 7) {
  const cx = (x0 + x1) * 0.5 + (y1 - y0) * 0.14;
  const cy = (y0 + y1) * 0.5 - (x1 - x0) * 0.10;
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  // Subtle dark outer rim
  c.strokeStyle = INK;
  c.lineWidth = lw + 5;
  c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(cx, cy, x1, y1); c.stroke();
  c.strokeStyle = color;
  c.lineWidth = lw;
  c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(cx, cy, x1, y1); c.stroke();
  const ang = Math.atan2(y1 - cy, x1 - cx);
  c.translate(x1, y1);
  c.rotate(ang);
  c.fillStyle = color;
  c.strokeStyle = INK;
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(8, 0); c.lineTo(-18, -13); c.lineTo(-12, 0); c.lineTo(-18, 13); c.closePath();
  c.fill(); c.stroke();
  c.restore();
}

// Lightning bolt spark for erratic arrhythmia (02:00)
function drawBolt(c, x, y, sc = 1, rot = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(sc, sc);
  c.fillStyle = GOLD;
  c.strokeStyle = CRIMSON;
  c.lineWidth = 4.5;
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(6, -34); c.lineTo(-16, 4); c.lineTo(2, 4); c.lineTo(-10, 34); c.lineTo(18, -6); c.lineTo(0, -6);
  c.closePath();
  c.fill(); c.stroke();
  c.restore();
}

// Raised warm-oak engine room stage deck so heart_hero stands firmly ABOVE 2-line captions!
function drawEngineDeck(c) {
  c.save();
  c.fillStyle = '#6B4E34';
  c.strokeStyle = INK;
  c.lineWidth = 5;
  for (const lx of [110, 916]) {
    c.fillRect(lx, DECK_TOP_Y + 38, 54, 150);
    c.strokeRect(lx, DECK_TOP_Y + 38, 54, 150);
  }
  c.fillStyle = 'rgba(31,28,26,0.16)';
  c.fillRect(62, DECK_TOP_Y + 46, 956, 20);
  c.beginPath();
  c.moveTo(86, DECK_TOP_Y - 34);
  c.lineTo(994, DECK_TOP_Y - 34);
  c.lineTo(1038, DECK_TOP_Y + 26);
  c.lineTo(42, DECK_TOP_Y + 26);
  c.closePath();
  c.fillStyle = '#E5BE8A';
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 5.5;
  c.lineJoin = 'round';
  c.stroke();
  c.strokeStyle = 'rgba(92,58,30,0.28)';
  c.lineWidth = 2.5;
  for (const u of [0.22, 0.42, 0.62, 0.80]) {
    c.beginPath();
    c.moveTo(lerp(86, 994, u), DECK_TOP_Y - 32);
    c.lineTo(lerp(42, 1038, u), DECK_TOP_Y + 24);
    c.stroke();
  }
  drawRoundedRect(c, 42, DECK_TOP_Y + 22, 996, 40, 8);
  c.fillStyle = '#B8844E';
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 5.5;
  c.stroke();
  c.fillStyle = GOLD;
  for (const rx of [92, 340, 540, 740, 988]) {
    c.beginPath();
    c.arc(rx, DECK_TOP_Y + 42, 5.5, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 2;
    c.stroke();
  }
  c.restore();
}

// Live ECG Waveform clipped inside heart_room_bg's built-in dark CRT wall monitor
function drawLiveECG(c, t, mode = 'stressed') {
  const { x, y, w, h } = ECG_RECT;
  c.save();
  drawRoundedRect(c, x, y, w, h, 20);
  c.clip();

  c.strokeStyle = 'rgba(88,240,141,0.12)';
  c.lineWidth = 2;
  for (let gx = x; gx <= x + w; gx += 34) {
    c.beginPath(); c.moveTo(gx, y); c.lineTo(gx, y + h); c.stroke();
  }
  for (let gy = y; gy <= y + h; gy += 34) {
    c.beginPath(); c.moveTo(x, gy); c.lineTo(x + w, gy); c.stroke();
  }

  const col = mode === 'critical' ? ECG_RED : (mode === 'warning' ? ECG_AMBER : ECG_GREEN);
  const speed = mode === 'critical' ? 2.75 : (mode === 'warning' ? 2.05 : 1.72);
  const cy = y + h * 0.56;
  const amp = mode === 'critical' ? h * 0.36 : h * 0.30;

  const trace = () => {
    c.beginPath();
    const n = 72;
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const ph = posMod(u * 2.1 - t * speed, 1);
      let wy = 0;
      if (mode === 'critical') {
        wy = Math.sin(ph * Math.PI * 10 + t * 14) * 0.52 + (ph > 0.42 && ph < 0.54 ? -0.95 : 0);
      } else {
        if (ph > 0.14 && ph < 0.22) wy = -0.22 * Math.sin(((ph - 0.14) / 0.08) * Math.PI);
        else if (ph > 0.32 && ph < 0.36) wy = 0.28;
        else if (ph >= 0.36 && ph < 0.43) wy = -1.05 * Math.sin(((ph - 0.36) / 0.07) * Math.PI);
        else if (ph >= 0.43 && ph < 0.48) wy = 0.48 * Math.sin(((ph - 0.43) / 0.05) * Math.PI);
        else if (ph > 0.60 && ph < 0.72) wy = -0.30 * Math.sin(((ph - 0.60) / 0.12) * Math.PI);
      }
      const px = x + u * w;
      const py = cy + wy * amp;
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.stroke();
  };
  c.strokeStyle = col; c.lineWidth = 10; c.globalAlpha = 0.24; c.lineJoin = 'round'; c.lineCap = 'round';
  trace();
  c.globalAlpha = 1; c.lineWidth = 4.8;
  trace();

  const bpm = mode === 'critical' ? '148 BPM!' : (mode === 'warning' ? '128 BPM' : '116 BPM');
  c.fillStyle = col;
  c.font = '800 24px Kanit, sans-serif';
  c.textAlign = 'right';
  c.textBaseline = 'top';
  c.fillText(bpm, x + w - 14, y + 10);
  c.restore();
}

// High-Contrast 2-Row Survival Countdown HUD + 4-Zone Green->Yellow->Orange->Red Hazard Spectrum Bar!
// Fits strictly inside x=[46..876] (clear of right Shorts UI rail) and y=[150..318] (clear of pipe/CRT below!)
function drawCountdownHUD(c, clockStr, unitLabel, stageLabel, stageCol, dangerPos, t, critical = false) {
  c.save();
  const x = 46, w = 830;

  // --- Row 1: Stopwatch Card (left) + Bold Status Banner (right) ---
  const r1y = 150, r1h = 84;
  const cw = 326;
  drawRoundedRect(c, x + 4, r1y + 6, cw, r1h, 22);
  c.fillStyle = 'rgba(31,28,26,0.24)'; c.fill();
  drawRoundedRect(c, x, r1y, cw, r1h, 22);
  c.fillStyle = '#1E1920'; c.fill();
  c.strokeStyle = critical && Math.sin(t * 14) > 0 ? ECG_RED : GOLD;
  c.lineWidth = 6; c.stroke();

  // Pulsing live emergency dot
  const blink = posMod(t * 2.2, 1) < 0.62;
  c.fillStyle = blink ? '#FF3B30' : '#6B2222';
  c.beginPath(); c.arc(x + 36, r1y + r1h * 0.5, 13, 0, Math.PI * 2); c.fill();
  c.strokeStyle = CREAM; c.lineWidth = 3; c.stroke();

  // Huge bold 54px tabular stopwatch
  c.fillStyle = GOLD;
  c.font = '900 54px Kanit, sans-serif';
  c.textAlign = 'left'; c.textBaseline = 'middle';
  c.fillText(clockStr, x + 60, r1y + r1h * 0.5 + 3);

  // Crisp subtle unit badge inside stopwatch card
  c.fillStyle = 'rgba(255,253,247,0.88)';
  c.font = '800 22px Kanit, sans-serif';
  c.textAlign = 'right';
  c.fillText(unitLabel, x + cw - 18, r1y + r1h * 0.5 + 3);

  // Bold solid status banner on right
  const sx = x + cw + 16, sw = w - cw - 16;
  const bannerCol = critical && Math.sin(t * 12) > 0 ? '#E01E24' : stageCol;
  drawRoundedRect(c, sx + 4, r1y + 6, sw, r1h, 22);
  c.fillStyle = 'rgba(31,28,26,0.24)'; c.fill();
  drawRoundedRect(c, sx, r1y, sw, r1h, 22);
  c.fillStyle = bannerCol; c.fill();
  c.strokeStyle = INK; c.lineWidth = 5.5; c.stroke();
  c.fillStyle = CREAM;
  c.font = '900 36px Kanit, sans-serif';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(stageLabel, sx + sw * 0.5, r1y + r1h * 0.5 + 2);

  // --- Row 2: 4-Zone Green -> Yellow -> Orange -> Red Segmented Hazard Bar ---
  const r2y = 244, r2h = 74;
  drawRoundedRect(c, x + 4, r2y + 6, w, r2h, 20);
  c.fillStyle = 'rgba(31,28,26,0.22)'; c.fill();
  drawRoundedRect(c, x, r2y, w, r2h, 20);
  c.fillStyle = '#1E1920'; c.fill();
  c.strokeStyle = INK; c.lineWidth = 5.5; c.stroke();

  const barX = x + 18, barY = r2y + 12, barW = w - 36, barH = 26;
  const zones = [
    [0.00, 0.25, '#4D8B68'], // Green: safe/early
    [0.25, 0.50, '#F2C94C'], // Yellow: oxygen drop
    [0.50, 0.75, '#F27D2C'], // Orange: ischemic damage
    [0.75, 1.00, '#E02424'], // Red: necrosis / critical
  ];
  const dp = clamp(dangerPos, 0.04, 0.98);
  const activeIdx = Math.min(3, Math.floor(dp * 4));

  c.save();
  drawRoundedRect(c, barX, barY, barW, barH, 13);
  c.clip();
  for (let i = 0; i < 4; i++) {
    const [u0, u1, col] = zones[i];
    const zx = barX + barW * u0;
    const zw = barW * (u1 - u0);
    c.globalAlpha = i === activeIdx ? (critical ? (0.85 + 0.15 * Math.sin(t * 14)) : 1.0) : (i < activeIdx ? 0.62 : 0.34);
    c.fillStyle = col;
    c.fillRect(zx, barY, zw + 1, barH);
  }
  c.globalAlpha = 1;
  // Crisp white vertical segment dividers
  c.strokeStyle = '#FFFDF7';
  c.lineWidth = 3.5;
  for (const u of [0.25, 0.50, 0.75]) {
    const dx = barX + barW * u;
    c.beginPath(); c.moveTo(dx, barY); c.lineTo(dx, barY + barH); c.stroke();
  }
  c.restore();

  // Outer crisp rim around spectrum bar
  drawRoundedRect(c, barX, barY, barW, barH, 13);
  c.strokeStyle = CREAM; c.lineWidth = 3; c.stroke();

  // Bold sliding pointer needle + glowing dot marking EXACT current hazard level
  const nx = barX + barW * dp;
  const pulseDot = critical ? 1 + 0.18 * Math.sin(t * 16) : 1.0;
  c.save();
  // Pointer triangle perched cleanly above the bar edge
  c.fillStyle = GOLD; c.strokeStyle = INK; c.lineWidth = 4; c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(nx, barY + 2);
  c.lineTo(nx - 12, barY - 12);
  c.lineTo(nx + 12, barY - 12);
  c.closePath();
  c.fill(); c.stroke();
  // Glowing indicator orb riding inside the bar
  c.fillStyle = critical ? '#FF3B30' : '#FFFFFF';
  c.strokeStyle = INK; c.lineWidth = 4.5;
  c.beginPath(); c.arc(nx, barY + barH * 0.5, 13 * pulseDot, 0, Math.PI * 2); c.fill(); c.stroke();
  c.restore();

  // Milestone tick labels underneath bar
  c.font = '800 20px Kanit, sans-serif';
  c.textBaseline = 'middle';
  const marks = [
    [0.125, '0–10 น.', 0],
    [0.375, '10–30 น.', 1],
    [0.625, '30–60 น.', 2],
    [0.875, '90 น. เส้นตาย!', 3],
  ];
  for (const [u, txt, idx] of marks) {
    c.textAlign = 'center';
    c.fillStyle = idx === activeIdx ? GOLD : 'rgba(255,253,247,0.72)';
    c.fillText(txt, barX + barW * u, r2y + 56);
  }
  c.restore();
}

// Render giant heart_hero WITH progressive source-atop myocardial tissue discoloration & coronary branch!
function drawDamagedHeart(c, cx, feetY, size, talk, t, stage, faceOpts = {}) {
  // stage: 0=10min(branch blocked), 1=30min(blue-grey ischemic), 2=1h(dark necrotic), 3=2h(expanding dead tissue)
  const sq = drawSpeechSquash(talk, 0.026);
  const w = size * sq.sx;
  const h = size * sq.sy;
  const cy = feetY - (0.936 - 0.5) * h;
  const rect = { x: cx - w * 0.5, y: cy - h * 0.5, w, h };

  heartCtx.clearRect(0, 0, W, H);
  drawSprite(heartCtx, imgs.heart, cx, cy, w, h);

  // Clip myocardial damage STRICTLY inside heart_hero's coral silhouette!
  heartCtx.save();
  heartCtx.globalCompositeOperation = 'source-atop';

  // Progressive muscle discoloration blob on lower-right lobe (strictly ABOVE legs/sneakers!)
  const bx = rect.x + 0.67 * rect.w;
  const by = rect.y + 0.60 * rect.h;
  if (stage >= 1) {
    heartCtx.save();
    heartCtx.beginPath();
    heartCtx.rect(0, 0, W, rect.y + 0.77 * rect.h);
    heartCtx.clip();
    const rOuter = stage === 3 ? w * 0.40 : (stage === 2 ? w * 0.29 : w * 0.22);
    const rg = heartCtx.createRadialGradient(bx, by, rOuter * 0.14, bx, by, rOuter);
    if (stage === 1) {
      rg.addColorStop(0.0, 'rgba(66, 86, 128, 0.72)');
      rg.addColorStop(0.65, 'rgba(84, 102, 138, 0.46)');
      rg.addColorStop(1.0, 'rgba(84, 102, 138, 0.0)');
    } else if (stage === 2) {
      rg.addColorStop(0.0, 'rgba(38, 22, 42, 0.90)');
      rg.addColorStop(0.58, 'rgba(68, 48, 86, 0.74)');
      rg.addColorStop(1.0, 'rgba(68, 48, 86, 0.0)');
    } else {
      rg.addColorStop(0.0, 'rgba(26, 14, 28, 0.95)');
      rg.addColorStop(0.55, 'rgba(54, 28, 62, 0.86)');
      rg.addColorStop(1.0, 'rgba(68, 48, 86, 0.0)');
    }
    heartCtx.fillStyle = rg;
    heartCtx.beginPath();
    heartCtx.arc(bx, by, rOuter, 0, Math.PI * 2);
    heartCtx.fill();

    // Subtle hand-inked stress crosshatch cracks inside dead tissue at 1h–2h
    if (stage >= 2) {
      heartCtx.strokeStyle = 'rgba(255, 198, 120, 0.48)';
      heartCtx.lineWidth = 3.5;
      heartCtx.lineCap = 'round';
      heartCtx.beginPath();
      heartCtx.moveTo(bx - 16, by - 28); heartCtx.lineTo(bx + 2, by - 2); heartCtx.lineTo(bx - 22, by + 22);
      heartCtx.moveTo(bx + 2, by - 2); heartCtx.lineTo(bx + 28, by + 18);
      if (stage === 3) {
        heartCtx.moveTo(bx - 42, by + 8); heartCtx.lineTo(bx - 12, by + 34); heartCtx.lineTo(bx + 18, by + 56);
      }
      heartCtx.stroke();
    }
    heartCtx.restore();
  }

  // Stylized coronary vessel branch curving down lower-right wall (bright red above block -> dusky below!)
  const vx0 = rect.x + 0.59 * rect.w, vy0 = rect.y + 0.34 * rect.h;
  const vxBlock = rect.x + 0.65 * rect.w, vyBlock = rect.y + 0.58 * rect.h;
  const vxEnd = rect.x + 0.63 * rect.w, vyEnd = rect.y + 0.77 * rect.h;
  heartCtx.lineCap = 'round';
  // Healthy upper branch
  heartCtx.strokeStyle = INK; heartCtx.lineWidth = 14;
  heartCtx.beginPath(); heartCtx.moveTo(vx0, vy0); heartCtx.quadraticCurveTo(vx0 + 26, vy0 + 70, vxBlock, vyBlock); heartCtx.stroke();
  heartCtx.strokeStyle = '#FF6B6B'; heartCtx.lineWidth = 7;
  heartCtx.beginPath(); heartCtx.moveTo(vx0, vy0); heartCtx.quadraticCurveTo(vx0 + 26, vy0 + 70, vxBlock, vyBlock); heartCtx.stroke();
  // Starved darkened downstream branch
  heartCtx.strokeStyle = INK; heartCtx.lineWidth = 14;
  heartCtx.beginPath(); heartCtx.moveTo(vxBlock, vyBlock); heartCtx.quadraticCurveTo(vxBlock + 14, vyBlock + 50, vxEnd, vyEnd); heartCtx.stroke();
  heartCtx.strokeStyle = stage >= 2 ? '#3A3A52' : '#6A7A9C'; heartCtx.lineWidth = 7;
  heartCtx.beginPath(); heartCtx.moveTo(vxBlock, vyBlock); heartCtx.quadraticCurveTo(vxBlock + 14, vyBlock + 50, vxEnd, vyEnd); heartCtx.stroke();
  // Bright golden cholesterol plaque dot plugging the branch!
  heartCtx.fillStyle = PLAQUE_GOLD;
  heartCtx.strokeStyle = INK;
  heartCtx.lineWidth = 4.5;
  heartCtx.beginPath(); heartCtx.arc(vxBlock, vyBlock, 15, 0, Math.PI * 2); heartCtx.fill(); heartCtx.stroke();

  heartCtx.restore();

  // Blit damaged heart body onto main canvas, THEN draw sharp sclera face on top!
  c.drawImage(heartCanvas, 0, 0);
  drawAnchoredFace(c, rect, HEART_ANCHOR, {
    mouth: talk, expr: faceOpts.expr, smile: faceOpts.smile, lookAt: faceOpts.lookAt, t, seed: 3,
  });

  return { rect, blockPt: [vxBlock, vyBlock], damagePt: [bx, by] };
}

// ===== Scene 1: 00:00 Living Room Sofa Behavioral Cold Open =====
function renderScene1(t) {
  const cam = evalCameraTrack([
    { t: 0.0, zoom: 1.04, x: W * 0.5, y: H * 0.5 },
    { t: 0.35, zoom: 1.14, x: W * 0.5 + 18, y: H * 0.5 + 48, ease: 'eo' },
    { t: T_S2, zoom: 1.18, x: W * 0.5 + 18, y: H * 0.5 + 52, ease: 'eio' },
  ], t);

  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
  withCamera(ctx, cam, () => {
    drawBgCover(ctx, imgs.sofaBg, W, H);
    const eH = 900;
    const eW = eH * (imgs.elderClutch.width / imgs.elderClutch.height);
    const eCx = 505;
    const talk = mouthAt('elder', t);
    const sq = drawSpeechSquash(talk, 0.025);
    const sw = eW * sq.sx, sh = eH * sq.sy;
    const rectY = 686 - (sh - eH) * 0.66;
    const rect = { x: eCx - sw * 0.5, y: rectY, w: sw, h: sh };

    ctx.save(); ctx.fillStyle = 'rgba(31,28,26,0.22)';
    ctx.beginPath(); ctx.ellipse(eCx - 12, 1298, 138, 22, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    drawShoeShadows(ctx, eCx + 68, 1525, 220, 11, 0.24);

    drawSprite(ctx, imgs.elderClutch, eCx, rectY + sh * 0.5, sw, sh);
    drawAnchoredFace(ctx, rect, ELDER_CLUTCH_ANCHOR, {
      mouth: talk, expr: t < 1.8 ? 'pain' : 'worried', smile: -0.45,
      lookAt: [rect.x + 0.46 * rect.w, rect.y + 0.48 * rect.h], t, seed: 2,
    });

    const handX = rect.x + 0.458 * rect.w, handY = rect.y + 0.462 * rect.h;
    const pulse = posMod(t * 2.4, 1);
    ctx.save();
    ctx.strokeStyle = `rgba(201,42,42,${(1 - pulse) * 0.92})`; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(handX, handY, 34 + pulse * 86, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = `rgba(255,224,102,${(1 - posMod(pulse + 0.5, 1)) * 0.85})`; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(handX, handY, 34 + posMod(pulse + 0.5, 1) * 86, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    if (t < 2.2) drawShockLines(ctx, handX, handY, 72, 118, 8, { color: CRIMSON, lw: 6, rot: t * 2.2 });
    drawSweatDrop(ctx, rect.x + 0.61 * rect.w, rect.y + 0.21 * rect.h + Math.sin(t * 8) * 6, 0.95);
  });

  drawBadgePill(ctx, '00:00 · สัญญาณอันตราย!', 270, 178, SLATE_DARK, GOLD, 34, 11, 24, { border: ECG_RED, lw: 5 });
  drawHookBanner(ctx, 'หัวใจเริ่มขาดเลือด!\nนับถอยหลังกี่นาที?!', t, {
    ...HEALTH_HOOK_STYLE, tag: 'นาทีชีวิต!', tStart: 0.04, tEnd: L.L01.t1,
  });
}

// ===== Scene 2: Dedicated Coronary Artery Cutaway + Rolling Cholesterol Blockade! =====
function renderScene2(t) {
  const rollDur = T_CLOT_SLAM - (T_S2 + 0.20);
  const rollP = clamp((t - (T_S2 + 0.20)) / Math.max(0.25, rollDur), 0, 1);
  const blocked = t >= T_CLOT_SLAM;

  const cam = evalCameraTrack([
    { t: T_S2, zoom: 1.02, x: W * 0.5, y: H * 0.5 },
    { t: T_CLOT_SLAM - 0.14, zoom: 1.02, x: W * 0.5, y: H * 0.5 },
    { t: T_CLOT_SLAM + 0.20, zoom: 1.18, x: W * 0.5 + 28, y: H * 0.5 + 34, ease: 'eo' },
    { t: T_S3, zoom: 1.18, x: W * 0.5 + 28, y: H * 0.5 + 34 },
  ], t);

  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
  withCamera(ctx, cam, () => {
    drawBgCover(ctx, imgs.coronaryBg, W, H);

    // Subtle anatomical label pointing down to Heart entrance
    drawBadgePill(ctx, 'ไปเลี้ยงหัวใจ ↓', 345, 1298, '#9C2A2A', CREAM, 28, 7, 18, { border: GOLD, lw: 4 });

    // O2 orbs flowing smoothly into artery -> piling up above blocked cholesterol mascot!
    for (let i = 0; i < 5; i++) {
      const baseU = posMod((t - T_S2) * 0.34 + i * 0.20, 1);
      const u = blocked ? Math.min(baseU, 0.48 - (i % 3) * 0.085) : baseU;
      const [ox, oy] = samplePoly(CORONARY_PTS, u);
      if (oy < 330) continue;
      drawO2Orb(ctx, ox + Math.sin(t * 8 + i * 2) * (blocked ? 6 : 9), oy, 26, false);
    }

    // Starved darkening wash downstream toward the heart once blocked!
    if (blocked) {
      ctx.save();
      const sg = ctx.createRadialGradient(690, 1340, 30, 690, 1340, 340);
      sg.addColorStop(0, 'rgba(32, 16, 28, 0.54)');
      sg.addColorStop(1, 'rgba(32, 16, 28, 0)');
      ctx.fillStyle = sg;
      ctx.fillRect(360, 1020, 680, 680);
      ctx.restore();
    }

    // Rolling golden cholesterol clot -> SLAMS upright wide-armed wall-to-wall at (BLOCK_X, BLOCK_Y)!
    const talk = mouthAt('clot_blocker', t);
    let cx = BLOCK_X, cy = BLOCK_Y, rot = 0, scPop = 1;
    if (!blocked) {
      // Tumble visibly down from upper-left plaque bump into choke point!
      cx = lerp(310, BLOCK_X, eio(rollP));
      cy = lerp(700, BLOCK_Y, eio(rollP)) - Math.abs(Math.sin(rollP * Math.PI * 2)) * 34;
      rot = rollP * Math.PI * 2;
      scPop = lerp(0.55, 0.96, rollP);
    } else {
      const slamDt = t - T_CLOT_SLAM;
      scPop = slamDt < 0.22 ? lerp(1.18, 1.0, eo(slamDt / 0.22)) : 1.0;
    }

    const sq = drawSpeechSquash(talk, 0.032);
    const clotSize = 408 * scPop; // Wide palm span 408 * 0.859 = 350px -> WALL-TO-WALL across 368px artery!
    const w = clotSize * sq.sx, h = clotSize * sq.sy;
    const rect = { x: cx - w * 0.5, y: cy - h * 0.5, w, h };
    drawSprite(ctx, imgs.clot, cx, cy, w, h, { rot });
    if (blocked || rollP > 0.72) {
      drawAnchoredFace(ctx, rect, CLOT_ANCHOR, {
        mouth: talk, expr: 'angry', smile: 0.25, lookAt: [560, 1280], t, seed: 5,
      });
    }

    // Cholesterol flakes & slam shock lines at exact impact
    if (blocked && t < T_CLOT_SLAM + 0.65) {
      const p = (t - T_CLOT_SLAM) / 0.65;
      drawComicSmokeCloud(ctx, BLOCK_X, BLOCK_Y, 200 * (1 - p * 0.35), t, 7);
      drawShockLines(ctx, BLOCK_X, BLOCK_Y, 180, 275, 12, { color: GOLD, lw: 8, rot: p * 0.4 });
    }
    if (blocked) {
      const xp = easePop(t, T_CLOT_SLAM + 0.14, 0.24);
      ctx.save();
      ctx.translate(390, 1138);
      ctx.scale(xp, xp);
      drawBadgePill(ctx, '✗ ขวางทางเลือด!', 0, 0, CRIMSON, CREAM, 34, 10, 22, { border: GOLD, lw: 5 });
      ctx.restore();
    }
  });

  drawCountdownHUD(ctx, '00:01', 'นาที', blocked ? 'ท่อเลือดอุดตัน!' : 'ไขมันกำลังหลุด!', blocked ? '#D95B26' : '#4D8B68', blocked ? 0.24 : 0.08, t, false);
}

// ===== Scene 3: Cardiac Engine Room (Pipe + Built-in CRT ECG) + Large Damaged Heart Hero (00:10 -> 02:00) =====
function renderScene3(t) {
  const isL04 = t >= L.L04.t0;
  const isL05 = t >= L.L05.t0;
  const isL06 = t >= L.L06.t0;
  const stage = isL06 ? 3 : (isL05 ? 2 : (isL04 ? 1 : 0));

  const cam = evalCameraTrack([
    { t: T_S3, zoom: 1.01, x: W * 0.5, y: H * 0.5 },
    { t: L.L04.t0 - 0.12, zoom: 1.01, x: W * 0.5, y: H * 0.5 },
    { t: L.L04.t0 + 0.24, zoom: 1.05, x: W * 0.5, y: H * 0.5 + 12, ease: 'eo' },
    { t: L.L06.t0 - 0.12, zoom: 1.05, x: W * 0.5, y: H * 0.5 + 12 },
    { t: L.L06.t0 + 0.22, zoom: 1.08, x: W * 0.5, y: H * 0.5 + 16, ease: 'eo' },
    { t: T_S4, zoom: 1.08, x: W * 0.5, y: H * 0.5 + 16 },
  ], t);

  ctx.fillStyle = '#EFE3CF'; ctx.fillRect(0, 0, W, H);
  withCamera(ctx, cam, () => {
    drawBgCover(ctx, imgs.roomBg, W, H);

    // Subtle warm-red danger atmosphere escalating across 10m -> 2h!
    const redAlpha = isL06 ? 0.22 + 0.08 * Math.sin(t * 10) : (isL05 ? 0.12 : (isL04 ? 0.06 : 0.0));
    if (redAlpha > 0) {
      ctx.fillStyle = `rgba(180, 32, 32, ${redAlpha})`;
      ctx.fillRect(0, 0, W, H);
    }

    // Built-in wall CRT live ECG monitor (NO duplicate floating plaque!)
    drawLiveECG(ctx, t, isL06 ? 'critical' : (isL05 || isL04 ? 'warning' : 'stressed'));

    // Copper oxygen pipe nozzle: sputtering fading O2 bubbles -> X O2 หมด!
    if (!isL05) {
      const cnt = isL04 ? 2 : 3;
      for (let i = 0; i < cnt; i++) {
        const u = posMod((t - T_S3) * 0.68 + i * 0.36, 1);
        const bx = NOZZLE_TIP.x + Math.sin(u * Math.PI * 2 + i) * 18;
        const by = NOZZLE_TIP.y + 12 + u * (isL04 ? 85 : 135);
        drawO2Orb(ctx, bx, by, 19 * (1 - u * 0.35), isL04);
      }
    }
    if (!isL05) {
      drawBadgePill(ctx, isL04 ? '✗ O₂ หมด!' : 'O₂ ↓ น้อยมาก', NOZZLE_TIP.x, NOZZLE_TIP.y - 54, CRIMSON, CREAM, 27, 7, 16, { border: GOLD, lw: 4 });
    }

    // Raised warm oak stage deck so sneakers stand physically grounded ABOVE captions!
    drawEngineDeck(ctx);

    // Large Heart Hero (size 535px) grounded squarely on oak deck with progressive source-atop tissue damage!
    const hCx = 505;
    const hFeetY = FLOOR_FEET_Y;
    const hTalk = mouthAt('heart_hero', t);
    const beatSpeed = isL06 ? 13 : (isL04 ? 9.5 : 7);
    const beat = 1 + Math.max(0, Math.sin(t * beatSpeed)) * (isL06 ? 0.042 : 0.024);
    const hShake = isL06 ? Math.sin(t * 32) * 4.5 : (isL05 ? Math.sin(t * 22) * 2.8 : 0);

    drawShoeShadows(ctx, hCx + hShake, hFeetY + 2, 300, 14, 0.27);
    const { rect, blockPt, damagePt } = drawDamagedHeart(ctx, hCx + hShake, hFeetY, 535 * beat, hTalk, t, stage, {
      expr: isL06 ? 'pain' : (isL05 ? 'shock' : (isL04 ? 'worried' : 'shock')),
      smile: -0.68,
      lookAt: isL05 ? [235, 620] : [hCx + 150, hFeetY - 170],
    });

    // Sweat drops flying off Heart Hero
    drawSweatDrop(ctx, rect.x + 0.80 * rect.w, rect.y + 0.34 * rect.h + Math.sin(t * 10) * 8, 1.08);
    if (isL04) drawSweatDrop(ctx, rect.x + 0.16 * rect.w, rect.y + 0.42 * rect.h + Math.cos(t * 11) * 8, 0.92);

    // Crisp pointer callout arrow straight at the damaged heart tissue!
    if (stage === 0) {
      drawPointerArrow(ctx, 815, 1110, blockPt[0] + 20, blockPt[1] + 6, CRIMSON, 7);
      drawBadgePill(ctx, 'ท่อตัน · ขาด O₂!', 785, 1168, CRIMSON, CREAM, 28, 8, 18, { border: GOLD, lw: 4.5 });
    } else if (stage === 1) {
      drawPointerArrow(ctx, 815, 1122, damagePt[0] + 24, damagePt[1] + 10, '#445880', 7);
      drawBadgePill(ctx, 'เนื้อเริ่มขาดเลือด!', 775, 1182, '#3E5075', GOLD, 28, 8, 18, { border: CREAM, lw: 4.5 });
    } else if (stage === 2) {
      drawPointerArrow(ctx, 815, 1118, damagePt[0] + 18, damagePt[1] + 10, CRIMSON, 7);
      drawBadgePill(ctx, 'เนื้อเริ่มตายถาวร!', 762, 1178, '#3D1322', GOLD, 30, 8, 20, { border: ECG_RED, lw: 5 });
    } else {
      const bp1 = 0.9 + 0.18 * Math.sin(t * 18);
      drawBolt(ctx, rect.x + 0.12 * rect.w, rect.y + 0.46 * rect.h, 1.12 * bp1, -0.35);
      drawBolt(ctx, rect.x + 0.89 * rect.w, rect.y + 0.56 * rect.h, 1.20 * bp1, 0.28);
      drawBolt(ctx, rect.x + 0.78 * rect.w, rect.y + 0.84 * rect.h, 1.00 * bp1, 0.55);
      drawPointerArrow(ctx, 815, 1122, damagePt[0] + 18, damagePt[1] + 18, ECG_RED, 7);
      drawBadgePill(ctx, 'เสียหายลามหนัก!', 762, 1180, '#3D1322', GOLD, 30, 8, 20, { border: ECG_RED, lw: 5 });
    }

    // L04 (00:30): Compact symptom thought cloud cleanly in open gap between pipe & wall CRT!
    if (t >= T_SYMPTOM_CLOUD && !isL05) {
      const tp = easePop(t, T_SYMPTOM_CLOUD, 0.30);
      ctx.save();
      ctx.translate(545, 620);
      ctx.scale(tp * 0.90, tp * 0.90);
      drawUnionCloud(ctx, [
        [-78, -8, 80], [6, -34, 92], [82, -2, 80], [-52, 48, 76], [36, 48, 80],
      ], '#FFF6E8', INK, 5.5);
      ctx.save();
      ctx.beginPath(); ctx.arc(0, 0, 108, 0, Math.PI * 2); ctx.clip();
      const mH = 245, mW = mH * (imgs.elderClutch.width / imgs.elderClutch.height);
      const mRect = { x: -mW * 0.5, y: -96, w: mW, h: mH };
      drawSprite(ctx, imgs.elderClutch, 0, mRect.y + mH * 0.5, mW, mH);
      drawAnchoredFace(ctx, mRect, ELDER_CLUTCH_ANCHOR, { expr: 'pain', mouth: 0.45, t, seed: 9 });
      ctx.restore();
      drawBadgePill(ctx, 'ร้าวแขนซ้าย · เหงื่อแตก!', 0, 108, CRIMSON, CREAM, 25, 7, 15, { border: GOLD, lw: 4 });
      ctx.restore();
    }

    // L05 (01:00 ONLY — hidden in L06 so room stays clean!): Cameo over jammed pipe mouth!
    if (isL05 && !isL06) {
      const cp = easePop(t, L.L05.t0, 0.28);
      const cTalk = mouthAt('clot_blocker', t);
      ctx.save();
      ctx.translate(235, 620);
      ctx.scale(cp, cp);
      ctx.fillStyle = '#F7DFD6';
      ctx.beginPath(); ctx.arc(0, 0, 120, 0, Math.PI * 2); ctx.fill();
      ctx.save();
      ctx.beginPath(); ctx.arc(0, 0, 114, 0, Math.PI * 2); ctx.clip();
      ctx.fillStyle = '#F7E7C8';
      ctx.fillRect(-120, -120, 240, 240);
      ctx.fillStyle = '#E08E7D';
      ctx.fillRect(-120, -120, 24, 240);
      ctx.fillRect(96, -120, 24, 240);
      drawGroundedMascot(ctx, imgs.clot, CLOT_ANCHOR, 0.919, 0, 86, 208, cTalk, {
        expr: 'smirk', smile: 0.65, lookAt: [500, 980], t, seed: 7,
      });
      ctx.restore();
      ctx.strokeStyle = GOLD; ctx.lineWidth = 7.5;
      ctx.beginPath(); ctx.arc(0, 0, 117, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = INK; ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.arc(0, 0, 122, 0, Math.PI * 2); ctx.stroke();
      drawBadgePill(ctx, 'ตัวการ: ไขมันอุดตัน', 0, 132, '#6E4C14', GOLD, 23, 6, 13, { border: CREAM, lw: 3.5 });
      ctx.restore();
    }

  });

  // 2-Row Survival Countdown HUD with bright 4-zone Green->Yellow->Orange->Red Hazard Bar
  const clockStr = isL06 ? '02:00' : (isL05 ? '01:00' : (isL04 ? '00:30' : '00:10'));
  const unitLbl = isL06 || isL05 ? 'ชม.' : 'นาที';
  const stageLbl = isL06 ? 'วิกฤต! เสี่ยงหยุดเต้น!' : (isL05 ? 'เซลล์เริ่มตาย!' : (isL04 ? 'เนื้อเริ่มขาดเลือด!' : 'ขาดออกซิเจน!'));
  const stageCol = isL06 ? '#B81D24' : (isL05 ? '#B81D24' : (isL04 ? '#D95B26' : '#D98A29'));
  const dangerPos = isL06 ? 0.95 : (isL05 ? 0.78 : (isL04 ? 0.58 : 0.38));
  drawCountdownHUD(ctx, clockStr, unitLbl, stageLbl, stageCol, dangerPos, t, isL06);

  // L06 (02:00): Screen-space locked crimson warning stamp with crisp gap BELOW HUD (y=318 -> top=348)!
  if (t >= T_CRITICAL_STAMP) {
    const sp = easePop(t, T_CRITICAL_STAMP, 0.24);
    ctx.save();
    ctx.translate(W * 0.5, 392);
    ctx.rotate(-0.018);
    ctx.scale(sp, sp);
    drawRoundedRect(ctx, -320, -44, 640, 88, 20);
    ctx.fillStyle = '#420F17'; ctx.fill();
    ctx.strokeStyle = ECG_RED; ctx.lineWidth = 7.5; ctx.stroke();
    ctx.fillStyle = GOLD; ctx.font = '900 36px Kanit, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('เลย 90 นาที = เสี่ยงหยุดเต้น!', 0, 2);
    ctx.restore();
  }
}

// ===== Scene 4: Full-Body Standing Doctor INSIDE the Living Room! =====
function renderScene4(t) {
  const isL08 = t >= L.L08.t0;
  const docEnter = clamp((t - T_S4) / 0.36, 0, 1);
  const cam = evalCameraTrack([
    { t: T_S4, zoom: 1.03, x: W * 0.5, y: H * 0.5 },
    { t: T_S4 + 0.25, zoom: 1.06, x: W * 0.5, y: H * 0.5 + 16, ease: 'eo' },
    { t: T_S5, zoom: 1.06, x: W * 0.5, y: H * 0.5 + 16 },
  ], t);

  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
  withCamera(ctx, cam, () => {
    drawBgCover(ctx, imgs.sofaBg, W, H);

    // Elder slides slightly left seated cleanly on the sage sofa
    const eCx = lerp(505, 262, eo(docEnter));
    const eH = 880, eW = eH * (imgs.elderClutch.width / imgs.elderClutch.height);
    const eTalk = mouthAt('elder', t);
    const eRectY = 702;
    const eRect = { x: eCx - eW * 0.5, y: eRectY, w: eW, h: eH };
    ctx.save(); ctx.fillStyle = 'rgba(31,28,26,0.20)';
    ctx.beginPath(); ctx.ellipse(eCx - 12, 1300, 128, 20, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    drawShoeShadows(ctx, eCx + 58, 1528, 210, 11, 0.24);
    drawSprite(ctx, imgs.elderClutch, eCx, eRectY + eH * 0.5, eW, eH);
    drawAnchoredFace(ctx, eRect, ELDER_CLUTCH_ANCHOR, {
      mouth: eTalk, expr: isL08 ? 'shock' : 'worried', lookAt: [668, 762], t, seed: 2,
    });

    // FULL-BODY STANDING DOCTOR scaled 1:1 to Elder's head width (h=1100 -> head_w ~163px!)
    const dCx = lerp(1180, 648, eo(docEnter));
    const dFootY = 1598;
    const dH = 1100;
    const dTalk = mouthAt('doctor', t);
    const sq = drawSpeechSquash(dTalk, 0.015);
    const baseW = dH * (imgs.doctorStanding.width / imgs.doctorStanding.height);
    const dW = baseW * sq.sx, dHH = dH * sq.sy;
    const footV = 0.9661;
    drawShoeShadows(ctx, dCx, dFootY - 2, baseW * 0.42, 13, 0.27);
    const dCy = dFootY - (footV - 0.5) * dHH;
    const dRect = { x: dCx - dW * 0.5, y: dCy - dHH * 0.5, w: dW, h: dHH };
    drawSprite(ctx, imgs.doctorStanding, dCx, dCy, dW, dHH, { flipX: true });
    drawAnchoredFace(ctx, dRect, DOCTOR_STANDING_ANCHOR, {
      mouth: dTalk, expr: 'angry', smile: -0.20, flipX: true, lookAt: [eCx, 895], t, seed: 1,
    });

    // Recomposed Upper Wall: bold STOP sign centered at top + 2 crossed-out pills cleanly above Doctor's hair!
    drawStopSign(ctx, 540, 270, 98, easePop(t, T_S4 + 0.08, 0.28));
    if (t >= T_NO_SLEEP_PILL) {
      const p1 = easePop(t, T_NO_SLEEP_PILL, 0.24);
      ctx.save(); ctx.translate(295, 456); ctx.scale(p1, p1);
      drawBadgePill(ctx, '✗ ห้ามนอนรอ!', 0, 0, CRIMSON, CREAM, 36, 11, 24, { border: GOLD, lw: 5 });
      ctx.restore();
    }
    if (t >= T_NO_DRIVE_PILL) {
      const p2 = easePop(t, T_NO_DRIVE_PILL, 0.24);
      ctx.save(); ctx.translate(785, 456); ctx.scale(p2, p2);
      drawBadgePill(ctx, '✗ ห้ามขับรถเอง!', 0, 0, CRIMSON, CREAM, 36, 11, 24, { border: GOLD, lw: 5 });
      ctx.restore();
    }
  });
}

// ===== Scene 5: SAVE POINT 90m Card + Universal Non-Desk Finale Host =====
function drawSavePointCard(c, t) {
  const x = 44, y = 162, w = W - 88, h = 552;
  c.save();
  drawRoundedRect(c, x + 7, y + 9, w, h, 34); c.fillStyle = 'rgba(31,28,26,0.28)'; c.fill();
  drawRoundedRect(c, x, y, w, h, 34); c.fillStyle = SLATE_DARK; c.fill();
  c.strokeStyle = GOLD; c.lineWidth = 8; c.stroke();

  drawRoundedRect(c, x + 28, y + 26, w - 56, 76, 22);
  c.fillStyle = EMERALD; c.fill(); c.strokeStyle = INK; c.lineWidth = 5; c.stroke();
  c.fillStyle = CREAM; c.font = '900 40px Kanit, sans-serif';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('SAVE POINT · นาทีทอง 90 นาที', W * 0.5, y + 66);

  const barX = x + 68, barY = y + 178, barW = w - 136;
  drawRoundedRect(c, barX, barY, barW, 24, 12);
  const bgGrad = c.createLinearGradient(barX, 0, barX + barW, 0);
  bgGrad.addColorStop(0.0, EMERALD); bgGrad.addColorStop(0.45, GOLD);
  bgGrad.addColorStop(0.75, '#E8733A'); bgGrad.addColorStop(1.0, CRIMSON);
  c.fillStyle = bgGrad; c.fill(); c.strokeStyle = CREAM; c.lineWidth = 3.5; c.stroke();

  for (const [u, lbl] of [[0.0, '10 น.'], [0.32, '30 น.'], [0.64, '1 ชม.'], [0.86, '90 น.']]) {
    const tx = barX + barW * u;
    c.fillStyle = u === 0.86 ? ECG_GREEN : CREAM;
    c.beginPath(); c.arc(tx, barY + 12, u === 0.86 ? 16 : 11, 0, Math.PI * 2); c.fill();
    c.strokeStyle = INK; c.lineWidth = 3.5; c.stroke();
    c.fillStyle = u === 0.86 ? GOLD : CREAM;
    c.font = `800 ${u === 0.86 ? 30 : 25}px Kanit, sans-serif`; c.textAlign = 'center';
    c.fillText(lbl, tx, barY - 22);
  }

  // Happy rescued Heart Hero + O2 orbs vs tiny dizzy golden Cholesterol Clot knocked aside!
  drawGroundedMascot(c, imgs.heart, HEART_ANCHOR, 0.936, x + 286, y + 516 + Math.sin(t * 4) * 5, 258, 0.25, {
    expr: 'happy', smile: 1.0, lookAt: [x + 700, y + 400], t, seed: 4,
  });
  drawO2Orb(c, x + 132, y + 340 + Math.sin(t * 5) * 8, 28, false);
  drawO2Orb(c, x + 418, y + 292 + Math.cos(t * 4.5) * 8, 24, false);

  drawGroundedMascot(c, imgs.clot, CLOT_ANCHOR, 0.919, x + 772, y + 506, 195, 0, {
    expr: 'pain', smile: -0.9, rot: 0.25, t, seed: 8,
  });
  drawBadgePill(c, '✓ รอดสูงมาก!', x + 558, y + 365, EMERALD, CREAM, 38, 12, 26, { border: GOLD, lw: 5 });
  c.restore();
}

function drawTipIcon(c, activeIdx, cx, cy, r, pop) {
  if (activeIdx < 0 || pop <= 0) return;
  const labels = ['นั่งพักนิ่ง ๆ', 'โทร 1669', 'ห้ามขับรถเอง!'];
  const bgCols = ['#E8F5EC', '#FFF0EE', '#FFE8E6'];

  c.save(); c.translate(cx, cy); c.scale(pop, pop);
  c.fillStyle = bgCols[activeIdx];
  c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fill();
  c.strokeStyle = INK; c.lineWidth = 8; c.stroke();

  c.save(); const s = r / 76; c.scale(s, s); c.lineCap = 'round'; c.lineJoin = 'round';
  if (activeIdx === 0) {
    c.fillStyle = EMERALD; c.strokeStyle = INK; c.lineWidth = 5;
    c.beginPath(); c.moveTo(0, -44); c.lineTo(38, -28); c.quadraticCurveTo(38, 22, 0, 44); c.quadraticCurveTo(-38, 22, -38, -28); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = CREAM;
    drawRoundedRect(c, -18, -18, 12, 36, 4); c.fill();
    drawRoundedRect(c, 6, -18, 12, 36, 4); c.fill();
  } else if (activeIdx === 1) {
    c.fillStyle = STOP_RED; c.strokeStyle = INK; c.lineWidth = 5;
    drawRoundedRect(c, -30, -44, 60, 88, 12); c.fill(); c.stroke();
    c.fillStyle = CREAM; drawRoundedRect(c, -22, -32, 44, 52, 6); c.fill();
    c.fillStyle = STOP_RED; c.font = '900 18px Kanit, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('1669', 0, -6);
    c.fillStyle = GOLD; c.beginPath(); c.arc(0, 32, 5.5, 0, Math.PI * 2); c.fill();
  } else {
    c.strokeStyle = INK; c.lineWidth = 6.5;
    c.beginPath(); c.arc(0, 0, 32, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.moveTo(-30, 0); c.lineTo(30, 0); c.moveTo(0, 0); c.lineTo(0, 32); c.stroke();
    c.fillStyle = INK; c.beginPath(); c.arc(0, 0, 9, 0, Math.PI * 2); c.fill();
    c.strokeStyle = CRIMSON; c.lineWidth = 9.5;
    c.beginPath(); c.arc(0, 0, 44, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.moveTo(-31, -31); c.lineTo(31, 31); c.stroke();
  }
  c.restore(); c.restore();

  c.save(); c.translate(cx, cy + r + 62); c.scale(pop, pop);
  c.font = '900 58px Kanit, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 10;
  c.strokeText(labels[activeIdx], 0, 0);
  c.fillStyle = activeIdx === 0 ? EMERALD : CRIMSON;
  c.fillText(labels[activeIdx], 0, 0);
  c.restore();
}

function renderScene5(t) {
  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
  drawWatercolorWash(ctx, 540, 1080, 620, 440, 'rgba(220,238,226,0.60)');
  drawSavePointCard(ctx, t);

  ctx.save();
  ctx.fillStyle = 'rgba(199, 227, 208, 0.72)';
  ctx.beginPath(); ctx.ellipse(258, 1045, 225, 245, -0.18, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(180, 217, 193, 0.55)';
  ctx.beginPath(); ctx.ellipse(320, 1140, 200, 165, 0.22, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  const bustH = 790, bustW = bustH * (imgs.doctor.width / imgs.doctor.height);
  const bustCx = 238, bustCy = 1140 + Math.sin(t * 2.4) * 4;
  const rect = { x: bustCx - bustW * 0.5, y: bustCy - bustH * 0.5, w: bustW, h: bustH };
  docBustCtx.clearRect(0, 0, W, H);
  drawSprite(docBustCtx, imgs.doctor, bustCx, bustCy, bustW, bustH);
  drawAnchoredFace(docBustCtx, rect, anchors.doctor, {
    mouth: mouthAt('doctor', t), smile: 0.72, lookAt: [748, 990], t, seed: 1,
  });
  docBustCtx.save();
  docBustCtx.globalCompositeOperation = 'destination-out';
  const fg = docBustCtx.createLinearGradient(0, 1210, 0, 1345);
  fg.addColorStop(0, 'rgba(0,0,0,0)'); fg.addColorStop(1, 'rgba(0,0,0,1)');
  docBustCtx.fillStyle = fg; docBustCtx.fillRect(0, 1210, W, 135);
  docBustCtx.fillStyle = 'rgba(0,0,0,1)'; docBustCtx.fillRect(0, 1340, W, H - 1340);
  docBustCtx.restore();
  ctx.drawImage(docBustCanvas, 0, 0);

  let activeIdx = -1, pop = 0;
  if (t >= T_TIP3) { activeIdx = 2; pop = easePop(t, T_TIP3, 0.28); }
  else if (t >= T_TIP2) { activeIdx = 1; pop = easePop(t, T_TIP2, 0.28); }
  else if (t >= T_TIP1) { activeIdx = 0; pop = easePop(t, T_TIP1, 0.28); }
  else if (t >= T_S5 + 0.25) {
    const p = easePop(t, T_S5 + 0.25, 0.28);
    ctx.save(); ctx.translate(748, 1010); ctx.scale(p, p);
    drawBadgePill(ctx, '3 ข้อช่วยชีวิต!', 0, 0, STOP_RED, CREAM, 48, 16, 36, { border: GOLD, lw: 6 });
    ctx.restore();
  }
  drawTipIcon(ctx, activeIdx, 748, 990, 144, pop);
}

// ===== Main Render Loop =====
function render(t) {
  t = clamp(t, 0, DUR);
  ctx.clearRect(0, 0, W, H);
  if (t < T_S2) renderScene1(t);
  else if (t < T_S3) renderScene2(t);
  else if (t < T_S4) renderScene3(t);
  else if (t < T_S5) renderScene4(t);
  else renderScene5(t);

  drawPaperOverlay(ctx, { alpha: 0.16 });
  drawPopCaption(ctx, timing, t, { y: H * 0.748, x: 490, maxW: 740 });
}

// ===== Custom Viral 9:16 Cover =====
function drawCover(c) {
  c.save();
  c.fillStyle = PAPER; c.fillRect(0, 0, W, H);
  drawBgCover(c, imgs.coronaryBg, W, H);

  const g = c.createLinearGradient(0, 0, 0, 620);
  g.addColorStop(0, 'rgba(36, 18, 28, 0.90)');
  g.addColorStop(1, 'rgba(36, 18, 28, 0.0)');
  c.fillStyle = g; c.fillRect(0, 0, W, 620);

  drawBadgePill(c, 'นาทีชีวิต!', W * 0.5, 196, STOP_RED, CREAM, 50, 15, 56, { border: GOLD, lw: 7 });
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.strokeStyle = INK; c.lineWidth = 11; c.font = '900 88px Kanit, sans-serif';
  c.strokeText('หัวใจเริ่มขาดเลือด', W * 0.5, 332); c.fillStyle = GOLD; c.fillText('หัวใจเริ่มขาดเลือด', W * 0.5, 332);
  c.font = '900 66px Kanit, sans-serif'; c.lineWidth = 9;
  c.strokeText('10 น. · 30 น. · 1 ชม. · 2 ชม.', W * 0.5, 440); c.fillStyle = CREAM; c.fillText('10 น. · 30 น. · 1 ชม. · 2 ชม.', W * 0.5, 440);

  // Big damaged Heart Hero (left) vs wide-armed Cholesterol Plaque Clot (right)
  drawShoeShadows(c, 320, 1280, 270, 14, 0.28);
  const { damagePt } = drawDamagedHeart(c, 320, 1280, 470, 0.45, 0, 2, {
    expr: 'shock', smile: -0.7, lookAt: [760, 1020],
  });
  drawPointerArrow(c, 500, 1215, damagePt[0] + 18, damagePt[1] + 6, CRIMSON, 7);
  drawSweatDrop(c, 455, 880, 1.15);

  drawGroundedMascot(c, imgs.clot, CLOT_ANCHOR, 0.919, 775, 1272, 415, 0.35, {
    expr: 'angry', smile: 0.35, lookAt: [320, 1060], t: 0, seed: 5,
  });

  drawBadgePill(c, 'ทำ 3 ข้อนี้ก่อนหมดเวลา!', W * 0.5, 1368, CRIMSON, CREAM, 48, 16, 46, { border: GOLD, lw: 7 });
  drawPaperOverlay(c, { alpha: 0.14 });
  c.restore();
}

// ===== Procedural Comic SFX Events =====
const EV = [
  { t: 0.05, type: 'timecard_punch', gain: 0.92 },
  { t: 0.35, type: 'gasp_sting', gain: 0.72 },
  { t: T_S2 - 0.06, type: 'whoosh', d: 0.34, gain: 0.88 },
  { t: T_S2 + 0.35, type: 'snap', gain: 0.84 },
  { t: T_CLOT_SLAM, type: 'objection_hit', gain: 0.92 },
  { t: T_CLOT_SLAM + 0.08, type: 'thud', gain: 0.86 },
  { t: T_S3 - 0.08, type: 'clock_fast_tick', gain: 0.90 },
  { t: T_S3 + 0.25, type: 'heartbeat_fast', d: 4.5, gain: 0.32 },
  { t: L.L04.t0 - 0.08, type: 'clock_fast_tick', gain: 0.88 },
  { t: T_SYMPTOM_CLOUD, type: 'pop', gain: 0.74 },
  { t: L.L05.t0 - 0.08, type: 'clock_fast_tick', gain: 0.92 },
  { t: L.L05.t0 + 0.30, type: 'alarm_pulse', d: 5.5, gain: 0.26 },
  { t: T_CELL_DEATH, type: 'verdict_stamp', gain: 0.90 },
  { t: L.L06.t0 - 0.08, type: 'clock_fast_tick', gain: 0.92 },
  { t: T_CRITICAL_STAMP - 0.12, type: 'record_scratch', gain: 0.84 },
  { t: T_CRITICAL_STAMP, type: 'verdict_stamp', gain: 0.94 },
  { t: T_S4 - 0.05, type: 'whoosh', d: 0.32, gain: 0.90 },
  { t: T_S4 + 0.08, type: 'gavel_bang', gain: 0.94 },
  { t: T_NO_SLEEP_PILL, type: 'pop', gain: 0.78 },
  { t: T_NO_DRIVE_PILL, type: 'pop', gain: 0.78 },
  { t: T_S5 + 0.02, type: 'timecard_punch', gain: 0.92 },
  { t: T_S5 + 0.25, type: 'sparkle', gain: 0.72 },
  { t: T_TIP1, type: 'page_pop', gain: 0.94 },
  { t: T_TIP2, type: 'page_pop', gain: 0.94 },
  { t: T_TIP3, type: 'page_pop', gain: 0.94 },
];

window.DUR = DUR;
window.EV = EV;
window.SHOTLIST = [
  { name: '01_sofa_hook_0000', t: 1.1 },
  { name: '02_coronary_roll', t: T_S2 + 0.85 },
  { name: '03_coronary_block', t: T_CLOT_SLAM + 0.55 },
  { name: '04_heart_10min', t: T_S3 + 1.5 },
  { name: '05_heart_30min_ischemic', t: T_SYMPTOM_CLOUD + 0.9 },
  { name: '06_heart_1h_necrotic', t: T_CELL_DEATH + 0.9 },
  { name: '07_heart_2h_critical', t: T_CRITICAL_STAMP + 0.6 },
  { name: '08_sofa_fullbody_doc', t: T_NO_DRIVE_PILL + 0.5 },
  { name: '09_finale_savepoint', t: T_TIP1 + 0.5 },
];
window.drawCover = drawCover;
window.render = render;
window.READY = true;
