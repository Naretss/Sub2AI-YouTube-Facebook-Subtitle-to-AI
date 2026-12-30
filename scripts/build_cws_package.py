#!/usr/bin/env python3
"""Build a clean Chrome Web Store .zip package for Sub2AI."""

import json
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MANIFEST_PATH = ROOT / "manifest.json"
DIST_DIR = ROOT / "dist"

INCLUDE_FILES = [
    "manifest.json",
]
INCLUDE_DIRS = [
    "_locales",
    "icons",
    "src",
]


def main() -> None:
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    version = manifest.get("version", "1.0.0")
    DIST_DIR.mkdir(parents=True, exist_ok=True)
    zip_path = DIST_DIR / f"sub2ai-v{version}-cws.zip"

    with zipfile.ZipFile(zip_path, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for rel in INCLUDE_FILES:
            p = ROOT / rel
            if p.is_file():
                zf.write(p, rel)

        for d in INCLUDE_DIRS:
            dir_path = ROOT / d
            if not dir_path.is_dir():
                continue
            for file_path in sorted(dir_path.rglob("*")):
                if file_path.is_file() and not file_path.name.startswith("."):
                    arcname = file_path.relative_to(ROOT).as_posix()
                    zf.write(file_path, arcname)

    size_kb = zip_path.stat().st_size / 1024
    print(f"Built CWS package: {zip_path} ({size_kb:.1f} KB)")


if __name__ == "__main__":
    main()
