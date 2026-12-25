// core.js - frame size, timeline, math, SFX cue list, renderer + 2D overlay canvas. Every other module imports from here.
// Episode files are served at /episode/ and import engine modules with absolute paths ('/core.js', '/props/hand.js', ...).
import * as THREE from 'three';
export const W = 1080, H = 1920, SS = 1.5;              // output size; 3D is rendered at SS x and downsampled (clean outlines)
export const Q = new URLSearchParams(location.search);   // nocap=1 (no captions), clean=1 (no captions/labels/cards/tags)
export const TL = await (await fetch('/episode/timeline.json')).json();
export const END = TL.END, L = TL.lines.map(l => l.s); // L[i] = start of VO line i (0-based)
// start time of the caption chunk containing `sub` (spaces ignored - caption runs carry no spaces) (author shots on words, not on guessed seconds)
export const capT = sub => { sub = sub.replace(/\s/g, ''); const c = TL.caps.find(c => c.runs.map(r => r.t).join('').includes(sub)); if (!c) throw new Error('capT: no caption contains ' + sub); return c.s; };
export const ST = { now: 0 };                            // current frame time (for label position functions)
export const CUES = []; window.CUES = CUES;              // SFX cues -> build/cues.json (tools/audio.py synthesizes them)
export const cue = (n, t, o = {}) => CUES.push({ n, t: +t.toFixed(3), ...o });
// ---------- math ----------
export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lin = (t, a, b) => cl((t - a) / (b - a));
export const lerp = (a, b, k) => a + (b - a) * k, logl = (a, b, k) => Math.exp(lerp(Math.log(a), Math.log(b), k));
export const eo = x => 1 - Math.pow(1 - x, 3), ei = x => x * x * x, eio = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
export const backOut = x => { const c1 = 1.9, c3 = c1 + 1; return x <= 0 ? 0 : 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
export function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const CUT = x => x - 0.3;                         // scene cuts land 0.3 s before the line that needs them
// ---------- renderer ----------
export const glc = document.createElement('canvas');
export const R = new THREE.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true });
R.setPixelRatio(1); R.setSize(W * SS, H * SS, false); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
export const RES = new THREE.Vector2(W * SS, H * SS);
export const out = document.getElementById('c'), g = out.getContext('2d');
export const FONT = 'Anuphan';
await document.fonts.load('700 64px Anuphan'); await document.fonts.load('600 40px Anuphan');
