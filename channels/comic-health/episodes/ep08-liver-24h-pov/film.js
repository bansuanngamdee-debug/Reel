// Episode #8 — POV_24H Format ("ชีวิต 24 ชม. ของตับ! ทำไมตับไม่เคยได้นอน?")
// Morning Kitchen Cold Open (Iced Thai milk tea sweet 100% raised high, 100% clear above captions!)
// + Cozy Hepatic Factory (08:05 sugar storm -> 13:00 fried food fat crates & fat_blob -> 21:00 alcohol_intruder)
// + Midnight OT Pivot (02:00 doomscroll smartphone cloud, exhausted resigned sigh, "อวัยวะเงียบ!" pain-bell stamp)
// + 24H Overtime Timecard + Universal Non-Desk Finale (Half-Body Doctor + 3 Giant Icons) + 15ms Full-Volume Loop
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
import { drawCartoonFace } from '/facerig.js';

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
const CRIMSON = '#D0312D';
const SLATE_DARK = '#252830';
const PURPLE_TOX = '#7D56A8';
const PURPLE_GLOW = '#B993E3';
const FAT_YELLOW = '#F7DC79';
const FAT_GOLD = '#E8B84B';
const SKY_MORNING = '#A6D8F0';
const SKY_NOON = '#FFE4A3';
const SKY_NIGHT = '#232C54';
const SKY_MIDNIGHT = '#161B33';

await loadFonts('/fonts/');
const timing = await loadJson('/episode/build/dialogue_timing.json');
const lipsync = await loadJson('/episode/build/lipsync.json');
const anchors = await loadJson('/style-assets/cast/anchors.json');

const imgs = await loadAssets({
  kitchenBg: '/episode/assets/morning_kitchen_bg.png',
  factoryBg: '/episode/assets/liver_factory_bg.png',
  guyBoba: '/episode/assets/guy_boba_morning.png',
  guyParty: '/episode/assets/guy_party_night.png',
  liver: '/episode/assets/liver_worker.png',
  fatBlob: '/episode/assets/fat_blob.png',
  alcohol: '/episode/assets/alcohol_intruder.png',
  doctor: '/style-assets/cast/doctor.png',
});

const DUR = Number(timing.dur || 59.35);
const L = Object.fromEntries((timing.lines || []).map((l) => [l.id, l]));

// Scene boundaries
const T_S2 = L.L02.t0; // Morning 08:05 -> Noon 13:00 factory shift
const T_S3 = L.L05.t0; // Night 21:00 party cloud + alcohol_intruder
const T_S4 = L.L08.t0; // Midnight 02:00 doomscroll OT pivot + L09 silent organ twist
const T_S5 = L.L10.t0; // 24H Overtime Timecard + Universal Non-Desk Finale Host

// Exact faster-whisper synced beats for L11 finale icons (raw / speed:1.14 + L11.t0)
const T_TIP1 = L.L11.t0 + 1.61; // "ลดหวานมัน" (~53.04s)
const T_TIP2 = L.L11.t0 + 2.98; // "งดแอลกอฮอล์" (~54.41s)
const T_TIP3 = L.L11.t0 + 4.11; // "นอนให้พอ" (~55.54s)

// Key action beats
const T_SUGAR_BURST = L.L02.t0 + 2.30;
const T_FRIED_DROP = L.L03.t0 + 1.35;
const T_FAT_CRATES = L.L03.t0 + 3.25;
const T_FAT_ENTER = L.L04.t0 + 0.04;
const T_PARTY_CLOUD = L.L05.t0 + 1.45;
const T_ALC_ENTER = L.L06.t0 + 0.04;
const T_BELT_OFF = L.L07.t0 + 0.40;
const T_SILENT_STAMP = L.L09.t0 + 1.50;

// ===== PIL-Calibrated Blank-Face Anchors =====
// guy_boba_morning.png (864x1152) — nose u=[0.527..0.575] v=[0.343..0.393], cup u=[0.681..0.904] v=[0.304..0.649]
const GUY_BOBA_ANCHOR = {
  mode: 'human',
  ink: INK,
  inkStyle: 'hand_inked',
  eyeStyle: 'dot',
  blush: true,
  hasGlasses: false,
  eyeMidU: 0.545,
  eyeMidV: 0.320,
  eyeGapU: 0.118,
  eyeRxU: 0.020,
  eyeRyU: 0.018,
  browYU: -0.042,
  browWU: 0.026,
  browThick: 1.40,
  mouthXU: 0.008,
  mouthYU: 0.095,
  mouthScale: 0.90,
  lwU: 0.0044,
};

// guy_party_night.png (1024x1024) — nose u=[0.524..0.563] v=[0.312..0.369]
const GUY_PARTY_ANCHOR = {
  mode: 'human',
  ink: INK,
  inkStyle: 'hand_inked',
  eyeStyle: 'dot',
  blush: true,
  hasGlasses: false,
  eyeMidU: 0.535,
  eyeMidV: 0.292,
  eyeGapU: 0.100,
  eyeRxU: 0.018,
  eyeRyU: 0.016,
  browYU: -0.036,
  browWU: 0.023,
  browThick: 1.35,
  mouthXU: 0.006,
  mouthYU: 0.090,
  mouthScale: 0.86,
  lwU: 0.0044,
};

// liver_worker.png (1024x1024) — uniform terracotta liver front u=[0.299..0.649] cx=0.474, hat bot v=0.348, feet v=0.856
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

// fat_blob.png (1024x1024) — face u=[0.280..0.694] v=[0.240..0.760], feet v=0.919
const FAT_ANCHOR = {
  mode: 'mascot',
  ink: INK,
  inkStyle: 'hand_inked',
  eyeStyle: 'dot',
  blush: true,
  hasGlasses: false,
  eyeMidU: 0.492,
  eyeMidV: 0.432,
  eyeGapU: 0.135,
  eyeRxU: 0.022,
  eyeRyU: 0.020,
  browYU: -0.052,
  browWU: 0.034,
  browThick: 1.42,
  mouthXU: 0.0,
  mouthYU: 0.095,
  mouthScale: 0.94,
  lwU: 0.0046,
};

// alcohol_intruder.png (1024x1024) — face u=[0.377..0.648] v=[0.292..0.676], feet v=0.920
const ALC_ANCHOR = {
  mode: 'mascot',
  ink: INK,
  inkStyle: 'hand_inked',
  eyeStyle: 'dot',
  blush: false,
  hasGlasses: false,
  eyeMidU: 0.513,
  eyeMidV: 0.440,
  eyeGapU: 0.125,
  eyeRxU: 0.023,
  eyeRyU: 0.020,
  browYU: -0.052,
  browWU: 0.036,
  browThick: 1.65,
  mouthXU: 0.0,
  mouthYU: 0.095,
  mouthScale: 0.96,
  lwU: 0.0048,
};

// PIL-measured liver_factory_bg anchors (in 1080x1920 coords)
const PORTHOLE = { cx: 368.6, cy: 718.6, rx: 132.5, ry: 133.5 };
const CHUTE_MOUTH = { x: 752, y: 997 };
const BELT_TOP_Y = 1094;
const BELT_BOT_Y = 1146;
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
  c.save();
  c.font = `800 ${fontSize}px Kanit, sans-serif`;
  const tw = c.measureText(text).width;
  const pw = tw + padX * 2;
  const ph = fontSize + padY * 2;
  const x = cx - pw * 0.5;
  const y = cy - ph * 0.5;
  if (opts.shadow !== false) {
    c.fillStyle = 'rgba(31,28,26,0.22)';
    rrect(c, x + 4, y + 6, pw, ph, ph * 0.5);
    c.fill();
  }
  c.fillStyle = bg;
  rrect(c, x, y, pw, ph, ph * 0.5);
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

function drawGroundedMascot(c, img, anchor, footV, cx, feetY, size, talk = 0, faceOpts = {}) {
  const w = size;
  const h = size * (img.height / img.width);
  const cy = feetY - (footV - 0.5) * h;
  const sq = drawSpeechSquash(talk, 0.04);
  const sw = w * sq.sx;
  const sh = h * sq.sy;
  const sCy = feetY - (footV - 0.5) * sh;
  const rect = { x: cx - sw * 0.5, y: sCy - sh * 0.5, w: sw, h: sh };
  drawSprite(c, img, cx, sCy, sw, sh, {
    flipX: faceOpts.flipX,
    rot: faceOpts.rot || 0,
  });
  // Optional dark tired eye bags on liver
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
  c.lineWidth = opts.lw || 5;
  c.beginPath();
  c.arc(0, 0, r, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Ticks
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
  // Hour hand
  c.strokeStyle = INK;
  c.lineWidth = Math.max(4, r * 0.12);
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(Math.cos(hAng) * r * 0.48, Math.sin(hAng) * r * 0.48);
  c.stroke();
  // Minute hand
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
  // Shadow
  c.fillStyle = 'rgba(31,28,26,0.24)';
  rrect(c, hx + 5, hy + 7, hw, hh, 28);
  c.fill();
  // Body
  c.fillStyle = SLATE_DARK;
  rrect(c, hx, hy, hw, hh, 28);
  c.fill();
  c.strokeStyle = GOLD;
  c.lineWidth = 4.5;
  c.stroke();

  // Left Analog Clock + digital time
  drawAnalogClock(c, hx + 58, hy + 56, 38, hourFloat, { lw: 4.5 });
  c.fillStyle = CREAM;
  c.font = '800 44px Kanit, sans-serif';
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  c.fillText(clockText, hx + 112, hy + 58);

  // Middle Shift Badge
  drawBadgePill(c, shiftLabel, hx + 332, hy + 56, shiftBg, CREAM, 30, 9, 20, { shadow: false, border: CREAM, lw: 3.5 });

  // Right chunky % Stamina bar
  const bx = hx + 462, by = hy + 30, bw = 240, bh = 52;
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

  // Label above? Keep crisp % right beside bar!
  c.fillStyle = staminaPct < 20 ? '#FF8A80' : GOLD;
  c.font = '800 38px Kanit, sans-serif';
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
    // Cute morning sun
    c.fillStyle = '#FFE066';
    c.beginPath();
    c.arc(PORTHOLE.cx + 42, PORTHOLE.cy - 28, 34, 0, Math.PI * 2);
    c.fill();
    // Soft cloud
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
    // Night / Midnight
    const g = c.createLinearGradient(0, PORTHOLE.cy - PORTHOLE.ry, 0, PORTHOLE.cy + PORTHOLE.ry);
    g.addColorStop(0, mode === 'midnight' ? '#0E1226' : '#1E2754');
    g.addColorStop(1, mode === 'midnight' ? '#242B52' : '#3C467A');
    c.fillStyle = g;
    c.fillRect(PORTHOLE.cx - PORTHOLE.rx, PORTHOLE.cy - PORTHOLE.ry, PORTHOLE.rx * 2, PORTHOLE.ry * 2);
    // Stars
    const stars = [[-62, -46], [56, -62], [-28, 32], [68, 22], [-78, 12], [18, -22]];
    for (let i = 0; i < stars.length; i++) {
      const tw = 0.55 + 0.45 * Math.sin(t * 3.5 + i * 1.9);
      c.fillStyle = `rgba(255,236,153,${tw})`;
      c.beginPath();
      c.arc(PORTHOLE.cx + stars[i][0], PORTHOLE.cy + stars[i][1], 4 + (i % 2) * 1.8, 0, Math.PI * 2);
      c.fill();
    }
    // Crescent moon
    c.fillStyle = '#FFE999';
    c.beginPath();
    c.arc(PORTHOLE.cx + 28, PORTHOLE.cy - 24, 34, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = mode === 'midnight' ? '#151B38' : '#263063';
    c.beginPath();
    c.arc(PORTHOLE.cx + 42, PORTHOLE.cy - 34, 30, 0, Math.PI * 2);
    c.fill();
  }
  // Subtle glass sheen diagonal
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

// Sugar cube prop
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

// Fried golden morsel / grease prop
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

// Stacked golden fat crates on the right side behind the belt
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
    // Tiny grease sheen
    c.fillStyle = '#FFF3C4';
    c.fillRect(-24, -14, 22, 9);
    // Diagonal crate bar
    c.strokeStyle = '#C99832';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(-26, 16);
    c.lineTo(26, -16);
    c.stroke();
    c.restore();
  }
}

// Thought cloud linking upward to human habit
function drawThoughtCloud(c, cx, cy, w, h, tailX, tailY, drawContent, opts = {}) {
  const sc = opts.scale ?? 1;
  if (sc <= 0.02) return;
  c.save();
  // Connector bubbles leading from character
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
  // Shadow
  c.fillStyle = 'rgba(31,28,26,0.20)';
  rrect(c, -hw + 6, -hh + 8, w, h, 64);
  c.fill();
  // Main soft pill cloud
  c.fillStyle = opts.bg || '#FFF9EE';
  rrect(c, -hw, -hh, w, h, 64);
  c.fill();
  c.save();
  rrect(c, -hw + 6, -hh + 6, w - 12, h - 12, 58);
  c.clip();
  drawContent(c, w, h);
  c.restore();
  c.strokeStyle = opts.border || INK;
  c.lineWidth = 6;
  rrect(c, -hw, -hh, w, h, 64);
  c.stroke();
  c.restore();
}

// ===== Scene 1: Morning Kitchen Cold Open (Iced Boba Raised HIGH Above Captions!) =====
function renderScene1(t) {
  const u = clamp(t / Math.max(0.1, L.L01.t1), 0, 1);
  const zoom = lerp(1.10, 1.15, eo(u));
  const rawPan = clampCamPan(lerp(0, -14, eio(u)), lerp(36, 52, eio(u)), zoom);
  const cam = { zoom, x: W * 0.5 - rawPan.dx, y: H * 0.5 - rawPan.dy };

  ctx.fillStyle = '#F5E7CE';
  ctx.fillRect(0, 0, W, H);

  withCamera(ctx, cam, () => {
    drawBgCover(ctx, imgs.kitchenBg, W, H);

    // Warm morning sunbeam rays across upper-left wall
    ctx.save();
    ctx.fillStyle = 'rgba(255, 244, 196, 0.22)';
    ctx.beginPath();
    ctx.moveTo(0, 320);
    ctx.lineTo(740, 1180);
    ctx.lineTo(420, 1420);
    ctx.lineTo(0, 820);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Raised-hero main_guy tucked cleanly behind the kitchen counter (y=1391)!
    // Keeps iced Thai milk tea cup 100% ABOVE captions & head cleanly BELOW hook banner!
    const guyH = 1140;
    const guyW = guyH * (imgs.guyBoba.width / imgs.guyBoba.height);
    const guyCx = 472;
    const guyBottomY = 1525;
    const talk = mouthAt('main_guy', t);
    const sq = drawSpeechSquash(talk, 0.025);
    const sw = guyW * sq.sx;
    const sh = guyH * sq.sy;
    const sCy = guyBottomY - sh * 0.5;
    const rect = { x: guyCx - sw * 0.5, y: sCy - sh * 0.5, w: sw, h: sh };

    // Pulsing golden sugar-burst glow BEHIND the raised boba cup (strictly clear above captions!)
    const cupX = rect.x + 0.792 * rect.w;
    const cupY = rect.y + 0.482 * rect.h;
    const pulse = 1 + 0.09 * Math.sin(t * 10);
    ctx.save();
    ctx.strokeStyle = 'rgba(232,93,74,0.88)';
    ctx.lineWidth = 7;
    ctx.setLineDash([16, 10]);
    ctx.beginPath();
    ctx.ellipse(cupX, cupY, 98 * pulse, 142 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    drawSprite(ctx, imgs.guyBoba, guyCx, sCy, sw, sh);
    drawAnchoredFace(ctx, rect, GUY_BOBA_ANCHOR, {
      mouth: talk,
      smile: 0.9,
      lookAt: [cupX + 20, cupY - 40],
    });

    // Foreground wooden counter strip covering lower torso cleanly (y >= 1391)
    const bgH = imgs.kitchenBg.height;
    const bgW = imgs.kitchenBg.width;
    const scaleCover = Math.max(W / bgW, H / bgH);
    const drawW = bgW * scaleCover;
    const drawH = bgH * scaleCover;
    const ox = (W - drawW) * 0.5;
    const oy = (H - drawH) * 0.5;
    const counterY = 1391;
    const srcY = (counterY - oy) / scaleCover;
    ctx.drawImage(imgs.kitchenBg, 0, srcY, bgW, bgH - srcY, ox, counterY, drawW, drawH - (counterY - oy));

    // Punchy floating sugar badge right above the cup (well clear of captions & hook banner!)
    const bPop = easePop(t, 0.35, 0.30);
    if (bPop > 0) {
      ctx.save();
      ctx.translate(cupX - 10, cupY - 210);
      ctx.scale(bPop, bPop);
      drawBadgePill(ctx, 'หวาน 100%!', 0, 0, RED_ALERT, CREAM, 34, 9, 20, { border: GOLD, lw: 5 });
      ctx.restore();
    }
  });

  // Screen-space Morning Timecard Pill + Enlarged Hook Banner
  drawBadgePill(ctx, '08:00 · เปิดเช้า!', 212, 182, SLATE_DARK, GOLD, 36, 12, 26, { border: GOLD, lw: 5 });
  drawHookBanner(ctx, 'ชีวิต 1 วันของตับ (โคตรหนัก!)', t, {
    ...HEALTH_HOOK_STYLE,
    tag: 'POV 24 ชม.!',
    tStart: 0.04,
    tEnd: L.L01.t1,
  });
}

// ===== Scene 2: Morning 08:05 -> Noon 13:00 (Sugar Storm + Fried Food + fat_blob) =====
function renderScene2(t) {
  const isL03 = t >= L.L03.t0;
  const isL04 = t >= L.L04.t0;

  // Motivated held-still keyframes (NO drift!)
  const camKf = [
    { t: T_S2, zoom: 1.02, x: W * 0.5, y: H * 0.5 },
    { t: L.L03.t0, zoom: 1.02, x: W * 0.5, y: H * 0.5 },
    { t: L.L03.t0 + 0.28, zoom: 1.16, x: W * 0.5 - 62, y: H * 0.5 + 32 },
    { t: L.L04.t0 - 0.12, zoom: 1.16, x: W * 0.5 - 62, y: H * 0.5 + 32 },
    { t: L.L04.t0 + 0.26, zoom: 1.18, x: W * 0.5 + 68, y: H * 0.5 + 38 },
    { t: L.L04.t1 - 0.45, zoom: 1.18, x: W * 0.5 + 68, y: H * 0.5 + 38 },
    { t: L.L04.t1, zoom: 1.03, x: W * 0.5, y: H * 0.5 },
  ];
  const cam = evalCameraTrack(camKf, t);

  ctx.fillStyle = '#E8D5BC';
  ctx.fillRect(0, 0, W, H);

  withCamera(ctx, cam, () => {
    drawBgCover(ctx, imgs.factoryBg, W, H);
    drawPortholeSky(ctx, isL03 ? 'noon' : 'morning', t);
    drawConveyorMotion(ctx, isL03 ? 210 : 165, t, false);

    // Growing golden fat crate stack on right shelf behind conveyor
    const crateCount = t < T_FAT_CRATES ? (t >= T_FRIED_DROP ? 1 : 0) : Math.min(5, 1 + Math.floor((t - T_FAT_CRATES) / 0.55));
    const lastPop = t >= T_FAT_CRATES ? posMod(t - T_FAT_CRATES, 0.55) / 0.28 : 0;
    drawFatCrateStack(ctx, crateCount, lastPop);

    // L02: White sugar cubes pouring from copper chute onto conveyor
    if (t >= T_S2 + 0.25 && t < L.L03.t0 + 0.5) {
      for (let i = 0; i < 6; i++) {
        const dt = t - (T_S2 + 0.25 + i * 0.34);
        if (dt < 0) continue;
        const pFall = clamp(dt / 0.42, 0, 1);
        const sx = pFall < 1 ? lerp(CHUTE_MOUTH.x - 10, CHUTE_MOUTH.x - 35, pFall) : lerp(CHUTE_MOUTH.x - 35, BELT_LEFT_X - 40, clamp((dt - 0.42) / 1.9, 0, 1));
        const sy = pFall < 1 ? lerp(CHUTE_MOUTH.y + 8, BELT_TOP_Y - 12, pFall * pFall) : BELT_TOP_Y - 12 + Math.sin(dt * 20) * 2;
        drawSugarCube(ctx, sx, sy, 0.92, dt * (i % 2 === 0 ? 1.8 : -1.5));
      }
    }

    // L03: Fried golden bits & grease tumbling from chute!
    if (t >= T_FRIED_DROP - 0.2 && t < T_S3) {
      for (let i = 0; i < 5; i++) {
        const dt = t - (T_FRIED_DROP - 0.1 + i * 0.48);
        if (dt < 0) continue;
        const pFall = clamp(dt / 0.44, 0, 1);
        const fx = pFall < 1 ? lerp(CHUTE_MOUTH.x - 10, CHUTE_MOUTH.x - 45, pFall) : lerp(CHUTE_MOUTH.x - 45, BELT_LEFT_X - 40, clamp((dt - 0.44) / 2.2, 0, 1));
        const fy = pFall < 1 ? lerp(CHUTE_MOUTH.y + 8, BELT_TOP_Y - 8, pFall * pFall) : BELT_TOP_Y - 8;
        drawFriedBit(ctx, fx, fy, 1.0, dt * 2.2);
      }
    }

    // L02 sugar burst floating tag
    if (t >= T_SUGAR_BURST && t < L.L03.t0) {
      const bp = easePop(t, T_SUGAR_BURST, 0.25);
      ctx.save();
      ctx.translate(640, 810);
      ctx.scale(bp, bp);
      drawBadgePill(ctx, 'น้ำตาลพุ่ง!', 0, 0, RED_ALERT, CREAM, 38, 10, 22, { border: GOLD, lw: 5 });
      ctx.restore();
    }

    // Liver Worker grounded on wood floor cleanly above 2-line captions!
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

    // L04: fat_blob bounces into frame + 2 tiny cute mini fat blobs
    if (isL04) {
      const fp = clamp((t - T_FAT_ENTER) / 0.42, 0, 1);
      const fatCx = lerp(890, 728, eo(fp));
      const fatBounce = fp < 1 ? Math.abs(Math.sin(fp * Math.PI * 2)) * 90 * (1 - fp) : Math.sin(t * 6) * 4;
      const fatTalk = mouthAt('fat_blob', t);

      // Mini bouncing fat buddies behind it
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
  const shiftLbl = isL03 ? 'มื้อเที่ยง!' : 'กะเช้า';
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

    // Growing higher pile of fat crates (blocked from burning!)
    const fatCount = isL07 ? 6 : 5;
    drawFatCrateStack(ctx, fatCount, isL07 ? (t - L.L07.t0) * 1.5 : 0);

    // Soft warm-indigo night wash over factory interior
    ctx.fillStyle = 'rgba(30, 32, 68, 0.24)';
    ctx.fillRect(0, 0, W, H);

    // Overhead amber alarm beacon glow pulsing above conveyor
    const alPulse = 0.20 + 0.20 * Math.sin(t * 9);
    const ag = ctx.createRadialGradient(540, 340, 20, 540, 340, 420);
    ag.addColorStop(0, `rgba(255, 168, 56, ${alPulse})`);
    ag.addColorStop(1, 'rgba(255, 168, 56, 0)');
    ctx.fillStyle = ag;
    ctx.fillRect(0, 0, W, 820);

    // STOP badge near belt switch when liver pauses fat-burning!
    if (beltStopped) {
      const sp = easePop(t, T_BELT_OFF, 0.22);
      ctx.save();
      ctx.translate(185, 955);
      ctx.scale(sp, sp);
      drawBadgePill(ctx, 'หยุดเผาไขมัน!', 0, 0, CRIMSON, CREAM, 28, 7, 16, { border: GOLD, lw: 4 });
      ctx.restore();
    }

    // Glossy translucent purple toxin bubbles around floor when liver scrubs alcohol in L07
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
        ctx.beginPath();
        ctx.arc(bx - br * 0.32, by - br * 0.32, br * 0.26, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // Liver Worker on left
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

    // Smoke burst at chute when alcohol_intruder drops in!
    if (t >= T_ALC_ENTER && t < T_ALC_ENTER + 0.55) {
      drawComicSmokeCloud(ctx, 735, 1110, 170, (t - T_ALC_ENTER) / 0.55);
    }

    // Alcohol Intruder blasts out of copper chute onto right floor!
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

  // L05 Upper-Right Enlarged Party Thought Cloud (screen-space so it NEVER clips!)
  if (t >= T_PARTY_CLOUD && t < L.L06.t0 + 0.2) {
    const cp = easePop(t, T_PARTY_CLOUD, 0.28);
    const out = t >= L.L06.t0 - 0.15 ? 1 - clamp((t - (L.L06.t0 - 0.15)) / 0.35, 0, 1) : 1;
    drawThoughtCloud(ctx, 738, 468, 412, 290, 410, 880, (c, w, h) => {
      const g = c.createLinearGradient(0, -h * 0.5, 0, h * 0.5);
      g.addColorStop(0, '#362F5E');
      g.addColorStop(1, '#755380');
      c.fillStyle = g;
      c.fillRect(-w * 0.5, -h * 0.5, w, h);
      const pgH = 310;
      const pgW = pgH;
      const bounce = Math.sin(t * 7) * 5;
      const rect = { x: -pgW * 0.5, y: -h * 0.5 + 12 + bounce, w: pgW, h: pgH };
      drawSprite(c, imgs.guyParty, 0, rect.y + pgH * 0.5, pgW, pgH);
      drawAnchoredFace(c, rect, GUY_PARTY_ANCHOR, {
        mouth: 0.35 + 0.2 * Math.sin(t * 11),
        smile: 0.95,
      });
    }, { scale: cp * out, border: GOLD });
  }

  // Screen-space 24H Shift HUD
  const stamina = lerp(72, 38, eio(clamp((t - T_S3) / Math.max(1, T_S4 - T_S3), 0, 1)));
  drawShiftHUD(ctx, '21:00', 21.0, 'กะดึก!', CRIMSON, stamina, t, isL07);
}

function cArc(c, x, y, r) {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
  c.lineWidth = 3;
  c.stroke();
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
      // Glowing phone screen
      c.fillStyle = '#5386E4';
      c.strokeStyle = INK;
      c.lineWidth = 6;
      rrect(c, -62, -96, 124, 192, 22);
      c.fill();
      c.stroke();
      c.fillStyle = '#DCEAFF';
      rrect(c, -48, -76, 96, 150, 12);
      c.fill();
      c.fillStyle = '#1F1C1A';
      c.font = '800 32px Kanit, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('02:00', 0, -24);
      // Scrolling mini bars
      for (let i = 0; i < 3; i++) {
        const yy = posMod(t * 70 + i * 28, 72);
        c.fillStyle = i === 0 ? CORAL : '#89AEDB';
        rrect(c, -34, 2 + yy * 0.6, 68, 12, 5);
        c.fill();
      }
      // Label pill
      drawBadgePill(c, 'ไถมือถือไม่หยุด!', 0, 114, RED_ALERT, CREAM, 24, 5, 14, { shadow: false, border: CREAM, lw: 3 });
    }, { scale: cp, border: '#8EC5FC' });
  }

  // L09: Bold "อวัยวะเงียบ!" Badge + Crossed-Out Pain Bell Stamp
  if (isL09 && t >= T_SILENT_STAMP - 0.15) {
    const bp = easePop(t, T_SILENT_STAMP - 0.1, 0.28);
    ctx.save();
    ctx.translate(718, 560);
    ctx.scale(bp, bp);
    ctx.rotate(-0.06);

    // Cream card plate (MUST call ctx.fill() before stroke!)
    ctx.fillStyle = 'rgba(31,28,26,0.34)';
    rrect(ctx, -206, -158, 420, 324, 34);
    ctx.fill();
    ctx.fillStyle = CREAM;
    rrect(ctx, -212, -166, 420, 324, 34);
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
    ctx.arc(0, 6, 14, 0, Math.PI);
    ctx.fill();
    cStroke(ctx, INK, 5);

    // Big red slash circle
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
    ctx.font = '900 50px Kanit, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('อวัยวะเงียบ!', 0, 82);
    ctx.fillStyle = INK;
    ctx.font = '700 28px Kanit, sans-serif';
    ctx.fillText('ไม่มีเส้นประสาทรับเจ็บ', 0, 128);
    ctx.restore();
  }

  // Screen-space 24H Shift HUD
  drawShiftHUD(ctx, isL09 ? '06:00' : '02:00', isL09 ? 6.0 : 2.0, 'โอที!', '#5B3A70', 5, t, true);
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

  // Shadow
  c.fillStyle = 'rgba(31,28,26,0.28)';
  rrect(c, x + 8, y + 10, w, h, 38);
  c.fill();
  // Dark slate card
  c.fillStyle = SLATE_DARK;
  rrect(c, x, y, w, h, 38);
  c.fill();
  c.strokeStyle = GOLD;
  c.lineWidth = 7;
  c.stroke();

  // Header strip
  c.fillStyle = '#363A46';
  rrect(c, x + 16, y + 16, w - 32, 74, 24);
  c.fill();
  c.fillStyle = GOLD;
  c.font = '800 40px Kanit, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('สรุปบัตรตอกเวลาตับ · 24 ชม.', x + w * 0.5, y + 54);

  // Left: Exhausted liver worker
  drawGroundedMascot(c, imgs.liver, LIVER_ANCHOR, 0.856, x + 215, y + 485, 345, 0, {
    expr: 'resigned', smile: -0.6, eyeBags: true, lookAt: [x + 620, y + 290],
  });

  // Angled red rubber stamp across corner of liver area
  c.save();
  c.translate(x + 218, y + 170);
  c.rotate(-0.10);
  c.fillStyle = 'rgba(255,253,247,0.95)';
  rrect(c, -155, -42, 310, 84, 16);
  c.fill();
  c.strokeStyle = CRIMSON;
  c.lineWidth = 7;
  c.stroke();
  c.fillStyle = CRIMSON;
  c.font = '900 42px Kanit, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('โอที 24 ชม.!', 0, 2);
  c.restore();

  // Right: Chunky readable mobile bars
  const rx = x + 430, rw = 485;
  c.textAlign = 'left';
  c.fillStyle = CREAM;
  c.font = '800 36px Kanit, sans-serif';
  c.fillText('ทำงานต่อเนื่อง', rx, y + 170);
  c.fillStyle = '#111419';
  rrect(c, rx, y + 198, rw, 56, 18);
  c.fill();
  c.fillStyle = CRIMSON;
  rrect(c, rx + 5, y + 203, rw - 10, 46, 14);
  c.fill();
  c.fillStyle = CREAM;
  c.font = '900 34px Kanit, sans-serif';
  c.textAlign = 'right';
  c.fillText('24 ชม. (100%)', rx + rw - 18, y + 227);

  c.textAlign = 'left';
  c.fillStyle = CREAM;
  c.font = '800 36px Kanit, sans-serif';
  c.fillText('ได้พักซ่อมเซลล์', rx, y + 312);
  c.fillStyle = '#111419';
  rrect(c, rx, y + 340, rw, 56, 18);
  c.fill();
  c.strokeStyle = '#6B7280';
  c.lineWidth = 3.5;
  c.stroke();
  c.fillStyle = '#9CA3AF';
  c.font = '900 34px Kanit, sans-serif';
  c.textAlign = 'center';
  c.fillText('0 ชม.!', rx + rw * 0.5, y + 369);

  // Bottom warning pill
  drawBadgePill(c, '⚠ ไขมันพอกตับ ↑', rx + rw * 0.5, y + 462, '#F7DC79', INK, 34, 10, 26, { shadow: false, border: CRIMSON, lw: 5 });
  c.restore();
}

function drawTipIcon(c, activeIdx, cx, cy, r, pop) {
  if (activeIdx < 0 || pop <= 0.01) return;
  const s = r / 76;
  const sc = lerp(0.55, 1.0, pop);

  // Soft badge disc + icon drawn inside ctx.scale(s, s)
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
    // ลดหวาน-มัน: Boba cup + red cross
    c.fillStyle = '#F2C18D';
    c.strokeStyle = INK;
    c.lineWidth = 5.5;
    c.beginPath();
    c.moveTo(-26, -16);
    c.lineTo(26, -16);
    c.lineTo(20, 38);
    c.lineTo(-20, 38);
    c.closePath();
    c.fill();
    c.stroke();
    // Lid & straw
    c.fillStyle = CREAM;
    c.beginPath();
    c.arc(0, -16, 26, Math.PI, 0);
    c.closePath();
    c.fill();
    c.stroke();
    c.strokeStyle = INK;
    c.lineWidth = 7;
    c.beginPath();
    c.moveTo(4, -18);
    c.lineTo(14, -46);
    c.stroke();
    // Pearls
    c.fillStyle = INK;
    for (const px of [-10, 0, 10]) {
      c.beginPath();
      c.arc(px, 28, 4.5, 0, Math.PI * 2);
      c.fill();
    }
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
    // งดแอลฯ: Purple bottle + red cross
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
    // นอนให้พอ: Crescent moon + warm stars + 23:00 tag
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
    for (const [sx, sy, sr] of [[28, -22, 6], [22, 16, 4.5], [-34, -26, 4]]) {
      c.beginPath();
      c.arc(sx, sy, sr, 0, Math.PI * 2);
      c.fill();
    }
  }
  c.restore();
  c.restore();

  // UNSCALED label drawn strictly OUTSIDE ctx.scale! (Lesson #26)
  const labels = ['ลดหวาน-มัน', 'งดแอลฯ', 'นอนให้พอ'];
  c.save();
  c.translate(cx, cy + r + 62);
  c.scale(sc, sc);
  c.font = '900 58px Kanit, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.strokeStyle = INK;
  c.lineWidth = 10;
  c.strokeText(labels[activeIdx], 0, 0);
  c.fillStyle = activeIdx === 2 ? EMERALD : CRIMSON;
  c.fillText(labels[activeIdx], 0, 0);
  c.restore();
}

function renderScene5(t) {
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);
  drawWatercolorWash(ctx, 540, 1080, 620, 440, 'rgba(220,238,226,0.60)');

  // Top dark 24H Overtime Timecard
  drawTimecardTop(ctx, t);

  // Soft painterly mint watercolor brush strokes behind Half-Body Doctor (NO hard box!)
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

  // Free Half-Body Doctor on offscreen canvas -> vertical fade clears ALL THE WAY TO H! (Lesson #31)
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

  // Right-shifted 1-by-1 Giant Spotlight Icons (cx=748, cy=1000, r=144)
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
    // Gentle pulsing "3 ทริคพักตับ" prompt pill before L11 starts
    const p = easePop(t, T_S5 + 0.35, 0.28);
    ctx.save();
    ctx.translate(748, 1020);
    ctx.scale(p, p);
    drawBadgePill(cSafe(), '3 ทริคพักตับ!', 0, 0, EMERALD, CREAM, 48, 16, 36, { border: GOLD, lw: 6 });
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

  // Subtle paper texture + Always-On Safe-Zone Captions (PASS FULL `timing` OBJECT!)
  drawPaperOverlay(ctx, { alpha: 0.16 });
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

  // Dark upper scrim so headline pops boldly on mobile grids
  const g = c.createLinearGradient(0, 0, 0, 620);
  g.addColorStop(0, 'rgba(22, 27, 51, 0.90)');
  g.addColorStop(1, 'rgba(22, 27, 51, 0.0)');
  c.fillStyle = g;
  c.fillRect(0, 0, W, 620);

  drawBadgePill(c, 'POV 24 ชม.!', W * 0.5, 198, RED_ALERT, CREAM, 48, 15, 52, { border: GOLD, lw: 7 });

  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.strokeStyle = INK;
  c.lineWidth = 11;
  c.font = '900 88px Kanit, sans-serif';
  c.strokeText('ชีวิต 1 วันของตับ', W * 0.5, 336);
  c.fillStyle = GOLD;
  c.fillText('ชีวิต 1 วันของตับ', W * 0.5, 336);

  c.font = '900 66px Kanit, sans-serif';
  c.lineWidth = 9;
  c.strokeText('ชานม · ของทอด · แอลฯ · นอนดึก', W * 0.5, 444);
  c.fillStyle = CREAM;
  c.fillText('ชานม · ของทอด · แอลฯ · นอนดึก', W * 0.5, 444);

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
  drawBadgePill(c, 'ทำไมไม่เคยได้นอน?!', W * 0.5, 1368, CRIMSON, CREAM, 50, 16, 48, { border: GOLD, lw: 7 });
  drawPaperOverlay(c, { alpha: 0.14 });
  c.restore();
}

// ===== Audio SFX Events (37 procedural cues supported in audio.py) =====
const EV = [
  { t: 0.05, type: 'timecard_punch', gain: 0.92 },
  { t: 0.35, type: 'pop', gain: 0.72 },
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
  { t: T_BELT_OFF + 0.20, type: 'bubbles', d: 3.8, gain: 0.62 },
  { t: L.L05.t0 + 0.50, type: 'alarm_pulse', d: 4.0, gain: 0.26 },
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

window.DUR = DUR;
window.EV = EV;
window.SHOTLIST = [
  { name: '01_kitchen_boba_hook', t: 1.2 },
  { name: '02_factory_sugar_0805', t: T_SUGAR_BURST + 0.4 },
  { name: '03_factory_fried_1300', t: T_FAT_CRATES + 0.6 },
  { name: '04_fat_blob_invade', t: L.L04.t0 + 1.4 },
  { name: '05_night_party_cloud', t: T_PARTY_CLOUD + 1.2 },
  { name: '06_alcohol_intruder', t: L.L06.t0 + 1.8 },
  { name: '07_belt_off_scrub', t: L.L07.t0 + 2.2 },
  { name: '08_midnight_0200_sigh', t: L.L08.t0 + 1.4 },
  { name: '09_silent_organ_stamp', t: T_SILENT_STAMP + 0.6 },
  { name: '10_finale_tip1', t: T_TIP1 + 0.6 },
  { name: '11_finale_tip2', t: T_TIP2 + 0.6 },
  { name: '12_finale_tip3', t: T_TIP3 + 0.6 },
];
window.drawCover = drawCover;
window.render = render;
window.READY = true;
