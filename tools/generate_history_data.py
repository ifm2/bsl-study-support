"""Generate the static browser CSV snapshot for file:// and hosted use."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
source = ROOT / "data/history-cards.csv"
target = ROOT / "data/history-cards.js"
csv_text = source.read_text(encoding="utf-8-sig")
target.write_text("window.BSL_HISTORY_CSV = " + json.dumps(csv_text, ensure_ascii=False) + ";\n", encoding="utf-8")
print(f"Updated {target.relative_to(ROOT)} from {source.relative_to(ROOT)}")
