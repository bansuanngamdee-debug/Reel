"""python3 tools/sheet.py <dir of t<sec>.jpg> <out.jpg> [cols=6] - contact sheet of stills, time-stamped, red line at 62 % (lowest caption)."""
import sys, glob, os
from PIL import Image, ImageDraw
d, o = sys.argv[1], sys.argv[2]; c = int(sys.argv[3]) if len(sys.argv) > 3 else 6
fs = sorted(glob.glob(d + '/*.jpg'), key=lambda f: (float(os.path.basename(f)[1:-4]) if os.path.basename(f)[1:-4].replace('.', '').isdigit() else 0, f))
w, h = 270, 480; r = (len(fs) + c - 1) // c; S = Image.new('RGB', (w * c, (h + 24) * r), 'white'); D = ImageDraw.Draw(S)
for i, f in enumerate(fs):
    x, y = (i % c) * w, (i // c) * (h + 24); S.paste(Image.open(f).convert('RGB').resize((w, h)), (x, y + 24))
    D.text((x + 6, y + 5), os.path.basename(f)[:-4], fill='black'); D.line([(x, y + 24 + int(h * .62)), (x + w, y + 24 + int(h * .62))], fill=(255, 0, 0))
S.save(o, quality=88); print(o, S.size)
