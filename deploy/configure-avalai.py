"""Configure the existing Soul installation from a private SSH terminal."""
import fcntl
import getpass
import json
import os
from pathlib import Path
import re
import secrets
import shutil
import subprocess
import sys
import tempfile

os.umask(0o077)
lock = os.open(".", os.O_RDONLY)
fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
env, compose = Path(".env"), Path("docker-compose.yml")
if not sys.stdin.isatty() or any(p.is_symlink() or not p.is_file() for p in (env, compose)):
    sys.exit("Run interactively from the Soul project directory.")
settings, yaml = env.read_text(), compose.read_text()
values = {}
for name in ("AVALAI_API_KEY", "AVALAI_MODEL", "SOUL_AI_BRIDGE"):
    pattern = rf"(?m)^[ \t]*(?:export[ \t]+)?{name}[ \t]*=(.*)$"
    matches = re.findall(pattern, settings)
    if len(matches) > 1:
        sys.exit("Duplicate setting: " + name)
    values[name] = matches[0].strip().strip("\"'") if matches else ""
    settings = re.sub(pattern, "", settings)
key = getpass.getpass("AvalAI API key (Enter keeps existing): ").strip() or values["AVALAI_API_KEY"]
if not re.fullmatch(r"aa-[a-zA-Z0-9_-]{12,}", key):
    sys.exit("Missing or invalid AvalAI key format.")
values.update(AVALAI_API_KEY=key, AVALAI_MODEL="gpt-6-luna",
              SOUL_AI_BRIDGE=values["SOUL_AI_BRIDGE"] or secrets.token_hex(32))
if not re.fullmatch(r"[A-Za-z0-9_-]{32,}", values["SOUL_AI_BRIDGE"]):
    sys.exit("Invalid existing SOUL_AI_BRIDGE.")
settings = settings.rstrip() + "\n" + "".join(f"{k}={v}\n" for k,v in values.items())
for service in ("web", "ai"):
    match = re.search(rf"(?ms)^  {service}:[ \t]*\n.*?(?=^ {{0,2}}\S|\Z)", yaml)
    if not match or "\n    environment:\n" not in match[0]:
        sys.exit("Unsupported Compose service: " + service)
    block = match[0]
    for name in values if service == "web" else ["SOUL_AI_BRIDGE"]:
        if not re.search(rf"(?m)^      {name}:", block):
            block = block.replace("    environment:\n", "    environment:\n      "+name+": ${"+name+":-}\n", 1)
    yaml = yaml[:match.start()] + block + yaml[match.end():]

backup = Path(tempfile.mkdtemp(prefix="soul-config-", dir=Path.cwd().parent))
for p in (env, compose):
    shutil.copy2(p, backup/p)
print("Private configuration backup:", backup)
try:
    for p, data in ((env,settings),(compose,yaml)):
        with tempfile.NamedTemporaryFile(mode="w", dir=".", delete=False) as tmp:
            tmp.write(data)
        os.replace(tmp.name, p)
    config = json.loads(subprocess.check_output(["docker","compose","config","--format","json"],
                                                 stderr=subprocess.DEVNULL))["services"]
    for service in ("web","ai"):
        for name in values if service=="web" else ["SOUL_AI_BRIDGE"]:
            if config[service]["environment"].get(name) != values[name]:
                raise ValueError()
except BaseException:
    for p in (env,compose):
        shutil.copy2(backup/p,p)
    sys.exit("Compose verification failed. Restored previous settings.")
print("Configuration verified. Apply the update to activate it.")
