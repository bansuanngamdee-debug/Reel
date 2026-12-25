# python3 tools/audio.py PROJECT  -> PROJECT/build/aud/{vo,sfx,music}.wav + mix_music.wav + mix_nomusic.wav (-14 LUFS, TP -1)
# All SFX/music cue times live in PROJECT/audio_cues.json (see example). Transition whooshes = the user's own 2 swooshes
# (engine/sfx/swoosh1/2.mp3, alternated). SFX bus sits ~12 dB under the VO, music ~27 dB under (calm documentary bed).
import numpy as np, subprocess, wave, sys, os, json
SR = 48000; SK = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); P = os.path.abspath(sys.argv[1])
C = json.load(open(os.path.join(P, 'audio_cues.json'), encoding='utf-8')); END = float(C['end']); N = int(SR * END)
OUT = os.path.join(P, 'build', 'aud'); os.makedirs(OUT, exist_ok=True); rng = np.random.default_rng(7)
def load(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).T.copy()
def save(path, x):
    a = (np.clip(x, -1, 1).T * 32767).astype(np.int16); w = wave.open(path, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(a.tobytes()); w.close()
def add(bus, sig, t, gain=1.0):
    if sig.ndim == 1: sig = np.vstack([sig, sig])
    i = int(t * SR); n = min(sig.shape[-1], N - i)
    if n > 0 and i >= 0: bus[:, i:i + n] += sig[:, :n] * gain
db = lambda x: 10 ** (x / 20)
def env(n, a, r): e = np.ones(n); ka = max(1, int(a * SR)); kr = max(1, int(r * SR)); e[:ka] = np.linspace(0, 1, ka); e[-kr:] *= np.linspace(1, 0, kr) ** 2; return e
def lpf(x, fc): X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X *= 1 / (1 + (f / fc) ** 4); return np.fft.irfft(X, len(x))
def bpf(x, f0, f1): X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X *= (1 / (1 + (f0 / np.maximum(f, 1)) ** 4)) * (1 / (1 + (f / f1) ** 4)); return np.fft.irfft(X, len(x))
nz = lambda s: s / (np.abs(s).max() + 1e-9)
def boom(d=2.2): n = int(d * SR); t = np.arange(n) / SR; return nz(np.sin(2 * np.pi * np.cumsum(55 * np.exp(-t * 1.8) + 32) / SR) * np.exp(-t * 2.2) + .35 * lpf(rng.standard_normal(n), 300) * np.exp(-t * 5))
def impact(d=.9): n = int(d * SR); t = np.arange(n) / SR; return nz(np.sin(2 * np.pi * (90 * np.exp(-t * 8) + 45) * t) * np.exp(-t * 7) + .5 * lpf(rng.standard_normal(n), 1800) * np.exp(-t * 18))
def pop(f0=520): n = int(.12 * SR); t = np.arange(n) / SR; return nz(np.sin(2 * np.pi * (f0 + 900 * np.exp(-t * 60)) * t) * np.exp(-t * 38))
def tick(): n = int(.05 * SR); t = np.arange(n) / SR; return nz(bpf(rng.standard_normal(n), 1500, 5000) * np.exp(-t * 120))
def bed(kind, d, f0=400, f1=3000):
    n = int(d * SR); t = np.arange(n) / SR
    if kind == 'rumble': s = lpf(rng.standard_normal(n), 140) * (.7 + .3 * np.sin(2 * np.pi * .3 * t)); return nz(s) * env(n, .8, 1.2)
    if kind == 'water': s = bpf(rng.standard_normal(n), 300, 2500) * (.6 + .4 * np.sin(2 * np.pi * 3.1 * t) ** 2); return nz(s) * env(n, .6, .8)
    if kind == 'rain': f0, f1 = 2000, 9000
    return nz(bpf(rng.standard_normal(n), f0, f1)) * env(n, .4, .7)
sfx = np.zeros((2, N)); SW = [load(os.path.join(SK, 'engine', 'sfx', 'swoosh1.mp3')), load(os.path.join(SK, 'engine', 'sfx', 'swoosh2.mp3'))]
for i, t in enumerate(C.get('swoosh', [])): add(sfx, SW[i % 2], t - .28, db(-2))
for t, g in C.get('swoosh_extra', []): add(sfx, SW[0], t, db(g))
for t, g in C.get('boom', []): add(sfx, boom(), t, db(g))
for t, g in C.get('impact', []): add(sfx, impact(), t, db(g))
for t in C.get('pop', []): add(sfx, pop(480 + 160 * rng.random()), t, db(C.get('pop_db', -10)))
for a, b in C.get('ticks', []):
    for t in np.arange(a, b, .09): add(sfx, tick(), t, db(-16))
for b in C.get('beds', []):   # [kind, t, dur, db, f0?, f1?]  kind: noise | rumble | water | rain
    add(sfx, bed(b[0], b[2], *(b[4:6] if len(b) > 4 else [])), b[1], db(b[3]))
# music: A-minor cinematic pad + soft pulse + light pluck
def note(f, d, amp=1.0): n = int(d * SR); t = np.arange(n) / SR; return (sum(np.sin(2 * np.pi * f * k * t + rng.random() * 6) / k ** 1.6 for k in (1, 2, 3, 4)) + .3 * np.sin(2 * np.pi * f * 1.004 * t)) * env(n, 1.6, 2.2) * amp
mus = np.zeros((2, N)); prog = [[110, 164.8, 220, 261.6], [87.3, 130.8, 174.6, 220], [65.4, 130.8, 196, 261.6], [98, 146.8, 196, 246.9]]; bar = 4.0
for b in range(int(END / bar) + 1):
    for j, f in enumerate(prog[b % 4]): s = note(f, bar + 2.5, .22 if j else .3); pan = (j - 1.5) * .25; add(mus, np.vstack([s * (1 - pan), s * (1 + pan)]), b * bar)
for k in range(int(END)):
    n = int(.4 * SR); tt = np.arange(n) / SR; add(mus, np.sin(2 * np.pi * (70 * np.exp(-tt * 9) + 48) * tt) * np.exp(-tt * 9), k, .35 if k % 2 == 0 else .2)
for k in range(int(END / .5)):
    f = prog[int(k * .5 / bar) % 4][1 + k % 3] * 2; n = int(.5 * SR); tt = np.arange(n) / SR; add(mus, np.sin(2 * np.pi * f * tt) * np.exp(-tt * 7) * .12, k * .5)
mus = nz(mus) * env(N, .5, 1.5)
for a, b, g in C.get('music_duck', []):
    e = np.ones(N); ia, ib, kr = int(a * SR), int(b * SR), int(.3 * SR); e[ia:ib] = g; e[max(0, ia - kr):ia] = np.linspace(1, g, min(kr, ia)); e[ib:ib + kr] = np.linspace(g, 1, len(e[ib:ib + kr])); mus *= e
vo_path = next(os.path.join(P, f) for f in sorted(os.listdir(P)) if f.startswith('vo.'))
vo = load(vo_path); vo = np.pad(vo, ((0, 0), (0, max(0, N - vo.shape[1]))))[:, :N]
save(os.path.join(OUT, 'vo.wav'), vo); save(os.path.join(OUT, 'sfx.wav'), nz(sfx) * .9); save(os.path.join(OUT, 'music.wav'), mus * .9)
def mix(name, parts):
    pre = os.path.join(OUT, f'pre_{name}.wav'); inp = sum([['-i', os.path.join(OUT, f)] for f, _ in parts], [])
    fl = ''.join(f'[{i}]volume={g}dB[a{i}];' for i, (_, g) in enumerate(parts)) + ''.join(f'[a{i}]' for i in range(len(parts))) + f'amix=inputs={len(parts)}:normalize=0'
    subprocess.run(['ffmpeg', '-v', 'error', '-y'] + inp + ['-filter_complex', fl, pre], check=True)
    o = subprocess.run(['ffmpeg', '-i', pre, '-af', 'loudnorm=I=-14:TP=-1:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
    d = json.loads(o[o.rindex('{'):o.rindex('}') + 1])
    lf = f"loudnorm=I=-14:TP=-1:LRA=11:measured_I={d['input_i']}:measured_TP={d['input_tp']}:measured_LRA={d['input_lra']}:measured_thresh={d['input_thresh']}:offset={d['target_offset']}:linear=true"
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', pre, '-af', lf, '-ar', str(SR), os.path.join(OUT, f'mix_{name}.wav')], check=True)
mix('music', [('vo.wav', 0), ('sfx.wav', C.get('sfx_db', -12)), ('music.wav', C.get('music_db', -27))]); mix('nomusic', [('vo.wav', 0), ('sfx.wav', C.get('sfx_db', -12))])
print('audio ->', OUT)
