#!/usr/bin/env python3
"""Green-screen (#00FF00) keyer for Flow assets.
usage: key.py <src_dir> <eng_flow_dir>
  images  C01-F.png / P06a.png ...  -> <eng_flow_dir>/<ID>.png (RGBA, trimmed, max 900 px tall)
  videos  V02.mp4 ... (green)       -> <eng_flow_dir>/<ID>/0000.png ... (RGBA, union-trimmed, 30 fps)
  BG*.png / V01.mp4 (no green)      -> copied / frames as jpg
writes <eng_flow_dir>/manifest.json
"""
import sys, os, json, subprocess, glob, shutil
import numpy as np
from PIL import Image, ImageFilter

def key_rgba(a):
    a = a.astype(np.float32) / 255
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    dom = g - np.maximum(r, b)                      # green dominance
    alpha = 1 - np.clip((dom - .08) / (.32 - .08), 0, 1)
    # despill: clamp green to the max of r/b where there is any green cast
    g2 = np.where(dom > 0, np.maximum(r, b) + np.clip(dom, 0, None) * .15, g)
    out = np.dstack([r, np.minimum(g, g2), b, alpha])
    im = Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8), 'RGBA')
    al = im.getchannel('A').filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.7))
    im.putalpha(al)
    return im

def is_green_bg(im):
    a = np.asarray(im.convert('RGB')).astype(int)
    edge = np.concatenate([a[:8].reshape(-1, 3), a[-8:].reshape(-1, 3), a[:, :8].reshape(-1, 3), a[:, -8:].reshape(-1, 3)])
    g = (edge[:, 1] - np.maximum(edge[:, 0], edge[:, 2]) > 60).mean()
    return g > .5

def bbox(im, pad=6):
    bb = im.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox()
    if not bb: return (0, 0, im.width, im.height)
    return (max(0, bb[0] - pad), max(0, bb[1] - pad), min(im.width, bb[2] + pad), min(im.height, bb[3] + pad))

def fit(im, maxh=900):
    if im.height > maxh: im = im.resize((round(im.width * maxh / im.height), maxh), Image.LANCZOS)
    return im

src, dst = sys.argv[1], sys.argv[2]
os.makedirs(dst, exist_ok=True)
man = {}
for f in sorted(glob.glob(os.path.join(src, '*'))):
    base, ext = os.path.splitext(os.path.basename(f)); ext = ext.lower(); ID = base.split(' ')[0].split('_')[0]
    if ext in ('.png', '.jpg', '.jpeg', '.webp'):
        im = Image.open(f).convert('RGB')
        if ID.startswith('BG') or not is_green_bg(im):
            im.save(os.path.join(dst, ID + '.jpg'), quality=92); man[ID] = {'type': 'bg', 'w': im.width, 'h': im.height}; print(ID, 'bg'); continue
        k = key_rgba(np.asarray(im)); k = fit(k.crop(bbox(k)))
        k.save(os.path.join(dst, ID + '.png')); man[ID] = {'type': 'img', 'w': k.width, 'h': k.height}; print(ID, k.size)
    elif ext in ('.mp4', '.mov', '.webm'):
        tmp = os.path.join(dst, '_tmp_' + ID); shutil.rmtree(tmp, ignore_errors=True); os.makedirs(tmp)
        subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-vf', 'fps=30,scale=-2:1280', os.path.join(tmp, '%04d.png')], check=True)
        frames = sorted(glob.glob(os.path.join(tmp, '*.png')))
        first = Image.open(frames[0]).convert('RGB')
        od = os.path.join(dst, ID); shutil.rmtree(od, ignore_errors=True); os.makedirs(od)
        if not is_green_bg(first):            # full-frame video (V01 hall)
            for i, fr in enumerate(frames): Image.open(fr).convert('RGB').save(os.path.join(od, f'{i:04d}.jpg'), quality=90)
            man[ID] = {'type': 'vbg', 'n': len(frames), 'fps': 30, 'w': first.width, 'h': first.height}
        else:
            keyed = [key_rgba(np.asarray(Image.open(fr).convert('RGB'))) for fr in frames]
            bbs = [bbox(k) for k in keyed]; U = (min(b[0] for b in bbs), min(b[1] for b in bbs), max(b[2] for b in bbs), max(b[3] for b in bbs))
            for i, k in enumerate(keyed): fit(k.crop(U)).save(os.path.join(od, f'{i:04d}.png'))
            w, h = fit(keyed[0].crop(U)).size
            man[ID] = {'type': 'vspr', 'n': len(frames), 'fps': 30, 'w': w, 'h': h}
        shutil.rmtree(tmp); print(ID, man[ID])
json.dump(man, open(os.path.join(dst, 'manifest.json'), 'w'), indent=1)
print(len(man), 'assets')
