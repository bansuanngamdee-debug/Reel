"""python3 tools/audio.py <episode> [--no-cues]
1) asks the engine for the SFX cue list (node render.js cues -> build/cues.json + build/zoom.json; --no-cues reuses them),
2) synthesizes every cue with engine/audio_lib.py (own SFX, distinct per graphic type) + an own music bed (project.json "music"),
3) balances under build/vo.wav (SFX ~11 dB under VO, music ~19 dB under, slow duck - no pumping)
-> build/mix_music.wav, build/mix_nomusic.wav (pre-loudnorm; finish.sh normalizes to -14 LUFS), build/sfx.wav, build/music.wav"""
import json, os, sys, subprocess, numpy as np
from scipy.io import wavfile
H = os.path.dirname(os.path.abspath(__file__)); ENG = os.path.join(H, '..', 'engine'); sys.path.insert(0, ENG)
from audio_lib import Synth, SR
EP = os.path.abspath(sys.argv[1]); B = os.path.join(EP, 'build'); os.makedirs(B, exist_ok=True)
P = json.load(open(os.path.join(EP, 'project.json'), encoding='utf-8')) if os.path.exists(os.path.join(EP, 'project.json')) else {}
if '--no-cues' not in sys.argv or not os.path.exists(os.path.join(B, 'cues.json')):
    r = subprocess.run(['node', 'render.js', 'cues', os.path.join(B, 'cues.json')], cwd=ENG, env={**os.environ, 'EP': EP}, capture_output=True, text=True)
    if r.returncode not in (0, None) or not os.path.exists(os.path.join(B, 'cues.json')): print(r.stdout[-2000:], r.stderr[-2000:]); sys.exit('STOP: could not get cues from the engine')
TL = json.load(open(os.path.join(EP, 'timeline.json'))); END = TL['END']; N = int(END * SR) + SR
CUES = json.load(open(os.path.join(B, 'cues.json')))
sc, mc = P.get('sfx', {}), P.get('music', {})
S = Synth(sc.get('seed', 42), sc.get('pitch', 1.0))
sfx, cnt = S.sfx(CUES, N)
mus = S.music(END, N, mc)
vf = os.path.join(B, 'vo.wav')
if os.path.exists(vf):
    sr, vo = wavfile.read(vf); vo = vo.astype(float) / 32768
    if vo.ndim > 1: vo = vo.mean(1)
else: print('! no build/vo.wav (draft timeline?) - mixing SFX + music only'); vo = np.zeros(1)
v = np.zeros(N); v[:min(len(vo), N)] = vo[:N]
def rms_active(x, thr=.02):
    fr = x[:len(x) // 2205 * 2205].reshape(-1, 2205); r = np.sqrt((fr ** 2).mean(1)); a = r[r > thr * r.max()] if r.max() > 0 else r[:0]; return np.sqrt((a ** 2).mean()) if len(a) else 1e-9
db = lambda x: 10 ** (x / 20); rv = rms_active(v) if np.any(v) else rms_active(sfx, .05) * db(11)
sfx *= rv * db(sc.get('db', -11)) / rms_active(sfx, .05); mus *= rv * db(mc.get('db', -19)) / rms_active(mus)
venv = np.sqrt(np.clip(S.lp(v ** 2, 3), 0, None)); venv = np.clip(venv / (venv.max() + 1e-9) * 4, 0, 1); mus *= 1 - .25 * venv
for name, mix in [('mix_music', v + sfx + mus), ('mix_nomusic', v + sfx)]:
    mix = mix[:int(END * SR)]; mix /= max(1, np.max(np.abs(mix)) / .95)
    wavfile.write(os.path.join(B, name + '.wav'), SR, (mix * 32767).astype(np.int16))
wavfile.write(os.path.join(B, 'sfx.wav'), SR, (np.clip(sfx, -1, 1) * 32767).astype(np.int16)); wavfile.write(os.path.join(B, 'music.wav'), SR, (np.clip(mus, -1, 1) * 32767).astype(np.int16))
print('audio ok', END, cnt)
