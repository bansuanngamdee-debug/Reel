"""python3 tools/draft_tl.py <episode> [chars_per_sec=13]  - PLACEHOLDER timeline.json from lines.json (no VO yet), so shots.js
can be blocked out and look-tested before the voice exists. Each line lasts len(thai chars)/cps s, gap 0.18 s, keywords coloured
like build_tl.py. Replace it with the real one (tools/build_tl.py) as soon as the VO is made - never render a final on a draft."""
import json, os, sys, re
EP = os.path.abspath(sys.argv[1]); CPS = float(sys.argv[2]) if len(sys.argv) > 2 else 13
C = json.load(open(os.path.join(EP, 'lines.json'), encoding='utf-8'))
KW = sorted([(k, c) for c in 'ymg' for k in C.get('keywords', {}).get(c, [])], key=lambda x: -len(x[0]))
t = C.get('lead', .12); lines = []; caps = []
for ph in C['phrases']:
    parts = ph.split('|'); text = ' '.join(parts); s0 = t
    for p in parts:
        d = max(.6, len(p.replace(' ', '')) / CPS); raw = p.replace(' ', ''); col = [''] * len(raw)
        for kw, c in KW:
            k = kw.replace(' ', '')
            for m in re.finditer(re.escape(k), raw):
                if all(not col[q] for q in range(m.start(), m.end())):
                    for q in range(m.start(), m.end()): col[q] = c
        runs = []
        for ch, c in zip(raw, col):
            if runs and runs[-1]['c'] == c: runs[-1]['t'] += ch
            else: runs.append({'t': ch, 'c': c})
        caps.append({'s': round(t - .03, 3), 'e': round(t + d, 3), 'runs': runs}); t += d
    lines.append({'s': round(s0, 3), 'e': round(t, 3), 'text': text}); t += .18
for i in range(len(caps) - 1): caps[i]['e'] = round(min(caps[i + 1]['s'], caps[i]['e'] + .3), 3)
caps[-1]['e'] = round(caps[-1]['e'] + .8, 3)
end = round(lines[-1]['e'] + C.get('tail', 2.2), 2)
json.dump({'lines': lines, 'caps': caps, 'end': end, 'END': end, 'draft': True}, open(os.path.join(EP, 'timeline.json'), 'w', encoding='utf-8'), ensure_ascii=False)
print('DRAFT timeline (no VO):', len(lines), 'lines', len(caps), 'caps, END', end)
for i, l in enumerate(lines): print(f'L{i + 1:02d}', l['s'], l['e'], l['text'])
