"""Safe Portable Blender (Drive D) runner for optional whatif-flat 2.5D background plates.
Usage:
  python render_blender_plate.py <blender_script.py> <output_prefix_on_non_C_drive> [shot]

Enforces Drive D portable Blender rules:
  - Uses D:\\Blender Foundation\\Blender 5.3\\blender.exe
  - Sets TEMP/TMP to D:\\Blender Foundation\\Temp
  - Refuses any output path on drive C:
"""
import os
import subprocess
import sys
from pathlib import Path

BLENDER_EXE = Path(r"D:\Blender Foundation\Blender 5.3\blender.exe")
BLENDER_TEMP = Path(r"D:\Blender Foundation\Temp")


def main():
    if len(sys.argv) < 3:
        sys.exit("Usage: python render_blender_plate.py <script.py> <output_prefix> [shot]")
    script = Path(sys.argv[1]).resolve()
    out_prefix = Path(sys.argv[2]).resolve()
    shot = sys.argv[3] if len(sys.argv) > 3 else "wide"

    if not BLENDER_EXE.exists():
        sys.exit(f"Portable Blender not found at {BLENDER_EXE}")
    if not script.exists():
        sys.exit(f"Blender script not found: {script}")
    if out_prefix.drive.upper() == "C:":
        sys.exit(f"STOP: output prefix must NOT be on drive C: ({out_prefix})")

    out_prefix.parent.mkdir(parents=True, exist_ok=True)
    BLENDER_TEMP.mkdir(parents=True, exist_ok=True)

    env = os.environ.copy()
    env["TEMP"] = str(BLENDER_TEMP)
    env["TMP"] = str(BLENDER_TEMP)

    cmd = [
        str(BLENDER_EXE),
        "-b",
        "--factory-startup",
        "-P",
        str(script),
        "--",
        str(out_prefix),
        shot,
    ]
    print("Running:", " ".join(cmd))
    subprocess.run(cmd, env=env, check=True)
    print(f"Done -> {out_prefix}_{shot}.png (+ _marks.json)")


if __name__ == "__main__":
    main()
