# -*- coding: utf-8 -*-
# python3 tools/build_tl.py <episode> [--retime-from <authored timeline.json>]  -> <episode>/build/vo.wav, build/timeline.json and
#   <episode>/timeline.json (+ END) which the renderer reads. Speed-up is capped at 1.1x (lines.json vo.tempo, ภาษีหน้าต่าง used 1.08).
# Reads <episode>/vo/Lxx.mp3 + Lxx.json (ElevenLabs with-timestamps) and <episode>/lines.json (caption chunks, gaps, keyword colours).
# TIGHT VO: every line is trimmed to its speech (energy based, around the first..last
# Thai character), internal pauses longer than maxPause are cut down to `pause`, lines are joined with short gaps (0.08-0.12 s)
# and the whole VO is sped up by `tempo` (ffmpeg atempo, pitch kept). All caption/line times are in the final (sped-up) time.
# lines.json "vo": {"tempo": 1.13, "maxPause": 0.15, "pause": 0.08, "thr_db": -34}   (defaults shown; tempo 1.0 = no speed-up)
# --retime-from: the episode's props/SHOTS/sfx were authored against an older timeline (e.g. before the VO was tightened);
# writes build/retime.json = [[authoredT, realT], ...] anchors (caption starts) - core.js + audio.py map authored times through it.
# Prints line + caption times: author shots.js on them (L[i], capT("word")).
import json, sys, os, subprocess, re
import numpy as np
from scipy.io import wavfile
EP = os.path.abspath(sys.argv[1]); VO = os.path.join(EP, 'vo'); B = os.path.join(EP, 'build'); os.makedirs(B, exist_ok=True)
RETIME = sys.argv[sys.argv.index('--retime-from') + 1] if '--retime-from' in sys.argv else None
C = json.load(open(os.path.join(EP, 'lines.json'), encoding='utf-8'))
PH, LEAD, TAIL = C['phrases'], C.get('lead', .12), C.get('tail', 2.6)
VC = {'tempo': 1.08, 'maxPause': .26, 'pause': .16, 'thr_db': -34, 'gap': .25}; VC.update(C.get('vo', {}))
if VC['tempo'] > 1.1: print('! tempo', VC['tempo'], '> 1.1 - capped at 1.1'); VC['tempo'] = 1.1
TEMPO = VC['tempo']; GAPS = C.get('gaps') or []
KW = sorted([(k, c) for c in 'ymg' for k in C.get('keywords', {}).get(c, [])], key=lambda x: -len(x[0]))
SR = 44100
def load(f):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).astype(float)
files = sorted(f for f in os.listdir(VO) if re.match(r'L\d+\.mp3$', f))
assert len(files) == len(PH), f'{len(files)} VO files but {len(PH)} phrase lines in lines.json'
isth = lambda c: '฀' <= c <= '๿' or c.isdigit()
out = [np.zeros(int(LEAD * TEMPO * SR))]; pos = len(out[0]) / SR      # pre-tempo output clock
lines = []; caps = []; cut_total = 0.0
for li, f in enumerate(files):
    x = load(os.path.join(VO, f))
    j = json.load(open(os.path.join(VO, f[:-4] + '.json'), encoding='utf-8')); al = j.get('alignment') or j['normalized_alignment']
    ch, cs, ce = al['characters'], al['character_start_times_seconds'], al['character_end_times_seconds']
    txt = ''.join(ch); i0 = next(i for i, c in enumerate(ch) if isth(c)); i1 = max(i for i, c in enumerate(ch) if isth(c))
    # --- energy envelope (10 ms frames) ---
    hop = int(.01 * SR); nf = len(x) // hop
    rms = np.sqrt(np.array([np.mean(x[k * hop:(k + 1) * hop] ** 2) for k in range(nf)]) + 1e-12); rdb = 20 * np.log10(rms / rms.max())
    loud = rdb > VC['thr_db']
    # speech window: around first..last Thai char, then energy-trimmed (keeps 20 ms before / 50 ms after)
    fa = max(0, int((cs[i0] - .08) / .01)); fb = min(nf - 1, int((ce[i1] + .2) / .01))
    while fa < fb and not loud[fa]: fa += 1
    while fb > fa and not loud[fb]: fb -= 1
    a = max(0, fa * .01 - .02); b = min(len(x) / SR, (fb + 1) * .01 + .05)
    # --- internal pauses: quiet runs > maxPause inside [a, b] shrink to `pause` (half kept on each side) ---
    keep = []; s0 = a; k = fa
    while k <= fb:
        if not loud[k]:
            k2 = k
            while k2 <= fb and not loud[k2]: k2 += 1
            q0, q1 = k * .01, k2 * .01
            if q1 - q0 > VC['maxPause']:
                keep.append((s0, q0 + VC['pause'] / 2)); s0 = q1 - VC['pause'] / 2; cut_total += (q1 - q0) - VC['pause']
            k = k2
        else: k += 1
    keep.append((s0, b))
    segmap = []; d = pos
    for (u, v) in keep:
        segmap.append((u, v, d)); out.append(x[int(u * SR):int(v * SR)]); d += v - u
    def M(t):                                    # source time -> pre-tempo output time -> final time
        for (u, v, d0) in segmap:
            if t <= v: return (d0 + max(0, t - u)) / TEMPO
        u, v, d0 = segmap[-1]; return (d0 + v - u) / TEMPO
    pos = d
    thai = txt[i0:i1 + 1]
    col = [''] * len(thai)                       # per-char colour mask
    for kw, c in KW:
        for mm in re.finditer(re.escape(kw), thai):
            if all(not col[q] for q in range(mm.start(), mm.end())):
                for q in range(mm.start(), mm.end()): col[q] = c
    for kw, c in KW:
        if kw not in thai and kw in PH[li].replace('|', ''): print(f'! keyword "{kw}" not found in spoken line {li + 1} (check spelling vs VO json)')
    lines.append({'s': round(M(cs[i0]), 3), 'e': round(M(ce[i1]), 3), 'text': thai})
    chs = []; p0 = 0
    for p in PH[li].split('|'):
        k0 = thai.index(p[0], p0); kk = k0; n = 0
        while n < len(p):
            if thai[kk] != ' ': n += 1
            kk += 1
        chs.append({'k0': k0, 'raw': thai[k0:kk], 's': M(cs[i0 + k0]), 'e': M(ce[i0 + kk - 1])}); p0 = kk
    for w in chs:
        runs = []
        for q, chr_ in enumerate(w['raw']):
            if chr_ == ' ': continue
            cc = col[w['k0'] + q]
            if runs and runs[-1]['c'] == cc: runs[-1]['t'] += chr_
            else: runs.append({'t': chr_, 'c': cc})
        caps.append({'s': round(w['s'] - .03, 3), 'e': round(w['e'], 3), 'runs': runs})
    if li < len(files) - 1:
        g = GAPS[li] if li < len(GAPS) else VC['gap']; out.append(np.zeros(int(g * TEMPO * SR))); pos += int(g * TEMPO * SR) / SR
for i in range(len(caps) - 1): caps[i]['e'] = round(min(caps[i + 1]['s'], caps[i]['e'] + .3), 3)
caps[-1]['e'] = round(caps[-1]['e'] + .8, 3)
raw = os.path.join(B, 'vo_raw.wav'); y = np.concatenate(out); wavfile.write(raw, SR, (np.clip(y, -1, 1) * 32767).astype(np.int16))
af = f'atempo={TEMPO}' if abs(TEMPO - 1) > 1e-3 else 'anull'
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', af, '-ac', '1', '-ar', str(SR), os.path.join(B, 'vo.wav')], check=True); os.remove(raw)
end = round(lines[-1]['e'] + TAIL, 2)
json.dump({'lines': lines, 'caps': caps, 'end': end, 'vo': {**VC, 'gaps': GAPS}}, open(os.path.join(B, 'timeline.json'), 'w'), ensure_ascii=False, indent=0)
json.dump({'lines': lines, 'caps': caps, 'end': end, 'vo': {**VC, 'gaps': GAPS}, 'END': end}, open(os.path.join(EP, 'timeline.json'), 'w'), ensure_ascii=False)
rf = os.path.join(B, 'retime.json')
if RETIME:
    A = json.load(open(RETIME, encoding='utf-8')); assert len(A['caps']) == len(caps), 'authored timeline has a different caption count'
    anc = [[0.0, 0.0]] + [[a_['s'], c_['s']] for a_, c_ in zip(A['caps'], caps)] + [[A['lines'][-1]['e'], lines[-1]['e']], [A['end'], end]]
    anc = [p for i, p in enumerate(anc) if i == 0 or (p[0] > anc[i - 1][0] and p[1] > anc[i - 1][1])]
    json.dump(anc, open(rf, 'w'), indent=0); print('retime anchors', len(anc), '->', rf)
elif os.path.exists(rf): os.remove(rf)
print(f'VO tempo {TEMPO}x, pauses cut {cut_total:.2f}s (pre-tempo); lines', len(lines), 'caps', len(caps), 'end', end)
for i, l in enumerate(lines): print(f'L{i + 1:02d}', round(l['s'], 2), round(l['e'], 2), l['text'])
for c in caps: print('  ', round(c['s'], 2), ''.join((f"[{r['c']}:{r['t']}]" if r['c'] else r['t']) for r in c['runs']))
