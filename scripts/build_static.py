"""Publish only the reviewed static files. No network/build dependencies."""
from pathlib import Path
import shutil
import hashlib

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public-v4"
MANIFEST = ROOT / "scripts" / "public-site-files.txt"
if OUT.exists():
    shutil.rmtree(OUT)
OUT.mkdir()
count = 0
for line in MANIFEST.read_text(encoding="utf-8").splitlines():
    if not line:
        continue
    expected, name = line.split("  ", 1)
    rel = Path(name)
    if rel.is_absolute() or ".." in rel.parts:
        raise ValueError(f"Unsafe path: {name}")
    src = ROOT / rel
    if not src.is_file() or src.is_symlink():
        raise ValueError(f"Invalid source: {name}")
    data = src.read_bytes()
    if hashlib.sha256(data).hexdigest() != expected:
        raise ValueError(f"Hash mismatch: {name}")
    dest = OUT / rel
    dest.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(src, dest)
    count += 1
if not (OUT / "index.html").is_file():
    raise RuntimeError("Missing landing page")
print(f"Published {count} verified static files to {OUT.name}/")
