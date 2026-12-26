// Comic Health - Eng — EP 08: POV_24H Format
// "24 Hours as Your Liver! Why It Never Gets to Sleep"
// Minimalist Western editorial graphics + Western Max & Dr. Sam + shared uniform terracotta Liver Worker
// Format H: Morning Kitchen Cold Open -> Hepatic Factory (08:05 / 13:00 / 21:00 / 02:00 OT) ->
// Silent Organ Card -> 24H Overtime Timecard + Universal Non-Desk Finale Host + 15ms Full-Volume Loop.
import {
  W, H, clamp, lerp, eo, ei, eio, back,
  loadFonts, loadAssets, loadJson,
  getMouthLevel,
  drawSprite, drawBgCover, withCamera, evalCameraTrack,
  drawWatercolorWash, drawPaperOverlay, drawAnchoredFace, drawPopCaption, drawHookBanner,
} from '/engine.js';
import {
  CHANNEL_ID, EN_PALETTE, EN_FORMATS, EN_HOOK_STYLE, drawMinimalCard, drawMinimalPill,
} from '/channel/channel.js';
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
const COBALT = EN_PALETTE.COBALT;
const SLATE_DARK = EN_PALETTE.SLATE;
const CRIMSON = '#D0312D';
const PURPLE_TOX = '#7D56A8';
const PURPLE_GLOW = '#B993E3';
const FAT_YELLOW = '#F7DC79';

await loadFonts('/fonts/');
const timing = await loadJson('/episode/build/dialogue_timing.json');
const lipsync = await loadJson('/episode/build/lipsync.json');
const anchors = await loadJson('/channel-assets/cast/anchors.json');

const imgs = await loadAssets({
  kitchenBg: '/episode/assets/morning_kitchen_bg.png',
  factoryBg: '/episode/assets/liver_factory_bg.png',
  guyBoba: '/episode/assets/guy_boba_morning.png',
  guyParty: '/episode/assets/guy_party_night.png',
  liver: '/episode/assets/liver_worker.png',
  fatBlob: '/episode/assets/fat_blob.png',
  alcohol: '/episode/assets/alcohol_intruder.png',
  doctor: '/channel-assets/cast/doctor.png',
});

const DUR = Number(timing.dur || 55.0);
const L = Object.fromEntries((timing.lines || []).map((l) => [l.id, l]));

// Scene boundaries driven strictly by dialogue_timing.json
const T_S2 = L.L02.t0; // Morning 08:05 -> Lunch 13:00 factory shift
const T_S3 = L.L05.t0; // Night 21:00 party cloud + alcohol_intruder
const T_S4 = L.L08.t0; // Midnight 02:00 doomscroll OT pivot + L09 silent organ twist
const T_S5 = L.L10.t0; // 24H Overtime Timecard + Universal Non-Desk Finale Host

// Exact faster-whisper word timestamps inside L11 (relative to L11.t0)
const T_TIP1 = L.L11.t0 + 1.25; // "LESS SUGAR"
const T_TIP2 = L.L11.t0 + 2.35; // "NO ALCOHOL"
const T_TIP3 = L.L11.t0 + 3.59; // "SLEEP ENOUGH"

// Exact faster-whisper synced action beats
const T_SUGAR_BURST = L.L02.t0 + 2.95; // "sugar storm"
const T_FRIED_DROP = L.L03.t0 + 1.55; // "fried chicken"
const T_FAT_CRATES = L.L03.t0 + 3.10; // "stash it as fat"
const T_FAT_ENTER = L.L04.t0 + 0.04;
const T_PARTY_CLOUD = L.L05.t0 + 2.10; // "party time"
const T_ALC_ENTER = L.L06.t0 + 0.04;
const T_BELT_OFF = L.L07.t0 + 0.65; // "Ditching fat"
const T_SILENT_STAMP = L.L09.t0 + 1.25; // "Zero pain nerves"

// ===== PIL-Calibrated Blank-Face Anchors (Western Channel Standard: sclera eyes, blush: false) =====
// guy_boba_morning.png (864x1152) — facing slightly RIGHT
// nose u=[0.534..0.596] v=[0.355..0.437], skin col v=[0.263..0.519], latte u=[0.690..0.898] v=[0.405..0.719]
const GUY_BOBA_ANCHOR = {
  mode: 'human',
  ink: INK,
  inkStyle: 'hand_inked',
  eyeStyle: 'sclera',
  blush: false,
  hasGlasses: false,
  eyeMidU: 0.526,
  eyeMidV: 0.348,
  eyeGapU: 0.118,
  eyeRxU: 0.025,
  eyeRyU: 0.023,
  browYU: -0.048,
  browWU: 0.028,
  browThick: 1.38,
  mouthXU: 0.010,
  mouthYU: 0.125,
  mouthScale: 0.88,
  lwU: 0.0046,
};

// guy_party_night.png (1024x1024) — facing slightly LEFT
// nose u=[0.466..0.514] v=[0.351..0.435], skin col v=[0.250..0.519], glass u=[0.171..0.358] v=[0.383..0.679]
const GUY_PARTY_ANCHOR = {
  mode: 'human',
  ink: INK,
  inkStyle: 'hand_inked',
  eyeStyle: 'sclera',
  blush: false,
  hasGlasses: false,
  eyeMidU: 0.506,
  eyeMidV: 0.346,
  eyeGapU: 0.104,
  eyeRxU: 0.023,
  eyeRyU: 0.021,
  browYU: -0.044,
  browWU: 0.025,
  browThick: 1.36,
  mouthXU: -0.008,
  mouthYU: 0.126,
  mouthScale: 0.86,
  lwU: 0.0045,
};

// liver_worker.png (1024x1024) — uniform terracotta liver front + crisp sclera eyes, blush: false
const LIVER_ANCHOR = {
  mode: 'mascot',
  ink: INK,
  inkStyle: 'hand_inked',
  eyeStyle: 'sclera',
  blush: false,
  hasGlasses: false,
  eyeMidU: 0.474,
  eyeMidV: 0.472,
  eyeGapU: 0.148,
  eyeRxU: 0.032,
  eyeRyU: 0.029,
  browYU: -0.062,
  browWU: 0.040,
  browThick: 1.65,
  mouthXU: 0.0,
  mouthYU: 0.098,
  mouthScale: 1.02,
  lwU: 0.0052,
};

// fat_blob.png (1024x1024)
const FAT_ANCHOR = {
  mode: 'mascot',
  ink: INK,
  inkStyle: 'hand_inked',
  eyeStyle: 'sclera',
  blush: false,
  hasGlasses: false,
  eyeMidU: 0.492,
  eyeMidV: 0.432,
  eyeGapU: 0.135,
  eyeRxU: 0.027,
  eyeRyU: 0.025,
  browYU: -0.052,
  browWU: 0.034,
  browThick: 1.45,
  mouthXU: 0.0,
  mouthYU: 0.095,
  mouthScale: 0.94,
  lwU: 0.0046,
};

// alcohol_intruder.png (1024x1024)
const ALC_ANCHOR = {
  mode: 'mascot',
  ink: INK,
  inkStyle: 'hand_inked',
  eyeStyle: 'sclera',
  blush: false,
  hasGlasses: false,
  eyeMidU: 0.513,
  eyeMidV: 0.440,
  eyeGapU: 0.125,
  eyeRxU: 0.027,
  eyeRyU: 0.024,
  browYU: -0.052,
  browWU: 0.036,
  browThick: 1.65,
  mouthXU: 0.0,
  mouthYU: 0.095,
  mouthScale: 0.96,
  lwU: 0.0048,
};

// PIL-measured liver_factory_bg & morning_kitchen_bg anchors (in 1080x1920 coords)
const KITCHEN_COUNTER_Y = 1359; // Exact back edge ink line v=0.7076 -> 1358.6
const PORTHOLE = { cx: 368.6, cy: 718.6, rx: 132.5, ry: 133.5 };
const CHUTE_MOUTH = { x: 752, y: 997 };
const BELT_TOP_Y = 1094;
const BELT_LEFT_X = 48;
const BELT_RIGHT_X = 1020;
const FLOOR_FEET_Y = 1308; // Grounded cleanly above 2-line captions (y~1340..1505)

// Reusable offscreen canvas for Half-Body Finale Host vertical fade
const docBustCanvas = document.createElement('canvas');
docBustCanvas.width = W;
docBustCanvas.height = H;
const docBustCtx = docBustCanvas.getContext('2d');

// Positive modulo helper (avoids JS negative remainder bugs)
function posMod(v, m = 1) {
  return (((v % m) + m) % m);
}

function easePop(t, t0, dur = 0.28) {
  if (t <= t0) return 0;
  return back(clamp((t - t0) / dur, 0, 1));
}

function mouthAt(speaker, t) {
  return getMouthLevel(lipsync, speaker, t);
}

function rrect(c, x, y, w, h, r) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
}

function clampCamPan(dx, dy, zoom) {
  const maxX = W * (1 - 1 / Math.max(1, zoom)) * 0.5 - 4;
  const maxY = H * (1 - 1 / Math.max(1, zoom)) * 0.5 - 4;
  return { dx: clamp(dx, -maxX, maxX), dy: clamp(dy, -maxY, maxY) };
}

function drawShoeShadows(c, cx, feetY, spanW, ry = 10, alpha = 0.24) {
  c.save();
  c.fillStyle = `rgba(31,28,26,${alpha})`;
  c.beginPath();
  c.ellipse(cx - spanW * 0.26, feetY, spanW * 0.22, ry, 0, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  c.ellipse(cx + spanW * 0.26, feetY, spanW * 0.22, ry, 0, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

function drawBadgePill(c, text, cx, cy, bg, fg, fontSize = 36, padY = 12, padX = 28, opts = {}) {
  drawMinimalPill(c, cx, cy, text, {
    h: fontSize + padY * 2,
    padX,
    fill: bg,
    textColor: fg,
    stroke: opts.border || INK,
    lw: opts.lw || 4.5,
    font: `800 ${fontSize}px Kanit, sans-serif`,
    shadowOffset: opts.shadow === false ? 0 : 4,
    shadowColor: 'rgba(31,28,26,0.20)',
  });
}

function drawGroundedMascot(c, img, anchor, footV, cx, feetY, size, talk = 0, faceOpts = {}) {
  const w = size;
  const h = size * (img.height / img.width);
  const sq = drawSpeechSquash(talk, 0.04);
  const sw = w * sq.sx;
  const sh = h * sq.sy;
  const sCy = feetY - (footV - 0.5) * sh;
  const rect = { x: cx - sw * 0.5, y: sCy - sh * 0.5, w: sw, h: sh };
  drawSprite(c, img, cx, sCy, sw, sh, {
    flipX: faceOpts.flipX,
    rot: faceOpts.rot || 0,
  });
  drawAnchoredFace(c, rect, anchor, {
    mouth: talk,
    flipX: faceOpts.flipX,
    expr: faceOpts.expr,
    smile: faceOpts.smile,
    lookAt: faceOpts.lookAt,
    blink: faceOpts.blink,
  });
  if (faceOpts.eyeBags) {
    const uMid = faceOpts.flipX ? 1 - anchor.eyeMidU : anchor.eyeMidU;
    const ey = rect.y + anchor.eyeMidV * rect.h + rect.h * 0.025;
    const exL = rect.x + (uMid - anchor.eyeGapU * 0.5) * rect.w;
    const exR = rect.x + (uMid + anchor.eyeGapU * 0.5) * rect.w;
    c.save();
    c.strokeStyle = 'rgba(38,16,24,0.80)';
    c.lineWidth = Math.max(3.5, size * 0.012);
    c.lineCap = 'round';
    for (const ex of [exL, exR]) {
      c.beginPath();
      c.arc(ex, ey + size * 0.008, size * 0.034, 0.15 * Math.PI, 0.85 * Math.PI);
      c.stroke();
    }
    c.restore();
  }
  return rect;
}

function drawSweatDrop(c, x, y, s = 1) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.fillStyle = '#9CD9F7';
  c.strokeStyle = INK;
  c.lineWidth = 3.5;
  c.beginPath();
  c.moveTo(0, -18);
  c.bezierCurveTo(13, -2, 14, 16, 0, 18);
  c.bezierCurveTo(-14, 16, -13, -2, 0, -18);
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = '#FFFFFF';
  c.beginPath();
  c.ellipse(-4, 5, 3, 6, -0.25, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

// Opaque union puff cloud (zero internal crossing strokes!)
function drawUnionPuff(c, cx, cy, scale = 1, alpha = 1) {
  if (scale <= 0.02 || alpha <= 0.02) return;
  const blobs = [
    [0, 0, 34], [-28, 8, 25], [26, 6, 26], [-12, -20, 22], [16, -18, 20],
  ];
  c.save();
  c.translate(cx, cy);
  c.scale(scale, scale);
  c.globalAlpha = alpha;
  c.fillStyle = INK;
  for (const [bx, by, br] of blobs) {
    c.beginPath();
    c.arc(bx, by, br + 4.5, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = '#EEF3F7';
  for (const [bx, by, br] of blobs) {
    c.beginPath();
    c.arc(bx, by, br, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

// Reusable 24H Analog Clock icon
function drawAnalogClock(c, cx, cy, r, hourFloat, opts = {}) {
  c.save();
  c.translate(cx, cy);
  c.fillStyle = opts.bg || CREAM;
  c.strokeStyle = opts.border || INK;
  c.lineWidth = opts.lw || 4.5;
  c.beginPath();
  c.arc(0, 0, r, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  c.strokeStyle = opts.tickColor || INK;
  c.lineWidth = 2.6;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI * 0.5;
    const inner = i % 3 === 0 ? r * 0.68 : r * 0.78;
    c.beginPath();
    c.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
    c.lineTo(Math.cos(a) * r * 0.88, Math.sin(a) * r * 0.88);
    c.stroke();
  }
  const hAng = ((hourFloat % 12) / 12) * Math.PI * 2 - Math.PI * 0.5;
  const mAng = (posMod(hourFloat, 1)) * Math.PI * 2 - Math.PI * 0.5;
  c.lineCap = 'round';
  c.strokeStyle = INK;
  c.lineWidth = Math.max(4, r * 0.12);
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(Math.cos(hAng) * r * 0.48, Math.sin(hAng) * r * 0.48);
  c.stroke();
  c.strokeStyle = opts.minColor || RED_ALERT;
  c.lineWidth = Math.max(3, r * 0.08);
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(Math.cos(mAng) * r * 0.68, Math.sin(mAng) * r * 0.68);
  c.stroke();
  c.fillStyle = INK;
  c.beginPath();
  c.arc(0, 0, Math.max(3.5, r * 0.09), 0, Math.PI * 2);
  c.fill();
  c.restore();
}

// Screen-space 24H Shift HUD (stays strictly clear of right UI rail x<=872!)
function drawShiftHUD(c, clockText, hourFloat, shiftLabel, shiftBg, staminaPct, t, pulseDanger = false) {
  const hx = 52, hy = 166, hw = 820, hh = 112;
  c.save();
  drawMinimalCard(c, hx, hy, hw, hh, 28, {
    fill: SLATE_DARK,
    stroke: GOLD,
    lw: 4.5,
    shadowOffset: 5,
    shadowColor: 'rgba(31,28,26,0.22)',
  });

  // Left Analog Clock + digital time
  drawAnalogClock(c, hx + 58, hy + 56, 37, hourFloat, { lw: 4 });
  c.fillStyle = CREAM;
  c.font = '800 40px Kanit, sans-serif';
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  c.fillText(clockText, hx + 108, hy + 58);

  // Middle Shift Badge
  drawBadgePill(c, shiftLabel, hx + 332, hy + 56, shiftBg, CREAM, 22, 10, 16, {
    shadow: false,
    border: CREAM,
    lw: 3.2,
  });

  // Right chunky % Stamina bar
  const bx = hx + 468, by = hy + 30, bw = 226, bh = 52;
  c.fillStyle = '#111419';
  rrect(c, bx, by, bw, bh, 18);
  c.fill();
  const fillW = Math.max(0, Math.min(1, staminaPct / 100)) * (bw - 8);
  let barCol = EMERALD;
  if (staminaPct < 20) barCol = CRIMSON;
  else if (staminaPct < 55) barCol = '#E89D3C';
  if (pulseDanger) {
    c.globalAlpha = 0.72 + 0.28 * Math.sin(t * 14);
  }
  if (fillW > 2) {
    c.fillStyle = barCol;
    rrect(c, bx + 4, by + 4, fillW, bh - 8, 14);
    c.fill();
  }
  c.globalAlpha = 1;
  c.strokeStyle = CREAM;
  c.lineWidth = 3.5;
  rrect(c, bx, by, bw, bh, 18);
  c.stroke();

  c.fillStyle = staminaPct < 20 ? '#FF8A80' : GOLD;
  c.font = '800 36px Kanit, sans-serif';
  c.textAlign = 'left';
  c.fillText(`${Math.round(staminaPct)}%`, bx + bw + 14, hy + 58);
  c.restore();
}

// Porthole dynamic sky (clipped strictly inside brass ring!)
function drawPortholeSky(c, mode, t) {
  c.save();
  c.beginPath();
  c.ellipse(PORTHOLE.cx, PORTHOLE.cy, PORTHOLE.rx, PORTHOLE.ry, 0, 0, Math.PI * 2);
  c.clip();

  if (mode === 'morning') {
    const g = c.createLinearGradient(0, PORTHOLE.cy - PORTHOLE.ry, 0, PORTHOLE.cy + PORTHOLE.ry);
    g.addColorStop(0, '#82C8EB');
    g.addColorStop(1, '#E2F5FC');
    c.fillStyle = g;
    c.fillRect(PORTHOLE.cx - PORTHOLE.rx, PORTHOLE.cy - PORTHOLE.ry, PORTHOLE.rx * 2, PORTHOLE.ry * 2);
    c.fillStyle = '#FFE066';
    c.beginPath();
    c.arc(PORTHOLE.cx + 42, PORTHOLE.cy - 28, 34, 0, Math.PI * 2);
    c.fill();
    const cxOff = Math.sin(t * 0.4) * 14;
    c.fillStyle = 'rgba(255,253,247,0.92)';
    c.beginPath();
    c.ellipse(PORTHOLE.cx - 42 + cxOff, PORTHOLE.cy + 40, 56, 22, 0, 0, Math.PI * 2);
    c.ellipse(PORTHOLE.cx - 10 + cxOff, PORTHOLE.cy + 30, 32, 22, 0, 0, Math.PI * 2);
    c.fill();
  } else if (mode === 'noon') {
    const g = c.createLinearGradient(0, PORTHOLE.cy - PORTHOLE.ry, 0, PORTHOLE.cy + PORTHOLE.ry);
    g.addColorStop(0, '#F5B951');
    g.addColorStop(1, '#FFF1C2');
    c.fillStyle = g;
    c.fillRect(PORTHOLE.cx - PORTHOLE.rx, PORTHOLE.cy - PORTHOLE.ry, PORTHOLE.rx * 2, PORTHOLE.ry * 2);
    c.fillStyle = '#FFF7D6';
    c.beginPath();
    c.arc(PORTHOLE.cx, PORTHOLE.cy - 48, 44, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = 'rgba(255,255,255,0.75)';
    c.beginPath();
    c.ellipse(PORTHOLE.cx + 48, PORTHOLE.cy + 45, 52, 20, 0, 0, Math.PI * 2);
    c.fill();
  } else {
    const g = c.createLinearGradient(0, PORTHOLE.cy - PORTHOLE.ry, 0, PORTHOLE.cy + PORTHOLE.ry);
    g.addColorStop(0, mode === 'midnight' ? '#0E1226' : '#1E2754');
    g.addColorStop(1, mode === 'midnight' ? '#242B52' : '#3C467A');
    c.fillStyle = g;
    c.fillRect(PORTHOLE.cx - PORTHOLE.rx, PORTHOLE.cy - PORTHOLE.ry, PORTHOLE.rx * 2, PORTHOLE.ry * 2);
    const stars = [[-62, -46], [56, -62], [-28, 32], [68, 22], [-78, 12], [18, -22]];
    for (let i = 0; i < stars.length; i++) {
      const tw = 0.55 + 0.45 * Math.sin(t * 3.5 + i * 1.9);
      c.fillStyle = `rgba(255,236,153,${tw})`;
      c.beginPath();
      c.arc(PORTHOLE.cx + stars[i][0], PORTHOLE.cy + stars[i][1], 4 + (i % 2) * 1.8, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = '#FFE999';
    c.beginPath();
    c.arc(PORTHOLE.cx + 28, PORTHOLE.cy - 24, 34, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = mode === 'midnight' ? '#151B38' : '#263063';
    c.beginPath();
    c.arc(PORTHOLE.cx + 42, PORTHOLE.cy - 34, 30, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = 'rgba(255,255,255,0.16)';
  c.save();
  c.translate(PORTHOLE.cx, PORTHOLE.cy);
  c.rotate(-0.62);
  c.fillRect(-180, -34, 360, 26);
  c.fillRect(-180, 8, 360, 11);
  c.restore();
  c.restore();
}

// Conveyor moving slats (uses positive JS modulo!)
function drawConveyorMotion(c, speedPxPerSec, t, isStopped = false) {
  const beltW = BELT_RIGHT_X - BELT_LEFT_X;
  const slatGap = 62;
  const offset = posMod(t * speedPxPerSec, slatGap);
  c.save();
  c.beginPath();
  c.rect(BELT_LEFT_X, BELT_TOP_Y - 2, beltW, 44);
  c.clip();
  c.strokeStyle = isStopped ? 'rgba(180,60,60,0.55)' : 'rgba(31,28,26,0.34)';
  c.lineWidth = 4;
  for (let x = BELT_LEFT_X - slatGap + offset; x < BELT_RIGHT_X + slatGap; x += slatGap) {
    c.beginPath();
    c.moveTo(x, BELT_TOP_Y);
    c.lineTo(x - 10, BELT_TOP_Y + 42);
    c.stroke();
  }
  c.restore();
}

function drawSugarCube(c, x, y, s = 1, rot = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(s, s);
  c.fillStyle = CREAM;
  c.strokeStyle = INK;
  c.lineWidth = 4;
  rrect(c, -22, -22, 44, 44, 8);
  c.fill();
  c.stroke();
  c.fillStyle = '#EBF4F8';
  c.fillRect(-14, -14, 16, 12);
  c.restore();
}

function drawFriedBit(c, x, y, s = 1, rot = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(s, s);
  c.fillStyle = '#E6A23C';
  c.strokeStyle = INK;
  c.lineWidth = 4;
  c.beginPath();
  c.ellipse(0, 0, 26, 20, 0.2, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.fillStyle = '#F7DC79';
  c.beginPath();
  c.ellipse(-6, -5, 10, 6, -0.2, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

function drawFatCrateStack(c, count, popT = 0) {
  if (count <= 0) return;
  const positions = [
    [825, 1068], [902, 1068], [864, 1018],
    [945, 1018], [835, 968], [912, 968],
  ];
  const n = Math.min(count, positions.length);
  for (let i = 0; i < n; i++) {
    const [bx, by] = positions[i];
    const s = i === n - 1 && popT > 0 ? lerp(0.2, 1.0, back(clamp(popT, 0, 1))) : 1;
    c.save();
    c.translate(bx, by);
    c.scale(s, s);
    c.fillStyle = FAT_YELLOW;
    c.strokeStyle = INK;
    c.lineWidth = 4.2;
    rrect(c, -34, -24, 68, 48, 9);
    c.fill();
    c.stroke();
    c.fillStyle = '#FFF3C4';
    c.fillRect(-24, -14, 22, 9);
    c.strokeStyle = '#C99832';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(-26, 16);
    c.lineTo(26, -16);
    c.stroke();
    c.restore();
  }
}

function drawThoughtCloud(c, cx, cy, w, h, tailX, tailY, drawContent, opts = {}) {
  const sc = opts.scale ?? 1;
  if (sc <= 0.02) return;
  c.save();
  const dots = [
    [lerp(tailX, cx, 0.28), lerp(tailY, cy + h * 0.44, 0.28), 11],
    [lerp(tailX, cx, 0.56), lerp(tailY, cy + h * 0.44, 0.56), 18],
  ];
  for (const [dx, dy, dr] of dots) {
    c.fillStyle = opts.bg || '#FFF9EE';
    c.strokeStyle = INK;
    c.lineWidth = 4;
    c.beginPath();
    c.arc(dx, dy, dr * sc, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  }

  c.translate(cx, cy);
  c.scale(sc, sc);
  const hw = w * 0.5, hh = h * 0.5;
  c.fillStyle = 'rgba(31,28,26,0.20)';
  rrect(c, -hw + 6, -hh + 8, w, h, 56);
  c.fill();
  c.fillStyle = opts.bg || '#FFF9EE';
  rrect(c, -hw, -hh, w, h, 56);
  c.fill();
  c.save();
  rrect(c, -hw + 6, -hh + 6, w - 12, h - 12, 50);
  c.clip();
  drawContent(c, w, h);
  c.restore();
  c.strokeStyle = opts.border || INK;
  c.lineWidth = 5.5;
  rrect(c, -hw, -hh, w, h, 56);
  c.stroke();
  c.restore();
}

// ===== Scene 1: Morning Kitchen Cold Open (Iced Caramel Latte Raised HIGH Above Captions!) =====
function renderScene1(t) {
  const u = clamp(t / Math.max(0.1, L.L01.t1), 0, 1);
  const zoom = lerp(1.06, 1.11, eo(u));
  const rawPan = clampCamPan(lerp(0, -10, eio(u)), lerp(14, 26, eio(u)), zoom);
  const cam = { zoom, x: W * 0.5 - rawPan.dx, y: H * 0.5 - rawPan.dy };

  ctx.fillStyle = '#F6F0E4';
  ctx.fillRect(0, 0, W, H);

  withCamera(ctx, cam, () => {
    drawBgCover(ctx, imgs.kitchenBg, W, H);

    // Warm morning sunbeam rays across left window
    ctx.save();
    ctx.fillStyle = 'rgba(255, 244, 196, 0.20)';
    ctx.beginPath();
    ctx.moveTo(0, 320);
    ctx.lineTo(740, 1180);
    ctx.lineTo(420, 1420);
    ctx.lineTo(0, 820);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Raised-hero Max tucked cleanly behind the breakfast bar counter (y=1359)!
    // Keeps iced caramel latte cup 100% ABOVE captions & head cleanly BELOW hook banner!
    const guyH = 1160;
    const guyW = guyH * (imgs.guyBoba.width / imgs.guyBoba.height);
    const guyCx = 468;
    const guyBottomY = 1485;
    const talk = mouthAt('main_guy', t);
    const sq = drawSpeechSquash(talk, 0.025);
    const sw = guyW * sq.sx;
    const sh = guyH * sq.sy;
    const sCy = guyBottomY - sh * 0.5;
    const rect = { x: guyCx - sw * 0.5, y: sCy - sh * 0.5, w: sw, h: sh };

    // Pulsing highlight ring BEHIND the raised iced caramel latte
    const cupX = rect.x + 0.794 * rect.w;
    const cupY = rect.y + 0.568 * rect.h;
    const pulse = 1 + 0.08 * Math.sin(t * 10);
    ctx.save();
    ctx.strokeStyle = 'rgba(230,72,51,0.88)';
    ctx.lineWidth = 6.5;
    ctx.setLineDash([16, 10]);
    ctx.beginPath();
    ctx.ellipse(cupX, cupY, 96 * pulse, 152 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    drawSprite(ctx, imgs.guyBoba, guyCx, sCy, sw, sh);
    drawAnchoredFace(ctx, rect, GUY_BOBA_ANCHOR, {
      mouth: talk,
      smile: 0.9,
      lookAt: [cupX + 20, cupY - 40],
    });

    // Foreground light-oak breakfast bar counter slice covering lower torso cleanly (y >= 1359)
    const bgH = imgs.kitchenBg.height;
    const bgW = imgs.kitchenBg.width;
    const scaleCover = Math.max(W / bgW, H / bgH);
    const drawW = bgW * scaleCover;
    const drawH = bgH * scaleCover;
    const ox = (W - drawW) * 0.5;
    const oy = (H - drawH) * 0.5;
    const srcY = (KITCHEN_COUNTER_Y - oy) / scaleCover;
    ctx.drawImage(
      imgs.kitchenBg,
      0, srcY, bgW, bgH - srcY,
      ox, KITCHEN_COUNTER_Y, drawW, drawH - (KITCHEN_COUNTER_Y - oy),
    );

    // Punchy floating sugar badge right above the iced caramel latte
    const bPop = easePop(t, 0.30, 0.28);
    if (bPop > 0) {
      ctx.save();
      ctx.translate(cupX - 2, rect.y + 0.345 * rect.h);
      ctx.scale(bPop, bPop);
      drawBadgePill(ctx, '100% SUGAR!', 0, 0, RED_ALERT, CREAM, 30, 9, 20, { border: GOLD, lw: 4.5 });
      ctx.restore();
    }
  });

  // Screen-space Morning Timecard Pill + Minimalist Hook Banner
  drawBadgePill(ctx, '08:00 AM · MORNING', 238, 182, SLATE_DARK, GOLD, 30, 11, 24, { border: GOLD, lw: 4.5 });
  drawHookBanner(ctx, '24 HOURS INSIDE YOUR LIVER!', t, {
    ...EN_HOOK_STYLE,
    y: 350,
    size: 50,
    tagSize: 40,
    tag: 'POV 24H!',
    tStart: 0.04,
    tEnd: L.L01.t1,
  });
}

// ===== Scene 2: Morning 08:05 -> Lunch 13:00 (Sugar Storm + Fried Food + fat_blob) =====
function renderScene2(t) {
  const isL03 = t >= L.L03.t0;
  const isL04 = t >= L.L04.t0;

  const camKf = [
    { t: T_S2, zoom: 1.02, x: W * 0.5, y: H * 0.5 },
    { t: L.L03.t0, zoom: 1.02, x: W * 0.5, y: H * 0.5 },
    { t: L.L03.t0 + 0.28, zoom: 1.16, x: W * 0.5 - 62, y: H * 0.5 + 32 },
    { t: L.L04.t0 - 0.12, zoom: 1.16, x: W * 0.5 - 62, y: H * 0.5 + 32 },
    { t: L.L04.t0 + 0.26, zoom: 1.18, x: W * 0.5 + 68, y: H * 0.5 + 38 },
    { t: L.L04.t1 - 0.40, zoom: 1.18, x: W * 0.5 + 68, y: H * 0.5 + 38 },
    { t: L.L04.t1, zoom: 1.03, x: W * 0.5, y: H * 0.5 },
  ];
  const cam = evalCameraTrack(camKf, t);

  ctx.fillStyle = '#E8D5BC';
  ctx.fillRect(0, 0, W, H);

  withCamera(ctx, cam, () => {
    drawBgCover(ctx, imgs.factoryBg, W, H);
    drawPortholeSky(ctx, isL03 ? 'noon' : 'morning', t);
    drawConveyorMotion(ctx, isL03 ? 210 : 165, t, false);

    const crateCount = t < T_FAT_CRATES ? (t >= T_FRIED_DROP ? 1 : 0) : Math.min(5, 1 + Math.floor((t - T_FAT_CRATES) / 0.50));
    const lastPop = t >= T_FAT_CRATES ? posMod(t - T_FAT_CRATES, 0.50) / 0.28 : 0;
    drawFatCrateStack(ctx, crateCount, lastPop);

    // L02: Sugar cubes pouring from copper chute onto conveyor
    if (t >= T_S2 + 0.25 && t < L.L03.t0 + 0.45) {
      for (let i = 0; i < 6; i++) {
        const dt = t - (T_S2 + 0.25 + i * 0.34);
        if (dt < 0) continue;
        const pFall = clamp(dt / 0.42, 0, 1);
        const sx = pFall < 1 ? lerp(CHUTE_MOUTH.x - 10, CHUTE_MOUTH.x - 35, pFall) : lerp(CHUTE_MOUTH.x - 35, BELT_LEFT_X - 40, clamp((dt - 0.42) / 1.9, 0, 1));
        const sy = pFall < 1 ? lerp(CHUTE_MOUTH.y + 8, BELT_TOP_Y - 12, pFall * pFall) : BELT_TOP_Y - 12 + Math.sin(dt * 20) * 2;
        drawSugarCube(ctx, sx, sy, 0.92, dt * (i % 2 === 0 ? 1.8 : -1.5));
      }
    }

    // L03: Fried chicken & fries golden bits tumbling from chute
    if (t >= T_FRIED_DROP - 0.15 && t < T_S3) {
      for (let i = 0; i < 5; i++) {
        const dt = t - (T_FRIED_DROP - 0.1 + i * 0.48);
        if (dt < 0) continue;
        const pFall = clamp(dt / 0.44, 0, 1);
        const fx = pFall < 1 ? lerp(CHUTE_MOUTH.x - 10, CHUTE_MOUTH.x - 45, pFall) : lerp(CHUTE_MOUTH.x - 45, BELT_LEFT_X - 40, clamp((dt - 0.44) / 2.2, 0, 1));
        const fy = pFall < 1 ? lerp(CHUTE_MOUTH.y + 8, BELT_TOP_Y - 8, pFall * pFall) : BELT_TOP_Y - 8;
        drawFriedBit(ctx, fx, fy, 1.0, dt * 2.2);
      }
    }

    // L02 sugar spike floating tag
    if (t >= T_SUGAR_BURST && t < L.L03.t0) {
      const bp = easePop(t, T_SUGAR_BURST, 0.25);
      ctx.save();
      ctx.translate(640, 810);
      ctx.scale(bp, bp);
      drawBadgePill(ctx, 'SUGAR SPIKE!', 0, 0, RED_ALERT, CREAM, 34, 10, 22, { border: GOLD, lw: 4.5 });
      ctx.restore();
    }

    // Liver Worker grounded on wood floor cleanly above 2-line captions
    const liverCx = isL04 ? 320 : 385;
    const liverSize = 440;
    const liverTalk = mouthAt('liver', t);
    const liverShake = isL03 && !isL04 ? Math.sin(t * 28) * 3.5 : 0;
    drawShoeShadows(ctx, liverCx, FLOOR_FEET_Y, liverSize * 0.56, 11, 0.25);
    drawGroundedMascot(ctx, imgs.liver, LIVER_ANCHOR, 0.856, liverCx + liverShake, FLOOR_FEET_Y, liverSize, liverTalk, {
      expr: isL04 ? 'shock' : (isL03 ? 'worried' : undefined),
      smile: !isL03 && !isL04 ? 0.55 : -0.35,
      lookAt: isL04 ? [720, 1110] : [CHUTE_MOUTH.x, CHUTE_MOUTH.y],
    });
    if (isL03) {
      drawSweatDrop(ctx, liverCx + 115, 1045 + Math.sin(t * 9) * 8, 1.0);
    }

    // L04: fat_blob bounces into frame + 2 tiny cute mini fat buddies
    if (isL04) {
      const fp = clamp((t - T_FAT_ENTER) / 0.42, 0, 1);
      const fatCx = lerp(890, 728, eo(fp));
      const fatBounce = fp < 1 ? Math.abs(Math.sin(fp * Math.PI * 2)) * 90 * (1 - fp) : Math.sin(t * 6) * 4;
      const fatTalk = mouthAt('fat_blob', t);

      for (const [mOffX, mScale, mDelay] of [[155, 0.42, 0.25], [-135, 0.36, 0.45]]) {
        const mp = easePop(t, T_FAT_ENTER + mDelay, 0.28);
        if (mp <= 0) continue;
        const mCx = fatCx + mOffX;
        const mSize = 365 * mScale * mp;
        const mFeet = FLOOR_FEET_Y - 12;
        drawShoeShadows(ctx, mCx, mFeet, mSize * 0.58, 7, 0.20);
        drawGroundedMascot(ctx, imgs.fatBlob, FAT_ANCHOR, 0.919, mCx, mFeet - Math.abs(Math.sin(t * 7 + mDelay * 6)) * 10, mSize, 0, {
          smile: 0.9, lookAt: [liverCx, 1120],
        });
      }

      drawShoeShadows(ctx, fatCx, FLOOR_FEET_Y + 2, 220, 12, 0.26);
      drawGroundedMascot(ctx, imgs.fatBlob, FAT_ANCHOR, 0.919, fatCx, FLOOR_FEET_Y + 2 - fatBounce, 390, fatTalk, {
        smile: 0.85,
        lookAt: [liverCx, 1110],
      });
    }
  });

  // Screen-space 24H Shift HUD
  const clockJump = clamp((t - (L.L03.t0 - 0.15)) / 0.50, 0, 1);
  const hourF = lerp(8.08, 13.0, eio(clockJump));
  const clockStr = clockJump < 0.5 ? '08:05' : '13:00';
  const shiftLbl = isL03 ? 'LUNCH RUSH!' : 'MORNING';
  const shiftCol = isL03 ? '#D97B29' : EMERALD;
  const stamina = lerp(100, 72, eio(clamp((t - T_S2) / Math.max(1, T_S3 - T_S2), 0, 1)));
  drawShiftHUD(ctx, clockStr, hourF, shiftLbl, shiftCol, stamina, t, false);
}

// ===== Scene 3: Night Shift 21:00 (Party Thought Cloud + Alcohol Intruder!) =====
function renderScene3(t) {
  const isL06 = t >= L.L06.t0;
  const isL07 = t >= L.L07.t0;
  const beltStopped = t >= T_BELT_OFF;

  const camKf = [
    { t: T_S3, zoom: 1.03, x: W * 0.5, y: H * 0.5 },
    { t: L.L06.t0 - 0.10, zoom: 1.03, x: W * 0.5, y: H * 0.5 },
    { t: L.L06.t0 + 0.24, zoom: 1.20, x: W * 0.5 + 72, y: H * 0.5 + 42 },
    { t: L.L07.t0 - 0.10, zoom: 1.20, x: W * 0.5 + 72, y: H * 0.5 + 42 },
    { t: L.L07.t0 + 0.28, zoom: 1.12, x: W * 0.5 - 32, y: H * 0.5 + 24 },
    { t: T_S4, zoom: 1.04, x: W * 0.5, y: H * 0.5 },
  ];
  const cam = evalCameraTrack(camKf, t);

  ctx.fillStyle = '#2B2D42';
  ctx.fillRect(0, 0, W, H);

  withCamera(ctx, cam, () => {
    drawBgCover(ctx, imgs.factoryBg, W, H);
    drawPortholeSky(ctx, 'night', t);
    drawConveyorMotion(ctx, beltStopped ? 0 : 195, t, beltStopped);

    const fatCount = isL07 ? 6 : 5;
    drawFatCrateStack(ctx, fatCount, isL07 ? (t - L.L07.t0) * 1.5 : 0);

    ctx.fillStyle = 'rgba(30, 32, 68, 0.24)';
    ctx.fillRect(0, 0, W, H);

    const alPulse = 0.20 + 0.20 * Math.sin(t * 9);
    const ag = ctx.createRadialGradient(540, 340, 20, 540, 340, 420);
    ag.addColorStop(0, `rgba(255, 168, 56, ${alPulse})`);
    ag.addColorStop(1, 'rgba(255, 168, 56, 0)');
    ctx.fillStyle = ag;
    ctx.fillRect(0, 0, W, 820);

    if (beltStopped) {
      const sp = easePop(t, T_BELT_OFF, 0.22);
      ctx.save();
      ctx.translate(215, 955);
      ctx.scale(sp, sp);
      drawBadgePill(ctx, 'STOP! FAT PAUSED', 0, 0, CRIMSON, CREAM, 24, 8, 16, { border: GOLD, lw: 4 });
      ctx.restore();
    }

    if (isL07) {
      for (let i = 0; i < 6; i++) {
        const u = posMod((t - L.L07.t0) * 0.65 + i * 0.17, 1);
        const bx = lerp(605, 455, u) + Math.sin(t * 5 + i * 2.1) * 28;
        const by = 1175 - u * 210;
        const br = 12 + (i % 3) * 5;
        ctx.save();
        ctx.globalAlpha = 0.85 * (1 - u * 0.45);
        ctx.fillStyle = PURPLE_GLOW;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(72, 42, 108, 0.72)';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        cArc(ctx, bx - br * 0.32, by - br * 0.32, br * 0.26);
        ctx.restore();
      }
    }

    const liverCx = 318;
    const liverTalk = mouthAt('liver', t);
    const tremor = isL07 ? Math.sin(t * 32) * 4.5 : 0;
    drawShoeShadows(ctx, liverCx, FLOOR_FEET_Y, 240, 11, 0.28);
    drawGroundedMascot(ctx, imgs.liver, LIVER_ANCHOR, 0.856, liverCx + tremor, FLOOR_FEET_Y, 435, liverTalk, {
      expr: isL06 ? 'shock' : 'worried',
      smile: -0.5,
      lookAt: isL06 ? [725, 1080] : [760, 440],
    });
    if (isL06 || isL07) {
      drawSweatDrop(ctx, liverCx + 110, 1030 + Math.sin(t * 11) * 9, 1.05);
      drawSweatDrop(ctx, liverCx - 108, 1055 + Math.cos(t * 10) * 8, 0.88);
    }

    if (t >= T_ALC_ENTER && t < T_ALC_ENTER + 0.55) {
      drawComicSmokeCloud(ctx, 735, 1110, 170, (t - T_ALC_ENTER) / 0.55);
    }

    if (isL06) {
      const ap = clamp((t - T_ALC_ENTER) / 0.34, 0, 1);
      const alcCx = lerp(CHUTE_MOUTH.x, 738, eo(ap));
      const alcFeetY = lerp(CHUTE_MOUTH.y + 80, FLOOR_FEET_Y + 4, eo(ap));
      const alcTalk = mouthAt('alcohol_intruder', t);
      if (ap > 0.35) drawShoeShadows(ctx, alcCx, FLOOR_FEET_Y + 4, 215, 12, 0.30);
      drawGroundedMascot(ctx, imgs.alcohol, ALC_ANCHOR, 0.920, alcCx, alcFeetY, 430, alcTalk, {
        smile: 0.25,
        lookAt: [liverCx, 1110],
      });
      if (ap < 1) {
        drawShockLines(ctx, alcCx, alcFeetY - 220, 120, 260, 12);
      }
    }
  });

  // L05 Upper-Right Party Thought Cloud featuring Western Max raising amber drink glass
  if (t >= T_PARTY_CLOUD && t < L.L06.t0 + 0.2) {
    const cp = easePop(t, T_PARTY_CLOUD, 0.28);
    const out = t >= L.L06.t0 - 0.15 ? 1 - clamp((t - (L.L06.t0 - 0.15)) / 0.35, 0, 1) : 1;
    drawThoughtCloud(ctx, 738, 468, 412, 290, 410, 880, (c, w, h) => {
      const g = c.createLinearGradient(0, -h * 0.5, 0, h * 0.5);
      g.addColorStop(0, '#362F5E');
      g.addColorStop(1, '#755380');
      c.fillStyle = g;
      c.fillRect(-w * 0.5, -h * 0.5, w, h);
      const pgH = 320;
      const pgW = pgH;
      const bounce = Math.sin(t * 7) * 5;
      const rect = { x: -pgW * 0.5 + 16, y: -h * 0.5 + 8 + bounce, w: pgW, h: pgH };
      drawSprite(c, imgs.guyParty, rect.x + pgW * 0.5, rect.y + pgH * 0.5, pgW, pgH);
      drawAnchoredFace(c, rect, GUY_PARTY_ANCHOR, {
        mouth: 0.35 + 0.2 * Math.sin(t * 11),
        smile: 0.95,
      });
    }, { scale: cp * out, border: GOLD });
  }

  const stamina = lerp(72, 38, eio(clamp((t - T_S3) / Math.max(1, T_S4 - T_S3), 0, 1)));
  drawShiftHUD(ctx, '21:00', 21.0, 'NIGHT SHIFT!', CRIMSON, stamina, t, isL07);
}

function cArc(c, x, y, r) {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}

// ===== Scene 4: Midnight 02:00 Doomscroll OT Pivot + Silent Organ Twist (L08–L09) =====
function renderScene4(t) {
  const isL09 = t >= L.L09.t0;
  const camKf = [
    { t: T_S4, zoom: 1.04, x: W * 0.5, y: H * 0.5 },
    { t: L.L08.t0 + 0.30, zoom: 1.16, x: W * 0.5 - 55, y: H * 0.5 + 32 },
    { t: L.L09.t0 - 0.10, zoom: 1.16, x: W * 0.5 - 55, y: H * 0.5 + 32 },
    { t: L.L09.t0 + 0.28, zoom: 1.21, x: W * 0.5 - 78, y: H * 0.5 + 42 },
    { t: T_S5, zoom: 1.21, x: W * 0.5 - 78, y: H * 0.5 + 42 },
  ];
  const cam = evalCameraTrack(camKf, t);

  ctx.fillStyle = '#1B1F30';
  ctx.fillRect(0, 0, W, H);

  withCamera(ctx, cam, () => {
    drawBgCover(ctx, imgs.factoryBg, W, H);
    drawPortholeSky(ctx, 'midnight', t);
    drawConveyorMotion(ctx, 0, t, true);
    drawFatCrateStack(ctx, 6, 0);

    // Cool blue-grey exhausted gloom wash
    ctx.fillStyle = 'rgba(28, 36, 58, 0.42)';
    ctx.fillRect(0, 0, W, H);

    // Liver Worker slumped/resigned with dark eye bags!
    const liverCx = 365;
    const liverTalk = mouthAt('liver', t);
    drawShoeShadows(ctx, liverCx, FLOOR_FEET_Y, 255, 11, 0.32);
    drawGroundedMascot(ctx, imgs.liver, LIVER_ANCHOR, 0.856, liverCx, FLOOR_FEET_Y, 455, liverTalk, {
      expr: isL09 ? 'worried' : 'resigned',
      smile: -0.65,
      eyeBags: true,
      lookAt: isL09 ? [540, 950] : [720, 560],
    });

    // Opaque union sigh puff floating smoothly out in first 2.2s of L08!
    const sd = t - (L.L08.t0 + 0.15);
    if (sd > 0 && sd < 2.2) {
      const sp = clamp(sd / 2.2, 0, 1);
      const px = liverCx + 145 + sp * 90;
      const py = 1090 - sp * 110;
      const pScale = sp < 0.25 ? lerp(0.15, 0.95, eo(sp / 0.25)) : lerp(0.95, 0.0, (sp - 0.25) / 0.75);
      drawUnionPuff(ctx, px, py, pScale, 1);
    }
  });

  // L08 Upper-Right Thought Cloud: Glowing Smartphone 02:00 doomscroll!
  if (!isL09) {
    const cp = easePop(t, T_S4 + 0.18, 0.32);
    drawThoughtCloud(ctx, 738, 495, 360, 290, 420, 880, (c, w, h) => {
      c.fillStyle = '#182038';
      c.fillRect(-w * 0.5, -h * 0.5, w, h);
      c.fillStyle = '#5386E4';
      c.strokeStyle = INK;
      c.lineWidth = 6;
      rrect(c, -62, -96, 124, 192, 22);
      c.fill();
      c.stroke();
      c.fillStyle = '#DCEAFF';
      rrect(c, -48, -76, 96, 150, 12);
      c.fill();
      c.fillStyle = INK;
      c.font = '800 32px Kanit, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('02:00', 0, -24);
      for (let i = 0; i < 3; i++) {
        const yy = posMod(t * 70 + i * 28, 72);
        c.fillStyle = i === 0 ? CORAL : '#89AEDB';
        rrect(c, -34, 2 + yy * 0.6, 68, 12, 5);
        c.fill();
      }
      drawBadgePill(c, 'STILL SCROLLING!', 0, 114, RED_ALERT, CREAM, 20, 6, 14, { shadow: false, border: CREAM, lw: 3 });
    }, { scale: cp, border: '#8EC5FC' });
  }

  // L09: Bold "SILENT ORGAN!" Cream Card (ctx.fill() BEFORE stroke!)
  if (isL09 && t >= T_SILENT_STAMP - 0.15) {
    const bp = easePop(t, T_SILENT_STAMP - 0.1, 0.28);
    ctx.save();
    ctx.translate(718, 560);
    ctx.scale(bp, bp);
    ctx.rotate(-0.06);

    ctx.fillStyle = 'rgba(31,28,26,0.34)';
    rrect(cSafe(), -212, -158, 434, 324, 34);
    ctx.fill();
    ctx.fillStyle = CREAM;
    rrect(ctx, -218, -166, 434, 324, 34);
    ctx.fill();
    cStroke(ctx, CRIMSON, 9);

    // Crossed-out alarm bell icon
    ctx.fillStyle = GOLD;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, -56, 48, Math.PI, 0);
    ctx.lineTo(58, -6);
    ctx.lineTo(-58, -6);
    ctx.closePath();
    ctx.fill();
    cStroke(ctx, INK, 6);
    ctx.beginPath();
    ctx.arc(0, -6, 12, 0, Math.PI);
    ctx.fill();
    cStroke(ctx, INK, 5);

    ctx.strokeStyle = CRIMSON;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.arc(0, -34, 72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-50, -84);
    ctx.lineTo(50, 16);
    ctx.stroke();

    ctx.fillStyle = CRIMSON;
    ctx.font = '900 46px Kanit, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SILENT ORGAN!', 0, 82);
    ctx.fillStyle = INK;
    ctx.font = '700 28px Kanit, sans-serif';
    ctx.fillText('Zero pain nerves', 0, 128);
    ctx.restore();
  }

  drawShiftHUD(ctx, isL09 ? '06:00' : '02:00', isL09 ? 6.0 : 2.0, 'OVERTIME!', '#5B3A70', 5, t, true);
}

function cStroke(c, col, lw) {
  c.strokeStyle = col;
  c.lineWidth = lw;
  c.stroke();
}

// ===== Scene 5: 24H Overtime Timecard + Universal Non-Desk Finale Host (L10–L12) =====
function drawTimecardTop(c, t) {
  const x = 52, y = 162, w = 976, h = 548;
  const pop = easePop(t, T_S5, 0.32);
  c.save();
  c.translate(x + w * 0.5, y + h * 0.5);
  c.scale(lerp(0.88, 1.0, pop), lerp(0.88, 1.0, pop));
  c.translate(-(x + w * 0.5), -(y + h * 0.5));

  drawMinimalCard(c, x, y, w, h, 38, {
    fill: SLATE_DARK,
    stroke: GOLD,
    lw: 7,
    shadowOffset: 8,
    shadowColor: 'rgba(31,28,26,0.28)',
  });

  // Header strip
  c.fillStyle = '#363A46';
  rrect(c, x + 16, y + 16, w - 32, 74, 24);
  c.fill();
  c.fillStyle = GOLD;
  c.font = '800 38px Kanit, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('LIVER TIMECARD · 24H', x + w * 0.5, y + 54);

  // Left: Exhausted liver worker
  drawGroundedMascot(c, imgs.liver, LIVER_ANCHOR, 0.856, x + 215, y + 485, 345, 0, {
    expr: 'resigned', smile: -0.6, eyeBags: true, lookAt: [x + 620, y + 290],
  });

  // Angled red rubber stamp across corner of liver area
  c.save();
  c.translate(x + 218, y + 170);
  c.rotate(-0.09);
  c.fillStyle = 'rgba(255,253,247,0.95)';
  rrect(c, -172, -40, 344, 80, 16);
  c.fill();
  c.strokeStyle = CRIMSON;
  c.lineWidth = 7;
  c.stroke();
  c.fillStyle = CRIMSON;
  c.font = '900 36px Kanit, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('24H OVERTIME!', 0, 2);
  c.restore();

  // Right: Chunky readable mobile bars
  const rx = x + 430, rw = 485;
  c.textAlign = 'left';
  c.fillStyle = CREAM;
  c.font = '800 34px Kanit, sans-serif';
  c.fillText('WORKED', rx, y + 170);
  c.fillStyle = '#111419';
  rrect(c, rx, y + 198, rw, 56, 18);
  c.fill();
  c.fillStyle = CRIMSON;
  rrect(c, rx + 5, y + 203, rw - 10, 46, 14);
  c.fill();
  c.fillStyle = CREAM;
  c.font = '900 34px Kanit, sans-serif';
  c.textAlign = 'right';
  c.fillText('24H (100%)', rx + rw - 18, y + 227);

  c.textAlign = 'left';
  c.fillStyle = CREAM;
  c.font = '800 34px Kanit, sans-serif';
  c.fillText('RESTED', rx, y + 312);
  c.fillStyle = '#111419';
  rrect(c, rx, y + 340, rw, 56, 18);
  c.fill();
  c.strokeStyle = '#6B7280';
  c.lineWidth = 3.5;
  c.stroke();
  c.fillStyle = '#9CA3AF';
  c.font = '900 34px Kanit, sans-serif';
  c.textAlign = 'center';
  c.fillText('0 HOURS!', rx + rw * 0.5, y + 369);

  // Bottom warning pill
  drawBadgePill(c, '⚠ FATTY LIVER ↑', rx + rw * 0.5, y + 462, FAT_YELLOW, INK, 32, 10, 26, {
    shadow: false,
    border: CRIMSON,
    lw: 5,
  });
  c.restore();
}

function drawTipIcon(c, activeIdx, cx, cy, r, pop) {
  if (activeIdx < 0 || pop <= 0.01) return;
  const s = r / 76;
  const sc = lerp(0.55, 1.0, pop);

  c.save();
  c.translate(cx, cy);
  c.scale(sc, sc);

  c.fillStyle = '#FFFFFF';
  c.strokeStyle = INK;
  c.lineWidth = 9;
  c.beginPath();
  c.arc(0, 0, r, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  c.save();
  c.scale(s, s);
  if (activeIdx === 0) {
    // LESS SUGAR: Iced latte cup + red ban cross
    c.fillStyle = '#E6B88A';
    c.strokeStyle = INK;
    c.lineWidth = 5.5;
    c.beginPath();
    c.moveTo(-25, -14);
    c.lineTo(25, -14);
    c.lineTo(19, 38);
    c.lineTo(-19, 38);
    c.closePath();
    c.fill();
    c.stroke();
    // Caramel drizzle waves
    c.strokeStyle = '#9A5B25';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(-18, -4);
    c.quadraticCurveTo(-8, 12, 0, -2);
    c.quadraticCurveTo(10, 12, 17, -4);
    c.stroke();
    // Whipped dome lid & straw
    c.fillStyle = CREAM;
    c.strokeStyle = INK;
    c.lineWidth = 5;
    c.beginPath();
    c.arc(0, -14, 25, Math.PI, 0);
    c.closePath();
    c.fill();
    c.stroke();
    c.strokeStyle = EMERALD;
    c.lineWidth = 7;
    c.beginPath();
    c.moveTo(4, -18);
    c.lineTo(14, -46);
    c.stroke();
    // Red ban slash
    c.strokeStyle = CRIMSON;
    c.lineWidth = 8.5;
    c.beginPath();
    c.arc(0, 0, 48, 0, Math.PI * 2);
    c.stroke();
    c.beginPath();
    c.moveTo(-34, -34);
    c.lineTo(34, 34);
    c.stroke();
  } else if (activeIdx === 1) {
    // NO ALCOHOL: Purple bottle + red ban cross
    c.fillStyle = PURPLE_TOX;
    c.strokeStyle = INK;
    c.lineWidth = 5.5;
    rrect(c, -18, -8, 36, 48, 10);
    c.fill();
    c.stroke();
    rrect(c, -9, -36, 18, 30, 5);
    c.fill();
    c.stroke();
    c.fillStyle = CREAM;
    c.fillRect(-13, 6, 26, 16);
    c.strokeStyle = CRIMSON;
    c.lineWidth = 8.5;
    c.beginPath();
    c.arc(0, 0, 48, 0, Math.PI * 2);
    c.stroke();
    c.beginPath();
    c.moveTo(-34, -34);
    c.lineTo(34, 34);
    c.stroke();
  } else {
    // SLEEP ENOUGH: Crescent moon + warm stars
    c.fillStyle = '#2B3A67';
    c.beginPath();
    c.arc(0, 0, 56, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = GOLD;
    c.beginPath();
    c.arc(-6, -2, 34, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#2B3A67';
    c.beginPath();
    c.arc(10, -10, 29, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#FFF7D6';
    for (const [sx, sy, sr] of [[28, -24, 6], [36, 12, 4.5], [-34, -26, 4]]) {
      c.beginPath();
      c.arc(sx, sy, sr, 0, Math.PI * 2);
      c.fill();
    }
  }
  c.restore();
  c.restore();

  // UNSCALED label drawn strictly OUTSIDE ctx.scale!
  const labels = ['LESS SUGAR', 'NO ALCOHOL', 'SLEEP ENOUGH'];
  c.save();
  c.translate(cx, cy + r + 62);
  c.scale(sc, sc);
  c.font = '900 50px Kanit, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.strokeStyle = INK;
  c.lineWidth = 9;
  c.strokeText(labels[activeIdx], 0, 0);
  c.fillStyle = activeIdx === 2 ? EMERALD : CRIMSON;
  c.fillText(labels[activeIdx], 0, 0);
  c.restore();
}

function renderScene5(t) {
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);
  drawWatercolorWash(ctx, 540, 1080, 620, 440, 'rgba(220,238,226,0.60)');

  drawTimecardTop(ctx, t);

  // Painterly mint watercolor brush strokes behind Free Half-Body Dr. Sam (NO hard box!)
  ctx.save();
  ctx.fillStyle = 'rgba(199, 227, 208, 0.72)';
  ctx.beginPath();
  ctx.ellipse(258, 1045, 225, 245, -0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(180, 217, 193, 0.55)';
  ctx.beginPath();
  ctx.ellipse(320, 1140, 200, 165, 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Free Half-Body Dr. Sam on offscreen canvas -> vertical fade clears ALL THE WAY TO H!
  const bustH = 790;
  const bustW = bustH * (imgs.doctor.width / imgs.doctor.height);
  const bustCx = 238;
  const bustCy = 1140 + Math.sin(t * 2.4) * 4;
  const docTalk = mouthAt('doctor', t);
  const rect = { x: bustCx - bustW * 0.5, y: bustCy - bustH * 0.5, w: bustW, h: bustH };

  docBustCtx.clearRect(0, 0, W, H);
  drawSprite(docBustCtx, imgs.doctor, bustCx, bustCy, bustW, bustH);
  drawAnchoredFace(docBustCtx, rect, anchors.doctor, {
    mouth: docTalk,
    smile: 0.75,
    lookAt: [748, 1000],
  });
  docBustCtx.save();
  docBustCtx.globalCompositeOperation = 'destination-out';
  const fg = docBustCtx.createLinearGradient(0, 1210, 0, 1345);
  fg.addColorStop(0, 'rgba(0,0,0,0)');
  fg.addColorStop(1, 'rgba(0,0,0,1)');
  docBustCtx.fillStyle = fg;
  docBustCtx.fillRect(0, 1210, W, 135);
  docBustCtx.fillStyle = 'rgba(0,0,0,1)';
  docBustCtx.fillRect(0, 1340, W, H - 1340); // FULL CLEAR all the way to H!
  docBustCtx.restore();
  ctx.drawImage(docBustCanvas, 0, 0);

  let activeIdx = -1;
  let pop = 0;
  if (t >= T_TIP3) {
    activeIdx = 2;
    pop = easePop(t, T_TIP3, 0.28);
  } else if (t >= T_TIP2) {
    activeIdx = 1;
    pop = easePop(t, T_TIP2, 0.28);
  } else if (t >= T_TIP1) {
    activeIdx = 0;
    pop = easePop(t, T_TIP1, 0.28);
  } else if (t >= T_S5 + 0.35) {
    const p = easePop(t, T_S5 + 0.35, 0.28);
    ctx.save();
    ctx.translate(748, 1010);
    ctx.scale(p, p);
    drawBadgePill(ctx, '3 LIVER RESETS!', 0, 0, EMERALD, CREAM, 36, 15, 30, { border: GOLD, lw: 6 });
    ctx.restore();
  }
  drawTipIcon(ctx, activeIdx, 748, 990, 144, pop);
}

function cSafe() { return ctx; }

// ===== Main Render Loop =====
function render(t) {
  t = clamp(t, 0, DUR);
  ctx.clearRect(0, 0, W, H);

  if (t < T_S2) {
    renderScene1(t);
  } else if (t < T_S3) {
    renderScene2(t);
  } else if (t < T_S4) {
    renderScene3(t);
  } else if (t < T_S5) {
    renderScene4(t);
  } else {
    renderScene5(t);
  }

  // Subtle paper texture + Always-On Safe-Zone Captions (FULL `timing` OBJECT!)
  drawPaperOverlay(ctx, { alpha: 0.20, seed: 42 });
  drawPopCaption(ctx, timing, t, {
    y: H * 0.748,
    x: 490,
    maxW: 740,
  });
}

// ===== Custom Viral 9:16 Cover =====
function drawCover(c) {
  c.save();
  c.fillStyle = SLATE_DARK;
  c.fillRect(0, 0, W, H);
  drawBgCover(c, imgs.factoryBg, W, H);
  drawPortholeSky(c, 'midnight', 0);

  const g = c.createLinearGradient(0, 0, 0, 620);
  g.addColorStop(0, 'rgba(22, 27, 51, 0.90)');
  g.addColorStop(1, 'rgba(22, 27, 51, 0.0)');
  c.fillStyle = g;
  c.fillRect(0, 0, W, 620);

  drawBadgePill(c, 'POV 24H!', W * 0.5, 198, RED_ALERT, CREAM, 46, 14, 52, { border: GOLD, lw: 7 });

  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.strokeStyle = INK;
  c.lineWidth = 11;
  c.font = '900 84px Kanit, sans-serif';
  c.strokeText('24 HOURS AS', W * 0.5, 326);
  c.fillStyle = CREAM;
  c.fillText('24 HOURS AS', W * 0.5, 326);

  c.font = '900 94px Kanit, sans-serif';
  c.lineWidth = 12;
  c.strokeText('YOUR LIVER!', W * 0.5, 434);
  c.fillStyle = GOLD;
  c.fillText('YOUR LIVER!', W * 0.5, 434);

  c.font = '800 40px Kanit, sans-serif';
  c.lineWidth = 7;
  c.strokeText('Sugar · Fried Food · Alcohol · No Sleep', W * 0.5, 526);
  c.fillStyle = CREAM;
  c.fillText('Sugar · Fried Food · Alcohol · No Sleep', W * 0.5, 526);

  // Trio crowding factory floor cleanly above bottom pill
  drawFatCrateStack(c, 5, 0);
  drawShoeShadows(c, 520, 1295, 255, 12, 0.30);
  drawGroundedMascot(c, imgs.fatBlob, FAT_ANCHOR, 0.919, 210, 1280, 320, 0.25, {
    smile: 0.9, lookAt: [520, 1080],
  });
  drawGroundedMascot(c, imgs.alcohol, ALC_ANCHOR, 0.920, 865, 1285, 355, 0.3, {
    smile: 0.4, lookAt: [520, 1080],
  });
  drawGroundedMascot(c, imgs.liver, LIVER_ANCHOR, 0.856, 520, 1295, 470, 0.4, {
    expr: 'worried', eyeBags: true, smile: -0.6, lookAt: [520, 900],
  });
  drawSweatDrop(c, 645, 965, 1.25);

  // Bottom pill strictly <= 1385
  drawBadgePill(c, 'WHY IT NEVER SLEEPS!', W * 0.5, 1368, CRIMSON, CREAM, 44, 15, 42, { border: GOLD, lw: 7 });
  drawPaperOverlay(c, { alpha: 0.16, seed: 42 });
  c.restore();
}

// ===== Audio SFX Events (using `type:`, NOT `name:`!) =====
const EV = [
  { t: 0.05, type: 'timecard_punch', gain: 0.92 },
  { t: 0.30, type: 'pop', gain: 0.72 },
  { t: T_S2 - 0.06, type: 'whoosh', d: 0.35, gain: 0.88 },
  { t: T_S2 + 0.30, type: 'pop', gain: 0.65 },
  { t: T_S2 + 0.65, type: 'pop', gain: 0.62 },
  { t: T_S2 + 1.00, type: 'pop', gain: 0.60 },
  { t: T_SUGAR_BURST, type: 'ding', gain: 0.82 },
  { t: L.L03.t0 - 0.14, type: 'clock_fast_tick', gain: 0.88 },
  { t: T_FRIED_DROP, type: 'thud', gain: 0.78 },
  { t: T_FRIED_DROP + 0.45, type: 'splash', gain: 0.70 },
  { t: T_FAT_CRATES, type: 'pop', gain: 0.74 },
  { t: T_FAT_ENTER, type: 'boing', gain: 0.92 },
  { t: T_FAT_ENTER + 0.25, type: 'pop', gain: 0.68 },
  { t: T_FAT_ENTER + 0.45, type: 'pop', gain: 0.68 },
  { t: T_S3 - 0.08, type: 'clock_fast_tick', gain: 0.90 },
  { t: T_PARTY_CLOUD, type: 'pop', gain: 0.76 },
  { t: T_ALC_ENTER - 0.04, type: 'objection_hit', gain: 0.88 },
  { t: T_ALC_ENTER + 0.18, type: 'thud', gain: 0.84 },
  { t: T_BELT_OFF, type: 'switch_off', gain: 0.92 },
  { t: T_BELT_OFF + 0.20, type: 'bubbles', d: 3.6, gain: 0.62 },
  { t: L.L05.t0 + 0.40, type: 'alarm_pulse', d: 3.6, gain: 0.26 },
  { t: T_S4 - 0.05, type: 'record_scratch', gain: 0.86 },
  { t: T_S4 + 0.08, type: 'slide_whistle_down', d: 0.46, gain: 0.85 },
  { t: T_S4 + 0.22, type: 'clock_fast_tick', gain: 0.76 },
  { t: T_SILENT_STAMP, type: 'verdict_stamp', gain: 0.92 },
  { t: T_S5 + 0.02, type: 'timecard_punch', gain: 0.94 },
  { t: T_S5 + 0.35, type: 'sparkle', gain: 0.70 },
  { t: T_TIP1, type: 'page_pop', gain: 0.94 },
  { t: T_TIP2, type: 'page_pop', gain: 0.94 },
  { t: T_TIP3, type: 'page_pop', gain: 0.94 },
];

window.CHANNEL_ID = CHANNEL_ID;
window.FORMAT = EN_FORMATS.POV_24H;
window.DUR = DUR;
window.EV = EV;
window.SHOTLIST = [
  { name: '01_kitchen_latte_hook', t: 1.2 },
  { name: '02_factory_sugar_0805', t: T_SUGAR_BURST + 0.4 },
  { name: '03_factory_fried_1300', t: T_FAT_CRATES + 0.6 },
  { name: '04_fat_blob_invade', t: L.L04.t0 + 1.2 },
  { name: '05_night_party_cloud', t: T_PARTY_CLOUD + 1.0 },
  { name: '06_alcohol_intruder', t: L.L06.t0 + 1.4 },
  { name: '07_belt_off_scrub', t: L.L07.t0 + 1.6 },
  { name: '08_midnight_0200_sigh', t: L.L08.t0 + 1.2 },
  { name: '09_silent_organ_stamp', t: T_SILENT_STAMP + 0.6 },
  { name: '10_finale_tip1', t: T_TIP1 + 0.45 },
  { name: '11_finale_tip2', t: T_TIP2 + 0.45 },
  { name: '12_finale_tip3', t: T_TIP3 + 0.45 },
];
window.drawCover = drawCover;
window.render = render;
window.READY = true;
