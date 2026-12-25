// Episode #7 — MYTH_BUSTER Format ("จริงหรือมั่ว! ทารกต่ำกว่า 6 เดือน ห้ามดื่มน้ำเปล่า")
// Thai Nursery Cold Open (Grandpa tries giving water bottle to baby in crib!)
// + 3D Quiz-Show Stage (3-2-1 countdown + truth reveal + 88% breastmilk fact!)
// + Baby Kidney Flood Zone (rock-steady wash + rising water basin + tremor kidney)
// + Bloodstream Sodium Dilution (blood_vessel_cutaway + Na+ shield + dropping % bar + cute dizzy brain cloud)
// + ผิดคาด! Rubber Stamp + MYTH BUSTED Verdict Card + Universal Non-Desk Finale (Half-Body Doctor + 3 Giant Icons) + 15ms Full-Volume Loop
import {
  W, H, clamp, lerp, eo, ei, eio, back,
  loadFonts, loadAssets, loadJson,
  getMouthLevel,
  drawSprite, drawBgCover, withCamera, evalCameraTrack,
  drawWatercolorWash, drawPaperOverlay, drawAnchoredFace, drawPopCaption, drawHookBanner,
} from '/engine.js';
import { HEALTH_PALETTE, HEALTH_HOOK_STYLE } from '/channel/channel.js';
import {
  drawShockLines, drawComicSmokeCloud, drawSpeechSquash, samplePolyline,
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
const WALNUT = '#4A3122';
const WALNUT_DARK = '#2C2126';
const BOARD_TEAL = '#22373E';
const WATER_BLUE = '#58B4E3';
const WATER_DARK = '#2D85B8';
const WATER_PALE = '#D8F1FA';
const MILK_CREAM = '#FFF9E8';
const SODIUM_GOLD = '#E8B84B';

await loadFonts('/fonts/');
const timing = await loadJson('/episode/build/dialogue_timing.json');
const lipsync = await loadJson('/episode/build/lipsync.json');
const anchors = await loadJson('/style-assets/cast/anchors.json');

const imgs = await loadAssets({
  nurseryBg: '/episode/assets/nursery_room_bg.png',
  pediatricBg: '/episode/assets/pediatric_nursery_stage_bg.png',
  mythStageBg: '/episode/assets/myth_stage_bg.png',
  vesselBg: '/style-assets/organs/blood_vessel_cutaway.png',
  elderWater: '/episode/assets/elder_water_cup.png',
  baby: '/episode/assets/baby_mascot.png',
  babyLying: '/episode/assets/baby_lying.png',
  swollenBrain: '/episode/assets/swollen_brain.png',
  kidney: '/episode/assets/baby_kidney.png',
  waterDrop: '/episode/assets/water_drop.png',
  sodiumGuard: '/episode/assets/sodium_guard.png',
  doctor: '/style-assets/cast/doctor.png',
  doctorStanding: '/episode/assets/doctor_standing.png',
});

const DUR = Number(timing.dur || 60.93);
const L = Object.fromEntries((timing.lines || []).map((l) => [l.id, l]));

// Rescaled exact faster-whisper beats (synced to updated v2 dialogue_timing.json)
const T_Q_MARK = L.L02.t0 + 3.31;        // "จริงหรือมั่ว?"
const T_CNT_3 = 7.89;                    // "สาม"
const T_CNT_2 = 8.64;                    // "สอง"
const T_CNT_1 = 9.06;                    // "หนึ่ง"
const T_REVEAL = 9.50;                   // "เฉลย"
const T_REVEAL_TRUE = 10.12;             // "จริงครับ"
const T_MILK_88 = 18.28;                 // "แปดสิบแปดเปอร์เซ็นต์"
const T_STOMACH_FULL = 19.18;            // "กระเพาะน้องจิ๋วเดียว"
const T_WATER_POUR_S2 = 20.50;           // "เทน้ำเพิ่ม"
const T_OVERFLOW = L.L06.t0 + 1.80;      // "ทางระบายมันเต็มหมดแล้ว"
const T_DILUTE = 36.53;                  // "โดนเจือจาง"
const T_NA_DROP = 37.31;                 // "ค่าเลือดตกฮวบ"
const T_BRAIN_CLOUD = L.L08.t0 + 0.45;   // "น้ำจะซึมเข้าสมอง"
const T_STAMP = 42.33;                   // "ผิดคาดเลยใช่ไหมครับ!"
const T_TIP1 = 49.41;                    // "ศูนย์ถึงหกเดือน"
const T_TIP2 = 53.33;                    // "รอครบหกเดือน"
const T_TIP3 = 55.79;                    // "และชงนมผง"

// Scene boundaries
const T_S2 = L.L02.t0; // 3D myth-buster quiz stage (3-2-1 + L03 water drop + L04 88% milk fact)
const T_S3 = L.L05.t0; // Baby kidney flood zone
const T_S4 = L.L07.t0; // Bloodstream sodium dilution
const T_S5 = L.L09.t0; // ผิดคาด! rubber stamp + L10-L12 Verdict card & Universal Non-Desk Finale

// ===== PIL-Calibrated Blank-Face Anchors =====
// elder_water_cup.png (864x1152)
const ELDER_WATER_ANCHOR = {
  mode: 'human',
  ink: INK,
  inkStyle: 'hand_inked',
  eyeStyle: 'dot',
  blush: true,
  hasGlasses: true,
  eyeMidU: 0.518,
  eyeMidV: 0.402,
  eyeGapU: 0.136,
  eyeRxU: 0.021,
  eyeRyU: 0.018,
  browYU: -0.052,
  browWU: 0.027,
  browThick: 1.48,
  mouthXU: 0.008,
  mouthYU: 0.095,
  mouthScale: 0.90,
  lwU: 0.0044,
};

// baby_mascot.png (1024x1024) — button nose at (0.500, 0.398)
const BABY_ANCHOR = {
  mode: 'mascot',
  ink: INK,
  inkStyle: 'hand_inked',
  eyeStyle: 'dot',
  blush: true,
  eyeMidU: 0.500,
  eyeMidV: 0.352,
  eyeGapU: 0.140,
  eyeRxU: 0.022,
  eyeRyU: 0.020,
  browYU: -0.045,
  browWU: 0.024,
  browThick: 1.20,
  mouthXU: 0.0,
  mouthYU: 0.092,
  mouthScale: 0.82,
  lwU: 0.0046,
};

// baby_kidney.png (1024x1024) — footV=0.918
const KIDNEY_ANCHOR = {
  mode: 'mascot',
  ink: INK,
  inkStyle: 'hand_inked',
  eyeStyle: 'dot',
  blush: true,
  eyeMidU: 0.485,
  eyeMidV: 0.425,
  eyeGapU: 0.135,
  eyeRxU: 0.022,
  eyeRyU: 0.020,
  browYU: -0.048,
  browWU: 0.028,
  browThick: 1.38,
  mouthXU: 0.0,
  mouthYU: 0.090,
  mouthScale: 0.95,
  lwU: 0.0052,
};

// water_drop.png (1024x1024) — footV=0.809
const WATER_ANCHOR = {
  mode: 'mascot',
  ink: INK,
  inkStyle: 'hand_inked',
  eyeStyle: 'dot',
  blush: true,
  eyeMidU: 0.500,
  eyeMidV: 0.515,
  eyeGapU: 0.130,
  eyeRxU: 0.022,
  eyeRyU: 0.020,
  browYU: -0.048,
  browWU: 0.028,
  browThick: 1.35,
  mouthXU: 0.0,
  mouthYU: 0.090,
  mouthScale: 0.92,
  lwU: 0.0052,
};

// sodium_guard.png (1024x1024) — footV=0.920, blank gold shield center (0.778, 0.608)
const SODIUM_ANCHOR = {
  mode: 'mascot',
  ink: INK,
  inkStyle: 'hand_inked',
  eyeStyle: 'dot',
  blush: true,
  eyeMidU: 0.465,
  eyeMidV: 0.445,
  eyeGapU: 0.130,
  eyeRxU: 0.022,
  eyeRyU: 0.020,
  browYU: -0.048,
  browWU: 0.028,
  browThick: 1.40,
  mouthXU: 0.0,
  mouthYU: 0.090,
  mouthScale: 0.92,
  lwU: 0.0052,
};

// swollen_brain.png (1024x1024) — clean symmetrical brain hemispheres
const BRAIN_ANCHOR = {
  mode: 'mascot',
  ink: INK,
  inkStyle: 'hand_inked',
  eyeStyle: 'dot',
  blush: true,
  eyeMidU: 0.500,
  eyeMidV: 0.470,
  eyeGapU: 0.165,
  eyeRxU: 0.025,
  eyeRyU: 0.023,
  browYU: -0.056,
  browWU: 0.036,
  browThick: 1.70,
  mouthXU: 0.0,
  mouthYU: 0.095,
  mouthScale: 1.05,
  lwU: 0.0056,
};

// doctor_standing.png (864x1152) — full-body head-to-toe pediatrician (footV=0.9661)
const DOCTOR_STANDING_ANCHOR = {
  mode: 'human',
  ink: INK,
  inkStyle: 'hand_inked',
  eyeStyle: 'dot',
  blush: true,
  hasGlasses: true,
  eyeMidU: 0.518,
  eyeMidV: 0.193,
  eyeGapU: 0.078,
  eyeRxU: 0.0125,
  eyeRyU: 0.0108,
  browYU: -0.029,
  browWU: 0.016,
  browThick: 1.38,
  mouthXU: 0.004,
  mouthYU: 0.056,
  mouthScale: 0.56,
  lwU: 0.0028,
};

// Exact v4 closer cozy pediatric_nursery_stage_bg.png board & sleek RIGHT side table (1080x1920 cover)
const PED_BOARD = { x: 326, y: 500, w: 510, h: 372, cx: 581, cy: 686 };
const SIDE_TABLE = { cx: 843, leftX: 768, rightX: 918, topY: 1262 };

// Helper: Draw full-body standing Doctor planted firmly on floor with 2 individual shoe-sole shadows!
function drawFullBodyDoctor(c, cx, footY, h, t, mouth, opts = {}) {
  const sq = drawSpeechSquash(mouth, 0.015);
  const baseW = h * (imgs.doctorStanding.width / imgs.doctorStanding.height);
  const w = baseW * sq.sx;
  const hh = h * sq.sy;
  const footV = 0.9661;
  // Two crisp shoe-sole contact shadows planted firmly on wooden floor / rug
  const lOff = opts.flipX ? 0.08 * baseW : -0.105 * baseW;
  const rOff = opts.flipX ? -0.105 * baseW : 0.08 * baseW;
  drawGroundShadow(c, cx + lOff, footY, baseW * 0.095, 11, 0.24);
  drawGroundShadow(c, cx + rOff, footY - 8, baseW * 0.11, 11, 0.20);
  const cy = footY - (footV - 0.5) * hh;
  const rect = { x: cx - w * 0.5, y: cy - hh * 0.5, w, h: hh };
  drawSprite(c, imgs.doctorStanding, cx, cy, w, hh, { flipX: !!opts.flipX });
  drawAnchoredFace(c, rect, DOCTOR_STANDING_ANCHOR, {
    mouth,
    flipX: !!opts.flipX,
    smile: opts.smile ?? 0.55,
    browTilt: opts.browTilt ?? 0,
    lookAt: opts.lookAt,
    t,
  });
  return rect;
}

// Exact myth_stage_bg chalkboard box & oak desk top (retained for fallback / helper reference)
const BOARD = { x: 152, y: 565, w: 773, h: 479, cx: 538.5, cy: 804.5 };
const DESK_FEET_Y = 1296; // safely above 2-line captions (y=1436, top ~1345)

// ===== Foreground Crib SLATS-ONLY Mask (gaps stay 100% OPEN so lying baby body shows through!) =====
const cribFgCanvas = document.createElement('canvas');
cribFgCanvas.width = W;
cribFgCanvas.height = H;
{
  const g = cribFgCanvas.getContext('2d');
  drawBgCover(g, imgs.nurseryBg, W, H);
  const mask = document.createElement('canvas');
  mask.width = W;
  mask.height = H;
  const mg = mask.getContext('2d');
  mg.fillStyle = '#000';
  // 1) Thin angled front top wooden rail (source-over union!)
  mg.beginPath();
  mg.moveTo(476, 1066);
  mg.lineTo(1008, 1110);
  mg.lineTo(1008, 1152);
  mg.lineTo(476, 1112);
  mg.closePath();
  mg.fill();
  // 2) Exact PIL-measured vertical front wooden slats (leaves 44-47px open gaps between bars!)
  const slats = [
    [474, 505], [512, 527], [539, 561], [566, 583], [593, 616],
    [619, 634], [641, 656], [670, 686], [693, 707], [721, 745],
    [788, 810], [850, 873], [914, 937], [978, 1014],
  ];
  for (const [x0, x1] of slats) {
    // Follow top rail slope smoothly
    const topY = 1106 + ((x0 - 476) / (1008 - 476)) * 42;
    mg.fillRect(x0, topY, x1 - x0, 1520 - topY);
  }
  g.globalCompositeOperation = 'destination-in';
  g.drawImage(mask, 0, 0);
  g.globalCompositeOperation = 'source-over';
}

// ===== Foreground Oak Desk Lip Mask for myth_stage_bg (tucks Doctor's waist cleanly BEHIND the desk!) =====
const deskFgCanvas = document.createElement('canvas');
deskFgCanvas.width = W;
deskFgCanvas.height = H;
{
  const g = deskFgCanvas.getContext('2d');
  drawBgCover(g, imgs.mythStageBg, W, H);
  const mask = document.createElement('canvas');
  mask.width = W;
  mask.height = H;
  const mg = mask.getContext('2d');
  mg.fillStyle = '#000';
  mg.fillRect(0, 1248, W, H - 1248);
  g.globalCompositeOperation = 'destination-in';
  g.drawImage(mask, 0, 0);
  g.globalCompositeOperation = 'source-over';
}

// Helper to draw waist-up Doctor tucked naturally BEHIND the myth_stage_bg oak desk
function drawDoctorBehindDesk(c, cx, cy, h, t, mouth, opts = {}) {
  const sq = drawSpeechSquash(mouth, 0.018);
  const w = h * (imgs.doctor.width / imgs.doctor.height) * sq.sx;
  const hh = h * sq.sy;
  const rect = { x: cx - w * 0.5, y: cy - hh * 0.5 + (h - hh) * 0.5, w, h: hh };
  drawSprite(c, imgs.doctor, cx, cy + (h - hh) * 0.5, w, hh, { flipX: !!opts.flipX });
  drawAnchoredFace(c, rect, anchors.doctor, {
    mouth,
    flipX: !!opts.flipX,
    smile: opts.smile ?? 0.5,
    browTilt: opts.browTilt ?? 0,
    lookAt: opts.lookAt,
    t,
  });
  c.drawImage(deskFgCanvas, 0, 0);
}

// ===== Offscreen Buffer for Free Half-Body Doctor (Universal Non-Desk Finale Host) =====
const docBustCanvas = document.createElement('canvas');
docBustCanvas.width = W;
docBustCanvas.height = H;
function drawFreeHalfBodyDoctor(c, cx, cy, h, t, mouth, opts = {}) {
  const g = docBustCanvas.getContext('2d');
  g.clearRect(0, 0, W, H);
  const w = h * (imgs.doctor.width / imgs.doctor.height);
  const bob = Math.sin(t * 2.4) * 4;
  const rect = { x: cx - w * 0.5, y: cy - h * 0.5 + bob, w, h };
  drawSprite(g, imgs.doctor, cx, cy + bob, w, h, { flipX: opts.flipX || false });
  drawAnchoredFace(g, rect, anchors.doctor, {
    mouth,
    flipX: opts.flipX || false,
    expr: opts.expr || 'neutral',
    smile: opts.smile ?? 0.55,
    browTilt: opts.browTilt ?? 0,
    lookAt: opts.lookAt || [748, 1000],
    t,
  });
  // Soft vertical dissolve cleanly above safe-zone captions (clear ALL THE WAY to H!)
  g.globalCompositeOperation = 'destination-out';
  const fade = g.createLinearGradient(0, 1270, 0, 1385);
  fade.addColorStop(0, 'rgba(0,0,0,0)');
  fade.addColorStop(1, 'rgba(0,0,0,1)');
  g.fillStyle = fade;
  g.fillRect(0, 1270, W, H - 1270);
  g.globalCompositeOperation = 'source-over';
  c.drawImage(docBustCanvas, 0, 0);
}

// ===== Basic Drawing Helpers =====
function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
}

function drawBadgePill(c, text, cx, cy, bg, fg, padX = 28, padY = 14, size = 38, opts = {}) {
  c.save();
  c.font = `900 ${size}px Kanit, sans-serif`;
  const tw = c.measureText(text).width;
  const pw = tw + padX * 2;
  const ph = size + padY * 2;
  if (opts.shadow !== false) {
    c.fillStyle = 'rgba(31,28,26,0.22)';
    rr(c, cx - pw * 0.5 + 4, cy - ph * 0.5 + 6, pw, ph, ph * 0.5);
    c.fill();
  }
  c.fillStyle = bg;
  c.strokeStyle = opts.border || INK;
  c.lineWidth = opts.lw || 5;
  rr(c, cx - pw * 0.5, cy - ph * 0.5, pw, ph, ph * 0.5);
  c.fill();
  c.stroke();
  c.fillStyle = fg;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, cx, cy + 2);
  c.restore();
}

function drawGroundShadow(c, cx, fy, rx, ry = 14, alpha = 0.24) {
  c.save();
  c.fillStyle = `rgba(31,28,26,${alpha})`;
  c.beginPath();
  c.ellipse(cx, fy, rx, ry, 0, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

function drawGroundedMascot(c, img, anchor, footV, cx, footY, size, talk, opts = {}) {
  const { sx, sy } = drawSpeechSquash(talk, opts.squashAmt || 0.025);
  const w = size * sx;
  const h = size * sy;
  const cy = footY - (footV - 0.5) * h;
  if (opts.shadow !== false) drawGroundShadow(c, cx, footY, size * 0.28, Math.max(10, size * 0.042), opts.shadowAlpha ?? 0.24);
  const rect = { x: cx - w * 0.5, y: cy - h * 0.5, w, h };
  drawSprite(c, img, cx, cy, w, h, { flipX: !!opts.flipX, rot: opts.rot || 0 });

  // Draw optional Na+ badge directly on sodium_guard's blank golden shield
  if (img === imgs.sodiumGuard) {
    c.save();
    const shX = opts.flipX ? rect.x + (1 - 0.778) * rect.w : rect.x + 0.778 * rect.w;
    const shY = rect.y + 0.608 * rect.h;
    c.translate(shX, shY);
    if (opts.rot) c.rotate(opts.rot);
    c.fillStyle = INK;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `900 ${Math.round(size * 0.088)}px Kanit, sans-serif`;
    c.fillText('Na+', 0, 2);
    c.restore();
  }

  drawAnchoredFace(c, rect, anchor, {
    mouth: talk,
    flipX: !!opts.flipX,
    expr: opts.expr || 'neutral',
    smile: opts.smile ?? 0,
    browTilt: opts.browTilt ?? 0,
    lookAt: opts.lookAt,
    t: opts.t ?? 0,
  });
  return rect;
}

function drawTremorArcs(c, cx, cy, rx, ry, t, amp = 1) {
  c.save();
  c.strokeStyle = INK;
  c.lineWidth = 4.5;
  c.lineCap = 'round';
  c.globalAlpha = clamp(amp * (0.6 + 0.35 * Math.sin(t * 28)), 0, 0.9);
  for (const dir of [-1, 1]) {
    for (let i = 0; i < 2; i++) {
      const rShift = i * 16 + Math.sin(t * 24 + i) * 4;
      c.beginPath();
      c.arc(cx + dir * (rx + rShift), cy, ry * 0.42, dir < 0 ? Math.PI * 0.72 : -Math.PI * 0.28, dir < 0 ? Math.PI * 1.28 : Math.PI * 0.28);
      c.stroke();
    }
  }
  c.restore();
}

function drawQuestionBubble(c, cx, cy, r, t) {
  const bob = Math.sin(t * 5.2) * 5;
  c.save();
  c.translate(cx, cy + bob);
  c.fillStyle = GOLD;
  c.strokeStyle = INK;
  c.lineWidth = 5;
  c.beginPath();
  c.arc(0, 0, r, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.fillStyle = INK;
  c.font = `900 ${Math.round(r * 1.35)}px Kanit, sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('?', 0, 3);
  c.restore();
}

function drawPainterlyMintWash(c, cx, cy, rx, ry) {
  c.save();
  const blobs = [
    { ox: -35, oy: 10, rx: rx * 1.04, ry: ry * 0.92, col: '#DCEEE2', rot: -0.14 },
    { ox: 28, oy: -22, rx: rx * 0.92, ry: ry * 0.85, col: '#C7E3D0', rot: 0.12 },
    { ox: -10, oy: 36, rx: rx * 0.82, ry: ry * 0.72, col: '#B4D9C1', rot: -0.05 },
  ];
  for (const b of blobs) {
    c.save();
    c.translate(cx + b.ox, cy + b.oy);
    c.rotate(b.rot);
    c.fillStyle = b.col;
    c.globalAlpha = 0.78;
    c.beginPath();
    c.ellipse(0, 0, b.rx, b.ry, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }
  c.restore();
}

function drawMilkBottleVector(c, cx, cy, bw, bh, fillFrac, waterExtra = 0) {
  c.save();
  c.translate(cx, cy);
  const hw = bw * 0.5;
  const hh = bh * 0.5;
  // Bottle body clip path
  const drawBody = () => {
    c.beginPath();
    c.roundRect(-hw, -hh + bh * 0.24, bw, bh * 0.76, bw * 0.22);
  };
  c.fillStyle = CREAM;
  drawBody();
  c.fill();

  // Fill milk + optional blue water layer inside
  c.save();
  drawBody();
  c.clip();
  const bodyTop = -hh + bh * 0.24;
  const bodyH = bh * 0.76;
  const milkH = bodyH * clamp(fillFrac, 0, 1);
  // Subtle aqua-milk blend representing 88% water inside milk
  const grad = c.createLinearGradient(0, bodyTop + bodyH - milkH, 0, bodyTop + bodyH);
  grad.addColorStop(0, '#D6F0FA');
  grad.addColorStop(0.55, '#FAF5E4');
  grad.addColorStop(1, '#FFF9E8');
  c.fillStyle = grad;
  c.fillRect(-hw - 4, bodyTop + bodyH - milkH, bw + 8, milkH + 4);
  if (waterExtra > 0.01) {
    const wh = bodyH * clamp(waterExtra, 0, 0.35);
    c.fillStyle = 'rgba(88, 180, 227, 0.85)';
    c.fillRect(-hw - 4, bodyTop + bodyH - milkH - wh, bw + 8, wh);
  }
  // Measurement ticks on left
  c.strokeStyle = 'rgba(31,28,26,0.35)';
  c.lineWidth = 3.5;
  for (let i = 1; i <= 4; i++) {
    const yy = bodyTop + bodyH * (i / 5);
    c.beginPath();
    c.moveTo(-hw + 12, yy);
    c.lineTo(-hw + 32, yy);
    c.stroke();
  }
  c.restore();

  // Body ink outline
  c.strokeStyle = INK;
  c.lineWidth = 7;
  drawBody();
  c.stroke();

  // Cap collar
  c.fillStyle = OCHRE;
  rr(c, -hw * 0.66, -hh + bh * 0.14, bw * 0.66, bh * 0.13, 12);
  c.fill();
  c.stroke();

  // Nipple top
  c.fillStyle = '#F7E7C8';
  c.beginPath();
  c.moveTo(-hw * 0.34, -hh + bh * 0.14);
  c.quadraticCurveTo(-hw * 0.32, -hh, 0, -hh);
  c.quadraticCurveTo(hw * 0.32, -hh, hw * 0.34, -hh + bh * 0.14);
  c.closePath();
  c.fill();
  c.stroke();

  // Gloss streak
  c.strokeStyle = 'rgba(255,255,255,0.72)';
  c.lineWidth = 6;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(hw * 0.56, bodyTop + 26);
  c.lineTo(hw * 0.56, bodyTop + bodyH - 36);
  c.stroke();
  c.restore();
}

function drawTopPlaque(c, leftPill, leftBg, rightText, rightBg = '#3B2F34', meterFrac = null, meterCol = WATER_BLUE) {
  c.save();
  const px = 52, py = 162, pw = 818, ph = 110;
  c.fillStyle = 'rgba(31,28,26,0.24)';
  rr(c, px + 4, py + 6, pw, ph, 24);
  c.fill();
  c.fillStyle = WALNUT_DARK;
  c.strokeStyle = GOLD;
  c.lineWidth = 5;
  rr(c, px, py, pw, ph, 24);
  c.fill();
  c.stroke();

  // Left stage pill
  c.fillStyle = leftBg;
  c.strokeStyle = INK;
  c.lineWidth = 4;
  rr(c, px + 20, py + 18, 250, 74, 18);
  c.fill();
  c.stroke();
  c.fillStyle = CREAM;
  c.font = '900 40px Kanit, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(leftPill, px + 145, py + 57);

  if (meterFrac === null) {
    c.fillStyle = rightBg === '#3B2F34' ? CREAM : rightBg;
    c.font = '900 44px Kanit, sans-serif';
    c.textAlign = 'center';
    c.fillText(rightText, px + 538, py + 57);
  } else {
    // Chunky %-only bar (right edge safely clear of right rail)
    const bx = px + 292, by = py + 26, bw = 385, bh = 58;
    c.fillStyle = '#1B1618';
    rr(c, bx, by, bw, bh, 29);
    c.fill();
    c.save();
    rr(c, bx + 4, by + 4, bw - 8, bh - 8, 25);
    c.clip();
    c.fillStyle = meterCol;
    c.fillRect(bx + 4, by + 4, (bw - 8) * clamp(meterFrac, 0, 1), bh - 8);
    c.restore();
    c.strokeStyle = CREAM;
    c.lineWidth = 4;
    rr(c, bx, by, bw, bh, 29);
    c.stroke();
    c.fillStyle = meterCol === RED_ALERT ? '#FF9A8B' : GOLD;
    c.font = '900 42px Kanit, sans-serif';
    c.textAlign = 'left';
    c.fillText(`${Math.round(clamp(meterFrac, 0, 1) * 100)}%`, bx + bw + 18, py + 57);
  }
  c.restore();
}

function drawRubberStamp(c, text, cx, cy, p, rot = -0.14, color = CRIMSON, sub = '') {
  if (p <= 0) return;
  const slam = p < 0.24 ? lerp(2.3, 0.92, eo(p / 0.24)) : lerp(0.92, 1.0, back(clamp((p - 0.24) / 0.18, 0, 1)));
  c.save();
  c.translate(cx, cy);
  c.rotate(rot);
  c.scale(slam, slam);
  c.globalAlpha = clamp(p / 0.12, 0, 0.95);
  const bw = sub ? 520 : 470;
  const bh = sub ? 196 : 156;
  c.fillStyle = 'rgba(255, 252, 244, 0.92)';
  rr(c, -bw * 0.5, -bh * 0.5, bw, bh, 22);
  c.fill();
  c.strokeStyle = color;
  c.lineWidth = 13;
  rr(c, -bw * 0.5, -bh * 0.5, bw, bh, 22);
  c.stroke();
  c.lineWidth = 5;
  rr(c, -bw * 0.5 + 16, -bh * 0.5 + 16, bw - 32, bh - 32, 12);
  c.stroke();
  c.fillStyle = color;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  if (sub) {
    c.font = '900 72px Kanit, sans-serif';
    c.fillText(text, 0, -24);
    c.font = '900 44px Kanit, sans-serif';
    c.fillText(sub, 0, 48);
  } else {
    c.font = '900 80px Kanit, sans-serif';
    c.fillText(text, 0, 6);
  }
  c.restore();
}

// ===== Universal Non-Desk Finale Spotlight Icons (cx=748, r=144) =====
// Labels are strictly drawn OUTSIDE c.scale(r/76, r/76) so font stays crisp 58px!
function drawTipLabel(c, text, cx, cy, r, fill, size = 58) {
  c.save();
  c.font = `900 ${size}px Kanit, sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.strokeStyle = INK;
  c.lineWidth = 12;
  c.strokeText(text, cx, cy + r + 58);
  c.fillStyle = fill;
  c.fillText(text, cx, cy + r + 58);
  c.restore();
}

function drawTipCircle(c, cx, cy, r, bg, ringCol, p) {
  const s = back(clamp(p, 0, 1));
  c.save();
  c.translate(cx, cy);
  c.scale(s, s);
  c.fillStyle = 'rgba(31,28,26,0.16)';
  c.beginPath();
  c.arc(6, 10, r, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = bg;
  c.strokeStyle = ringCol;
  c.lineWidth = 11;
  c.beginPath();
  c.arc(0, 0, r, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.restore();
  return s;
}

function drawTipIcon1(c, cx, cy, r, p) {
  // 0-6 months milk-only bottle + emerald checkmark
  const s = drawTipCircle(c, cx, cy, r, '#FFFDF5', EMERALD, p);
  c.save();
  c.translate(cx, cy);
  c.scale(s * (r / 76), s * (r / 76));
  drawMilkBottleVector(c, -6, 2, 48, 86, 0.90, 0);
  // Green checkmark badge
  c.fillStyle = EMERALD;
  c.strokeStyle = INK;
  c.lineWidth = 4;
  c.beginPath();
  c.arc(28, 26, 18, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.strokeStyle = CREAM;
  c.lineWidth = 5;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(20, 26);
  c.lineTo(26, 33);
  c.lineTo(37, 20);
  c.stroke();
  c.restore();
  drawTipLabel(c, 'นมล้วน 0–6 ด.', cx, cy, r, EMERALD, 58);
}

function drawTipIcon2(c, cx, cy, r, p) {
  // Wait until 6M+ sip cup
  const s = drawTipCircle(c, cx, cy, r, '#EEF7FC', WATER_DARK, p);
  c.save();
  c.translate(cx, cy);
  c.scale(s * (r / 76), s * (r / 76));
  // Cute water cup
  c.fillStyle = CREAM;
  c.strokeStyle = INK;
  c.lineWidth = 4.5;
  c.beginPath();
  c.moveTo(-26, -18);
  c.lineTo(26, -18);
  c.lineTo(19, 32);
  c.lineTo(-19, 32);
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = WATER_BLUE;
  c.beginPath();
  c.moveTo(-22, -2);
  c.lineTo(22, -2);
  c.lineTo(16, 28);
  c.lineTo(-16, 28);
  c.closePath();
  c.fill();
  // Cute gold 6M+ badge on top-right
  c.fillStyle = GOLD;
  c.strokeStyle = INK;
  c.lineWidth = 4;
  c.beginPath();
  c.roundRect(-34, -44, 68, 30, 12);
  c.fill();
  c.stroke();
  c.fillStyle = INK;
  c.font = '900 18px Kanit, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('6M+', 0, -28);
  c.restore();
  drawTipLabel(c, 'รอ 6 เดือน+', cx, cy, r, WATER_DARK, 58);
}

function drawTipIcon3(c, cx, cy, r, p) {
  // Balanced formula scoop + exact milk bottle
  const s = drawTipCircle(c, cx, cy, r, '#FFF8E6', '#D98A46', p);
  c.save();
  c.translate(cx, cy);
  c.scale(s * (r / 76), s * (r / 76));
  // Scoop handle + bowl
  c.strokeStyle = INK;
  c.lineWidth = 4.5;
  c.fillStyle = '#E89B4D';
  c.beginPath();
  c.roundRect(0, -8, 42, 11, 5);
  c.fill();
  c.stroke();
  c.fillStyle = CREAM;
  c.beginPath();
  c.arc(-16, -2, 18, 0, Math.PI, true);
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = '#E89B4D';
  c.beginPath();
  c.roundRect(-34, -2, 36, 22, [0, 0, 12, 12]);
  c.fill();
  c.stroke();
  // Equals check mark below
  c.fillStyle = EMERALD;
  c.beginPath();
  c.arc(20, 26, 15, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.strokeStyle = CREAM;
  c.lineWidth = 4.5;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(13, 26);
  c.lineTo(18, 32);
  c.lineTo(27, 20);
  c.stroke();
  c.restore();
  drawTipLabel(c, 'ชงตามสูตร', cx, cy, r, '#B96B27', 58);
}

// Helper: Draw cute water bottle prop (used on Scene 2 & Scene 5 desk/table)
function drawWaterBottleProp(c, cx, footY, bw, bh, opts = {}) {
  c.save();
  const yMid = footY - bh * 0.5;
  if (opts.shadow !== false) drawGroundShadow(c, cx, footY, bw * 0.58, 12, 0.22);
  c.translate(cx, yMid);
  const hw = bw * 0.5, hh = bh * 0.5;
  // Bottle body
  c.fillStyle = '#EDF8FD';
  c.strokeStyle = INK;
  c.lineWidth = 6;
  rr(c, -hw, -hh + bh * 0.24, bw, bh * 0.76, bw * 0.22);
  c.fill();
  // Clear pale-blue water inside
  c.save();
  rr(c, -hw + 4, -hh + bh * 0.26, bw - 8, bh * 0.72, bw * 0.2);
  c.clip();
  const wh = bh * (opts.empty ? 0.14 : 0.58);
  c.fillStyle = WATER_BLUE;
  c.fillRect(-hw, hh - wh, bw, wh + 6);
  c.fillStyle = 'rgba(255,255,255,0.45)';
  c.fillRect(-hw, hh - wh, bw, 10);
  c.restore();
  c.strokeStyle = INK;
  c.lineWidth = 6;
  rr(c, -hw, -hh + bh * 0.24, bw, bh * 0.76, bw * 0.22);
  c.stroke();
  // Collar + open or capped nipple
  c.fillStyle = opts.open ? '#DCEAF2' : OCHRE;
  rr(c, -hw * 0.62, -hh + bh * 0.12, bw * 0.62, bh * 0.14, 10);
  c.fill();
  c.stroke();
  if (!opts.open) {
    c.fillStyle = '#F7E7C8';
    c.beginPath();
    c.moveTo(-hw * 0.34, -hh + bh * 0.12);
    c.quadraticCurveTo(-hw * 0.32, -hh, 0, -hh);
    c.quadraticCurveTo(hw * 0.32, -hh, hw * 0.34, -hh + bh * 0.12);
    c.closePath();
    c.fill();
    c.stroke();
  }
  // Optional big red prohibition ring
  if (opts.ban > 0.01) {
    const bs = back(clamp(opts.ban, 0, 1));
    c.save();
    c.translate(0, 12);
    c.scale(bs, bs);
    c.strokeStyle = RED_ALERT;
    c.lineWidth = 14;
    c.beginPath();
    c.arc(0, 0, bw * 0.66, 0, Math.PI * 2);
    c.stroke();
    const r = bw * 0.46;
    c.beginPath();
    c.moveTo(-r, -r);
    c.lineTo(r, r);
    c.stroke();
    c.restore();
  }
  c.restore();
}

// Helper: Draw cute circular baby infographic badge (replaces baby sitting on wooden desk!)
function drawBabyInfoBadge(c, cx, cy, r, bg = '#EEF6F1', ringCol = GOLD, t = 0) {
  c.save();
  c.translate(cx, cy);
  c.fillStyle = bg;
  c.strokeStyle = ringCol;
  c.lineWidth = 6;
  c.beginPath();
  c.arc(0, 0, r, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.save();
  c.beginPath();
  c.arc(0, 0, r - 4, 0, Math.PI * 2);
  c.clip();
  const sz = r * 1.88;
  drawSprite(c, imgs.baby, 0, r * 0.10, sz, sz);
  drawAnchoredFace(c, { x: -sz * 0.5, y: r * 0.10 - sz * 0.5, w: sz, h: sz }, BABY_ANCHOR, {
    mouth: 0.05, smile: 0.5, lookAt: [0, 0], t,
  });
  c.restore();
  c.restore();
}

// Helper: Clear drinking glass (for Scene 5 adult water comparison!)
function drawAdultGlass(c, cx, footY, gw, gh, label = '') {
  c.save();
  drawGroundShadow(c, cx, footY, gw * 0.58, 12, 0.22);
  c.translate(cx, footY - gh * 0.5);
  const hw = gw * 0.5, hh = gh * 0.5;
  c.fillStyle = '#F0FAFE';
  c.strokeStyle = INK;
  c.lineWidth = 6;
  c.beginPath();
  c.moveTo(-hw, -hh);
  c.lineTo(hw, -hh);
  c.lineTo(hw * 0.78, hh);
  c.lineTo(-hw * 0.78, hh);
  c.closePath();
  c.fill();
  // Water fill
  c.fillStyle = 'rgba(88, 180, 227, 0.72)';
  c.beginPath();
  c.moveTo(-hw * 0.92, -hh * 0.35);
  c.lineTo(hw * 0.92, -hh * 0.35);
  c.lineTo(hw * 0.74, hh - 6);
  c.lineTo(-hw * 0.74, hh - 6);
  c.closePath();
  c.fill();
  // Rim & outline
  c.strokeStyle = INK;
  c.lineWidth = 6;
  c.beginPath();
  c.moveTo(-hw, -hh);
  c.lineTo(hw, -hh);
  c.lineTo(hw * 0.78, hh);
  c.lineTo(-hw * 0.78, hh);
  c.closePath();
  c.stroke();
  if (label) {
    drawBadgePill(c, label, 0, hh + 34, EMERALD, CREAM, 20, 8, 28, { border: CREAM });
  }
  c.restore();
}

// ===== Scene 1: Thai Nursery Cold Open (L01) — Raised Hero Bottle 100% Clear Above Captions! =====
function renderScene1(t) {
  // Trim excess empty ceiling & bring Grandpa + raised water bottle + lying baby closer (strictly clamped!)
  const kf = [
    { t: 0.0, zoom: 1.15, x: W * 0.5, y: H * 0.5 + 115 },
    { t: 0.45, zoom: 1.15, x: W * 0.5, y: H * 0.5 + 115 },
    { t: 1.6, zoom: 1.22, x: W * 0.5 + 16, y: H * 0.5 + 135 },
    { t: T_S2, zoom: 1.22, x: W * 0.5 + 16, y: H * 0.5 + 135 },
  ];
  const cam = evalCameraTrack(kf, t);
  const elderTalk = getMouthLevel(lipsync, 'elder', t);
  const elderSq = drawSpeechSquash(elderTalk, 0.02);

  withCamera(ctx, cam, () => {
    ctx.fillStyle = '#F2E7D2';
    ctx.fillRect(0, 0, W, H);
    drawBgCover(ctx, imgs.nurseryBg, W, H);

    // Baby LYING comfortably inside the crib on the pillow & peach blanket!
    // Positioned so baby's adorable face rests cleanly inside the wide open slat gap (810..850 / 850..914)!
    const babyX = 806;
    const babyY = 1262 + Math.sin(t * 2.0) * 2.5;
    const babySize = 395;
    drawGroundShadow(ctx, babyX - 18, 1345, 135, 36, 0.14);
    drawSprite(ctx, imgs.babyLying, babyX, babyY, babySize, babySize);
    // Exact tilted face drawn directly inside baby_lying's head angle (+0.44 rad)
    {
      const rectX = babyX - babySize * 0.5;
      const rectY = babyY - babySize * 0.5;
      const fx = rectX + 0.618 * babySize;
      const fy = rectY + 0.345 * babySize;
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(0.44);
      drawCartoonFace(ctx, {
        x: 0,
        y: 0,
        eyeGap: babySize * 0.135,
        eyeRx: babySize * 0.020,
        eyeRy: babySize * 0.018,
        browY: -babySize * 0.044,
        browW: babySize * 0.026,
        browThick: 1.25,
        mouthX: 0,
        mouthY: babySize * 0.088,
        mouthScale: 0.78,
        mouth: 0.05,
        smile: t > 1.5 ? 0.0 : 0.45,
        expr: t > 1.5 ? 'shock' : 'neutral',
        ink: INK,
        inkStyle: 'hand_inked',
        eyeStyle: 'dot',
        blush: true,
        lw: babySize * 0.0046,
        lookAt: [-160, -140],
        t,
      });
      ctx.restore();
    }

    // Foreground SLATS-ONLY crib bars mask (open gaps show baby's full cozy lying body!)
    ctx.drawImage(cribFgCanvas, 0, 0);

    // Grandpa leaning in fondly from left — waist anchored past bottom edge, raised bottle ~y=1220 on screen!
    const eh = 1360;
    const ew = eh * (imgs.elderWater.width / imgs.elderWater.height) * elderSq.sx;
    const ehh = eh * elderSq.sy;
    const ecx = 262;
    const ecy = 1242 + (eh - ehh) * 0.5;
    const eRect = { x: ecx - ew * 0.5, y: ecy - ehh * 0.5, w: ew, h: ehh };
    drawSprite(ctx, imgs.elderWater, ecx, ecy, ew, ehh);
    drawAnchoredFace(ctx, eRect, ELDER_WATER_ANCHOR, {
      mouth: elderTalk,
      smile: 0.72,
      browTilt: -0.05,
      lookAt: [babyX + 30, babyY - 50],
      t,
    });

    // Crisp pulsing blue highlight ring around the RAISED baby water bottle (100% clear above captions!)
    if (t > 0.25) {
      const bx = eRect.x + 0.805 * eRect.w;
      const by = eRect.y + 0.548 * eRect.h;
      const pulse = 1 + 0.12 * Math.sin(t * 8);
      ctx.save();
      ctx.strokeStyle = WATER_BLUE;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(bx, by, 72 * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  });

  // Top Curiosity Hook Banner (screen-space, outside camera!)
  drawHookBanner(ctx, 'ทารก < 6 เดือน ห้ามกินน้ำ?!', t, {
    ...HEALTH_HOOK_STYLE,
    tag: 'จริงหรือมั่ว?!',
    tStart: 0.0,
    tEnd: Math.max(2.9, T_S2 - 0.1),
  });
}

// ===== Scene 2: Bright Pediatric Nursery Stage + Full-Body Standing Doctor + Small Side Table (L02–L04) =====
function renderScene2(t) {
  const isL04 = t >= L.L04.t0;
  const isL03 = t >= L.L03.t0 && !isL04;
  const isL02 = t < L.L03.t0;

  const docTalk = getMouthLevel(lipsync, 'doctor', t);
  const waterTalk = getMouthLevel(lipsync, 'water', t);

  // Motivated clamped camera keyframes
  const kf = [
    { t: T_S2, zoom: 1.00, x: W * 0.5, y: H * 0.5 },
    { t: T_CNT_3 - 0.1, zoom: 1.00, x: W * 0.5, y: H * 0.5 },
    { t: T_CNT_3 + 0.18, zoom: 1.08, x: W * 0.5, y: H * 0.5 - 32 },
    { t: T_REVEAL + 1.4, zoom: 1.08, x: W * 0.5, y: H * 0.5 - 32 },
    { t: L.L03.t0 + 0.25, zoom: 1.00, x: W * 0.5, y: H * 0.5 },
    { t: T_S3, zoom: 1.00, x: W * 0.5, y: H * 0.5 },
  ];
  const cam = evalCameraTrack(kf, t);

  withCamera(ctx, cam, () => {
    ctx.fillStyle = '#F2E7D2';
    ctx.fillRect(0, 0, W, H);
    drawBgCover(ctx, imgs.pediatricBg, W, H);

    // ----- Chalkboard Content Tightly Inside v4 PED_BOARD [326..836, 500..872] (510x372) -----
    ctx.save();
    rr(ctx, PED_BOARD.x + 6, PED_BOARD.y + 6, PED_BOARD.w - 12, PED_BOARD.h - 12, 12);
    ctx.clip();

    if (isL02 || isL03) {
      const revealed = t >= T_REVEAL;
      const revP = revealed ? clamp((t - T_REVEAL) / 0.28, 0, 1) : 0;

      // Header + cute baby infographic badge inside board
      drawBabyInfoBadge(ctx, PED_BOARD.x + 56, PED_BOARD.y + 48, 30, '#EEF6F1', GOLD, t);
      ctx.fillStyle = GOLD;
      ctx.font = '900 28px Kanit, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('ทารก < 6 เดือน ห้ามดื่มน้ำ?', PED_BOARD.cx + 28, PED_BOARD.y + 48);

      const drawTile = (tx, ty, tw, th, label, sub, bg, active, dimAmt) => {
        ctx.save();
        ctx.translate(tx, ty);
        const sc = active ? lerp(1.0, 1.09, back(clamp(revP, 0, 1))) : 1.0;
        ctx.scale(sc, sc);
        ctx.fillStyle = bg;
        ctx.strokeStyle = active ? GOLD : CREAM;
        ctx.lineWidth = active ? 8 : 4;
        rr(ctx, -tw * 0.5, -th * 0.5, tw, th, 18);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = CREAM;
        ctx.font = '900 44px Kanit, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, 0, -18);
        ctx.font = '700 23px Kanit, sans-serif';
        ctx.fillText(sub, 0, 32);

        if (dimAmt > 0.01) {
          ctx.fillStyle = `rgba(34, 42, 46, ${dimAmt})`;
          rr(ctx, -tw * 0.5 - 3, -th * 0.5 - 3, tw + 6, th + 6, 18);
          ctx.fill();
          ctx.save();
          ctx.translate(tw * 0.36, -th * 0.34);
          ctx.fillStyle = RED_ALERT; ctx.strokeStyle = CREAM; ctx.lineWidth = 3.5;
          ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.strokeStyle = CREAM; ctx.lineWidth = 5.5; ctx.lineCap = 'round';
          ctx.beginPath(); cMoveSlash(ctx, 8, 8); ctx.stroke();
          ctx.restore();
          ctx.save();
          ctx.globalAlpha = 0.52;
          ctx.strokeStyle = RED_ALERT; ctx.lineWidth = 8; ctx.lineCap = 'round';
          ctx.beginPath(); cMoveSlash(ctx, tw * 0.23, th * 0.23); ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      };

      drawTile(PED_BOARD.cx - 122, PED_BOARD.cy + 2, 212, 162, 'มั่ว!', 'น้ำเปล่ากินได้', '#456D80', false, revealed ? 0.58 * revP : 0);
      drawTile(PED_BOARD.cx + 122, PED_BOARD.cy + 2, 212, 162, 'จริง!', 'ห้ามเด็ดขาด!', EMERALD, revealed, 0);

      // Center-bottom 3-2-1 countdown ring (ZERO overlap!)
      if (t >= T_CNT_3 && t < T_REVEAL) {
        const digit = t >= T_CNT_1 ? '1' : t >= T_CNT_2 ? '2' : '3';
        const dStart = t >= T_CNT_1 ? T_CNT_1 : t >= T_CNT_2 ? T_CNT_2 : T_CNT_3;
        const popS = lerp(1.36, 1.0, eo(clamp((t - dStart) / 0.18, 0, 1)));
        ctx.save();
        ctx.translate(PED_BOARD.cx, PED_BOARD.y + PED_BOARD.h - 48);
        ctx.scale(popS, popS);
        ctx.fillStyle = RED_ALERT; ctx.strokeStyle = GOLD; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.arc(0, 0, 38, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = CREAM; ctx.font = '900 48px Kanit, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(digit, 0, 3);
        ctx.restore();
      }

      if (t >= T_REVEAL_TRUE && t < T_REVEAL_TRUE + 0.35) {
        drawShockLines(ctx, PED_BOARD.cx + 122, PED_BOARD.cy + 2, 108, 134, GOLD, 10, 1 - (t - T_REVEAL_TRUE) / 0.35);
      }
      if (revealed && isL02) {
        const bp = clamp((t - T_REVEAL) / 0.25, 0, 1);
        ctx.save();
        ctx.translate(PED_BOARD.cx, PED_BOARD.y + PED_BOARD.h - 42);
        ctx.scale(back(bp), back(bp));
        drawBadgePill(ctx, 'เฉลย: จริง! ห้ามเด็ดขาด', 0, 0, RED_ALERT, CREAM, 22, 7, 27, { border: GOLD });
        ctx.restore();
      }
    } else {
      // L04: Fact #1 — Breastmilk already has 88% water + tiny overflowing stomach!
      const p88 = clamp((t - T_MILK_88) / 0.45, 0, 1);
      const pPour = clamp((t - T_WATER_POUR_S2) / 0.65, 0, 1);

      ctx.fillStyle = GOLD;
      ctx.font = '900 32px Kanit, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('ความจริง #1: นมมีน้ำ 88%!', PED_BOARD.cx, PED_BOARD.y + 46);

      const fillAmt = lerp(0.15, 0.88, eo(clamp((t - L.L04.t0) / 1.4, 0, 1)));
      drawMilkBottleVector(ctx, PED_BOARD.cx - 122, PED_BOARD.cy + 26, 122, 214, fillAmt, 0);
      if (p88 > 0.05) {
        ctx.save();
        ctx.translate(PED_BOARD.cx - 122, PED_BOARD.cy + 44);
        ctx.scale(back(p88), back(p88));
        drawBadgePill(ctx, '88% น้ำ!', 0, 0, EMERALD, CREAM, 16, 6, 25, { border: CREAM });
        ctx.restore();
      }

      ctx.fillStyle = GOLD;
      ctx.font = '900 44px Kanit, sans-serif';
      ctx.fillText('→', PED_BOARD.cx - 4, PED_BOARD.cy + 24);

      const sx = PED_BOARD.cx + 120;
      const sy = PED_BOARD.cy + 34;
      const stScale = t >= T_STOMACH_FULL ? back(clamp((t - T_STOMACH_FULL) / 0.3, 0, 1)) : 0.85;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(stScale * 0.72, stScale * 0.72);
      if (pPour > 0.05) {
        for (let i = 0; i < 6; i++) {
          const ang = -Math.PI * 0.85 + i * 0.34;
          const dist = 62 + pPour * 92;
          const dy = pPour * pPour * 110;
          ctx.fillStyle = WATER_BLUE; ctx.strokeStyle = INK; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.arc(Math.cos(ang) * dist, -64 + Math.sin(ang) * dist * 0.7 + dy, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
      }
      ctx.fillStyle = '#F7C2B2'; ctx.strokeStyle = INK; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.ellipse(0, 0, 108, 86, -0.18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = CREAM;
      ctx.beginPath(); ctx.ellipse(0, 10, 74, 54, -0.18, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = MILK_CREAM;
      ctx.beginPath(); ctx.ellipse(0, 18, 66, 38, 0, 0, Math.PI * 2); ctx.fill();
      if (pPour > 0.05) {
        ctx.fillStyle = WATER_BLUE;
        ctx.beginPath(); ctx.ellipse(0, -12, 62 * clamp(pPour * 1.4, 0, 1), 24, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = CREAM; ctx.font = '900 36px Kanit, sans-serif';
      ctx.fillText('กระเพาะจิ๋ว!', 0, 122);
      ctx.restore();

      if (pPour > 0.01 && pPour < 0.95) {
        const dropY = lerp(PED_BOARD.y + 30, sy - 48, eo(pPour));
        ctx.fillStyle = WATER_BLUE; ctx.strokeStyle = INK; ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(sx, dropY - 20); ctx.quadraticCurveTo(sx + 20, dropY + 6, sx, dropY + 20); ctx.quadraticCurveTo(sx - 20, dropY + 6, sx, dropY - 20);
        ctx.fill(); ctx.stroke();
      }
    }
    ctx.restore();

    // ----- LARGER CLOSER FULL-BODY STANDING DOCTOR freely on LEFT pastel rainbow rug (ZERO blocking board/desk!) -----
    const docLook = isL03 ? [SIDE_TABLE.leftX, SIDE_TABLE.topY - 120] : [PED_BOARD.cx, PED_BOARD.cy];
    drawFullBodyDoctor(ctx, 315, 1655, 815, t, isL03 ? 0 : docTalk, {
      smile: isL03 ? 0.25 : 0.55,
      lookAt: docLook,
    });

    // ----- Proportionally larger story props squarely ON the closer RIGHT side table -----
    if (isL02) {
      const banP = t >= T_REVEAL ? clamp((t - T_REVEAL) / 0.25, 0, 1) : 0;
      drawWaterBottleProp(ctx, SIDE_TABLE.rightX, SIDE_TABLE.topY + 4, 102, 194, { ban: banP });
      // Cute red quiz buzzer beside bottle
      ctx.save();
      drawGroundShadow(ctx, SIDE_TABLE.leftX, SIDE_TABLE.topY + 8, 48, 10, 0.22);
      ctx.fillStyle = '#3B2F34'; ctx.strokeStyle = INK; ctx.lineWidth = 5;
      rr(ctx, SIDE_TABLE.leftX - 44, SIDE_TABLE.topY - 24, 88, 32, 12); ctx.fill(); ctx.stroke();
      const press = t >= T_REVEAL && t < T_REVEAL + 0.25 ? 7 : 0;
      ctx.fillStyle = RED_ALERT;
      ctx.beginPath(); ctx.ellipse(SIDE_TABLE.leftX, SIDE_TABLE.topY - 26 + press, 34, 15, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    } else if (isL03) {
      const popP = clamp((t - L.L03.t0) / 0.42, 0, 1);
      drawWaterBottleProp(ctx, SIDE_TABLE.rightX + 8, SIDE_TABLE.topY + 4, 98, 184, { open: true, empty: popP > 0.35 });
      if (popP < 0.75) {
        const spR = 28 + popP * 68;
        ctx.save();
        ctx.globalAlpha = 1 - popP / 0.75;
        ctx.strokeStyle = WATER_BLUE; ctx.lineWidth = 5.5;
        ctx.beginPath(); ctx.arc(SIDE_TABLE.rightX + 8, SIDE_TABLE.topY - 175, spR, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
      const wdX = lerp(SIDE_TABLE.rightX + 8, SIDE_TABLE.leftX, eo(popP));
      const wdFoot = lerp(SIDE_TABLE.topY - 125, SIDE_TABLE.topY + 6, back(popP));
      drawGroundedMascot(ctx, imgs.waterDrop, WATER_ANCHOR, 0.809, wdX, wdFoot, lerp(108, 250, eo(popP)), waterTalk, {
        expr: 'shock', browTilt: -0.22, lookAt: [315, 1040], t,
      });
      drawQuestionBubble(ctx, 682, 1020, 36, t);
    } else {
      // L04: Milk bottle vs banned baby water bottle cleanly on side table
      drawMilkBottleVector(ctx, SIDE_TABLE.leftX - 8, SIDE_TABLE.topY - 90, 92, 178, 0.88, 0);
      drawWaterBottleProp(ctx, SIDE_TABLE.rightX + 4, SIDE_TABLE.topY + 4, 90, 172, { ban: 1.0 });
    }
  });

  // Top quiz badge pill tucked cleanly in the calm cream cloud wall below bunting flags!
  if (isL02) {
    drawBadgePill(ctx, 'จับเวลาทายเลย!', W * 0.5, 360, RED_ALERT, CREAM, 38, 16, 44, { border: GOLD });
  } else if (isL03) {
    drawBadgePill(ctx, 'น้ำเปล่าใส ๆ อันตรายจริงเหรอ?', W * 0.5, 360, WATER_DARK, CREAM, 34, 16, 40, { border: CREAM });
  } else {
    drawBadgePill(ctx, 'ความจริงที่ 1 / 2', W * 0.5, 360, EMERALD, CREAM, 38, 16, 44, { border: CREAM });
  }
}

function cMoveSlash(c, rx, ry) {
  c.moveTo(-rx, -ry);
  c.lineTo(rx, ry);
  c.moveTo(rx, -ry);
  c.lineTo(-rx, ry);
}

// ===== Scene 3: Baby Kidney Flood Zone (L05–L06) =====
function renderScene3(t) {
  const isOverflow = t >= T_OVERFLOW;
  const kidTalk = getMouthLevel(lipsync, 'kidney', t);
  const waterTalk = getMouthLevel(lipsync, 'water', t);
  const sceneP = clamp((t - T_S3) / (T_S4 - T_S3), 0, 1);
  const waterLevel = lerp(0.16, 0.88, eo(clamp(sceneP * 1.15, 0, 1)));

  // Rock-steady pastel watercolor backdrop (NEVER shake opaque backdrop!)
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);
  drawWatercolorWash(ctx, 540, 820, 680, 620, '#D7E9DE', 0.55);
  drawWatercolorWash(ctx, 260, 1180, 460, 340, '#E9DFCB', 0.42);

  // Cute glass basin / tank holding baby kidney
  const tx = 115, ty = 520, tw = 690, th = 740;
  ctx.save();
  // Outlet overflow pipe pointing right -> into bloodstream!
  ctx.fillStyle = '#C8DCE6';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 8;
  rr(ctx, tx + tw - 8, ty + 160, 290, 84, 16);
  ctx.fill();
  ctx.stroke();

  // Back glass tint
  ctx.fillStyle = '#F7F3EA';
  rr(ctx, tx, ty, tw, th, 44);
  ctx.fill();

  // Rising animated wavy water strictly clipped inside the tank
  ctx.save();
  rr(ctx, tx + 6, ty + 6, tw - 12, th - 12, 38);
  ctx.clip();
  const waveY = ty + th - th * waterLevel;
  const drawWave = (yOff, col, amp = 14) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(tx - 10, ty + th + 20);
    for (let x = tx - 10; x <= tx + tw + 10; x += 24) {
      const yy = waveY + yOff + Math.sin((x * 0.022) + t * 5.2) * amp;
      ctx.lineTo(x, yy);
    }
    ctx.lineTo(tx + tw + 10, ty + th + 20);
    ctx.closePath();
    ctx.fill();
  };
  drawWave(-10, 'rgba(130, 204, 240, 0.55)', 12);

  // Trembling Baby Kidney standing inside rising water!
  const jx = Math.sin(t * 42) * (isOverflow ? 7 : 4.5);
  const kidFootY = ty + th - 18;
  drawGroundedMascot(ctx, imgs.kidney, KIDNEY_ANCHOR, 0.918, tx + 290 + jx, kidFootY, 440, kidTalk, {
    expr: 'shock', browTilt: -0.24, lookAt: [tx + 540, ty + 120], t, shadowAlpha: 0.16,
  });
  drawTremorArcs(ctx, tx + 290 + jx, kidFootY - 235, 165, 160, t, 1.0);

  // Foreground translucent water surface (softer alpha so terracotta kidney stays vivid!)
  drawWave(14, 'rgba(82, 180, 232, 0.34)', 14);
  // Crisp surface foam line
  ctx.strokeStyle = CREAM;
  ctx.lineWidth = 6;
  ctx.beginPath();
  for (let x = tx; x <= tx + tw; x += 22) {
    const yy = waveY + 14 + Math.sin((x * 0.022) + t * 5.2) * 14;
    if (x === tx) ctx.moveTo(x, yy);
    else ctx.lineTo(x, yy);
  }
  ctx.stroke();

  // Rising bubbles
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  for (let i = 0; i < 12; i++) {
    const bx = tx + 65 + ((i * 57) % (tw - 130));
    const u = ((((t * 0.55 + i * 0.17) % 1) + 1) % 1);
    const by = lerp(ty + th - 25, waveY + 20, u);
    ctx.beginPath();
    ctx.arc(bx + Math.sin(t * 4 + i) * 10, by, 7 + (i % 3) * 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Tank ink outline
  ctx.strokeStyle = INK;
  ctx.lineWidth = 10;
  rr(ctx, tx, ty, tw, th, 44);
  ctx.stroke();

  // Cute pouring spout lip on tank top rim cleanly BELOW water_drop's sneakers!
  const spoutX = tx + 540;
  ctx.fillStyle = '#B8D4E0';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  rr(ctx, spoutX - 24, ty - 6, 48, 28, 8);
  ctx.fill();
  ctx.stroke();
  // Pouring stream from spout lip straight down into rising water
  ctx.strokeStyle = WATER_BLUE;
  ctx.lineWidth = 26 + Math.sin(t * 14) * 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(spoutX, ty + 20);
  ctx.lineTo(spoutX + Math.sin(t * 8) * 5, waveY + 16);
  ctx.stroke();
  ctx.strokeStyle = WATER_PALE;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(spoutX - 5, ty + 20);
  ctx.lineTo(spoutX - 5 + Math.sin(t * 8) * 5, waveY + 16);
  ctx.stroke();

  // Overflow rushing stream shooting out right pipe to bloodstream!
  if (isOverflow) {
    ctx.save();
    rr(ctx, tx + tw - 8, ty + 166, 290, 72, 12);
    ctx.clip();
    ctx.fillStyle = WATER_BLUE;
    const rushP = clamp((t - T_OVERFLOW) / 0.45, 0, 1);
    ctx.fillRect(tx + tw - 10, ty + 168, 300 * rushP, 68);
    // White speed streaks
    ctx.strokeStyle = CREAM;
    ctx.lineWidth = 6;
    for (let i = 0; i < 4; i++) {
      const u = ((((t * 2.2 + i * 0.25) % 1) + 1) % 1);
      const sx = tx + tw + u * 270;
      ctx.beginPath();
      ctx.moveTo(sx, ty + 184 + (i % 2) * 28);
      ctx.lineTo(sx + 42, ty + 184 + (i % 2) * 28);
      ctx.stroke();
    }
    ctx.restore();
    // Bold red arrow label "ล้นเข้าเลือด!"
    drawBadgePill(ctx, 'ล้นเข้าเลือด! →', 830, ty + 122, RED_ALERT, CREAM, 24, 10, 32);
  }
  ctx.restore();

  // Water Drop mascot standing cleanly ON tank top rim (never overlapping falling stream!)
  const wdY = ty - 2;
  drawGroundedMascot(ctx, imgs.waterDrop, WATER_ANCHOR, 0.809, tx + 540, wdY, 255, waterTalk, {
    expr: 'shock', browTilt: -0.22, lookAt: [tx + 290, ty + 480], t, shadowAlpha: 0.22,
  });

  // Top screen-space plaque
  drawTopPlaque(
    ctx,
    'ความจริง #2',
    RED_ALERT,
    isOverflow ? 'ล้น! เข้ากระแสเลือด!' : 'ไตทารกยังจิ๋ว!',
    isOverflow ? '#FF9A8B' : CREAM
  );
}

// ===== Scene 4: Bloodstream Sodium Dilution (L07–L08) =====
const VESSEL_PTS = [
  [260, 280],
  [455, 420],
  [585, 640],
  [545, 860],
  [435, 1080],
  [290, 1340],
  [210, 1580],
];

function renderScene4(t) {
  const isL08 = t >= L.L08.t0;
  const sodTalk = getMouthLevel(lipsync, 'sodium', t);
  const dilP = clamp((t - T_DILUTE) / 1.4, 0, 1);
  const naFrac = lerp(1.0, 0.35, eo(dilP));

  // Motivated clamped punch-in on Sodium Guard during L08 warning
  const kf = [
    { t: T_S4, zoom: 1.00, x: W * 0.5, y: H * 0.5 },
    { t: L.L08.t0 - 0.1, zoom: 1.00, x: W * 0.5, y: H * 0.5 },
    { t: L.L08.t0 + 0.25, zoom: 1.18, x: W * 0.5 - 45, y: H * 0.5 + 35 },
    { t: T_S5, zoom: 1.18, x: W * 0.5 - 45, y: H * 0.5 + 35 },
  ];
  const cam = evalCameraTrack(kf, t);

  withCamera(ctx, cam, () => {
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, W, H);
    drawBgCover(ctx, imgs.vesselBg, W, H);

    // Subtle cool translucent water flood tightly inside the curved vessel lumen
    ctx.save();
    ctx.strokeStyle = `rgba(88, 180, 227, ${lerp(0.24, 0.44, eo(clamp((t - T_S4) / 1.2, 0, 1)))})`;
    ctx.lineWidth = 170;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    VESSEL_PTS.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();

    // Animated flowing white water streaks using samplePolyline tuple destructuring [sx, sy]!
    for (let i = 0; i < 8; i++) {
      const u = ((((t * 0.62 + i * 0.125) % 1) + 1) % 1);
      const [sx, sy] = samplePolyline(VESSEL_PTS, u);
      const driftX = ((i % 3) - 1) * 44;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.68)' : 'rgba(88,180,227,0.82)';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sx + driftX, sy, 14 + (i % 3) * 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // 4 floating Na+ salt crystal icons pushed apart — positioned cleanly AWAY from upper-right brain cloud!
    const spread = lerp(1.0, 1.55, eo(dilP));
    const naOffsets = [
      [-190 * spread, -175 * spread],
      [-195 * spread, 120 * spread],
      [15, 245 * spread],
      [215 * spread, 145 * spread],
    ];
    for (let i = 0; i < naOffsets.length; i++) {
      const nx = 470 + naOffsets[i][0] + Math.sin(t * 3 + i) * 14;
      const ny = 930 + naOffsets[i][1] + Math.cos(t * 2.7 + i) * 12;
      ctx.save();
      ctx.translate(nx, ny);
      ctx.rotate(Math.sin(t * 2.4 + i) * 0.25);
      ctx.fillStyle = SODIUM_GOLD;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      rr(ctx, -38, -32, 76, 64, 14);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.font = '900 30px Kanit, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Na+', 0, 2);
      ctx.restore();
    }

    // Sodium Guard mascot front and center struggling against the water rush
    const jx = Math.sin(t * 26) * 4;
    drawGroundedMascot(ctx, imgs.sodiumGuard, SODIUM_ANCHOR, 0.920, 445 + jx, 1185, 420, sodTalk, {
      expr: 'shock', browTilt: -0.22, lookAt: [560, 480], t, shadowAlpha: 0.20,
    });
    if (isL08) drawTremorArcs(ctx, 445 + jx, 965, 190, 175, t, 0.9);
  });

  // ENLARGED top-right soft pastel thought-cloud showing unmistakable swollen_brain.png!
  if (t >= T_BRAIN_CLOUD) {
    const bp = back(clamp((t - T_BRAIN_CLOUD) / 0.35, 0, 1));
    ctx.save();
    ctx.translate(720, 485);
    ctx.scale(bp, bp);
    // Soft cloud union outline (~1.42x larger!)
    const puffs = [[-118, 18, 102], [0, -34, 124], [118, 18, 100], [-56, 84, 92], [58, 84, 92]];
    ctx.fillStyle = INK;
    for (const [px, py, pr] of puffs) { ctx.beginPath(); ctx.arc(px, py, pr + 7, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#FFF5F1';
    for (const [px, py, pr] of puffs) { ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill(); }

    // Soft radial pink swelling warning glow behind brain
    const glow = ctx.createRadialGradient(0, 14, 24, 0, 14, 138);
    glow.addColorStop(0, 'rgba(232, 93, 74, 0.36)');
    glow.addColorStop(1, 'rgba(232, 93, 74, 0.0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 14, 138, 0, Math.PI * 2);
    ctx.fill();

    // Unmistakable sculpted swollen_brain.png pulsing gently + 4 outward expansion arrows!
    const puff = 1 + 0.08 * Math.sin(t * 9);
    ctx.save();
    ctx.translate(0, 8);
    ctx.scale(puff, puff);
    const bSize = 232;
    const bRect = { x: -bSize * 0.5, y: -bSize * 0.5, w: bSize, h: bSize };
    drawSprite(ctx, imgs.swollenBrain, 0, 0, bSize, bSize);
    drawAnchoredFace(ctx, bRect, BRAIN_ANCHOR, {
      mouth: 0.25 + 0.1 * Math.sin(t * 10),
      expr: 'shock',
      browTilt: -0.24,
      t,
    });
    // 4 outward pink/red expansion arrows indicating swelling!
    ctx.strokeStyle = RED_ALERT;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const ang of [-Math.PI * 0.78, -Math.PI * 0.22, Math.PI * 0.22, Math.PI * 0.78]) {
      ctx.save();
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(106, 0); ctx.lineTo(132, 0);
      ctx.moveTo(120, -10); ctx.lineTo(132, 0); ctx.lineTo(120, 10);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    // Larger bold "สมองบวม!" pill badge cleanly below the brain
    drawBadgePill(ctx, 'สมองบวม!', 0, 148, RED_ALERT, CREAM, 34, 12, 46, { border: CREAM, lw: 6 });
    ctx.restore();
  }

  // Screen-space Top HUD Plaque with plunging Na+ percentage bar!
  drawTopPlaque(
    ctx,
    'โซเดียม Na+',
    naFrac < 0.55 ? RED_ALERT : '#D98A46',
    '',
    '',
    naFrac,
    naFrac < 0.55 ? RED_ALERT : SODIUM_GOLD
  );
}

// ===== Scene 5: ผิดคาด! Stamp + Verdict Card + Universal Non-Desk Finale Host (L09–L12) =====
function renderScene5(t) {
  const isFinale = t >= L.L10.t0;
  const docTalk = getMouthLevel(lipsync, 'doctor', t);

  if (!isFinale) {
    // L09: BRAND-NEW Distinct Myth-Busted Comparison Stage (NOT repeating Scene 2!)
    const stampP = clamp((t - T_STAMP) / 0.35, 0, 1);
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, W, H);
    drawWatercolorWash(ctx, 290, 460, 420, 420, '#D7E9DE', 0.55);
    drawWatercolorWash(ctx, 790, 460, 420, 420, '#F5DCD6', 0.52);

    // Side-by-side upper comparison cards (y=175..755)
    const cyTop = 175, cH = 570, cW = 468;
    // Left Card: ผู้ใหญ่ ✓ (Water is great for adults!)
    ctx.save();
    ctx.fillStyle = 'rgba(31,28,26,0.16)';
    rr(ctx, 64, cyTop + 8, cW, cH, 28); ctx.fill();
    ctx.fillStyle = '#EEF8F2';
    ctx.strokeStyle = EMERALD;
    ctx.lineWidth = 8;
    rr(ctx, 56, cyTop, cW, cH, 28); ctx.fill(); ctx.stroke();
    drawBadgePill(ctx, '✓ ผู้ใหญ่', 56 + cW * 0.5, cyTop + 62, EMERALD, CREAM, 30, 10, 40, { border: CREAM });
    drawAdultGlass(ctx, 56 + cW * 0.36, cyTop + 470, 140, 215);
    drawGroundedMascot(ctx, imgs.waterDrop, WATER_ANCHOR, 0.809, 56 + cW * 0.68, cyTop + 472, 225, 0.08, {
      smile: 0.72, lookAt: [290, cyTop + 260], t,
    });
    ctx.restore();

    // Right Card: ทารก < 6 ด. ✗ (Dangerous water intoxication!)
    ctx.save();
    ctx.fillStyle = 'rgba(31,28,26,0.16)';
    rr(ctx, 564, cyTop + 8, cW, cH, 28); ctx.fill();
    ctx.fillStyle = '#FDF0ED';
    ctx.strokeStyle = RED_ALERT;
    ctx.lineWidth = 8;
    rr(ctx, 556, cyTop, cW, cH, 28); ctx.fill(); ctx.stroke();
    drawBadgePill(ctx, '✗ ทารก < 6 ด.', 556 + cW * 0.5, cyTop + 62, RED_ALERT, CREAM, 26, 10, 38, { border: CREAM });
    drawBabyInfoBadge(ctx, 556 + cW * 0.35, cyTop + 310, 102, '#FFF7F5', RED_ALERT, t);
    drawWaterBottleProp(ctx, 556 + cW * 0.72, cyTop + 445, 96, 182, { ban: 1.0 });
    drawBadgePill(ctx, 'น้ำเป็นพิษ!', 556 + cW * 0.5, cyTop + 506, CRIMSON, CREAM, 26, 8, 34, { border: GOLD });
    ctx.restore();

    // Dramatic ผิดคาด! rubber stamp neatly BELOW both cards so BOTH comparison cards & "น้ำเป็นพิษ!" read 100% unobstructed!
    ctx.save();
    ctx.translate(W * 0.5, 822);
    ctx.scale(0.80, 0.80);
    drawRubberStamp(ctx, 'ผิดคาด!', 0, 0, stampP, -0.05, CRIMSON, 'MYTH BUSTED!');
    ctx.restore();
    if (stampP > 0.1 && stampP < 0.85) {
      drawShockLines(ctx, W * 0.5, 822, 220, 300, GOLD, 12, 1 - stampP);
    }

    // Lower Half: Fresh composition contrast — Free Half-Body Doctor on RIGHT (flipX),
    // water_drop sheepishly standing beside clearly labeled "น้ำสำหรับผู้ใหญ่" glass on LEFT!
    drawPainterlyMintWash(ctx, 780, 1110, 285, 255);
    drawFreeHalfBodyDoctor(ctx, 770, 1140, 775, t, docTalk, {
      flipX: true, smile: 0.45, lookAt: [265, 1100],
    });
    drawAdultGlass(ctx, 185, 1275, 128, 195, 'สำหรับผู้ใหญ่');
    // Sheepish water drop holding cute white surrender flag beside the glass!
    ctx.save();
    ctx.strokeStyle = INK; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(435, 1215); ctx.lineTo(435, 1068); ctx.stroke();
    ctx.fillStyle = CREAM; ctx.lineWidth = 5;
    rr(ctx, 435, 1068, 92, 58, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK; ctx.font = '900 22px Kanit, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('ขอโทษ!', 481, 1098);
    ctx.restore();
    drawGroundedMascot(ctx, imgs.waterDrop, WATER_ANCHOR, 0.809, 345, 1275, 240, 0, {
      expr: 'resigned', lookAt: [770, 1040], t,
    });
    return;
  }

  // L10–L12: Clean Cream Paper + Dark Walnut-Slate Verdict Card + Universal Non-Desk Finale Host
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);
  drawWatercolorWash(ctx, 540, 420, 620, 340, '#EDE2CF', 0.45);

  // Top Dark Walnut-Slate Verdict Card (y=162..710)
  const cx0 = 56, cy0 = 162, cw = 968, ch = 548;
  ctx.save();
  ctx.fillStyle = 'rgba(31,28,26,0.24)';
  rr(ctx, cx0 + 6, cy0 + 8, cw, ch, 30);
  ctx.fill();
  ctx.fillStyle = WALNUT_DARK;
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 7;
  rr(ctx, cx0, cy0, cw, ch, 30);
  ctx.fill();
  ctx.stroke();

  // Header strip
  ctx.fillStyle = GOLD;
  ctx.font = '900 44px Kanit, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('MYTH BUSTED · ผิดคาด!', cx0 + cw * 0.5, cy0 + 58);
  ctx.strokeStyle = 'rgba(255,224,102,0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx0 + 48, cy0 + 98);
  ctx.lineTo(cx0 + cw - 48, cy0 + 98);
  ctx.stroke();

  // Left panel: ❌ น้ำเปล่า < 6 ด. (sheepish water drop)
  ctx.fillStyle = '#3B282C';
  rr(ctx, cx0 + 36, cy0 + 122, 434, 386, 22);
  ctx.fill();
  ctx.strokeStyle = RED_ALERT;
  ctx.lineWidth = 5;
  ctx.stroke();
  drawGroundedMascot(ctx, imgs.waterDrop, WATER_ANCHOR, 0.809, cx0 + 253, cy0 + 412, 235, 0, {
    expr: 'resigned', t, shadowAlpha: 0.20,
  });
  drawBadgePill(ctx, '✗ น้ำเปล่า < 6 ด.', cx0 + 253, cy0 + 462, RED_ALERT, CREAM, 26, 8, 34, { border: CREAM });

  // Right panel: ✓ นมล้วน 88% (happy baby + baby kidney!)
  ctx.fillStyle = '#243B35';
  rr(ctx, cx0 + 498, cy0 + 122, 434, 386, 22);
  ctx.fill();
  ctx.strokeStyle = EMERALD;
  ctx.lineWidth = 5;
  ctx.stroke();
  drawGroundedMascot(ctx, imgs.baby, BABY_ANCHOR, 0.926, cx0 + 640, cy0 + 410, 215, 0, {
    smile: 0.72, t, shadowAlpha: 0.18,
  });
  drawGroundedMascot(ctx, imgs.kidney, KIDNEY_ANCHOR, 0.918, cx0 + 802, cy0 + 410, 200, 0, {
    smile: 0.72, t, shadowAlpha: 0.18,
  });
  drawBadgePill(ctx, '✓ นมล้วน 88%', cx0 + 715, cy0 + 462, EMERALD, CREAM, 26, 8, 34, { border: CREAM });
  ctx.restore();

  // Universal Non-Desk Finale Host Standard (y=750..1395)
  drawPainterlyMintWash(ctx, 275, 1110, 310, 270);
  drawFreeHalfBodyDoctor(ctx, 238, 1140, 790, t, docTalk, {
    smile: 0.55,
    lookAt: [748, 1000],
  });

  // Right-shifted 1-by-1 Giant Spotlight Icons (cx=748, cy=1000, r=144)
  if (t >= T_TIP3) {
    drawTipIcon3(ctx, 748, 1000, 144, (t - T_TIP3) / 0.34);
  } else if (t >= T_TIP2) {
    drawTipIcon2(ctx, 748, 1000, 144, (t - T_TIP2) / 0.34);
  } else if (t >= T_TIP1) {
    drawTipIcon1(ctx, 748, 1000, 144, (t - T_TIP1) / 0.34);
  } else {
    // Brief warm teaser before first tip cue
    drawTipIcon1(ctx, 748, 1000, 144, clamp((t - L.L10.t0) / 0.34, 0, 1));
  }
}

// ===== Main Render Loop =====
function render(t) {
  ctx.save();
  if (t < T_S2) renderScene1(t);
  else if (t < T_S3) renderScene2(t);
  else if (t < T_S4) renderScene3(t);
  else if (t < T_S5) renderScene4(t);
  else renderScene5(t);
  ctx.restore();

  // Subtle paper texture over sprites & faces, strictly BEFORE captions
  drawPaperOverlay(ctx, { alpha: 0.16 });

  // Always-on Safe-Zone Thai Pop Captions (0 -> DUR) — MUST pass full timing object!
  drawPopCaption(ctx, timing, t, {
    y: H * 0.748,
    x: 490,
    maxW: 740,
  });
}

// ===== Custom Viral 9:16 Cover (Bright Pediatric Nursery Stage + Full-Body Doctor!) =====
function drawCover(c) {
  c.save();
  c.fillStyle = PAPER;
  c.fillRect(0, 0, W, H);
  drawBgCover(c, imgs.pediatricBg, W, H);
  // Warm subtle spotlight glow behind top headline
  const g = c.createLinearGradient(0, 0, 0, 620);
  g.addColorStop(0, 'rgba(34, 55, 62, 0.84)');
  g.addColorStop(1, 'rgba(34, 55, 62, 0.0)');
  c.fillStyle = g;
  c.fillRect(0, 0, W, 620);

  // Top alert pill
  drawBadgePill(c, 'จริงหรือมั่ว?!', W * 0.5, 198, RED_ALERT, CREAM, 48, 16, 56, { border: GOLD, lw: 7 });

  // Bold 2-line Thai headline (tight 7px stroke!)
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.strokeStyle = INK;
  c.lineWidth = 10;
  c.font = '900 84px Kanit, sans-serif';
  c.strokeText('ทารกต่ำกว่า 6 เดือน', W * 0.5, 332);
  c.fillStyle = CREAM;
  c.fillText('ทารกต่ำกว่า 6 เดือน', W * 0.5, 332);

  c.font = '900 94px Kanit, sans-serif';
  c.lineWidth = 11;
  c.strokeText('ห้ามดื่มน้ำเปล่า?!', W * 0.5, 444);
  c.fillStyle = GOLD;
  c.fillText('ห้ามดื่มน้ำเปล่า?!', W * 0.5, 444);

  // Center chalkboard stamp + logical cute baby INFOGRAPHIC BADGE
  drawBabyInfoBadge(c, PED_BOARD.x + 74, PED_BOARD.y + 84, 48, '#EEF6F1', GOLD, 0);
  c.save();
  c.translate(PED_BOARD.cx + 36, PED_BOARD.cy + 14);
  c.scale(0.76, 0.76);
  drawRubberStamp(c, 'ผิดคาด!', 0, 0, 1.0, -0.09, CRIMSON, 'เสี่ยงน้ำเป็นพิษ!');
  c.restore();

  // Larger closer Full-body Doctor standing cleanly on LEFT pastel rainbow rug!
  drawFullBodyDoctor(c, 315, 1655, 815, 0, 0.1, {
    smile: 0.65, lookAt: [SIDE_TABLE.leftX, 1080],
  });
  // Banned baby water bottle + cute sheepish water_drop squarely ON small RIGHT side table
  drawWaterBottleProp(c, SIDE_TABLE.rightX + 4, SIDE_TABLE.topY + 4, 96, 182, { ban: 1.0 });
  drawGroundedMascot(c, imgs.waterDrop, WATER_ANCHOR, 0.809, SIDE_TABLE.leftX, SIDE_TABLE.topY + 6, 230, 0.3, {
    expr: 'resigned', lookAt: [315, 1040],
  });
  // baby_kidney standing clearly beside the bottom pill (ZERO overlap!)
  drawGroundedMascot(c, imgs.kidney, KIDNEY_ANCHOR, 0.918, 560, 1280, 225, 0.35, {
    expr: 'shock', lookAt: [SIDE_TABLE.leftX, 1120],
  });

  // Bottom pill strictly <= 1385 — 100% clear of baby_kidney!
  drawBadgePill(c, 'หมอเฉลยใน 60 วิ!', W * 0.5, 1368, EMERALD, CREAM, 48, 16, 48, { border: GOLD, lw: 6 });
  drawPaperOverlay(c, { alpha: 0.14 });
  c.restore();
}

// ===== Audio SFX Events (35 procedural cues supported in audio.py) =====
const EV = [
  { t: 0.05, type: 'whoosh', d: 0.40, gain: 0.85 },
  { t: 0.45, type: 'pop', gain: 0.75 },
  { t: T_S2, type: 'whoosh', d: 0.35, gain: 0.90 },
  { t: T_Q_MARK, type: 'ding', gain: 0.85 },
  { t: T_CNT_3, type: 'countdown_beep', gain: 0.95 },
  { t: T_CNT_2, type: 'countdown_beep', gain: 1.00 },
  { t: T_CNT_1, type: 'countdown_beep', gain: 1.05 },
  { t: T_REVEAL, type: 'myth_reveal', gain: 1.00 },
  { t: T_REVEAL_TRUE, type: 'gavel_bang', gain: 0.65 },
  { t: L.L03.t0 + 0.05, type: 'boing', gain: 0.90 },
  { t: L.L04.t0 + 0.05, type: 'page_pop', gain: 0.85 },
  { t: T_MILK_88, type: 'ding', gain: 0.90 },
  { t: T_WATER_POUR_S2, type: 'splash', gain: 0.85 },
  { t: T_S3, type: 'whoosh', d: 0.35, gain: 0.85 },
  { t: T_S3 + 0.25, type: 'bubbles', d: 3.4, gain: 0.65 },
  { t: T_S3 + 0.80, type: 'alarm_pulse', d: 4.5, gain: 0.30 },
  { t: T_OVERFLOW, type: 'splash', gain: 0.95 },
  { t: T_S4, type: 'whoosh', d: 0.38, gain: 0.90 },
  { t: T_DILUTE, type: 'splash', gain: 0.85 },
  { t: T_NA_DROP, type: 'slide_whistle_down', d: 0.45, gain: 0.88 },
  { t: T_BRAIN_CLOUD, type: 'gasp_sting', gain: 0.80 },
  { t: T_STAMP, type: 'myth_reveal', gain: 1.00 },
  { t: T_STAMP + 0.06, type: 'verdict_stamp', gain: 0.82 },
  { t: L.L10.t0 + 0.05, type: 'sparkle', gain: 0.72 },
  { t: T_TIP1, type: 'page_pop', gain: 0.92 },
  { t: T_TIP2, type: 'page_pop', gain: 0.92 },
  { t: T_TIP3, type: 'page_pop', gain: 0.92 },
];

window.DUR = DUR;
window.EV = EV;
window.SHOTLIST = [
  { name: '01_nursery_cold_open', t: 1.5 },
  { name: '02_quiz_countdown_2', t: T_CNT_2 + 0.1 },
  { name: '03_quiz_reveal_true', t: T_REVEAL_TRUE + 0.2 },
  { name: '04_water_drop_desk', t: L.L03.t0 + 1.4 },
  { name: '05_milk_88_fact', t: T_WATER_POUR_S2 + 0.35 },
  { name: '06_kidney_flood', t: T_OVERFLOW + 0.8 },
  { name: '07_blood_sodium_drop', t: T_NA_DROP + 0.5 },
  { name: '08_brain_cloud_warn', t: T_BRAIN_CLOUD + 1.0 },
  { name: '09_myth_busted_stamp', t: T_STAMP + 0.55 },
  { name: '10_finale_tip1', t: T_TIP1 + 0.9 },
  { name: '11_finale_tip2', t: T_TIP2 + 0.9 },
  { name: '12_finale_tip3', t: T_TIP3 + 0.9 },
];
window.drawCover = drawCover;
window.render = render;
window.READY = true;
