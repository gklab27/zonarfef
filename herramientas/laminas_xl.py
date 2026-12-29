#!/usr/bin/env python3
"""Láminas grandes de escudos (6 × 6, 128 px cada uno) para las fichas: python3 herramientas/laminas_xl.py CARPETA_DE_ESCUDOS"""
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
from PIL import Image
O, D = Path(sys.argv[1]), Path(__file__).resolve().parent.parent / "img/escudos-xl"; N = 1 + max(int(f.stem) for f in O.glob("*.webp"))
def hoja(k):
    h = Image.new("RGBA", (768, 768))
    for j in range(36):
        f = O / f"{k * 36 + j}.webp"
        if f.exists(): i = Image.open(f).convert("RGBA"); i.thumbnail((124, 124), Image.LANCZOS); h.paste(i, (j % 6 * 128 + (128 - i.width) // 2, j // 6 * 128 + (128 - i.height) // 2))
    h.save(D / f"{k}.webp", "WEBP", quality=80, method=4)
if __name__ == "__main__":
    D.mkdir(parents=True, exist_ok=True)
    with ProcessPoolExecutor() as ex: list(ex.map(hoja, range(-(-N // 36))))
