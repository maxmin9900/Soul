"""Assemble missing, unchanged web build inputs from an existing Soul release."""
import hashlib
import json
from pathlib import Path
import sys

live = Path(sys.argv[1]).resolve()
deploy = Path(__file__).resolve().parent
release = deploy.parent
expected = json.loads((deploy / "base-files.json").read_text())
missing = []
for name, checksum in expected.items():
    source, target = live / name, release / name
    if (name.startswith(".") or not source.is_relative_to(live)
            or not target.is_relative_to(release) or target.resolve() != target
            or source.resolve() != source
            or any(x.startswith(".") for x in Path(name).parts)
            or not (name.startswith(("src/", "public/ocr/", "scripts/"))
                    or name == "package-lock.json")):
        sys.exit("Unexpected source path: " + name)
    chosen = target if target.exists() else source
    if not chosen.is_file():
        sys.exit("Missing base file: " + name)
    data = chosen.read_bytes()
    if not name.endswith(".gz"):
        data = data.replace(b"\r\n", b"\n")
    if hashlib.sha256(data).hexdigest() != checksum:
        sys.exit("Different base version: " + name)
    if chosen == source:
        missing.append((target, data))
for path, data in missing:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("xb") as f:
        f.write(data)
print("Verified unchanged web inputs.")
