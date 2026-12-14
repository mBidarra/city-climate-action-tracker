"""Score extraction fields against eight synthetic cases. Use --live for a provider run."""
from pathlib import Path
import json
import re
import subprocess
import sys

root = Path(__file__).resolve().parent.parent
cases = json.loads((root / "evals/cases.json").read_text(encoding="utf-8"))
live = "--live" in sys.argv
cmd = ["node", "--import", "tsx", "evals/run.ts"] + (["--live"] if live else [])
results = json.loads(subprocess.check_output(cmd, cwd=root))
matched = 0
for case, result in zip(cases, results, strict=True):
    assert case["id"] == result["id"]
    errors = [field for field, exp in case["expect"].items() if result[field] != exp]
    for field in ("title", "notes"):
        pattern = case["titlePattern" if field == "title" else "notePattern"]
        if pattern and not re.search(pattern, result[field], re.I):
            errors.append(field)
    if live and result["mode"] != "ai":
        errors.append("provider unavailable")
    matched += not errors
    print(case["id"], result["mode"], ", ".join(errors) or "OK")
print(f"{matched}/{len(cases)} complete matches")
sys.exit(int(matched != len(cases)))
