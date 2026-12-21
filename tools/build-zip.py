"""Rebuild the distributable source ZIP (not the offline HTML or split release)."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
root = Path(__file__).resolve().parents[1]
files = [root / f for f in ("LICENSE.txt", "README.md", "index.html", "style.css")]
files += sorted(root.glob("*.js"))
for directory in ("assets", "tests", "tools", "docs"):
    files += sorted(p for p in (root / directory).rglob("*") if p.is_file() and "__pycache__" not in p.parts)
assert all(p.is_file() for p in files)
with ZipFile(root / "wolam-a3.zip", "w", ZIP_DEFLATED, compresslevel=9) as archive:
    for p in sorted(set(files)):
        archive.write(p, p.relative_to(root).as_posix())
with ZipFile(root / "wolam-a3.zip") as archive:
    assert archive.testzip() is None
    for name in archive.namelist():
        assert archive.read(name) == (root / name).read_bytes(), name
print(f"PASS: ZIP {len(files)} entries, CRC and content match")
