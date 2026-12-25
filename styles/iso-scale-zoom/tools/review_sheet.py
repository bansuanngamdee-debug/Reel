"""python3 tools/review_sheet.py <video> <out.jpg> [fps=1] - 1 frame per second, 10 per row, labelled m:ss, red line at 62 % of the
height (captions must never sit below it). Check: captions zone, labels tracking, outlines visible, no eye-level shot, no frozen
stretch > 3 s, no watermark."""
import sys, subprocess, glob, shutil, tempfile
from PIL import Image, ImageDraw
src, out = sys.argv[1], sys.argv[2]; fps = float(sys.argv[3]) if len(sys.argv) > 3 else 1
tmp = tempfile.mkdtemp(); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-vf', f'fps={fps},scale=180:320', f'{tmp}/f%03d.jpg'], check=True)
fs = sorted(glob.glob(f'{tmp}/f*.jpg')); c = 10; r = (len(fs) + c - 1) // c; o = Image.new('RGB', (180 * c, 340 * r), 'white'); D = ImageDraw.Draw(o)
for i, f in enumerate(fs):
    x, y = (i % c) * 180, (i // c) * 340; o.paste(Image.open(f), (x, y + 20)); s = i / fps
    D.text((x + 4, y + 4), f'{int(s // 60)}:{s % 60:04.1f}' if fps != 1 else f'{int(s // 60)}:{int(s % 60):02d}', fill='black'); D.line([(x, y + 20 + int(320 * .62)), (x + 180, y + 20 + int(320 * .62))], fill=(255, 0, 0))
o.save(out, quality=88); shutil.rmtree(tmp); print(out, o.size)
