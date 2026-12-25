"""AI Layered 2D Asset Generator for comic-toon (gemini-nano-banana-3, native RGBA cutouts).
Usage:
  python gen_assets.py <episode_dir> [asset_id ...] [--force] [--no-grid]

Reads <episode_dir>/assets_spec.json, generates PNGs into <episode_dir>/assets/,
supports reference chaining (`ref: "<asset_id>"`) for pixel-aligned pose swaps,
verifies transparency on cutout assets, writes assets_meta.json, and renders
calibration_grid.jpg with normalized 0.0..1.0 coordinate lines for anchor calibration.
"""
import argparse
import base64
import json
import os
import sys
import time
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[3]
ENV_FILE = ROOT / ".env"


def read_env_file() -> dict[str, str]:
    vals: dict[str, str] = {}
    if ENV_FILE.exists():
        for raw in ENV_FILE.read_text(encoding="utf-8").splitlines():
            line = raw.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            k = k.strip()
            v = v.strip().strip('"').strip("'")
            if k:
                vals[k] = v
    return vals


def load_api_key() -> str:
    for var in ("GEMINI_API_KEY", "GOOGLE_API_KEY"):
        val = os.environ.get(var, "").strip()
        if val:
            return val
    env_vals = read_env_file()
    for var in ("GEMINI_API_KEY", "GOOGLE_API_KEY"):
        val = env_vals.get(var, "").strip()
        if val and val != "your_gemini_api_key_here":
            return val
    return ""


def make_client(api_key: str):
    from google import genai
    return genai.Client(api_key=api_key, http_options={"api_version": "v1beta", "timeout": 300_000})


def extract_image_bytes(interaction) -> tuple[bytes, str]:
    out_img = getattr(interaction, "output_image", None)
    if out_img and getattr(out_img, "data", None):
        data = out_img.data
        raw = base64.b64decode(data) if isinstance(data, str) else bytes(data)
        return raw, getattr(out_img, "mime_type", "image/png") or "image/png"
    for step in getattr(interaction, "steps", None) or []:
        if getattr(step, "type", "") != "model_output":
            continue
        for item in getattr(step, "content", None) or []:
            if getattr(item, "type", "") == "image" and getattr(item, "data", None):
                data = item.data
                raw = base64.b64decode(data) if isinstance(data, str) else bytes(data)
                return raw, getattr(item, "mime_type", "image/png") or "image/png"
    raise RuntimeError(f"No image returned by model (status={getattr(interaction, 'status', '?')})")


def compute_meta(png_path: Path, expect_transparent: bool) -> dict:
    im = Image.open(png_path)
    w, h = im.size
    has_alpha = im.mode in ("RGBA", "LA")
    alpha_min = 255
    bbox_norm = [0.0, 0.0, 1.0, 1.0]
    if has_alpha:
        arr = np.array(im.convert("RGBA"))
        alpha = arr[:, :, 3]
        alpha_min = int(alpha.min())
        ys, xs = np.where(alpha > 20)
        if len(xs) > 0:
            bbox_norm = [
                round(float(xs.min()) / w, 4),
                round(float(ys.min()) / h, 4),
                round(float(xs.max() + 1) / w, 4),
                round(float(ys.max() + 1) / h, 4),
            ]
    return {
        "width": w,
        "height": h,
        "mode": im.mode,
        "alpha_min": alpha_min,
        "transparent_ok": (not expect_transparent) or (has_alpha and alpha_min < 20),
        "bbox_norm": bbox_norm,
    }


def make_checker(w: int, h: int, cell: int = 24) -> Image.Image:
    y, x = np.indices((h, w))
    grid = ((x // cell) + (y // cell)) % 2
    rgb = np.where(grid[:, :, None] == 0, 210, 236).astype(np.uint8)
    rgb = np.repeat(rgb, 3, axis=2)
    return Image.fromarray(rgb, mode="RGB")


def build_calibration_grid(assets_dir: Path, spec: dict, meta: dict):
    items = spec.get("assets", [])
    if not items:
        return
    cols = 4
    cell_w, cell_h = 420, 560
    pad = 16
    hdr_h = 40
    rows = (len(items) + cols - 1) // cols
    canvas = Image.new("RGB", (cols * (cell_w + pad) + pad, rows * (cell_h + hdr_h + pad) + pad), (28, 32, 38))
    draw = ImageDraw.Draw(canvas)

    for i, a in enumerate(items):
        fn = a["filename"]
        p = assets_dir / fn
        col = i % cols
        row = i // cols
        ox = pad + col * (cell_w + pad)
        oy = pad + row * (cell_h + hdr_h + pad)
        im_info = meta.get(a["id"], {})
        label = f"{a['id']}  ({im_info.get('width', '?')}x{im_info.get('height', '?')})"
        if a.get("transparent") and not im_info.get("transparent_ok", False):
            label += " [NO-ALPHA!]"
        draw.text((ox + 6, oy + 10), label, fill=(245, 248, 250))
        if not p.exists():
            draw.rectangle([ox, oy + hdr_h, ox + cell_w, oy + hdr_h + cell_h], outline=(200, 70, 70), width=2)
            draw.text((ox + 16, oy + hdr_h + 20), "MISSING", fill=(255, 100, 100))
            continue

        src = Image.open(p).convert("RGBA")
        sw, sh = src.size
        scale = min(cell_w / sw, cell_h / sh)
        nw, nh = max(1, int(sw * scale)), max(1, int(sh * scale))
        resized = src.resize((nw, nh), Image.LANCZOS)

        panel = make_checker(nw, nh, cell=18) if a.get("transparent") else Image.new("RGB", (nw, nh), (142, 210, 224))
        panel.paste(resized, (0, 0), resized)

        # Draw normalized 0.1 coordinate grid
        gd = ImageDraw.Draw(panel)
        for k in range(1, 10):
            gx = int(nw * k / 10)
            gy = int(nh * k / 10)
            is_mid = (k == 5)
            color = (255, 60, 60) if is_mid else (60, 120, 220)
            gd.line([(gx, 0), (gx, nh)], fill=color, width=2 if is_mid else 1)
            gd.line([(0, gy), (nw, gy)], fill=color, width=2 if is_mid else 1)
            if k % 2 == 0:
                gd.text((gx + 2, 2), f".{k}", fill=(255, 40, 40) if is_mid else (20, 20, 40))
                gd.text((2, gy + 2), f".{k}", fill=(255, 40, 40) if is_mid else (20, 20, 40))

        px = ox + (cell_w - nw) // 2
        py = oy + hdr_h + (cell_h - nh) // 2
        canvas.paste(panel, (px, py))
        draw.rectangle([px, py, px + nw, py + nh], outline=(230, 235, 240), width=1)

    out_path = assets_dir / "calibration_grid.jpg"
    canvas.save(out_path, quality=88)
    print(f"calibration_grid -> {out_path} ({canvas.size[0]}x{canvas.size[1]})")


def detect_channel_dir(ep: Path) -> Path | None:
    if ep.parent.name == "episodes" and (ep.parent.parent / "channel.json").exists():
        return ep.parent.parent
    pj_path = ep / "project.json"
    if pj_path.exists():
        try:
            data = json.loads(pj_path.read_text(encoding="utf-8"))
            ch = data.get("channel")
            if isinstance(ch, str) and ch.strip():
                candidate = ROOT / "channels" / ch.strip()
                if candidate.exists():
                    return candidate
        except Exception:
            pass
    return None


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser(description="Generate layered 2D cartoon assets via gemini-nano-banana-3")
    ap.add_argument("episode", help="Episode directory containing assets_spec.json")
    ap.add_argument("only", nargs="*", help="Optional asset IDs to generate")
    ap.add_argument("--out-dir", help="Optional output directory (default: <episode>/assets)")
    ap.add_argument("--force", action="store_true", help="Regenerate even if PNG already exists")
    ap.add_argument("--no-grid", action="store_true", help="Skip calibration_grid.jpg")
    args = ap.parse_args()

    ep = Path(args.episode).resolve()
    spec_path = ep / "assets_spec.json"
    if not spec_path.exists():
        sys.exit(f"Missing {spec_path}")
    spec = json.loads(spec_path.read_text(encoding="utf-8"))
    model = spec.get("model", "gemini-nano-banana-3")
    style_prefix = spec.get("style_prefix", "").strip()
    assets_dir = Path(args.out_dir).resolve() if args.out_dir else (ep / "assets")
    style_assets_dir = Path(__file__).resolve().parents[1] / "assets"
    channel_dir = detect_channel_dir(ep)
    channel_assets_dir = (channel_dir / "assets") if channel_dir else None
    assets_dir.mkdir(parents=True, exist_ok=True)
    meta_path = assets_dir / "assets_meta.json"
    meta = json.loads(meta_path.read_text(encoding="utf-8")) if meta_path.exists() else {}

    only_set = set(args.only) if args.only else None
    id_map = {a["id"]: a for a in spec.get("assets", [])}
    to_run = []
    for a in spec.get("assets", []):
        if only_set and a["id"] not in only_set:
            continue
        out_png = assets_dir / a["filename"]
        if out_png.exists() and not args.force and not only_set:
            meta[a["id"]] = compute_meta(out_png, bool(a.get("transparent", False)))
            continue
        to_run.append(a)

    if to_run:
        api_key = load_api_key()
        if not api_key:
            sys.exit(
                "GEMINI_API_KEY is not set.\n"
                "Set GEMINI_API_KEY in environment or G:\\Reel\\.env"
            )
        client = make_client(api_key)

        for a in to_run:
            aid = a["id"]
            out_png = assets_dir / a["filename"]
            prompt_parts = []
            raw_refs = a.get("ref")
            ref_list = raw_refs if isinstance(raw_refs, list) else ([raw_refs] if raw_refs else [])
            for ref_id in ref_list:
                if ref_id.startswith("style:"):
                    ref_path = style_assets_dir / ref_id[6:]
                elif ref_id.startswith("channel:"):
                    if channel_assets_dir is None:
                        sys.exit(f"Asset '{aid}' references '{ref_id}', but episode is not inside a channel.")
                    ref_path = channel_assets_dir / ref_id[8:]
                else:
                    ref_spec = id_map.get(ref_id)
                    ref_path = assets_dir / (ref_spec["filename"] if ref_spec else ref_id)
                if not ref_path.exists():
                    sys.exit(f"Asset '{aid}' references '{ref_id}', but {ref_path} does not exist yet.")
                ref_b64 = base64.b64encode(ref_path.read_bytes()).decode("ascii")
                prompt_parts.append({
                    "type": "image",
                    "mime_type": "image/png",
                    "data": ref_b64,
                })
            full_prompt = f"{style_prefix}\n\n{a['prompt']}" if style_prefix else a["prompt"]
            prompt_parts.append({"type": "text", "text": full_prompt})

            resp_fmt = {
                "type": "image",
                "mime_type": "image/png",
                "aspect_ratio": a.get("aspect_ratio", "1:1"),
                "image_size": a.get("image_size", "1K"),
            }
            if a.get("transparent", False):
                resp_fmt["background"] = "transparent"

            print(f"[GEN] {aid} -> {a['filename']} ({resp_fmt['aspect_ratio']}, {resp_fmt['image_size']}, transparent={bool(a.get('transparent'))}, ref={a.get('ref')})", flush=True)
            t0 = time.time()
            last_err = None
            raw_bytes = None
            for attempt in range(1, 3):
                try:
                    interaction = client.interactions.create(
                        model=model,
                        input=prompt_parts if len(prompt_parts) > 1 else full_prompt,
                        response_modalities=["text", "image"],
                        generation_config={"thinking_level": a.get("thinking_level", "medium")},
                        response_format=resp_fmt,
                    )
                    raw_bytes, _ = extract_image_bytes(interaction)
                    break
                except Exception as exc:
                    last_err = exc
                    print(f"  [WARN] attempt {attempt}/2 failed: {exc}", flush=True)
                    if attempt < 2:
                        time.sleep(2.5)
            if raw_bytes is None:
                sys.exit(f"FAILED generating {aid}: {last_err}")

            out_png.write_bytes(raw_bytes)
            info = compute_meta(out_png, bool(a.get("transparent", False)))
            meta[aid] = info
            status = "OK" if info["transparent_ok"] else "WARN-NO-ALPHA"
            print(f"  [{status}] {info['width']}x{info['height']} mode={info['mode']} alpha_min={info['alpha_min']} ({time.time() - t0:.1f}s)", flush=True)

    meta_path.write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"meta -> {meta_path}")
    if not args.no_grid:
        build_calibration_grid(assets_dir, spec, meta)


if __name__ == "__main__":
    main()
