"""python3 tools/covers.py <episode> "<title>" - TWO cover versions (1080x1920 JPG) -> final/ปก <title> 1.jpg, ปก <title> 2.jpg,
covers-preview.jpg. Backgrounds: build/cover0.jpg + cover1.jpg (render.js cover = the episode's cover(v) poses, no text) or, if the
episode has no cover(v), caption-free stills at 30 % / 70 % of END. Text from project.json "cover": [[line1, BIG GOLD line, line3, y], x2]
(white thick-stroke + gold like the captions). Keep text inside y 200-1300 (away from the bottom UI and the right-edge buttons).
Covers are separate images: never a title card inside the video."""
import sys, os, json, subprocess
from PIL import Image, ImageDraw, ImageFont
H = os.path.dirname(os.path.abspath(__file__)); ENG = os.path.join(H, '..', 'engine')
EP = os.path.abspath(sys.argv[1]); title = sys.argv[2]; B = os.path.join(EP, 'build'); F = os.path.join(EP, 'final'); os.makedirs(F, exist_ok=True); os.makedirs(B, exist_ok=True)
P = json.load(open(os.path.join(EP, 'project.json'), encoding='utf-8'))
FONT = os.path.abspath(os.path.join(H, '..', '..', '..', 'shared', 'fonts', 'Anuphan.ttf'))
def font(sz):
    f = ImageFont.truetype(FONT, sz)
    try: f.set_variation_by_axes([700])
    except Exception: pass
    return f
def txt(D, xy, s, f, fill, stroke=14):
    D.text((xy[0], xy[1] + 7), s, font=f, fill=(0, 0, 0, 120), anchor='mm', stroke_width=stroke, stroke_fill=(0, 0, 0, 120))
    D.text(xy, s, font=f, fill=fill, anchor='mm', stroke_width=stroke, stroke_fill='#0d0b0c')
bgs = [os.path.join(B, f'cover{v}.jpg') for v in (0, 1)]
subprocess.run(['node', 'render.js', 'cover', B], cwd=ENG, env={**os.environ, 'EP': EP}, capture_output=True)
if not all(os.path.exists(b) for b in bgs):
    END = json.load(open(os.path.join(EP, 'timeline.json'), encoding='utf-8'))['END']; ts = [round(END * .3, 2), round(END * .7, 2)]
    subprocess.run(['node', 'render.js', 'stills', B] + [str(t) for t in ts], cwd=ENG, env={**os.environ, 'EP': EP, 'Q': 'nocap=1'}, capture_output=True)
    for v, t in enumerate(ts): os.replace(os.path.join(B, f't{t:.2f}.jpg'), bgs[v])
C = P.get('cover') or [[title, '', '', 260], [title, '', '', 320]]
outs = []
for v, (l1, l2, l3, y0) in enumerate(C[:2]):
    im = Image.open(bgs[v]).convert('RGBA'); D = ImageDraw.Draw(im)
    def fit(s, sz):
        f = font(sz)
        while D.textlength(s, font=f) > 940 and sz > 40: sz -= 4; f = font(sz)
        return f
    if l1: txt(D, (540, y0), l1, fit(l1, 92), '#ffffff')
    if l2: txt(D, (540, y0 + 150), l2, fit(l2, 150), '#F5C431', 18)
    if l3: txt(D, (540, y0 + 300), l3, fit(l3, 84), '#ffffff')
    o = os.path.join(F, f'ปก {title} {v + 1}.jpg'); im.convert('RGB').save(o, quality=93); outs.append(o)
a, b = [Image.open(o).resize((540, 960)) for o in outs]
pv = Image.new('RGB', (1100, 960), 'white'); pv.paste(a, (0, 0)); pv.paste(b, (560, 0)); pv.save(os.path.join(F, 'covers-preview.jpg'), quality=88)
print('covers ->', outs)
