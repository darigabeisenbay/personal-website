#!/usr/bin/env python3
"""Generate the responsive image variants used by the templates (NFR-06).

Usage:  python3 src/images.py            (needs Pillow; run once after changing a source photo)

For every source JPEG in assets/img/ (the originals are only read, never modified) it writes, next to it:
    <name>.webp        WebP, original size, quality 80
    <name>-320.webp    WebP, 320 px wide, quality 80
    <name>-320.jpg     JPEG, 320 px wide, quality 82 (fallback for browsers without WebP)
Metadata (EXIF, ICC, XMP, comments) is not copied. The output is deterministic, so re-running it gives the same files.
Keep SOURCES and src/lib/images.mjs (IMAGES) in sync.
"""
from pathlib import Path

from PIL import Image

IMG_DIR = Path(__file__).resolve().parent.parent / "assets" / "img"
SOURCES = ["dariga-kbtu.jpg", "ent-award.jpg"]
SMALL_WIDTH = 320


def clean_copy(im: Image.Image) -> Image.Image:
    """Pixel data only (RGB), without any metadata."""
    out = Image.new("RGB", im.size)
    out.paste(im.convert("RGB"))
    return out


def main() -> None:
    for name in SOURCES:
        src = IMG_DIR / name
        stem = src.stem
        with Image.open(src) as im:
            im.load()
            full = clean_copy(im)
        h = round(full.height * SMALL_WIDTH / full.width)
        small = full.resize((SMALL_WIDTH, h), Image.LANCZOS)
        outputs = {
            f"{stem}.webp": (full, dict(format="WEBP", quality=80, method=6)),
            f"{stem}-{SMALL_WIDTH}.webp": (small, dict(format="WEBP", quality=80, method=6)),
            f"{stem}-{SMALL_WIDTH}.jpg": (small, dict(format="JPEG", quality=82, optimize=True, progressive=True)),
        }
        print(f"{name}: {full.width}x{full.height}, {src.stat().st_size} B")
        for out_name, (img, opts) in outputs.items():
            dest = IMG_DIR / out_name
            img.save(dest, **opts)
            print(f"  -> {out_name}: {img.width}x{img.height}, {dest.stat().st_size} B")


if __name__ == "__main__":
    main()
