import sys, os, json, glob
import numpy as np
from PIL import Image, ImageFilter
src, dst = sys.argv[1], sys.argv[2]; os.makedirs(dst, exist_ok=True)
mp = os.path.join(dst, 'manifest.json'); man = json.load(open(mp)) if os.path.exists(mp) else {}
for f in sorted(glob.glob(src + '/*.png')):
    ID = os.path.basename(f)[:-4]; im = Image.open(f).convert('RGBA')
    a = im.getchannel('A'); bb = a.getbbox(); im = im.crop((max(0,bb[0]-20), max(0,bb[1]-20), min(im.width,bb[2]+20), min(im.height,bb[3]+20))); a = im.getchannel('A')
    th = a.point(lambda v: 255 if v > 40 else 0)
    ol = th.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(.8))
    ink = Image.new('RGBA', im.size, (43, 27, 16, 255)); ink.putalpha(ol)
    out = Image.alpha_composite(ink, im)
    out.save(os.path.join(dst, ID + '.png')); man[ID] = {'type': 'img', 'w': out.width, 'h': out.height}; print(ID, out.size)
json.dump(man, open(mp, 'w'), indent=1)
