#!/usr/bin/env python3
"""Escudos de los equipos nacionales: los del panel de Base44 (entidad Club) y, si no, los de la RFFM → img/nacional.webp y datos/escudos_nacionales.json

Solo asigna un escudo cuando el nombre del club coincide de forma inequívoca. Al resto la web le pone un escudo neutro con sus iniciales.
Para corregir o añadir uno: ponerlo en A_MANO (nombre del equipo en nacional.json → nombre del club en el panel, o número del escudo en la RFFM)."""
import hashlib, io, json, re, sys, unicodedata, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image
RAIZ = Path(__file__).resolve().parent.parent; sys.path.insert(0, str(RAIZ / "herramientas"))
from sync_contenido import baja, lista
LADO, COLS = 96, 12
A_MANO = {'Real Madrid Castilla': 327, 'Atlético Madrileño': 325, 'Moscardó': 146, 'Siello': 589}
SOBRA = set("cd cf fc cp ud sd ad ae ce ca cda cfa udg rcd rc rs r sad scd sc ss uda uds adc edf efc aef ef pdm c d f u s e club de del la el los las futbol football femenino femenina fem fcf cff b sociedad deportiva deportivo polideportivo union asociacion agrupacion atletic balompie i y ii".split()) - set("deportivo union atletic".split())
def clave(n):
    n = unicodedata.normalize("NFD", n.lower()).encode("ascii", "ignore").decode(); n = re.sub(r"\b([a-z])\.\s*(?=[a-z]\b)", r"\1", n)
    return " ".join(sorted(w for w in re.findall(r"[a-z0-9]+", n) if w not in SOBRA))
def main():
    nac = json.loads((RAIZ / "datos/nacional.json").read_text()); clubes = [c for c in lista("Club?limit=2000") if c.get("logo_url")]
    panel = {}
    for c in clubes: panel.setdefault(clave(c["name"]), c["logo_url"])
    rffm = {}
    for n, e, _ in json.loads((RAIZ / "datos/equipos.json").read_text()).values():
        if isinstance(e, int) and e >= 0: rffm.setdefault(re.sub(r" [a-z]$", "", clave(n)), e)
    pone, faltan = {}, []
    for k, n in nac["equipos"].items():
        if isinstance(A_MANO.get(n), int): pone[k] = A_MANO[n]; continue
        c = clave(A_MANO.get(n, n)); u = panel.get(c)
        if u: pone[k] = u
        elif c in rffm: pone[k] = rffm[c]
        else: faltan.append(n)
    urls = list(dict.fromkeys(u for u in pone.values() if isinstance(u, str)))
    def abre(u):
        try: i = Image.open(io.BytesIO(baja(u))).convert("RGBA")
        except Exception: return None
        a = i.getchannel("A").getbbox()
        if a: i = i.crop(a)
        i.thumbnail((LADO - 6, LADO - 6), Image.LANCZOS); return i
    with ThreadPoolExecutor(8) as ex: ims = dict(zip(urls, ex.map(abre, urls)))
    urls = [u for u in urls if ims[u]]; filas = -(-len(urls) // COLS) or 1; hoja = Image.new("RGBA", (LADO * COLS, LADO * filas))
    for j, u in enumerate(urls): i = ims[u]; hoja.paste(i, (j % COLS * LADO + (LADO - i.width) // 2, j // COLS * LADO + (LADO - i.height) // 2))
    hoja.save(RAIZ / "img/nacional.webp", "WEBP", quality=86, method=6); pos = {u: j for j, u in enumerate(urls)}
    out = {k: (f"p{pos[u]}" if isinstance(u, str) else u) for k, u in pone.items() if not isinstance(u, str) or u in pos}
    (RAIZ / "datos/escudos_nacionales.json").write_text(json.dumps({"cols": COLS, "filas": filas, "e": out}, separators=(",", ":")))
    print(f"{len(out)} de {len(nac['equipos'])} equipos con escudo ({len(urls)} del panel)"); print("Del panel sin usar:", len({c['logo_url'] for c in clubes} - set(urls)))
    if "-v" in sys.argv: print({nac['equipos'][k]: v for k, v in out.items()}); print("FALTAN", faltan)
if __name__ == "__main__": main()
