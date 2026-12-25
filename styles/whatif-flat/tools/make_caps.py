# python tools/make_caps.py PROJECT [maxchars=18]  -> PROJECT/caps.json  [[start, end, "คำ"], ...]
# Splits every speech island (islands.json from asr.py) into Thai word-aligned phrases timed by visible character length.
# If PROJECT/script.txt exists, words come from script.txt (skipping [speaker tags]) for accurate Thai spelling.
import bisect
import difflib
import json
import os
import re
import sys

P = sys.argv[1]
MX = int(sys.argv[2]) if len(sys.argv) > 2 else 18

try:
    from pythainlp.tokenize import word_tokenize
    tok = lambda s: [w for w in word_tokenize(s, engine="newmm") if w.strip()]
except Exception:
    tok = lambda s: re.findall(r"\S+", s)

vis = lambda s: len(re.sub(r"[ัิ-ฺ็-๎\s]", "", s))
ISL = [x for x in json.load(open(os.path.join(P, "islands.json"), encoding="utf-8")) if x[2].strip()]
SC = os.path.join(P, "script.txt")

if os.path.exists(SC):
    lines = [l.strip() for l in open(SC, encoding="utf-8") if l.strip() and not l.strip().startswith("[")]
    words = [w for l in lines for w in tok(l.replace("…", " ")) if w.strip()]
    Sx = "".join(words)
    wb = [0]
    for w in words:
        wb.append(wb[-1] + len(w))
    A = ""
    cuts = []
    for x in ISL:
        A += re.sub(r"\s", "", x[2])
        cuts.append(len(A))
    mb = difflib.SequenceMatcher(None, A, Sx, autojunk=False).get_matching_blocks()

    def amap(i):
        for m in mb:
            if m.a == i and m.size >= 2:
                return m.b
        prev = (0, 0)
        for m in mb:
            if m.a <= i <= m.a + m.size:
                return m.b + (i - m.a)
            if m.a > i:
                pa, pb = prev
                return int(pb + (i - pa) * (m.b - pb) / max(1, m.a - pa))
            prev = (m.a + m.size, m.b + m.size)
        return len(Sx)

    pos = [0]
    for c in cuts[:-1]:
        q = amap(c)
        j = bisect.bisect_left(wb, q)
        j = min(range(max(0, j - 1), min(len(wb), j + 1)), key=lambda k: abs(wb[k] - q))
        pos.append(max(pos[-1], wb[j]))
    pos.append(len(Sx))
    ISL = [[x[0], x[1], Sx[pos[i]:pos[i + 1]]] for i, x in enumerate(ISL)]


def jn(a, b):
    if a and b and (a[-1].isascii() != b[0].isascii()) and (a[-1].isalnum() and b[0].isalnum()):
        return a + " " + b
    return a + b


out = []
for s, t, text in ISL:
    text = text.strip()
    if not text:
        continue
    words = tok(text)
    chunks = []
    cur = ""
    for w in words:
        if cur and vis(cur + w) > MX:
            chunks.append(cur)
            cur = w
        else:
            cur = jn(cur, w)
    if cur:
        chunks.append(cur)
    tot = sum(vis(c) for c in chunks) or 1
    a = s
    for c in chunks:
        b = a + (t - s) * vis(c) / tot
        c2 = re.sub(r"(\d)([\u0E00-\u0E7F])", r"\1 \2", re.sub(r"([\u0E00-\u0E7F])(\d)", r"\1 \2", c))
        out.append([round(a, 2), round(b, 2), c2])
        a = b

out_path = os.path.join(P, "caps.json")
json.dump(out, open(out_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
print(len(out), "captions ->", out_path)
