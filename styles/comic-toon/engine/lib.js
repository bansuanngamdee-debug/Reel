// Deterministic math & easing utilities for comic-toon (zero external dependencies)
export const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const seg = (t, t0, t1) => (t1 === t0 ? (t >= t1 ? 1 : 0) : clamp((t - t0) / (t1 - t0), 0, 1));
export const ss = (t) => { const x = clamp(t); return x * x * (3 - 2 * x); };
export const eo = (t) => { const x = clamp(t); return 1 - Math.pow(1 - x, 3); };
export const ei = (t) => { const x = clamp(t); return x * x * x; };
export const eio = (t) => { const x = clamp(t); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };

export const back = (t, s = 1.70158) => {
  const x = clamp(t) - 1;
  return 1 + x * x * ((s + 1) * x + s);
};

export const elastic = (t) => {
  const x = clamp(t);
  if (x === 0 || x === 1) return x;
  return Math.pow(2, -10 * x) * Math.sin((x * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1;
};

export const hash = (n) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
};

export const seededRand = (seed) => {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};
