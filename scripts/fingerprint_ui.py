"""Keep immutable, content-addressed UI resources in sync with canonical HTML.

Run after editing CSS/JavaScript/icon files and before committing the release.
Retain old fingerprinted assets so older cached pages can still load.
"""
import hashlib
from pathlib import Path
import re

ROOT=Path(__file__).resolve().parents[1]
manifest=ROOT/"scripts"/"public-site-files.txt"
paths=[line.split("  ",1)[1] for line in manifest.read_text(encoding="utf-8").splitlines()]
new={}
for rel in ("assets/style.css","assets/menu.js","assets/analytics.js","assets/icon.svg","assets/icon.png","favicon.ico"):
    src=ROOT/rel
    digest=hashlib.sha256(src.read_bytes()).hexdigest()[:12]
    name=src.with_name(src.stem+"."+digest+src.suffix)
    name.write_bytes(src.read_bytes())
    new[rel]=name.relative_to(ROOT).as_posix()
    paths.append(new[rel])
for rel in sorted(set(paths)):
    if not rel.endswith(".html"):continue
    path=ROOT/rel
    original=path.read_bytes()
    text=original.decode("utf-8")
    # Public HTML always requests the immutable revision via root-relative URL.
    for kind,ext,base in [("style","css","assets/style.css"),("menu","js","assets/menu.js"),("analytics","js","assets/analytics.js"),
                          ("icon","svg","assets/icon.svg"),("icon","png","assets/icon.png"),
                          ("favicon","ico","favicon.ico")]:
        text=re.sub(r'((?:href|src)=")(?:\.\./|/)*(?:assets/)?'+kind+r'(?:\.[0-9a-f]{12})?\.'+ext+r'(")',lambda m:m[1]+"/"+new[base]+m[2],text)
    encoded=text.encode("utf-8")
    if encoded!=original:
        path.write_bytes(encoded)
paths=sorted(set(paths))
manifest.write_text("".join(hashlib.sha256((ROOT/p).read_bytes()).hexdigest()+"  "+p+"\n" for p in paths),encoding="utf-8")
print(new)
