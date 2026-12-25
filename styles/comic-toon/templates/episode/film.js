import { W, H, loadFonts, loadJson, drawWatercolorWash, drawPaperOverlay, drawPopCaption, getMouthLevel } from '/engine.js';
import { drawCartoonFace } from '/facerig.js';

const cv = document.getElementById('c');
const ctx = cv.getContext('2d');

const timing = await loadJson('/episode/build/dialogue_timing.json').catch(() => ({ dur: 4, lines: [], captions: [] }));
const lipsync = await loadJson('/episode/build/lipsync.json').catch(() => ({ fps: 30, dur: 4, speakers: {} }));
await loadFonts('/fonts/');

const DUR = Math.max(3, Number(timing.dur || 4));
const EV = [{ t: 0.2, type: 'pop', gain: 0.8 }];

function render(t) {
  drawWatercolorWash(ctx, { color: 'rgba(182, 206, 185, 0.52)' });
  drawCartoonFace(ctx, {
    x: W * 0.5,
    y: H * 0.46,
    scale: 2.0,
    ink: '#1F1C1A',
    inkStyle: 'hand_inked',
    blush: true,
    expr: 'happy',
    mouth: getMouthLevel(lipsync, 'hero', t),
    t,
  });
  drawPaperOverlay(ctx, { alpha: 0.22 });
  drawPopCaption(ctx, timing, t);
}

window.DUR = DUR;
window.EV = EV;
window.render = render;
window.SHOTLIST = () => [{ name: 'template', t0: 0, t1: DUR }];
window.drawCover = (c) => { render(0.6); };
window.READY = true;
render(0);
