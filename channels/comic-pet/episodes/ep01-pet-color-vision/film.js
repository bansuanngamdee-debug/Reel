// EP 01 — comic-pet ("การ์ตูนภาษาน้อง") — Group B Full-Frame Clean Cartoon v2 Benchmark
// Format B: SPLIT_VISION — "หมาแมวเห็นสีอะไร? ทำไมของเล่นสีแดงที่เราซื้อให้มันถึงไม่ยอมเล่น"
// Standards: NO boxed Hook Banner, NO verbose text pills/cards, NO duplicate text vs captions,
// <= 0.5s glanceable icon-only cues, strict per-line lip-sync gating, full-frame cast & finale.
import {
  W, H, clamp, lerp, eo,
  loadFonts, loadAssets, loadJson,
  getMouthLevel,
  drawSprite, drawBgCover, withCamera, evalCameraTrack,
  drawWatercolorWash, drawPaperOverlay, drawAnchoredFace, drawPopCaption,
} from '/engine.js';
import {
  PET_PALETTE, CLEAN_PET_RULES,
  drawCornerBadge, drawCleanSplitDivider,
  drawHumanEyeIcon, drawPetPawIcon,
} from '/channel/channel.js';
import {
  drawParabolicProp, drawShockLines, drawSpeechSquash,
} from '/fx.js';

const cv = document.getElementById('c');
const ctx = cv.getContext('2d');

const INK = PET_PALETTE.INK;
const PAPER = PET_PALETTE.PAPER;
const CREAM = PET_PALETTE.CREAM;
const HONEY = PET_PALETTE.HONEY;
const CORAL = PET_PALETTE.CORAL_PAW;
const MEADOW = PET_PALETTE.MEADOW;
const SKY_TOY = PET_PALETTE.SKY_TOY;
const BERRY = PET_PALETTE.BERRY;

await loadFonts('/fonts/');
const timing = await loadJson('/episode/build/dialogue_timing.json');
const lipsync = await loadJson('/episode/build/lipsync.json');
const castAnchors = await loadJson('/style-assets/cast/anchors.json');
const petAnchors = await loadJson('/style-assets/pets/anchors.json');
const vetAnchors = await loadJson('/channel-assets/vet_anchors.json');

const imgs = await loadAssets({
  bg: '/style-assets/pets/sunny_backyard_lawn_bg.png',
  woman: '/style-assets/cast/main_woman.png',
  cat: '/style-assets/pets/orange_cat_front.png',
  dog: '/style-assets/pets/golden_dog_front.png',
  retina: '/style-assets/pets/pet_retina_cutaway.png',
  ballRed: '/style-assets/pets/toy_ball_red.png',
  ballBlue: '/style-assets/pets/toy_ball_blue.png',
  ballYellow: '/style-assets/pets/toy_ball_yellow.png',
  vet: '/channel-assets/vet_standing_th.png',
});

// Measured opaque diameter ratios from PIL so all 3 toy balls draw at identical visual size
const BALL_RATIO = {
  red: 0.503,
  blue: 0.604,
  yellow: 0.435,
};

// ===== Realistic Dichromatic (Dog/Cat Deuteranopia) Filter =====
function srgbToLin(c) {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}
function linToSrgb(v) {
  const c = clamp(v, 0, 1);
  return Math.round((c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055) * 255);
}

// Vienot et al. 1999 deuteranopia matrix + slight dog/cat yellow-olive emphasis for mobile clarity
function makeDichromaticCanvas(img, preserveAlpha = true, mode = 'bg') {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0, w, h);
  const id = g.getImageData(0, 0, w, h);
  const d = id.data;
  for (let i = 0; i < d.length; i += 4) {
    if (preserveAlpha && d[i + 3] < 8) continue;
    const r = srgbToLin(d[i]);
    const gr = srgbToLin(d[i + 1]);
    const b = srgbToLin(d[i + 2]);
    let nr = 0.367322 * r + 0.860646 * gr - 0.227968 * b;
    let ng = 0.280085 * r + 0.672501 * gr + 0.047413 * b;
    let nb = -0.011820 * r + 0.042940 * gr + 0.968881 * b;
    if (mode === 'ball') {
      // Slightly darken bright red ball into olive-brown camouflage so it melts into lawn
      nr *= 0.88;
      ng *= 0.92;
      nb *= 0.55;
    } else if (mode === 'bg') {
      nr = lerp(nr, nr * 1.04 + ng * 0.05, 0.35);
      ng = lerp(ng, ng * 0.96, 0.35);
    }
    d[i] = linToSrgb(nr);
    d[i + 1] = linToSrgb(ng);
    d[i + 2] = linToSrgb(nb);
  }
  g.putImageData(id, 0, 0);
  return c;
}

const bgPetCanvas = makeDichromaticCanvas(imgs.bg, false, 'bg');
const ballRedPetCanvas = makeDichromaticCanvas(imgs.ballRed, true, 'ball');

// Pre-bake B&W grayscale copy of backyard for L04 myth flash
const bgGrayCanvas = (() => {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  drawBgCover(g, imgs.bg, { scale: 1.0 });
  const id = g.getImageData(0, 0, W, H);
  const d = id.data;
  for (let i = 0; i < d.length; i += 4) {
    const lum = Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
    d[i] = lum;
    d[i + 1] = lum;
    d[i + 2] = lum;
  }
  g.putImageData(id, 0, 0);
  return c;
})();

const DUR = Number(timing.dur || 57.24);
const L = Object.fromEntries((timing.lines || []).map((ln) => [ln.id, ln]));

// ===== Beat Timing Anchors =====
const T_S2 = L.L02.t0; // SPLIT_VISION
const T_S2B = L.L04.t0; // B&W Myth Flash & Cat correction
const T_S3 = L.L06.t0; // Retina cones diagram (cardless)
const T_S3_DOG = L.L08.t0; // Golden dog visual morph + lightbulb
const T_S3_CAT = L.L09.t0; // Orange cat swipes red ball away in backyard
const T_S4 = L.L10.t0; // Full-frame backyard vet + ball medallions
const T_LOOP = L.L11.t0; // Seamless loop bridge back to backyard

// Whisper-calibrated exact word offsets from faster-whisper on vo/L06, L07, L10
const T_CONE_RED = L.L06.t0 + 3.96;
const T_CONE_GREEN = L.L06.t0 + 4.26;
const T_CONE_BLUE = L.L06.t0 + 4.98;
const T_PET_MISSING = L.L07.t0 + 1.40;
const T_PET_BLUE = L.L07.t0 + 3.01;
const T_PET_YELLOW = L.L07.t0 + 3.78;
const T_TIP_BLUE = L.L10.t0 + 2.04;
const T_TIP_YELLOW = L.L10.t0 + 2.79;
const T_TIP_RED = L.L10.t0 + 4.21;

// ===== Reusable Drawing Helpers =====
function mouthAt(speaker, t) {
  return clamp(getMouthLevel(lipsync, speaker, t) || 0, 0, 1);
}

function easePop(t, t0, dur = 0.28) {
  if (t < t0) return 0;
  const p = clamp((t - t0) / dur, 0, 1);
  const c1 = 1.9;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2);
}

function rrect(c, x, y, w, h, r) {
  const rr = Math.min(r, w * 0.5, h * 0.5);
  c.beginPath();
  if (typeof c.roundRect === 'function') {
    c.roundRect(x, y, w, h, rr);
  } else {
    c.moveTo(x + rr, y);
    c.arcTo(x + w, y, x + w, y + h, rr);
    c.arcTo(x + w, y + h, x, y + h, rr);
    c.arcTo(x, y + h, x, y, rr);
    c.arcTo(x, y, x + w, y, rr);
    c.closePath();
  }
}

function drawCoverPill(c, cx, cy, label, opts = {}) {
  const {
    h = 78, fill = CORAL, textColor = CREAM, stroke = INK, lw = 6.5,
    font = '700 46px Kanit', padX = 44, shadowOffset = 6,
  } = opts;
  c.save();
  c.font = font;
  const pw = Math.max(h * 1.7, c.measureText(label).width + padX * 2);
  const px = cx - pw * 0.5;
  const py = cy - h * 0.5;
  const r = h * 0.5;
  if (shadowOffset > 0) {
    rrect(c, px + shadowOffset, py + shadowOffset, pw, h, r);
    c.fillStyle = 'rgba(31, 28, 26, 0.22)';
    c.fill();
  }
  rrect(c, px, py, pw, h, r);
  c.fillStyle = fill;
  c.fill();
  c.strokeStyle = stroke;
  c.lineWidth = lw;
  c.stroke();
  c.fillStyle = textColor;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(label, cx, cy + 2);
  c.restore();
}

function drawGroundShadow(c, cx, cy, rx, ry = 18, alpha = 0.22) {
  c.save();
  c.fillStyle = `rgba(31, 28, 26, ${alpha})`;
  c.beginPath();
  c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

function drawBall(c, kind, cx, cy, visualDiam, opts = {}) {
  const img = kind === 'red' ? imgs.ballRed
    : kind === 'redPet' ? ballRedPetCanvas
    : kind === 'blue' ? imgs.ballBlue
    : imgs.ballYellow;
  const ratio = kind === 'redPet' ? BALL_RATIO.red : BALL_RATIO[kind];
  const drawSize = visualDiam / ratio;
  drawSprite(c, img, cx, cy, drawSize, drawSize, opts);
}

function drawPetGrounded(c, img, anchor, footX, footY, drawSize, opts = {}) {
  const mouth = opts.mouth ?? 0;
  const sq = drawSpeechSquash(mouth, opts.squashAmp ?? 0.042);
  const footV = anchor.footV ?? 0.925;
  const w = drawSize;
  const h = drawSize;
  drawGroundShadow(c, footX, footY - 4, w * 0.26, Math.max(12, w * 0.042), opts.shadowAlpha ?? 0.22);

  c.save();
  c.translate(footX, footY);
  c.scale(sq.sx * (opts.scale ?? 1), sq.sy * (opts.scale ?? 1));
  if (opts.rot) c.rotate(opts.rot);
  const ox = -w * 0.5;
  const oy = -h * footV;
  const rect = { x: ox, y: oy, w, h };
  drawSprite(c, img, 0, oy + h * 0.5, w, h, { flipX: opts.flipX });
  drawAnchoredFace(c, rect, anchor, {
    mouth,
    expr: opts.expr ?? 'neutral',
    lookAt: opts.lookAt ? [opts.lookAt[0] - footX, opts.lookAt[1] - footY] : null,
    lookOffset: opts.lookOffset ?? [0, 0],
    flipX: opts.flipX,
    t: opts.t ?? 0,
    seed: opts.seed ?? 1,
    nose: false,
    blush: false,
    eyeStyle: 'sclera',
    inkStyle: 'hand_inked',
    lwMul: opts.lwMul ?? 1.0,
    mouthScaleMul: opts.mouthScaleMul ?? 1.0,
  });
  c.restore();
}

function drawWoman(c, cx, bottomY, h, opts = {}) {
  const img = imgs.woman;
  const w = h * (img.naturalWidth / img.naturalHeight);
  const mouth = opts.mouth ?? 0;
  const sq = drawSpeechSquash(mouth, 0.028);
  const ox = cx - w * 0.5;
  const oy = bottomY - h;
  c.save();
  c.translate(cx, bottomY);
  c.scale(sq.sx, sq.sy);
  const rect = { x: -w * 0.5, y: -h, w, h };
  drawSprite(c, img, 0, -h * 0.5, w, h, { flipX: opts.flipX });
  drawAnchoredFace(c, rect, castAnchors.main_woman, {
    mouth,
    expr: opts.expr ?? 'neutral',
    lookAt: opts.lookAt ? [opts.lookAt[0] - cx, opts.lookAt[1] - bottomY] : null,
    lookOffset: opts.lookOffset ?? [0, 0],
    flipX: opts.flipX,
    t: opts.t ?? 0,
    seed: opts.seed ?? 3,
    eyeStyle: opts.eyeStyle ?? castAnchors.main_woman.eyeStyle,
  });
  c.restore();
  return { x: ox, y: oy, w, h };
}

function drawVetStanding(c, footX, footY, h, opts = {}) {
  const img = imgs.vet;
  const anchor = vetAnchors.vet_standing_th;
  const w = h * (img.naturalWidth / img.naturalHeight);
  const mouth = opts.mouth ?? 0;
  const sq = drawSpeechSquash(mouth, 0.025);
  const footV = anchor.footV ?? 0.954;
  drawGroundShadow(c, footX - w * 0.095, footY - 4, w * 0.09, 14, 0.24);
  drawGroundShadow(c, footX + w * 0.075, footY - 8, w * 0.11, 14, 0.22);

  c.save();
  c.translate(footX, footY);
  c.scale(sq.sx, sq.sy);
  const oy = -h * footV;
  const rect = { x: -w * 0.5, y: oy, w, h };
  drawSprite(c, img, 0, oy + h * 0.5, w, h, { flipX: opts.flipX });
  drawAnchoredFace(c, rect, anchor, {
    mouth,
    expr: opts.expr ?? 'happy',
    lookAt: opts.lookAt ? [opts.lookAt[0] - footX, opts.lookAt[1] - footY] : null,
    flipX: opts.flipX,
    t: opts.t ?? 0,
    seed: opts.seed ?? 7,
  });
  c.restore();
}

function drawFloatingQ(c, cx, cy, pop, size = 76, fill = HONEY) {
  if (pop <= 0.01) return;
  c.save();
  c.translate(cx, cy);
  c.scale(pop, pop);
  c.font = `700 ${size}px Kanit`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.lineWidth = Math.max(9, size * 0.14);
  c.strokeStyle = INK;
  c.strokeText('?', 0, 0);
  c.fillStyle = fill;
  c.fillText('?', 0, 0);
  c.restore();
}

// Hand-inked vector lightbulb (no raw emojis)
function drawLightbulb(c, cx, cy, r, glow = 1.0) {
  c.save();
  c.translate(cx, cy);
  c.save();
  c.globalAlpha = 0.35 * glow;
  c.fillStyle = HONEY;
  c.beginPath();
  c.arc(0, -r * 0.1, r * 1.45, 0, Math.PI * 2);
  c.fill();
  c.restore();

  c.strokeStyle = INK;
  c.lineWidth = 6;
  c.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI * 0.92 + i * (Math.PI * 0.84 / 5) - 0.08;
    const x0 = Math.cos(a) * r * 1.15;
    const y0 = Math.sin(a) * r * 1.15 - r * 0.15;
    const x1 = Math.cos(a) * r * 1.52;
    const y1 = Math.sin(a) * r * 1.52 - r * 0.15;
    c.beginPath();
    c.moveTo(x0, y0);
    c.lineTo(x1, y1);
    c.stroke();
  }

  c.fillStyle = '#FFE46B';
  c.strokeStyle = INK;
  c.lineWidth = 5.5;
  c.beginPath();
  c.arc(0, -r * 0.12, r * 0.86, Math.PI * 0.72, Math.PI * 0.28, false);
  c.quadraticCurveTo(r * 0.42, r * 0.65, r * 0.36, r * 0.88);
  c.lineTo(-r * 0.36, r * 0.88);
  c.quadraticCurveTo(-r * 0.42, r * 0.65, Math.cos(Math.PI * 0.72) * r * 0.86, Math.sin(Math.PI * 0.72) * r * 0.86 - r * 0.12);
  c.closePath();
  c.fill();
  c.stroke();

  c.fillStyle = '#C9C4B8';
  rrect(c, -r * 0.34, r * 0.86, r * 0.68, r * 0.34, 8);
  c.fill();
  c.stroke();
  c.beginPath();
  c.moveTo(-r * 0.32, r * 1.03);
  c.lineTo(r * 0.32, r * 1.03);
  c.stroke();

  c.fillStyle = CREAM;
  c.beginPath();
  c.ellipse(-r * 0.28, -r * 0.36, r * 0.18, r * 0.30, -0.35, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

// Hand-inked vector cone receptor cell (pure icon, zero text!)
function drawConeCell(c, cx, cy, size, fill, pop = 1.0, missing = false) {
  if (pop <= 0.01) return;
  c.save();
  c.translate(cx, cy);
  c.scale(pop, pop);

  const w = size * 0.74;
  const h = size;
  c.beginPath();
  c.moveTo(0, -h * 0.50);
  c.quadraticCurveTo(w * 0.58, h * 0.05, w * 0.46, h * 0.44);
  c.quadraticCurveTo(0, h * 0.56, -w * 0.46, h * 0.44);
  c.quadraticCurveTo(-w * 0.58, h * 0.05, 0, -h * 0.50);
  c.closePath();

  if (missing) {
    c.fillStyle = 'rgba(200, 194, 182, 0.32)';
    c.fill();
    c.setLineDash([10, 8]);
    c.strokeStyle = 'rgba(90, 84, 78, 0.78)';
    c.lineWidth = 4.5;
    c.stroke();
    c.setLineDash([]);
    c.strokeStyle = BERRY;
    c.lineWidth = 8.5;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-24, -18);
    c.lineTo(24, 30);
    c.moveTo(24, -18);
    c.lineTo(-24, 30);
    c.stroke();
  } else {
    c.fillStyle = fill;
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 5.5;
    c.lineJoin = 'round';
    c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.44)';
    c.beginPath();
    c.ellipse(-w * 0.14, -h * 0.06, w * 0.11, h * 0.22, -0.18, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

function drawCheckOrCross(c, cx, cy, r, isCheck, color) {
  c.save();
  c.translate(cx, cy);
  c.fillStyle = color;
  c.strokeStyle = INK;
  c.lineWidth = 5;
  c.beginPath();
  c.arc(0, 0, r, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  c.strokeStyle = CREAM;
  c.lineWidth = Math.max(7, r * 0.26);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  if (isCheck) {
    c.moveTo(-r * 0.42, r * 0.04);
    c.lineTo(-r * 0.10, r * 0.36);
    c.lineTo(r * 0.44, -r * 0.30);
  } else {
    c.moveTo(-r * 0.34, -r * 0.34);
    c.lineTo(r * 0.34, r * 0.34);
    c.moveTo(r * 0.34, -r * 0.34);
    c.lineTo(-r * 0.34, r * 0.34);
  }
  c.stroke();
  c.restore();
}

function drawSpectrumBar(c, x, y, w, h, colors) {
  c.save();
  const g = c.createLinearGradient(x, 0, x + w, 0);
  colors.forEach((col, i) => g.addColorStop(i / Math.max(1, colors.length - 1), col));
  rrect(c, x, y, w, h, h * 0.5);
  c.fillStyle = g;
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 4.5;
  c.stroke();
  c.restore();
}

// ===== Scene 1: Beat 1 — Clean Full-Frame Backyard Cold Open (0 .. L02.t0) =====
function renderScene1(t) {
  const cam = evalCameraTrack([
    { t: 0.0, zoom: 1.00, x: W * 0.5, y: H * 0.5 },
    { t: 0.55, zoom: 1.00, x: W * 0.5, y: H * 0.5 },
    { t: 0.90, zoom: 1.11, x: W * 0.52, y: H * 0.50, ease: 'eio' },
    { t: T_S2, zoom: 1.11, x: W * 0.52, y: H * 0.50 },
  ], t);

  ctx.fillStyle = '#DCEEF5';
  ctx.fillRect(0, 0, W, H);

  withCamera(ctx, cam, () => {
    drawBgCover(ctx, imgs.bg, { scale: 1.04 });

    // Owner woman flush to bottom-left (face & chin clear above captions!)
    drawWoman(ctx, 215, H + 40, 1360, {
      mouth: (t >= L.L01.t0 && t <= L.L01.t1) ? mouthAt('owner_woman', t) : 0,
      expr: 'confused',
      lookAt: [760, 1040],
      t,
      seed: 3,
    });

    // Larger full-frame pets sitting on lawn ignoring red ball
    drawPetGrounded(ctx, imgs.dog, petAnchors.golden_dog_front, 645, 1315, 430, {
      expr: 'confused',
      lookAt: [330, 880],
      t,
      seed: 5,
    });
    drawPetGrounded(ctx, imgs.cat, petAnchors.orange_cat_front, 895, 1320, 375, {
      expr: 'resigned',
      lookAt: [1080, 1000],
      t,
      seed: 9,
    });

    // Red ball tossed in a playful high arc (strictly clear above captions y < 1340!)
    const toss = clamp((t - 0.15) / 1.55, 0, 1);
    let bx, by, brot;
    if (toss < 1) {
      bx = lerp(355, 760, toss);
      by = lerp(1030, 1215, toss) - Math.sin(toss * Math.PI) * 320;
      brot = toss * Math.PI * 2.8;
    } else {
      const bt = t - 1.70;
      bx = 760 + Math.min(35, bt * 24);
      by = 1215 - Math.abs(Math.sin(bt * 7.2)) * 85 * Math.exp(-bt * 2.8);
      brot = Math.PI * 2.8 + bt * 2.0;
    }
    if (toss >= 0.85) {
      drawGroundShadow(ctx, bx, 1268, 44, 12, 0.22);
    }
    drawBall(ctx, 'red', bx, by, 110, { rot: brot });

    // Brief floating '?' cue above dog
    if (t > 1.35) {
      drawFloatingQ(ctx, 645, 905 + Math.sin(t * 5) * 6, easePop(t, 1.35, 0.28), 78, HONEY);
    }
  });
}

// ===== Scene 2A: Beat 2 — Clean SPLIT_VISION Human vs Pet (L02..L04) =====
function renderScene2Split(t) {
  const splitY = 755;
  const ballPhase = ((t - T_S2) * 1.45) % 1;
  const bounce = Math.abs(Math.sin(ballPhase * Math.PI)) * 95;
  const isCatLine = t >= L.L03.t0;

  // --- TOP HALF: HUMAN VIEW (vivid green + vivid red ball resting squarely on grass!) ---
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, splitY);
  ctx.clip();
  ctx.drawImage(imgs.bg, 0, -520, W, H);
  const topBallY = 625 - bounce * 0.45;
  drawGroundShadow(ctx, 560, 680, 62, 15, 0.24);
  drawBall(ctx, 'red', 560, topBallY, 134, { rot: t * 2.2 });
  // Crisp dashed highlight ring (pure visual contrast, zero text!)
  ctx.save();
  ctx.strokeStyle = CREAM;
  ctx.lineWidth = 6.5;
  ctx.setLineDash([12, 10]);
  ctx.beginPath();
  ctx.arc(560, topBallY, 96, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  ctx.restore();

  // --- BOTTOM HALF: PET DICHROMATIC VIEW (olive-yellow grass + camouflaged ball) ---
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, splitY, W, H - splitY);
  ctx.clip();
  ctx.drawImage(bgPetCanvas, 0, -60, W, H + 80);
  ctx.fillStyle = 'rgba(196, 178, 86, 0.14)';
  ctx.fillRect(0, splitY, W, H - splitY);

  const petBallX = 560;
  const petBallY = 1140 - bounce * 0.45;
  drawGroundShadow(ctx, petBallX, 1196, 52, 14, 0.18);
  drawBall(ctx, 'redPet', petBallX, petBallY, 128, { rot: t * 2.2 });

  // Strict per-line lip-sync gating (qa_gates.md #38)
  const dogMouth = (t >= L.L02.t0 && t <= L.L02.t1) ? mouthAt('golden_dog', t) : 0;
  const catMouth = (t >= L.L03.t0 && t <= L.L03.t1) ? mouthAt('orange_cat', t) : 0;
  const dogLookX = isCatLine ? 560 : 560 + Math.sin(t * 5.2) * 260;

  drawPetGrounded(ctx, imgs.dog, petAnchors.golden_dog_front, 245, 1315, 430, {
    mouth: dogMouth,
    expr: isCatLine ? 'worried' : 'confused',
    lookAt: [dogLookX, 1080],
    t,
    seed: 5,
    scale: isCatLine ? 0.96 : 1.04,
  });
  drawPetGrounded(ctx, imgs.cat, petAnchors.orange_cat_front, 845, 1315, 385, {
    mouth: catMouth,
    expr: isCatLine ? 'resigned' : 'neutral',
    lookAt: [petBallX, petBallY],
    t,
    seed: 9,
    scale: isCatLine ? 1.06 : 0.95,
  });

  if (isCatLine) {
    // Pure visual coral search ring around camouflaged ball (zero text!)
    const rp = easePop(t, L.L03.t0 + 0.35, 0.30);
    ctx.save();
    ctx.translate(petBallX, petBallY);
    ctx.scale(rp, rp);
    ctx.strokeStyle = CORAL;
    ctx.lineWidth = 7.5;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, 92, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  } else {
    // Simple floating '?' near confused dog on L02 (zero text!)
    drawFloatingQ(ctx, 415, 925 + Math.sin(t * 5.5) * 6, easePop(t, L.L02.t0 + 0.45, 0.25), 74, HONEY);
  }
  ctx.restore();

  // Clean divider bar with center VS medallion ONLY
  drawCleanSplitDivider(ctx, splitY, { badgeBg: HONEY });

  // Icon-only corner badges (zero text, r=72)
  drawCornerBadge(ctx, 128, 255, 72, drawHumanEyeIcon, {
    fill: CREAM, ringColor: MEADOW, lw: 5, ringW: 9,
  });
  drawCornerBadge(ctx, 128, splitY + 112, 72, drawPetPawIcon, {
    fill: CREAM, ringColor: SKY_TOY, lw: 5, ringW: 9,
  });
}

// ===== Scene 2B: Beat 2 — B&W Myth Flash & Pure Visual Stamp (L04..L06) =====
function renderScene2Myth(t) {
  const isCatReply = t >= L.L05.t0;
  const bwMix = isCatReply ? Math.max(0, 1 - (t - L.L05.t0) / 0.28) : 1.0;

  drawBgCover(ctx, imgs.bg, { scale: 1.08 });
  if (bwMix > 0.01) {
    ctx.save();
    ctx.globalAlpha = bwMix;
    ctx.drawImage(bgGrayCanvas, 0, 0, W, H);
    ctx.restore();
  }

  if (!isCatReply) {
    // L04: Full-frame grayscale backyard + shocked woman (NO text pill!)
    const cam = evalCameraTrack([
      { t: L.L04.t0, zoom: 1.00, x: W * 0.5, y: H * 0.5 },
      { t: L.L04.t0 + 0.22, zoom: 1.12, x: W * 0.5, y: H * 0.50, ease: 'eo' },
      { t: L.L05.t0, zoom: 1.12, x: W * 0.5, y: H * 0.50 },
    ], t);
    withCamera(ctx, cam, () => {
      drawShockLines(ctx, 540, 1020, t, { radius: 265, count: 12, len: 54, color: INK, lw: 7 });
      ctx.save();
      ctx.filter = 'grayscale(100%) contrast(1.08)';
      drawWoman(ctx, 540, H + 60, 1460, {
        mouth: (t >= L.L04.t0 && t <= L.L04.t1) ? mouthAt('owner_woman', t) : 0,
        expr: 'shock',
        lookOffset: [0, -0.05],
        t,
        seed: 3,
      });
      ctx.restore();
    });
  } else {
    // L05: BIG sassy orange cat + pure visual <= 0.5s B&W circle medallion slashed with red ✗!
    const slide = eo(clamp((t - L.L05.t0) / 0.26, 0, 1));
    const catX = lerp(940, 540, slide);
    drawPetGrounded(ctx, imgs.cat, petAnchors.orange_cat_front, catX, 1320, 740, {
      mouth: (t >= L.L05.t0 && t <= L.L05.t1) ? mouthAt('orange_cat', t) : 0,
      expr: t > L.L05.t0 + 1.55 ? 'smirk' : 'angry',
      lookOffset: [0, -0.08],
      t,
      seed: 9,
    });

    const st = t - (L.L05.t0 + 0.50);
    if (st > 0) {
      const sp = clamp(st / 0.18, 0, 1);
      const sc = lerp(1.9, 1.0, eo(sp));
      const mr = 102;
      ctx.save();
      ctx.translate(W * 0.5, 420);
      ctx.rotate(-0.06);
      ctx.scale(sc, sc);

      // Soft drop shadow
      ctx.fillStyle = 'rgba(31, 28, 26, 0.22)';
      ctx.beginPath();
      ctx.arc(6, 7, mr + 5, 0, Math.PI * 2);
      ctx.fill();

      // Half-black / half-white circle medallion (instant "B&W" cue with zero text!)
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, mr, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = '#F2F0EC';
      ctx.fillRect(-mr, -mr, mr * 2, mr * 2);
      ctx.fillStyle = '#262523';
      ctx.beginPath();
      ctx.moveTo(0, -mr);
      ctx.arc(0, 0, mr, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Outer ring
      ctx.strokeStyle = INK;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(0, 0, mr, 0, Math.PI * 2);
      ctx.stroke();

      // Bold red slash + X crossing it out
      ctx.strokeStyle = BERRY;
      ctx.lineWidth = 22;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-mr * 0.72, -mr * 0.72);
      ctx.lineTo(mr * 0.72, mr * 0.72);
      ctx.moveTo(mr * 0.72, -mr * 0.72);
      ctx.lineTo(-mr * 0.72, mr * 0.72);
      ctx.stroke();

      // Small red ✗ badge top-right
      drawCheckOrCross(ctx, mr * 0.76, -mr * 0.74, 34, false, BERRY);
      ctx.restore();
    }
  }
}

// ===== Scene 3A: Beat 3 — Cardless Retina Cones Comparison (L06..L08) =====
function renderScene3Retina(t) {
  drawWatercolorWash(ctx, {
    bg: PAPER,
    cx: W * 0.5,
    cy: 640,
    r: 560,
    color: 'rgba(184, 222, 194, 0.52)',
    seed: 202,
  });

  // Enlarged hero retina cross-section top-center (ZERO title pill!)
  const retPop = easePop(t, T_S3 + 0.05, 0.35);
  const rw = 640 * retPop;
  const rh = rw * (imgs.retina.naturalHeight / imgs.retina.naturalWidth);
  drawSprite(ctx, imgs.retina, W * 0.5, 390, rw, rh, { rot: -0.02 });

  // --- Floating Band 1: HUMAN (Eye Icon + 3 Cones + ✓ + Rainbow Bar, ZERO box/text!) ---
  drawCornerBadge(ctx, 152, 748, 58, drawHumanEyeIcon, {
    fill: CREAM, ringColor: MEADOW, lw: 5, ringW: 8,
  });
  drawConeCell(ctx, 365, 748, 110, '#E8453C', easePop(t, T_CONE_RED, 0.25));
  drawConeCell(ctx, 535, 748, 110, '#48B86A', easePop(t, T_CONE_GREEN, 0.25));
  drawConeCell(ctx, 705, 748, 110, '#2E8CE6', easePop(t, T_CONE_BLUE, 0.25));
  const checkPop = easePop(t, T_CONE_BLUE + 0.12, 0.24);
  if (checkPop > 0.01) {
    ctx.save();
    ctx.translate(895, 748);
    ctx.scale(checkPop, checkPop);
    drawCheckOrCross(ctx, 0, 0, 42, true, '#38A169');
    ctx.restore();
  }
  drawSpectrumBar(ctx, 260, 842, 685, 34, ['#E8453C', '#F29F3D', '#FFE04A', '#48B86A', '#2E8CE6', '#6F54B8']);

  // Subtle horizontal divider rule separating bands
  ctx.save();
  ctx.strokeStyle = 'rgba(31, 28, 26, 0.14)';
  ctx.lineWidth = 4;
  ctx.setLineDash([12, 12]);
  ctx.beginPath();
  ctx.moveTo(100, 946);
  ctx.lineTo(980, 946);
  ctx.stroke();
  ctx.restore();

  // --- Floating Band 2: DOG & CAT (Paw Icon + 2 Cones + Missing Cone ✗ + Dichromatic Bar) ---
  const petCardActive = t >= L.L07.t0;
  ctx.save();
  ctx.globalAlpha = petCardActive ? 1.0 : 0.30;
  drawCornerBadge(ctx, 152, 1098, 58, drawPetPawIcon, {
    fill: CREAM, ringColor: SKY_TOY, lw: 5, ringW: 8,
  });
  if (petCardActive) {
    drawConeCell(ctx, 365, 1098, 110, '#2E8CE6', easePop(t, T_PET_BLUE, 0.25));
    drawConeCell(ctx, 535, 1098, 110, '#FFCE38', easePop(t, T_PET_YELLOW, 0.25));
    drawConeCell(ctx, 705, 1098, 110, '#CCC', easePop(t, T_PET_MISSING, 0.25), true);
  }
  drawSpectrumBar(ctx, 260, 1192, 685, 34, ['#9A8A45', '#B9A64C', '#D8C75A', '#9A968A', '#569CE0', '#2E7DD6']);
  ctx.restore();
}

// ===== Scene 3B: Beat 3 — Dog Pure Visual Morph + Lightbulb (L08) =====
function renderScene3Dog(t) {
  drawWatercolorWash(ctx, {
    bg: PAPER,
    cx: W * 0.5,
    cy: 900,
    r: 560,
    color: 'rgba(255, 213, 107, 0.40)',
    seed: 303,
  });

  // Floating visual morph (NO card box, NO text!): green grass+red ball -> olive-yellow+camouflaged ball
  const cy = 435;
  const cr = 128;

  // Left circle: Human grass + vivid red ball
  const leftPop = easePop(t, T_S3_DOG + 0.05, 0.26);
  ctx.save();
  ctx.translate(295, cy);
  ctx.scale(leftPop, leftPop);
  ctx.fillStyle = 'rgba(31, 28, 26, 0.16)';
  ctx.beginPath();
  ctx.arc(6, 7, cr, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6DB857';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(0, 0, cr, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  drawBall(ctx, 'red', 0, 0, 116);
  ctx.restore();

  // Bold hand-inked arrow ->
  const arrowPop = easePop(t, T_S3_DOG + 0.55, 0.22);
  if (arrowPop > 0.02) {
    ctx.save();
    ctx.globalAlpha = clamp(arrowPop, 0, 1);
    ctx.strokeStyle = INK;
    ctx.fillStyle = INK;
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(465, cy);
    ctx.lineTo(590, cy);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(615, cy);
    ctx.lineTo(568, cy - 30);
    ctx.lineTo(568, cy + 30);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Right circle: Pet yellow-olive grass + camouflaged redPet ball
  const rightPop = easePop(t, T_S3_DOG + 0.85, 0.30);
  if (rightPop > 0.02) {
    ctx.save();
    ctx.translate(785, cy);
    ctx.scale(rightPop, rightPop);
    ctx.fillStyle = 'rgba(31, 28, 26, 0.16)';
    ctx.beginPath();
    ctx.arc(6, 7, cr, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#C7B858';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(0, 0, cr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawBall(ctx, 'redPet', 0, 0, 116);
    ctx.restore();
  }

  // BIG happy golden dog jumping slightly with lightbulb beside head
  const dt = t - T_S3_DOG;
  const hop = Math.abs(Math.sin(dt * 4.2)) * 22 * Math.exp(-Math.max(0, dt - 1.2) * 0.4);
  drawPetGrounded(ctx, imgs.dog, petAnchors.golden_dog_front, W * 0.5, 1325 - hop, 640, {
    mouth: (t >= L.L08.t0 && t <= L.L08.t1) ? mouthAt('golden_dog', t) : 0,
    expr: dt > 0.55 ? 'happy' : 'shock',
    lookOffset: [0, -0.06],
    t,
    seed: 5,
  });

  if (dt > 0.45) {
    const bp = easePop(t, T_S3_DOG + 0.45, 0.25);
    drawLightbulb(ctx, 835, 785 + Math.sin(t * 6) * 5, 62 * bp, 0.9 + 0.1 * Math.sin(t * 14));
  }
}

// ===== Scene 3C: Beat 3 — Orange Cat Swipes Red Ball in Backyard (L09) =====
function renderScene3Cat(t) {
  ctx.fillStyle = '#DCEEF5';
  ctx.fillRect(0, 0, W, H);
  drawBgCover(ctx, imgs.bg, { scale: 1.08 });

  // BIG smug orange cat centered-left directly on sunny lawn (ZERO top pill!)
  const swipeT = T_S3_CAT + 0.95;
  drawPetGrounded(ctx, imgs.cat, petAnchors.orange_cat_front, 375, 1325, 670, {
    mouth: (t >= L.L09.t0 && t <= L.L09.t1) ? mouthAt('orange_cat', t) : 0,
    expr: 'smirk',
    lookAt: [820, 960],
    t,
    seed: 9,
  });

  if (t < swipeT) {
    drawGroundShadow(ctx, 760, 1265, 60, 15, 0.22);
    drawBall(ctx, 'red', 760, 1192, 144);
  } else {
    if (t < swipeT + 0.35) {
      ctx.save();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(600, 1070 + i * 28);
        ctx.lineTo(775, 1010 + i * 22);
        ctx.stroke();
      }
      ctx.restore();
    }
    const drawSz = 144 / BALL_RATIO.red;
    drawParabolicProp(ctx, imgs.ballRed, t, swipeT, {
      x0: 760, y0: 1192,
      vx: 560, vy: -640, g: 1650,
      spinRate: 12, endY: 1680,
      w: drawSz, h: drawSz,
    });
  }
}

// ===== Scene 4A: Beat 4 — Full-Frame Backyard Vet Finale (L10, Locked zoom 1.00) =====
function renderScene4Vet(t) {
  ctx.fillStyle = '#DCEEF5';
  ctx.fillRect(0, 0, W, H);
  drawBgCover(ctx, imgs.bg, { scale: 1.04 });

  // Soft bright cream/mint radial halo behind right medallion area for instant figure-ground pop
  ctx.save();
  const halo = ctx.createRadialGradient(760, 720, 60, 760, 720, 340);
  halo.addColorStop(0, 'rgba(255, 253, 247, 0.56)');
  halo.addColorStop(0.6, 'rgba(220, 244, 228, 0.26)');
  halo.addColorStop(1, 'rgba(220, 244, 228, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(380, 340, 700, 760);
  ctx.restore();

  // Dr. Pete standing BIG on the sunny backyard lawn (feet clear above safe-zone captions!)
  drawVetStanding(ctx, 290, 1325, 1010, {
    mouth: (t >= L.L10.t0 && t <= L.L10.t1) ? mouthAt('vet', t) : 0,
    expr: 'happy',
    lookAt: [760, 740],
    t,
    seed: 7,
  });

  // Curious golden dog standing right beside Dr. Pete looking up at him / medallions
  drawPetGrounded(ctx, imgs.dog, petAnchors.golden_dog_front, 775, 1315, 320, {
    mouth: 0,
    expr: t >= T_TIP_RED ? 'worried' : 'happy',
    lookAt: [t >= T_TIP_BLUE ? 760 : 320, t >= T_TIP_BLUE ? 700 : 720],
    t,
    seed: 5,
  });

  // Pure-visual toy-ball medallions synced to faster-whisper (ZERO text labels!)
  let active = -1;
  let pop = 0;
  if (t >= T_TIP_RED) { active = 2; pop = easePop(t, T_TIP_RED, 0.28); }
  else if (t >= T_TIP_YELLOW) { active = 1; pop = easePop(t, T_TIP_YELLOW, 0.28); }
  else if (t >= T_TIP_BLUE) { active = 0; pop = easePop(t, T_TIP_BLUE, 0.28); }

  if (active === -1) return;

  const cfgs = [
    { kind: 'blue', bg: '#E3F2FD', border: '#2E8CE6', ok: true },
    { kind: 'yellow', bg: '#FFF7D6', border: '#E5AE12', ok: true },
    { kind: 'red', bg: '#FDE8E6', border: BERRY, ok: false },
  ];
  const cfg = cfgs[active];
  const cx = 760;
  const cy = 720;
  const r = 148;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(pop, pop);

  ctx.fillStyle = 'rgba(31, 28, 26, 0.18)';
  ctx.beginPath();
  ctx.arc(6, 7, r + 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = cfg.bg;
  ctx.strokeStyle = cfg.border;
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, r + 6, 0, Math.PI * 2);
  ctx.stroke();

  drawBall(ctx, cfg.kind, 0, 0, 186);
  if (!cfg.ok) {
    ctx.strokeStyle = BERRY;
    ctx.lineWidth = 18;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-78, -78);
    ctx.lineTo(78, 78);
    ctx.moveTo(78, -78);
    ctx.lineTo(-78, 78);
    ctx.stroke();
  }
  drawCheckOrCross(ctx, r * 0.72, -r * 0.68, 42, cfg.ok, cfg.ok ? '#38A169' : BERRY);
  ctx.restore();
}

// ===== Scene 4B: Beat 4 — Seamless Loop Bridge Back to Backyard (L11) =====
function renderScene4Loop(t) {
  drawBgCover(ctx, imgs.bg, { scale: 1.04 });

  drawWoman(ctx, 215, H + 40, 1360, {
    mouth: (t >= L.L11.t0 && t <= L.L11.t1) ? mouthAt('owner_woman', t) : 0,
    expr: 'happy',
    lookAt: [720, 1020],
    t,
    seed: 3,
  });

  // Bright blue ball held high (strictly clear above captions y < 1340!)
  const bob = Math.sin(t * 7.5) * 14;
  drawBall(ctx, 'blue', 445, 765 + bob, 146, { rot: Math.sin(t * 4) * 0.14 });
  ctx.save();
  ctx.strokeStyle = HONEY;
  ctx.lineWidth = 6.5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + t * 1.4;
    ctx.beginPath();
    ctx.moveTo(445 + Math.cos(a) * 88, 765 + bob + Math.sin(a) * 88);
    ctx.lineTo(445 + Math.cos(a) * 120, 765 + bob + Math.sin(a) * 120);
    ctx.stroke();
  }
  ctx.restore();

  const hopDog = Math.abs(Math.sin(t * 8.5)) * 22;
  const hopCat = Math.abs(Math.sin(t * 7.2 + 0.8)) * 14;
  drawPetGrounded(ctx, imgs.dog, petAnchors.golden_dog_front, 645, 1315 - hopDog, 430, {
    expr: 'happy',
    lookAt: [430, 825],
    t,
    seed: 5,
  });
  drawPetGrounded(ctx, imgs.cat, petAnchors.orange_cat_front, 895, 1320 - hopCat, 375, {
    expr: 'happy',
    lookAt: [430, 825],
    t,
    seed: 9,
  });
}

// ===== Main Render Entry (Group B Full-Frame Clean: NO Hook Banner!) =====
function render(t) {
  t = clamp(t, 0, DUR);
  ctx.clearRect(0, 0, W, H);

  if (t < T_S2) renderScene1(t);
  else if (t < T_S2B) renderScene2Split(t);
  else if (t < T_S3) renderScene2Myth(t);
  else if (t < T_S3_DOG) renderScene3Retina(t);
  else if (t < T_S3_CAT) renderScene3Dog(t);
  else if (t < T_S4) renderScene3Cat(t);
  else if (t < T_LOOP) renderScene4Vet(t);
  else renderScene4Loop(t);

  drawPaperOverlay(ctx, { alpha: 0.16 });

  // Always-on Safe-Zone Pop Captions (0..DUR)
  drawPopCaption(ctx, timing, t, {
    y: H * CLEAN_PET_RULES.captionSafeY,
    x: CLEAN_PET_RULES.captionX,
    maxW: CLEAN_PET_RULES.captionMaxW,
  });
}

// ===== Custom Clean High-CTR 9:16 Cover =====
function drawCover(c) {
  c.save();
  c.clearRect(0, 0, W, H);
  c.fillStyle = PAPER;
  c.fillRect(0, 0, W, H);
  const splitY = 880;

  // Top half: Human view
  c.save();
  c.beginPath(); c.rect(0, 0, W, splitY); c.clip();
  c.drawImage(imgs.bg, 0, -320, W, H);
  drawGroundShadow(c, 540, 725, 76, 20, 0.25);
  drawBall(c, 'red', 540, 655, 168);
  c.restore();

  // Bottom half: Pet dichromatic view
  c.save();
  c.beginPath(); c.rect(0, splitY, W, H - splitY); c.clip();
  c.drawImage(bgPetCanvas, 0, 0, W, H);
  c.fillStyle = 'rgba(196, 178, 86, 0.16)';
  c.fillRect(0, splitY, W, H - splitY);
  drawGroundShadow(c, 540, 1215, 62, 16, 0.18);
  drawBall(c, 'redPet', 540, 1152, 138);
  drawPetGrounded(c, imgs.dog, petAnchors.golden_dog_front, 240, 1320, 355, {
    expr: 'confused', lookAt: [540, 1152], t: 0, seed: 5,
  });
  drawPetGrounded(c, imgs.cat, petAnchors.orange_cat_front, 845, 1322, 328, {
    expr: 'resigned', lookAt: [540, 1152], t: 0, seed: 9,
  });
  c.restore();

  drawCleanSplitDivider(c, splitY, { badgeBg: HONEY });
  drawCornerBadge(c, 128, 455, 66, drawHumanEyeIcon, {
    fill: CREAM, ringColor: MEADOW, lw: 5, ringW: 8.5,
  });
  drawCornerBadge(c, 128, 1005, 66, drawPetPawIcon, {
    fill: CREAM, ringColor: SKY_TOY, lw: 5, ringW: 8.5,
  });

  // Clean top dark wash + crisp headline (no extra eyebrow pill!)
  const tg = c.createLinearGradient(0, 0, 0, 440);
  tg.addColorStop(0, 'rgba(31, 28, 26, 0.72)');
  tg.addColorStop(1, 'rgba(31, 28, 26, 0)');
  c.fillStyle = tg;
  c.fillRect(0, 0, W, 440);

  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.font = '700 88px Kanit';
  c.strokeStyle = INK;
  c.lineWidth = 15;
  c.strokeText('หมาแมวเห็นสีอะไร?', W * 0.5, 250);
  c.fillStyle = HONEY;
  c.fillText('หมาแมวเห็นสีอะไร?', W * 0.5, 250);

  // Bottom safe pill (y <= 1385!)
  drawCoverPill(c, W * 0.5, 1368, 'ทำไมเมินของเล่นสีแดง!', {
    h: 82, fill: CORAL, textColor: CREAM, font: '700 48px Kanit', padX: 44, lw: 7,
  });

  drawPaperOverlay(c, { alpha: 0.14 });
  c.restore();
}

// ===== Procedural Comic SFX Events =====
const EV = [
  { t: 0.05, type: 'whoosh', gain: 0.55 },
  { t: 0.35, type: 'boing', gain: 0.50 },
  { t: 1.70, type: 'thud', gain: 0.42 },
  { t: T_S2 - 0.05, type: 'record_scratch', gain: 0.52 },
  { t: L.L02.t0 + 0.45, type: 'pop', gain: 0.46 },
  { t: L.L03.t0 + 0.35, type: 'pop', gain: 0.50 },
  { t: L.L04.t0 + 0.05, type: 'gasp_sting', gain: 0.55 },
  { t: L.L05.t0 + 0.50, type: 'verdict_stamp', gain: 0.72 },
  { t: L.L05.t0 + 0.53, type: 'cross_out', gain: 0.45 },
  { t: T_S3 - 0.05, type: 'whoosh', gain: 0.48 },
  { t: T_CONE_RED, type: 'page_pop', gain: 0.46 },
  { t: T_CONE_GREEN, type: 'page_pop', gain: 0.46 },
  { t: T_CONE_BLUE, type: 'page_pop', gain: 0.48 },
  { t: T_PET_BLUE, type: 'page_pop', gain: 0.50 },
  { t: T_PET_YELLOW, type: 'page_pop', gain: 0.50 },
  { t: T_PET_MISSING, type: 'cross_out', gain: 0.42 },
  { t: T_S3_DOG + 0.45, type: 'sparkle', gain: 0.58 },
  { t: T_S3_DOG + 0.85, type: 'ding', gain: 0.52 },
  { t: T_S3_CAT + 0.95, type: 'whoosh', gain: 0.58 },
  { t: T_S3_CAT + 1.00, type: 'snap', gain: 0.54 },
  { t: T_S4 - 0.05, type: 'whoosh', gain: 0.46 },
  { t: T_TIP_BLUE, type: 'page_pop', gain: 0.58 },
  { t: T_TIP_BLUE + 0.06, type: 'ding', gain: 0.40 },
  { t: T_TIP_YELLOW, type: 'page_pop', gain: 0.58 },
  { t: T_TIP_YELLOW + 0.06, type: 'ding', gain: 0.40 },
  { t: T_TIP_RED, type: 'cross_out', gain: 0.56 },
  { t: T_LOOP + 0.05, type: 'sparkle', gain: 0.50 },
];

window.DUR = DUR;
window.EV = EV;
window.SHOTLIST = () => [
  { name: '01_hook_backyard', t0: 0, t1: T_S2 },
  { name: '02_split_vision', t0: T_S2, t1: T_S2B },
  { name: '03_bw_myth_stamp', t0: T_S2B, t1: T_S3 },
  { name: '04_retina_cones', t0: T_S3, t1: T_S3_DOG },
  { name: '05_dog_lightbulb', t0: T_S3_DOG, t1: T_S3_CAT },
  { name: '06_cat_swipe', t0: T_S3_CAT, t1: T_S4 },
  { name: '07_vet_tips', t0: T_S4, t1: T_LOOP },
  { name: '08_loop_blue_ball', t0: T_LOOP, t1: DUR },
];
window.drawCover = drawCover;
window.render = render;
window.READY = true;
render(0);
