# python3 tools/prepare_map.py PROJECT  -> PROJECT/geo.json (rivers, countries, focus province 'bkk', all 77 provinces 'prov')
#                                          + PROJECT/img/parch_wide.jpg, parch.jpg (self-rendered parchment maps) + media.json parch boxes
# project.json keys: "parch_wide": [L0,L1,B0,B1] (big, low detail), "parch": [L0,L1,B0,B1] (detail), "rivers_bbox": [L0,B0,L1,B1],
#   "focus": "กรุงเทพมหานคร" (province full Thai name, becomes GEO.bkk), "highlight_country": "Thailand"
# Natural Earth 10m data downloads once (GitHub raw) to ~/.geo-chibi/ne ; Thai provinces are bundled in data/provinces.geojson.
import os, sys, json, math, urllib.request
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from shapely.geometry import shape, box, mapping
from scipy.ndimage import gaussian_filter
SK = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); P = os.path.abspath(sys.argv[1]); PJ = json.load(open(os.path.join(P, 'project.json'), encoding='utf-8'))
NE = os.path.abspath(os.path.join(SK, '..', '..', 'shared', 'cache', 'ne')); os.makedirs(NE, exist_ok=True)
def ne(name):
    f = os.path.join(NE, name + '.geojson')
    if not os.path.exists(f): print('download', name); urllib.request.urlretrieve(f'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/{name}.geojson', f)
    return json.load(open(f, encoding='utf-8'))
CO = ne('ne_10m_admin_0_countries'); RV = ne('ne_10m_rivers_lake_centerlines')
HL = PJ.get('highlight_country', 'Thailand')
def parch(L0, L1, B0, B1, Wd, out, bw):
    my = lambda lat: math.log(math.tan(math.pi / 4 + math.radians(lat) / 2))
    X = lambda lon: (lon - L0) / (L1 - L0) * Wd; H = int(Wd * (my(B1) - my(B0)) / math.radians(L1 - L0)); Y = lambda lat: (my(B1) - my(lat)) / (my(B1) - my(B0)) * H
    rng = np.random.default_rng(3); noise = lambda sig: gaussian_filter(rng.standard_normal((H, Wd)), sig)
    k = Wd / 3600 * (14 / (L1 - L0)); n = noise(40 * k) * .6 + noise(8 * k) * .3 + noise(1.5) * .15; n = (n - n.mean()) / n.std()
    sea = np.array([93, 134, 137], float); land = np.array([196, 178, 132], float); siam = np.array([205, 150, 85], float)
    R = box(L0 - 1, B0 - 1, L1 + 1, B1 + 1); mL = Image.new('L', (Wd, H), 0); mT = Image.new('L', (Wd, H), 0); dL = ImageDraw.Draw(mL); dT = ImageDraw.Draw(mT); borders = []
    for f in CO['features']:
        g = shape(f['geometry'])
        if not g.intersects(R): continue
        g = g.intersection(R)
        for p in (list(g.geoms) if hasattr(g, 'geoms') else [g]):
            if p.geom_type != 'Polygon': continue
            pts = [(X(x), Y(y)) for x, y in p.exterior.coords]; dL.polygon(pts, fill=255)
            if f['properties']['ADMIN'] == HL: dT.polygon(pts, fill=255)
            borders.append(pts)
    mLa = np.asarray(mL.filter(ImageFilter.GaussianBlur(1.2)), float)[..., None] / 255; mTa = np.asarray(mT.filter(ImageFilter.GaussianBlur(1.2)), float)[..., None] / 255
    base = sea * (1 - mLa) + land * mLa; base = base * (1 - mTa * .55) + siam * (mTa * .55)
    cg = gaussian_filter(mLa[..., 0], 18 * k); base += (np.clip(cg, 0, .5) * (1 - mLa[..., 0]))[..., None] * np.array([60, 50, 30]); base *= (1 + n[..., None] * .07)
    img = Image.fromarray(np.clip(base, 0, 255).astype(np.uint8)); dr = ImageDraw.Draw(img, 'RGBA')
    for lon in range(int(L0), int(L1) + 1, 2): dr.line([(X(lon), 0), (X(lon), H)], fill=(60, 45, 25, 40), width=2)
    for lat in range(int(B0) // 2 * 2, int(B1) + 1, 2): dr.line([(0, Y(lat)), (Wd, Y(lat))], fill=(60, 45, 25, 40), width=2)
    for pts in borders: dr.line(pts + [pts[0]], fill=(70, 45, 25, 170), width=max(1, int(round(bw))))
    img.save(out, quality=90); print(out, Wd, H)
os.makedirs(os.path.join(P, 'img'), exist_ok=True)
pw = PJ.get('parch_wide', [80, 122, -8, 34]); pd = PJ.get('parch', [95, 106.5, 8, 21])
parch(*pw, 3000, os.path.join(P, 'img', 'parch_wide.jpg'), 2); parch(*pd, 4000, os.path.join(P, 'img', 'parch.jpg'), 4)
M = json.load(open(os.path.join(P, 'media.json'), encoding='utf-8')) if os.path.exists(os.path.join(P, 'media.json')) else {}
M['parch_wide'] = [pw[0], pw[2], pw[1], pw[3]]; M['parch'] = [pd[0], pd[2], pd[1], pd[3]]; json.dump(M, open(os.path.join(P, 'media.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
# geo.json
def rd(g, d=4):
    if isinstance(g, (list, tuple)):
        if g and isinstance(g[0], (int, float)): return [round(g[0], d), round(g[1], d)]
        return [rd(x, d) for x in g]
    return g
rb = PJ.get('rivers_bbox', [97, 12, 102.5, 21]); RB = box(*rb); RR = box(rb[0] - 7, rb[1] - 12, rb[2] + 12, rb[3] + 5)
rivers = []
for f in RV['features']:
    g = shape(f['geometry'])
    if g.intersects(RB): rivers.append({'name': f['properties'].get('name') or '', 'g': rd(mapping(g.intersection(RR))['coordinates'])})
cs = []
for f in CO['features']:
    g = shape(f['geometry'])
    if g.intersects(RR): g = g.intersection(RR).simplify(.01); cs.append({'name': f['properties']['ADMIN'], 'g': rd(mapping(g)['coordinates'], 3), 't': mapping(g)['type']})
PV = json.load(open(os.path.join(SK, 'data', 'provinces.geojson'), encoding='utf-8')); SH = {'กรุงเทพมหานคร': 'กรุงเทพฯ', 'พระนครศรีอยุธยา': 'อยุธยา'}
feats = [(f['properties']['pro_th'], f['properties']['pro_en'], shape(f['geometry']).buffer(0)) for f in PV['features']]
n = len(feats); adj = {i: set() for i in range(n)}
for i in range(n):
    for j in range(i + 1, n):
        if feats[i][2].buffer(.01).intersects(feats[j][2]): adj[i].add(j); adj[j].add(i)
col = {}
for i in sorted(range(n), key=lambda i: -len(adj[i])):
    used = {col[j] for j in adj[i] if j in col}; col[i] = min([k for k in range(7) if k not in used], key=lambda k: sum(1 for v in col.values() if v == k))
prov = []; focus = None
for i, (th, en, g) in enumerate(feats):
    tol = .0015 if g.area < .2 else .004; m = mapping(g.simplify(tol, preserve_topology=True))
    coords = [[rd(m['coordinates'][0])]] if m['type'] == 'Polygon' else [[rd(pl[0])] for pl in m['coordinates']]
    coords = [pc for pc in coords if len(pc[0]) > 4]; lp = g.centroid if g.contains(g.centroid) else g.representative_point(); bb = g.bounds
    prov.append({'th': SH.get(th, th), 'full': th, 'en': en, 'g': coords, 'c': [round(lp.x, 4), round(lp.y, 4)], 'bb': [round(v, 3) for v in bb], 'col': col[i], 'area': round(g.area, 4)})
    if th == PJ.get('focus', 'กรุงเทพมหานคร'): fg = g.simplify(.0005); focus = {'t': mapping(fg)['type'], 'g': rd(mapping(fg)['coordinates'], 5)}
json.dump({'rivers': rivers, 'countries': cs, 'bkk': focus, 'prov': prov}, open(os.path.join(P, 'geo.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('geo.json:', len(rivers), 'river parts,', len(prov), 'provinces, rivers named:', sorted({r['name'] for r in rivers if r['name']}))
