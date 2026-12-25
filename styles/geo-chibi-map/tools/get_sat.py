# python3 tools/get_sat.py PROJECT NAME TILEZOOM L0 B0 L1 B1 [base]
#   stitches Esri World Imagery tiles of the box at TILEZOOM into PROJECT/sat/NAME.jpg and adds it to media.json "sat"
#   (exact tile-aligned bbox). The layer is sharp at camera zoom TILEZOOM-2 and fades in from TILEZOOM-4 (lib.js drawSat);
#   pass "base" for the first, always-visible layer. Example set (Bangkok): 8 base [92,2,112,24], 11 [98.8,12.4,102.2,16.2],
#   14 [100.25,13.45,100.85,14.05], 17 [100.47,13.73,100.53,13.77] (old-town close-up).
#   The cloud often blocks Esri -> run it on your own computer. Keep the credit "ภาพดาวเทียม: Esri World Imagery" on screen.
import sys, os, math, json, io, urllib.request
from PIL import Image
P, NAME, Z = sys.argv[1], sys.argv[2], int(sys.argv[3]); L0, B0, L1, B1 = map(float, sys.argv[4:8]); SHOW = 0 if (len(sys.argv) > 8 and sys.argv[8] == 'base') else Z - 2
def tx(lon, z): return (lon + 180) / 360 * 2 ** z
def ty(lat, z): s = math.sin(math.radians(lat)); return (.5 - math.log((1 + s) / (1 - s)) / (4 * math.pi)) * 2 ** z
x0, x1 = int(tx(L0, Z)), int(tx(L1, Z)); y0, y1 = int(ty(B1, Z)), int(ty(B0, Z)); n = (x1 - x0 + 1) * (y1 - y0 + 1)
if n > 900: sys.exit(f'{n} tiles is too many: shrink the box or lower the zoom')
im = Image.new('RGB', ((x1 - x0 + 1) * 256, (y1 - y0 + 1) * 256))
for y in range(y0, y1 + 1):
    for x in range(x0, x1 + 1):
        u = f'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{Z}/{y}/{x}'
        d = urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=30).read(); im.paste(Image.open(io.BytesIO(d)).convert('RGB'), ((x - x0) * 256, (y - y0) * 256))
    print('row', y - y0 + 1, '/', y1 - y0 + 1)
def lon(x, z): return x / 2 ** z * 360 - 180
def lat(y, z): return math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * y / 2 ** z))))
bb = [round(lon(x0, Z), 6), round(lat(y1 + 1, Z), 6), round(lon(x1 + 1, Z), 6), round(lat(y0, Z), 6)]
os.makedirs(os.path.join(P, 'sat'), exist_ok=True); im.save(os.path.join(P, 'sat', NAME + '.jpg'), quality=88)
mf = os.path.join(P, 'media.json'); M = json.load(open(mf)) if os.path.exists(mf) else {}
M['sat'] = [s for s in M.get('sat', []) if s['src'] != f'sat/{NAME}.jpg'] + [{'src': f'sat/{NAME}.jpg', 'bb': bb, 'z': SHOW}]; M['sat'].sort(key=lambda s: s['z'])
json.dump(M, open(mf, 'w'), ensure_ascii=False, indent=1); print('saved', NAME, im.size, bb)
