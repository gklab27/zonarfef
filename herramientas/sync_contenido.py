#!/usr/bin/env python3
"""Noticias, galerías y escudos nacionales desde el panel de Base44 → contenido/

    python3 herramientas/sync_contenido.py

Se sigue publicando donde siempre (el panel de lazonarfef.base44.app). Este script copia lo publicado a contenido/noticias.json y
contenido/galerias.json y prepara las fotos en WebP: una para la ficha (1400 px) y otra pequeña para las listas (640 px).
Además, la web pregunta al panel al abrirse: una noticia nueva sale al momento, y sus fotos optimizadas cuando pase este script.
Necesita Pillow (pip install pillow)."""
import hashlib, io, json, re, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image, ImageOps

RAIZ = Path(__file__).resolve().parent.parent; SAL = RAIZ / "contenido"; FOTOS = SAL / "fotos"
API = "https://lazonarfef.base44.app/api/apps/69eaaadc0f8ba874c452ebf2/entities/"
SOLO_PANEL = {"Juvenil DH": "División de Honor Juvenil"}
UA = {"User-Agent": "Mozilla/5.0"}

def baja(u):
    for n in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=40) as r: return r.read()
        except OSError as e: err = e
    print("  no se pudo bajar", u.rsplit("/", 1)[-1], err); return None

def foto(u):
    """Guarda la foto en dos tamaños y devuelve [nombre, ancho, alto]; None si no se puede leer"""
    k = hashlib.sha1(u.encode()).hexdigest()[:10]; a, b = FOTOS / f"{k}.webp", FOTOS / f"{k}-m.webp"
    if not (a.exists() and b.exists()):
        d = baja(u)
        if not d: return None
        try: i = ImageOps.exif_transpose(Image.open(io.BytesIO(d))).convert("RGB")
        except Exception as e: print("  imagen ilegible", u.rsplit("/", 1)[-1], e); return None
        g = i.copy(); g.thumbnail((1400, 1400), Image.LANCZOS); g.save(a, "WEBP", quality=74, method=5)
        p = i.copy(); p.thumbnail((640, 640), Image.LANCZOS); p.save(b, "WEBP", quality=70, method=5)
    with Image.open(a) as i: return [k, *i.size]

def fotos(us):
    us = list(dict.fromkeys(u for u in us if u))
    with ThreadPoolExecutor(6) as ex: return {u: f for u, f in zip(us, ex.map(foto, us)) if f}

def escribe(f, x): (SAL / f).write_text("[\n" + ",\n".join(json.dumps(r, ensure_ascii=False, separators=(",", ":")) for r in x) + "\n]\n", encoding="utf-8")
def lista(e): return json.loads(baja(API + e) or b"[]")
t = lambda x, k: re.sub(r"\s+", " ", str(x.get(k) or "")).strip()

def main():
    FOTOS.mkdir(parents=True, exist_ok=True)
    ns, gs = lista("NewsPost?q=%7B%22status%22:%22published%22%7D&sort=-created_date&limit=300"), lista("PhotoGallery?sort=-created_date&limit=200")
    if not ns: sys.exit("El panel no ha devuelto noticias; no se toca nada")
    F = fotos([n.get("cover_image") for n in ns] + [u for n in ns for u in n.get("extra_images") or []] + [g.get("cover_image") for g in gs] + [u for g in gs for u in g.get("photos") or []])
    escribe("noticias.json", [{"id": n["id"], "titulo": t(n, "title"), "entradilla": t(n, "subtitle") or t(n, "summary"), "resumen": t(n, "summary"), "html": n.get("content") or "", "tipo": t(n, "category") or "noticia", "liga": t(n, "league_name"), "autor": t(n, "author"), "fecha": n["created_date"][:16], "portada": F.get(n.get("cover_image")), "pie": t(n, "cover_caption"), "video": t(n, "video_url"), "fotos": [F[u] for u in n.get("extra_images") or [] if u in F]} for n in ns])
    escribe("galerias.json", [{"id": g["id"], "titulo": t(g, "title"), "autor": t(g, "photographer"), "fecha": g["created_date"][:10], "portada": F.get(g.get("cover_image")), "fotos": [F[u] for u in g.get("photos") or [] if u in F]} for g in gs])
    # Ligas que solo existen en el panel (Wikipedia y la RFFM no las tienen): se enseñan con su fecha y como datos de la redacción
    tablas, ligas = lista("TableEntry?sort=position&limit=2000"), {l["name"].strip(): l for l in lista("League?limit=200")}; propias = []
    for nombre in SOLO_PANEL:
        f = sorted((x for x in tablas if x["league_name"].strip() == nombre), key=lambda x: x["position"]); z = [[{"ascenso_directo": "Ascenso directo", "playoff_ascenso": "Promoción de ascenso", "playout": "Promoción de permanencia", "descenso_directo": "Descenso", "campeon": "Campeón", "mejor_segundo": "Mejor segundo"}.get(q["type"], q["type"]), {"ascenso_directo": "a", "campeon": "a", "playoff_ascenso": "p", "mejor_segundo": "p", "playout": "m"}.get(q["type"], "d"), q["from"], q["to"]] for q in (ligas.get(nombre) or {}).get("zones") or [] if q["type"] != "copa_campeones"]
        if f: propias.append({"n": SOLO_PANEL[nombre], "act": max(x["updated_date"] for x in f)[:10], "z": z, "t": [[t(x, "club_name"), *(int(x[k] or 0) for k in ("played", "won", "drawn", "lost", "goals_for", "goals_against", "points"))] for x in f], "p": [[t(g, "home_team_name"), t(g, "away_team_name"), g["home_score"], g["away_score"], g["match_date"][:16]] for g in lista("Game?limit=2000") if t(g, "league_name") == nombre]})
    escribe("ligas.json", propias)
    usadas = {f[0] for f in F.values()}
    for f in FOTOS.glob("*.webp"):
        if f.stem.removesuffix("-m") not in usadas: f.unlink()
    print(f"{len(ns)} noticias, {len(gs)} galerías, {len(F)} fotos, {sum(f.stat().st_size for f in FOTOS.iterdir()) / 1e6:.1f} MB")

if __name__ == "__main__": main()
