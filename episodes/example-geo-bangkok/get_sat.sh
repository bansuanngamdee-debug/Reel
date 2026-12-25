#!/usr/bin/env bash
# Re-downloads the 4 Esri World Imagery layers of this example into sat/ (Esri tiles are not redistributed in the zip).
# bash example/bangkok-sinking/get_sat.sh   (needs internet; the cloud often blocks Esri -> run on your own computer)
set -e; D="$(cd "$(dirname "$0")" && pwd)"; T="$D/../../tools"; cp "$D/media.json" "$D/.media.json.bak"
python3 "$T/get_sat.py" "$D" sat_z6 8 92 2 112 24 base
python3 "$T/get_sat.py" "$D" sat_z9 11 98.8 12.4 102.2 16.2
python3 "$T/get_sat.py" "$D" sat_z12 14 100.25 13.45 100.85 14.05
python3 "$T/get_sat.py" "$D" sat_z15 17 100.47 13.73 100.53 13.77
python3 - "$D" <<'PY'   # keep the new tile boxes, restore the tuned fade-in zooms of the original
import json, os, sys; d = sys.argv[1]; o = {s['src']: s['z'] for s in json.load(open(os.path.join(d, '.media.json.bak')))['sat']}
M = json.load(open(os.path.join(d, 'media.json'))); [s.update(z=o.get(s['src'], s['z'])) for s in M['sat']]; M['sat'].sort(key=lambda s: s['z'])
json.dump(M, open(os.path.join(d, 'media.json'), 'w'), ensure_ascii=False, indent=1)
PY
rm "$D/.media.json.bak"
echo "done: $D/sat"
