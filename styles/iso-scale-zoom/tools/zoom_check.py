"""python3 tools/zoom_check.py <episode> [out.jpg] [fps=4] - the scale-zoom QA sheet: frames of out/full.mp4 at `fps` across the
zoom-in and the reverse zoom-out (times from build/zoom.json, written by audio.py / render.js cues), time-stamped.
Check: macro object at real proportion first; ONE continuous move (no cut, no jump in size); the inner detail starts as tiny dots
and grows steadily; no grid moire, no seams or empty edges in the far field; extra props enter only after the cells read; the way
out ends on exactly the first frame."""
import sys, os, json, subprocess, glob, shutil, tempfile
from PIL import Image, ImageDraw
EP = os.path.abspath(sys.argv[1]); out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(EP, 'qa', 'zoom-check.jpg'); fps = float(sys.argv[3]) if len(sys.argv) > 3 else 4
os.makedirs(os.path.dirname(out), exist_ok=True)
Z = json.load(open(os.path.join(EP, 'build', 'zoom.json'))); src = os.path.join(EP, 'out', 'full.mp4')
off = float(open(os.path.join(EP, 'out', 'full.offset')).read()) if os.path.exists(os.path.join(EP, 'out', 'full.offset')) else 0
dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', src], capture_output=True, text=True).stdout)
spans = [(max(0, Z['in'][0] - 0.5), Z['in'][1] + 0.3), (Z['out'][0] - 0.3, Z['out'][1])]
tmp = tempfile.mkdtemp(); ims = []
for a, b in spans:
    a, b = max(a, off), min(b, off + dur)
    if b <= a: continue
    k = 0; t = a
    while t <= b:
        f = f'{tmp}/z{len(ims):03d}.jpg'; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{t - off:.3f}', '-i', src, '-frames:v', '1', '-vf', 'scale=180:320', f], check=True)
        if os.path.exists(f): ims.append((t, f))
        t += 1 / fps
if not ims: sys.exit('zoom range not inside out/full.mp4')
c = 10; r = (len(ims) + c - 1) // c; o = Image.new('RGB', (180 * c, 340 * r), 'white'); D = ImageDraw.Draw(o)
for i, (t, f) in enumerate(ims): x, y = (i % c) * 180, (i // c) * 340; o.paste(Image.open(f), (x, y + 20)); D.text((x + 4, y + 4), f'{t:.2f}s', fill='black')
o.save(out, quality=88); shutil.rmtree(tmp); print(out, len(ims), 'frames', spans)
