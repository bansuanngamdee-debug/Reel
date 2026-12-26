"""Programmatic anchor calibration for comic-health-en Western Blank-Face human sprites.
Handles BOTH fair/peach AND rich caramel-brown skin tones, empty glasses lens detection
(for doctor & elder), nose/chin bounds, and outputs anchors.json configured with
Western editorial eyeStyle: 'sclera' and blush: false.
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

CAST_DIR = Path(__file__).resolve().parent

CHAR_META = [
    ("doctor", "doctor.png", True),
    ("main_guy", "main_guy.png", False),
    ("main_woman", "main_woman.png", False),
    ("elder", "elder.png", True),
    ("teen", "teen.png", False),
    ("child", "child.png", False),
]


def find_face_skin(arr: np.ndarray):
    H, W, _ = arr.shape
    r = arr[:, :, 0].astype(int)
    g = arr[:, :, 1].astype(int)
    b = arr[:, :, 2].astype(int)
    a = arr[:, :, 3].astype(int)

    # Fair/peach OR warm caramel-brown skin tones (excluding cool blues, grays, pure hair browns)
    fair_skin = (a > 200) & (r > 185) & (g > 130) & (b > 95) & ((r - b) > 22) & ((r - g) > 8)
    caramel_skin = (a > 200) & (r > 115) & (r <= 215) & (g > 72) & (b > 42) & ((r - b) > 36) & ((r - g) > 16)
    skin = fair_skin | caramel_skin

    roi = np.zeros_like(skin)
    roi[int(0.12 * H):int(0.62 * H), int(0.18 * W):int(0.82 * W)] = skin[int(0.12 * H):int(0.62 * H), int(0.18 * W):int(0.82 * W)]
    eroded = ndimage.binary_erosion(roi, iterations=2)
    lbl, n = ndimage.label(eroded)
    best = None
    best_score = 0
    for i in range(1, n + 1):
        ys, xs = np.where(lbl == i)
        area = len(xs)
        if area < 4000:
            continue
        cy = float(ys.mean())
        cx = float(xs.mean())
        # Prefer large central face mass above y=0.56*H
        if cy < 0.56 * H and 0.25 * W < cx < 0.75 * W:
            score = area * (1.0 - abs(cx / W - 0.5))
            if score > best_score:
                best_score = score
                best = (xs, ys)
    if best is None:
        return None
    xs, ys = best
    return {
        "area": int(len(xs)),
        "x0": int(xs.min()), "x1": int(xs.max()),
        "y0": int(ys.min()), "y1": int(ys.max()),
        "cx": float(xs.mean()), "cy": float(ys.mean()),
    }


def find_glasses_lenses(arr: np.ndarray, face: dict):
    H, W, _ = arr.shape
    r = arr[:, :, 0].astype(int)
    g = arr[:, :, 1].astype(int)
    b = arr[:, :, 2].astype(int)
    a = arr[:, :, 3].astype(int)
    dark = (a > 190) & (r < 95) & (g < 85) & (b < 80)

    x0 = max(0, face["x0"] - 45)
    x1 = min(W, face["x1"] + 45)
    y0 = max(0, face["y0"] + int((face["y1"] - face["y0"]) * 0.10))
    y1 = min(H, face["y0"] + int((face["y1"] - face["y0"]) * 0.72))

    dark_roi = ndimage.binary_dilation(dark[y0:y1, x0:x1], iterations=2)
    lbl, n = ndimage.label(~dark_roi)
    comps = []
    rh, rw = dark_roi.shape
    for i in range(1, n + 1):
        ys, xs = np.where(lbl == i)
        if len(xs) < 1200 or len(xs) > 30000:
            continue
        if xs.min() == 0 or ys.min() == 0 or xs.max() == rw - 1 or ys.max() == rh - 1:
            continue
        fx = xs + x0
        fy = ys + y0
        bw = int(fx.max() - fx.min())
        bh = int(fy.max() - fy.min())
        ratio = bw / max(1, bh)
        if 0.65 <= ratio <= 1.75:
            comps.append({
                "area": int(len(xs)),
                "cx": float(fx.mean()),
                "cy": float(fy.mean()),
                "w": bw,
                "h": bh,
                "y0": int(fy.min()),
                "y1": int(fy.max()),
            })
    if len(comps) >= 2:
        by_area = sorted(comps, key=lambda c: -c["area"])[:6]
        best_pair = None
        best_score = -1
        for i in range(len(by_area)):
            for j in range(i + 1, len(by_area)):
                a_, b_ = sorted([by_area[i], by_area[j]], key=lambda c: c["cx"])
                dy = abs(a_["cy"] - b_["cy"])
                dx = abs(a_["cx"] - b_["cx"])
                size_ratio = min(a_["area"], b_["area"]) / max(a_["area"], b_["area"])
                if dx > 55 and dy < 48 and size_ratio > 0.50:
                    score = a_["area"] + b_["area"] - dy * 140
                    if score > best_score:
                        best_score = score
                        best_pair = (a_, b_)
        return best_pair
    return None


def find_nose_bounds(arr: np.ndarray, face: dict, eye_mid_x: float, eye_mid_y: float):
    H, W, _ = arr.shape
    r = arr[:, :, 0].astype(int)
    g = arr[:, :, 1].astype(int)
    b = arr[:, :, 2].astype(int)
    a = arr[:, :, 3].astype(int)
    dark = (a > 190) & (r < 95) & (g < 85) & (b < 80)
    nx0 = max(0, int(eye_mid_x - 65))
    nx1 = min(W, int(eye_mid_x + 65))
    ny0 = max(0, int(eye_mid_y + 18))
    ny1 = min(H, int(face["y1"] - 26))
    if ny1 <= ny0:
        return None
    ys, xs = np.where(dark[ny0:ny1, nx0:nx1])
    if len(ys) == 0:
        return None
    return {
        "y0": int(ys.min() + ny0),
        "y1": int(ys.max() + ny0),
        "cx": float(xs.mean() + nx0),
        "x0": int(xs.min() + nx0),
        "x1": int(xs.max() + nx0),
    }


def calibrate_one(path: Path, cid: str, has_glasses: bool) -> dict:
    im = Image.open(path).convert("RGBA")
    arr = np.array(im)
    H, W, _ = arr.shape
    alpha_min = int(arr[:, :, 3].min())
    face = find_face_skin(arr)
    if not face:
        raise RuntimeError(f"Could not locate face skin in {path.name}")

    fw = face["x1"] - face["x0"]
    fh = face["y1"] - face["y0"]
    lenses = find_glasses_lenses(arr, face) if has_glasses else None

    if lenses:
        L, R = lenses
        eye_mid_x = 0.5 * (L["cx"] + R["cx"])
        eye_mid_y = 0.5 * (L["cy"] + R["cy"])
        eye_gap = R["cx"] - L["cx"]
        avg_lw = 0.5 * (L["w"] + R["w"])
        avg_lh = 0.5 * (L["h"] + R["h"])
        eye_rx = avg_lw * 0.25
        eye_ry = avg_lh * 0.30
        rim_top_y = min(L["y0"], R["y0"])
        brow_y = (rim_top_y - eye_mid_y) - 20
        brow_w = avg_lw * 0.28
        method = "glasses_lenses"
    else:
        eye_mid_x = face["cx"]
        eye_mid_y = face["y0"] + fh * 0.44
        eye_gap = fw * 0.38
        eye_rx = fw * 0.088
        eye_ry = fw * 0.105
        brow_y = -eye_ry - 24
        brow_w = fw * 0.095
        method = "face_skin"

    nose = find_nose_bounds(arr, face, eye_mid_x, eye_mid_y)
    chin_y = face["y1"]
    if nose:
        mouth_y_abs = nose["y1"] + max(24, (chin_y - nose["y1"]) * 0.45)
        mouth_x_abs = (nose["cx"] - eye_mid_x) * 0.20
    else:
        mouth_y_abs = eye_mid_y + fh * 0.34
        mouth_x_abs = 0.0

    if mouth_y_abs > chin_y - 26:
        mouth_y_abs = chin_y - 32

    res = {
        "file": path.name,
        "width": W,
        "height": H,
        "alpha_min": alpha_min,
        "mode": "human",
        "ink": "#1F1C1A",
        "inkStyle": "hand_inked",
        "eyeStyle": "sclera",
        "blush": False,
        "hasGlasses": has_glasses,
        "eyeMidU": round(eye_mid_x / W, 4),
        "eyeMidV": round(eye_mid_y / H, 4),
        "eyeGapU": round(eye_gap / W, 4),
        "eyeRxU": round(eye_rx / W, 4),
        "eyeRyU": round(eye_ry / H, 4),
        "browYU": round(brow_y / H, 4),
        "browWU": round(brow_w / W, 4),
        "browThick": 1.38,
        "mouthXU": round(mouth_x_abs / W, 4),
        "mouthYU": round((mouth_y_abs - eye_mid_y) / H, 4),
        "mouthScale": round(max(0.75, min(1.15, fw / 270.0)), 3),
        "lwU": round(4.0 / W, 5),
        "_diag": {
            "method": method,
            "faceBox": [face["x0"], face["y0"], face["x1"], face["y1"]],
            "noseY": [nose["y0"], nose["y1"]] if nose else None,
            "noseX": [nose["x0"], nose["x1"]] if nose else None,
            "chinY": chin_y,
            "eyeMidPx": [round(eye_mid_x, 1), round(eye_mid_y, 1)],
            "eyeGapPx": round(eye_gap, 1),
            "mouthYPx": round(mouth_y_abs, 1),
            "lenses": lenses,
        },
    }
    return res


def main():
    cast_dir = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else CAST_DIR
    out = {}
    for cid, fn, has_glasses in CHAR_META:
        p = cast_dir / fn
        if not p.exists():
            print(f"[SKIP] missing {p}")
            continue
        info = calibrate_one(p, cid, has_glasses)
        d = info["_diag"]
        print(f"[CAL] {cid:11s} ({d['method']:14s}) face={d['faceBox']} eyeMid={d['eyeMidPx']} gap={d['eyeGapPx']} noseY={d['noseY']} mouthY={d['mouthYPx']} chinY={d['chinY']} alpha_min={info['alpha_min']}")
        out[cid] = info

    out_path = cast_dir / "anchors.json"
    out_path.write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"anchors -> {out_path}")


if __name__ == "__main__":
    main()
