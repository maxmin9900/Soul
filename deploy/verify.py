"""Verify the candidate and protect local source edits on the existing server."""
import hashlib
import json
from pathlib import Path
import sys

live = Path(sys.argv[1]).resolve()
deploy = Path(__file__).resolve().parent
release = deploy.parent
manifest = json.loads((deploy / "versions.json").read_text())
paths = (deploy / "files.txt").read_text().splitlines()
if paths != list(manifest):
    sys.exit("Unexpected update file list.")

def digest(p):
    if p.is_file():
        return hashlib.sha256(p.read_bytes().replace(b"\r\n", b"\n")).hexdigest()

bad = []
for name, versions in manifest.items():
    source, target = release / name, live / name
    if (source.resolve() != source or target.resolve() != target
        or not target.is_relative_to(live) or not source.is_relative_to(release)
        or digest(source) != versions[-1] or (target.exists() and not target.is_file())):
        bad.append(name)
        continue
    if digest(target) not in versions:
        # The previous deployment uses a server-specific Alpine mirror and CPU settings.
        if name in {"Dockerfile", "next.config.ts"} and target.is_file():
            print("Local build settings will be backed up and replaced:", name)
        else:
            bad.append(name)
for name in ("prisma/events.sql", "package.json", "package-lock.json", "scripts/document-image.mjs"):
    if digest(live / name) != digest(release / name):
        bad.append(name)
if bad:
    sys.exit("Unexpected local changes or package mismatch: " + ", ".join(bad))
print("Soul source verified.")
