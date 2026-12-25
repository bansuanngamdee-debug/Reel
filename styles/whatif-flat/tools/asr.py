# Wrapper around G:\Reel\shared\tools\asr_faster.py (faster-whisper, cached on Drive G)
# Usage: python tools/asr.py PROJECT  -> PROJECT/islands.txt + PROJECT/islands.json
import os
import sys
from pathlib import Path

SHARED_TOOLS = Path(__file__).resolve().parents[3] / "shared" / "tools"
sys.path.insert(0, str(SHARED_TOOLS))

from asr_faster import extract_islands

if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit("usage: python asr.py <PROJECT>")
    extract_islands(sys.argv[1], language=os.environ.get("VO_LANG", "th"))
