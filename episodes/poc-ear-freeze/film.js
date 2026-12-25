// Mini-POC: "หูแข็งจนหลุด" (comic-toon Style #5 benchmark)
// Replicates the 3 signature beats from the Health Manager ear-freeze Short
// using Hybrid AI Layered 2D Art (gemini-nano-banana-3) + Canvas 2D Universal Face Rig & Physics.
import {
  W, H, clamp, lerp, seg, ss, eo, eio, back,
  loadFonts, loadAssets, loadJson, getMouthLevel,
  drawSprite, drawBgCover, withCamera, drawPopCaption,
} from '/engine.js';
import { drawCartoonFace } from '/facerig.js';
import {
  drawWindLeaf, drawParabolicProp, samplePolyline,
  drawIncisionCut, drawComicSmokeCloud, drawShockLines, drawSpeechSquash,
} from '/fx.js';

const cv = document.getElementById('c');
const ctx = cv.getContext('2d');

const [timing, lipsync, A] = await Promise.all([
  loadJson('/episode/build/dialogue_timing.json'),
  loadJson('/episode/build/lipsync.json'),
  loadAssets({
    bgSnow: '/episode/assets/bg_snow.png',
    guyIdle: '/episode/assets/guy_idle.png',
    guyGrab: '/episode/assets/guy_grab.png',
    earFrozen: '/episode/assets/prop_ear_frozen.png',
    armBase: '/episode/assets/arm_base.png',
    armBulge: '/episode/assets/arm_bulge.png',
    syringe: '/episode/assets/prop_syringe.png',
    scalpel: '/episode/assets/prop_scalpel.png',
    tweezers: '/episode/assets/prop_tweezers.png',
    earHealthy: '/episode/assets/prop_ear_healthy.png',
    hospital: '/episode/assets/scene_hospital.png',
  }),
  loadFonts('/fonts/'),
]);

// Map dialogue lines by ID
const L = Object.fromEntries((timing.lines || []).map((x) => [x.id, x]));
const DUR = Math.max(30, Number(timing.dur || 34.09));

// ---- Exact beat timestamps anchored directly to multi-voice TTS timing ----
// Shot 1: Snow outdoor -> shiver -> grab ear -> ear snaps off -> shock scream
const T_GRAB = L.L01 ? Math.min(L.L01.t1 - 0.55, 2.55) : 2.5;
const T_SNAP = L.L01 ? L.L01.t1 + 0.14 : 3.35;
const SHOT1_END = L.L03 ? L.L03.t0 - 0.35 : 6.71;

// Shot 2: Pastel cyan arm + syringe dialogue -> jab -> bulge -> tweezers+ear -> scalpel slice -> smoke cloud -> shock reveal
const T_SYR_IN = SHOT1_END + 0.10;
const T_JAB_START = L.L04 ? L.L04.t1 + 0.04 : 14.97;
const T_JAB_PEAK = T_JAB_START + 0.16;
const T_BULGE = T_JAB_PEAK + 0.08;
const T_SYR_OUT = T_JAB_PEAK + 0.32;

const T_TWEEZ_IN = T_JAB_PEAK + 0.42;
const T_SLICE_START = T_TWEEZ_IN + 0.35;
const T_SLICE_END = T_SLICE_START + 0.46;

const T_CLOUD_START = T_SLICE_END + 0.16;
const T_CLOUD_MID = T_CLOUD_START + 0.62;
const T_CLOUD_END = (L.L05 ? L.L05.t0 - 0.08 : 17.88);
const SHOT2_END = L.L06 ? L.L06.t0 - 0.25 : 20.90;

// ---- Sound Effect Cue List (consumed by comic-toon/tools/audio.py) ----
const EV = [
  { t: 0.12, type: 'wind', d: 1.5, gain: 0.9 },
  { t: T_GRAB, type: 'pop', gain: 0.65 },
  { t: T_SNAP, type: 'snap', gain: 1.0 },
  { t: T_SNAP + 0.60, type: 'thud', gain: 0.85 },
  { t: L.L02 ? L.L02.t0 : 4.09, type: 'gasp_sting', gain: 0.8 },
  { t: SHOT1_END, type: 'whoosh', d: 0.28, gain: 0.7 },
  { t: T_JAB_PEAK, type: 'jab', gain: 0.95 },
  { t: T_TWEEZ_IN, type: 'whoosh', d: 0.3, gain: 0.55 },
  { t: T_SLICE_START, type: 'slice', d: T_SLICE_END - T_SLICE_START, gain: 0.9 },
  { t: T_CLOUD_START, type: 'smoke_fight', d: Math.max(1.0, T_CLOUD_END - T_CLOUD_START), gain: 1.0 },
  { t: T_CLOUD_END + 0.06, type: 'gasp_sting', gain: 0.9 },
  { t: SHOT2_END, type: 'whoosh', d: 0.28, gain: 0.65 },
];

// =====================================================================
// SHOT 1: Snow Park + Pose Swap + Detached Ear Parabolic Physics
// =====================================================================
function renderShot1(t) {
  const guyW = 1080;
  const guyH = 1440;
  const guyX = 30;
  const guyY = 190;

  // Punch zoom when ear snaps off + shock scream (clamped so background never shows black edge)
  const shocked = t >= T_SNAP + 0.12;
  const zoomP = eo(seg(t, T_SNAP + 0.18, T_SNAP + 0.52));
  const camZoom = 1.0 + 0.065 * zoomP;
  const camY = lerp(H * 0.5, guyY + 0.36 * guyH, zoomP * 0.35);
  const shakeAmp = t >= T_SNAP && t < T_SNAP + 0.28 ? (1 - seg(t, T_SNAP, T_SNAP + 0.28)) * 11 : 0;

  // Fill sky tone behind camera transform so shake/zoom can never expose black border
  ctx.fillStyle = '#D5ECF5';
  ctx.fillRect(0, 0, W, H);

  withCamera(ctx, { zoom: camZoom, x: W * 0.5, y: camY, shakeAmp, t }, () => {
    drawBgCover(ctx, A.bgSnow, { scale: 1.08 });

    // Subtle shiver micro-vibration while cold (before grabbing ear)
    const shiver = t < T_SNAP ? Math.sin(t * 54) * 2.4 : 0;

    // Ground contact shadow under shoes
    ctx.fillStyle = 'rgba(70, 95, 120, 0.25)';
    ctx.beginPath();
    ctx.ellipse(guyX + guyW * 0.50, guyY + guyH * 0.945, 155, 28, 0, 0, Math.PI * 2);
    ctx.fill();

    // Seamless Pose Swap: guy_idle -> guy_grab (pixel-locked from ref chaining!)
    const useGrab = t >= T_GRAB;
    const guyImg = useGrab ? A.guyGrab : A.guyIdle;
    ctx.drawImage(guyImg, guyX + shiver, guyY, guyW, guyH);

    // Calibrated head / ear anchors on guy_idle/grab (anatomical ear socket level with nose!)
    const earAttachX = guyX + 0.568 * guyW + shiver;
    const earAttachY = guyY + 0.252 * guyH;
    const earSize = 90;

    if (t < T_SNAP) {
      // Frostbitten purple ear attached cleanly to ear socket (zero flesh ear underneath!)
      drawSprite(ctx, A.earFrozen, earAttachX, earAttachY, earSize, earSize, { rot: 0.08 });
    } else {
      // Parabolic gravity fall + spin + land cleanly INSIDE frame on top of bottom-right snow bush!
      drawParabolicProp(ctx, A.earFrozen, t, T_SNAP, {
        x0: earAttachX + 10,
        y0: earAttachY,
        vx: 255,
        vy: -240,
        g: 2250,
        spinRate: 11.0,
        endY: 1630,
        w: earSize,
        h: earSize,
        rot0: 0.08,
        restRot: 1.18,
      });
    }

    // Universal Face Rig on Guy's blank peach face
    const faceX = guyX + 0.445 * guyW + shiver;
    const faceY = guyY + 0.204 * guyH;
    const guyMouth = getMouthLevel(lipsync, 'guy', t);

    let expr = 'worried';
    let lookAt = [faceX - 180, faceY + 80];
    if (shocked) {
      expr = 'shock';
      lookAt = [890, 1630]; // glances down toward the fallen ear on the snow bush!
    } else if (useGrab) {
      expr = 'worried';
      lookAt = [earAttachX + 60, earAttachY];
    }

    drawCartoonFace(ctx, {
      x: faceX,
      y: faceY,
      scale: 0.94,
      mode: 'human',
      expr,
      mouth: shocked ? Math.max(guyMouth, seg(t, T_SNAP + 0.18, T_SNAP + 0.42) * (t < (L.L02?.t0 ?? 4.09) ? 0.65 : 0)) : guyMouth,
      lookAt,
      t,
      seed: 11,
      eyeGap: 64,
      eyeRx: 18,
      eyeRy: 22,
      mouthY: 108,
      mouthX: 5,
      blush: !shocked,
      lw: 4.5,
      ink: '#1A1A1E',
    });

    // Comic radial shock lines when ear snaps off
    if (t >= T_SNAP && t < T_SNAP + 1.25) {
      const a = 1 - seg(t, T_SNAP + 0.8, T_SNAP + 1.25);
      drawShockLines(ctx, faceX + 25, faceY + 12, t, { radius: 155, len: 34, lw: 6, alpha: a * 0.85 });
    }

    // Foreground winter wind streaks + tumbling autumn leaf
    drawWindLeaf(ctx, t, 0.14, 1.38, W, H);
  });
}

// =====================================================================
// SHOT 2: Pastel Cyan Forearm + Syringe + Tweezers + Scalpel + Smoke Cloud
// =====================================================================
function renderShot2(t) {
  // Clean solid pastel cyan backdrop (signature medical comedy look)
  ctx.fillStyle = '#8ED2E0';
  ctx.fillRect(0, 0, W, H);

  // Scale forearm large enough to bleed generously off BOTH bottom (y > 2060) and left (x = -50)!
  const armW = 1420;
  const armH = 1893;
  const armX = -50;
  const armY = 175;

  // Unified bulge anchor from exact pixel diff of arm_bulge.png vs arm_base.png (u=0.239, v=0.589)
  const bulgeX = armX + 0.239 * armW;
  const bulgeY = armY + 0.589 * armH;

  // Dynamic camera shake on jab & post-cloud gasp
  let shakeAmp = 0;
  if (t >= T_JAB_PEAK && t < T_JAB_PEAK + 0.24) {
    shakeAmp = (1 - seg(t, T_JAB_PEAK, T_JAB_PEAK + 0.24)) * 16;
  } else if (t >= T_CLOUD_END && t < T_CLOUD_END + 0.30) {
    shakeAmp = (1 - seg(t, T_CLOUD_END, T_CLOUD_END + 0.30)) * 12;
  }

  const revealZoom = t >= T_CLOUD_END ? 1.0 + 0.04 * eo(seg(t, T_CLOUD_END, T_CLOUD_END + 0.3)) : 1.0;

  // Keep camera centered at y = H * 0.50 so bottom edge of arm NEVER lifts into view!
  withCamera(ctx, { zoom: revealZoom, x: W * 0.50, y: H * 0.50, shakeAmp, t }, () => {
    const earAttached = t >= T_CLOUD_MID;
    const isBulged = t >= T_BULGE && !earAttached;

    const armMouth = getMouthLevel(lipsync, 'arm', t);
    const armSq = drawSpeechSquash(armMouth, 0.022);

    // Pin bottom-left pivot off-screen so speech squash can NEVER lift the arm cutoff edge!
    const armImg = isBulged ? A.armBulge : A.armBase;
    drawSprite(ctx, armImg, armX + 0.08 * armW, armY + 0.96 * armH, armW, armH, {
      pivotX: 0.08,
      pivotY: 0.96,
      sx: armSq.sx,
      sy: armSq.sy,
    });

    // Correct surgical incision curve directly ON the skin of the bulge dome (never floating in cyan sky!)
    const cutPts = [
      [armX + 0.194 * armW, armY + 0.638 * armH],
      [armX + 0.220 * armW, armY + 0.588 * armH],
      [armX + 0.262 * armW, armY + 0.558 * armH],
      [armX + 0.305 * armW, armY + 0.552 * armH],
    ];
    const cutProg = earAttached ? 0 : seg(t, T_SLICE_START, T_SLICE_END);
    if (cutProg > 0) {
      drawIncisionCut(ctx, cutPts, cutProg, { lw: 10, color: '#BD252B' });
    }

    // ---- Syringe position & animation (needle thrusts DEAD-CENTER into bulgeX/bulgeY!) ----
    const syrSize = 440;
    let syrShow = t >= T_SYR_IN && t < T_SYR_OUT + 0.35;
    let syrTipX = bulgeX + 100;
    let syrTipY = bulgeY - 340;
    if (syrShow) {
      const enterP = back(seg(t, T_SYR_IN, T_SYR_IN + 0.45), 1.4);
      const bob = Math.sin((t - T_SYR_IN) * 4.2) * 12;
      const hoverTipX = bulgeX + 100;
      const hoverTipY = bulgeY - 340;
      const baseTipX = lerp(hoverTipX - 90, hoverTipX, enterP);
      const baseTipY = lerp(hoverTipY - 220, hoverTipY, enterP) + bob * (1 - seg(t, T_JAB_START - 0.1, T_JAB_START));

      // Jab thrust straight along syringe 45° axis right into exact bulge center!
      const jabIn = eo(seg(t, T_JAB_START, T_JAB_PEAK));
      const jabOut = eio(seg(t, T_JAB_PEAK + 0.14, T_SYR_OUT));
      const thrust = jabIn * (1 - jabOut);

      // Retract up-left cleanly after jab
      const exitP = eio(seg(t, T_SYR_OUT, T_SYR_OUT + 0.32));

      syrTipX = lerp(baseTipX, bulgeX + 14, thrust) - exitP * 260;
      syrTipY = lerp(baseTipY, bulgeY + 14, thrust) - exitP * 380;

      // Needle tip sits at (0.892, 0.892) inside prop_syringe.png
      const syrDrawX = syrTipX - 0.892 * syrSize;
      const syrDrawY = syrTipY - 0.892 * syrSize;
      ctx.drawImage(A.syringe, syrDrawX, syrDrawY, syrSize, syrSize);

      // Syringe's own cute googly eyes tracking forearm face!
      const syrFaceX = syrDrawX + 0.56 * syrSize;
      const syrFaceY = syrDrawY + 0.52 * syrSize;
      const syrMouth = getMouthLevel(lipsync, 'syringe', t);
      drawCartoonFace(ctx, {
        x: syrFaceX,
        y: syrFaceY,
        scale: 0.74,
        rot: 0.76,
        mode: 'organ',
        expr: t >= T_JAB_START && t <= T_JAB_PEAK + 0.15 ? 'smirk' : (syrMouth > 0.1 ? 'happy' : 'smirk'),
        mouth: syrMouth,
        lookAt: [armX + 0.435 * armW, armY + 0.605 * armH],
        t,
        seed: 31,
        eyeGap: 48,
        eyeRx: 21,
        eyeRy: 24,
        mouthY: 42,
        lw: 4.5,
      });
    }

    // ---- Tweezers + Healthy Ear lowering from upper-left (hidden once cloud starts!) ----
    let earWorldX = bulgeX - 10;
    let earWorldY = bulgeY - 520;
    const earW = 275;
    const earH = 275;

    if (!earAttached && t >= T_TWEEZ_IN && t < T_CLOUD_START + 0.10) {
      const dropP = back(seg(t, T_TWEEZ_IN, T_TWEEZ_IN + 0.42), 1.3);
      const diveIntoCloud = eo(seg(t, T_CLOUD_START - 0.12, T_CLOUD_START + 0.10));
      earWorldX = lerp(90, bulgeX - 10, dropP) + diveIntoCloud * 25;
      earWorldY = lerp(280, bulgeY - 490, dropP) + Math.sin(t * 5) * 6 + diveIntoCloud * 390;

      // Tweezers gripping top of healthy ear
      const twSize = 370;
      const twTipX = earWorldX + 18;
      const twTipY = earWorldY - 96;
      drawSprite(ctx, A.tweezers, twTipX, twTipY, twSize, twSize, {
        pivotX: 0.855,
        pivotY: 0.885,
        rot: -0.05,
      });
      drawSprite(ctx, A.earHealthy, earWorldX, earWorldY, earW, earH, { flipX: true, rot: 0.18 });
    } else if (earAttached) {
      // Properly oriented grafted ear: flat base hugs forearm contour, curved rim faces up-left!
      drawSprite(ctx, A.earHealthy, bulgeX - 8, bulgeY - 12, 240, 240, {
        flipX: true,
        rot: 0.82,
      });
    }

    // ---- Scalpel slicing smoothly along the curved incision ridge ----
    if (!earAttached && t >= T_SLICE_START - 0.16 && t < T_CLOUD_START) {
      const bladeIn = eo(seg(t, T_SLICE_START - 0.16, T_SLICE_START));
      const p = seg(t, T_SLICE_START, T_SLICE_END);
      const [tipX, tipY] = samplePolyline(cutPts, p);
      const scX = lerp(tipX - 240, tipX, bladeIn);
      const scY = lerp(tipY + 40, tipY, bladeIn);
      const scSize = 390;
      drawSprite(ctx, A.scalpel, scX, scY, scSize, scSize, {
        pivotX: 0.922,
        pivotY: 0.532,
        rot: -0.62 + p * 0.25,
      });
    }

    // ---- Forearm Universal Face Rig (centered squarely INSIDE flat peach forearm skin!) ----
    const armFaceX = earAttached ? armX + 0.465 * armW : armX + 0.435 * armW;
    const armFaceY = earAttached ? armY + 0.580 * armH : armY + 0.605 * armH;
    let armExpr = 'worried';
    let armLookAt = [syrTipX, syrTipY];

    if (earAttached) {
      armExpr = 'shock';
      armLookAt = [bulgeX - 8, bulgeY - 12]; // stares sideways in horror straight at its new ear!
    } else if (t >= T_SLICE_START - 0.08 && t < T_CLOUD_START) {
      armExpr = 'pain';
    } else if (t >= T_TWEEZ_IN && t < T_SLICE_START - 0.08) {
      armExpr = 'confused';
      armLookAt = [earWorldX, earWorldY];
    } else if (t >= T_JAB_PEAK - 0.03 && t < T_TWEEZ_IN) {
      armExpr = 'pain';
    }

    drawCartoonFace(ctx, {
      x: armFaceX,
      y: armFaceY,
      scale: 1.05,
      rot: -0.66,
      mode: 'organ',
      expr: armExpr,
      mouth: earAttached ? Math.max(armMouth, 0.35 * (t < (L.L05?.t0 ?? 17.98) ? 1 : 0)) : armMouth,
      lookAt: armLookAt,
      t,
      seed: 23,
      eyeGap: 52,
      eyeRx: 21,
      eyeRy: 25,
      mouthY: 56,
      lw: 4.6,
    });

    // Comic shock lines on arm right after smoke clears
    if (earAttached && t < T_CLOUD_END + 1.2) {
      const a = 1 - seg(t, T_CLOUD_END + 0.75, T_CLOUD_END + 1.2);
      drawShockLines(ctx, armFaceX, armFaceY, t, { radius: 155, len: 36, lw: 6, alpha: a * 0.9 });
    }

    // Iconic Comic Smoke Cloud hiding the transformation!
    drawComicSmokeCloud(ctx, t, T_CLOUD_START, T_CLOUD_END, bulgeX + 60, bulgeY - 10, 1.55);
  });
}

// =====================================================================
// SHOT 3: Hospital Bed Two-Shot (Doctor + Bandaged Patient)
// =====================================================================
function renderShot3(t) {
  const localT = t - SHOT2_END;
  const dur3 = Math.max(1, DUR - SHOT2_END);
  const push = 1.0 + 0.035 * ss(clamp(localT / dur3, 0, 1));

  const guyMouth = getMouthLevel(lipsync, 'guy', t);
  const docMouth = getMouthLevel(lipsync, 'doctor', t);

  ctx.fillStyle = '#E8EEF0';
  ctx.fillRect(0, 0, W, H);
  withCamera(ctx, { zoom: push, x: W * 0.5, y: H * 0.50, t }, () => {
    drawBgCover(ctx, A.hospital, { scale: 1.04 });

    // Doctor eyes ONLY above surgical mask (pixel-verified: mask top y=694, face peach y=[569..754]!)
    const docBob = Math.sin(t * 9.5) * 2.0 * (docMouth > 0.08 ? 1 : 0);
    drawCartoonFace(ctx, {
      x: 306,
      y: 668 + docBob,
      scale: 0.86,
      mode: 'human',
      expr: 'neutral',
      mouth: 0,
      lookAt: [805, 842],
      t,
      seed: 41,
      eyeGap: 60,
      eyeRx: 18,
      eyeRy: 21,
      browLift: 4,
      maskCover: true,
      lw: 4.2,
    });

    // Patient live eyes + eyebrows + audio-amplitude lip-sync mouth (pixel-verified inside [727..969]!)
    const patMouth = guyMouth;
    const isAsking = L.L06 && t >= L.L06.t0 - 0.1 && t <= L.L06.t1 + 0.2;
    drawCartoonFace(ctx, {
      x: 806,
      y: 842,
      scale: 0.90,
      mode: 'human',
      expr: isAsking ? 'confused' : 'worried',
      mouth: patMouth,
      lookAt: [306, 654],
      t,
      seed: 53,
      eyeGap: 66,
      eyeRx: 19,
      eyeRy: 22,
      mouthY: 122,
      mouthX: 6,
      lw: 4.3,
    });
  });
}

// =====================================================================
// Main render loop + cover + hooks
// =====================================================================
function render(t) {
  ctx.clearRect(0, 0, W, H);
  if (t < SHOT1_END) {
    renderShot1(t);
  } else if (t < SHOT2_END) {
    renderShot2(t);
  } else {
    renderShot3(t);
  }
  drawPopCaption(ctx, timing, t, { y: H * 0.805, size: 88 });
}

function drawCover(c) {
  const prev = ctx;
  // Render dramatic ear-on-arm shock beat
  renderShot2(T_CLOUD_END + 0.35);
  // Punchy Thai title badge across top
  c.save();
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.font = '700 96px Kanit';
  const y1 = 230;
  c.strokeStyle = '#111114';
  c.lineWidth = 22;
  c.strokeText('หูแข็งจนหลุด!', W * 0.5, y1);
  c.fillStyle = '#FFE14D';
  c.fillText('หูแข็งจนหลุด!', W * 0.5, y1);

  c.font = '700 66px Kanit';
  const y2 = 340;
  c.lineWidth = 18;
  c.strokeText('หมอเพาะบนแขนได้จริง?!', W * 0.5, y2);
  c.fillStyle = '#FFFFFF';
  c.fillText('หมอเพาะบนแขนได้จริง?!', W * 0.5, y2);
  c.restore();
  void prev;
}

window.DUR = DUR;
window.EV = EV;
window.render = render;
window.drawCover = drawCover;
window.SHOTLIST = () => [
  { name: 'snow-ear-snap', t0: 0, t1: SHOT1_END },
  { name: 'arm-syringe-smoke', t0: SHOT1_END, t1: SHOT2_END },
  { name: 'hospital-explain', t0: SHOT2_END, t1: DUR },
];
window.READY = true;
render(0);
