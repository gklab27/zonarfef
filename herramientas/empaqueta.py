#!/usr/bin/env python3
"""Vista previa: copia la web a una carpeta con los datos y las fotos agrupados en pocos archivos y sin nada que leer de otras webs.

    python3 herramientas/empaqueta.py CARPETA

Solo sirve para enseñar la web donde no se pueden subir cientos de archivos. Para publicarla de verdad se sube el proyecto tal cual."""
import base64, json, re, shutil, sys
from collections import defaultdict
from pathlib import Path
R = Path(__file__).resolve().parent.parent
if len(sys.argv) != 2: sys.exit(__doc__)
S = Path(sys.argv[1]).resolve()
if S.exists() and any(S.iterdir()): sys.exit(f"{S} no está vacía")
S.mkdir(parents=True, exist_ok=True)
lee = lambda f: json.loads((R / f).read_text(encoding="utf-8"))
def escribe(f, x): (S / f).parent.mkdir(parents=True, exist_ok=True); (S / f).write_text(json.dumps(x, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
for d in ("css", "js", "fuentes", "img"): shutil.copytree(R / d, S / d)
(S / "index.html").write_text(re.sub(r'<link rel="manifest"[^>]*>\n', "", (R / "index.html").read_text(encoding="utf-8")), encoding="utf-8")
c = (S / "js/config.js").read_text(encoding="utf-8"); c = c.replace("paquetes: false", "paquetes: true"); c = re.sub(r"datos: \[.*?\]", "datos: ['datos/']", c); c = re.sub(r"nacional: '.*?'", "nacional: ''", c); (S / "js/config.js").write_text(c, encoding="utf-8")
mapa, pack = {}, defaultdict(dict); cat = {c["id"]: c["k"] for c in lee("datos/indice.json")["ligas"]}
for f in sorted((R / "datos/c").glob("*.json")): pack[f"p/c-{cat[f.stem]}.json"][f"c/{f.name}"] = json.loads(f.read_text(encoding="utf-8"))
for f in sorted((R / "datos/s").glob("*.json")): pack[f"p/s-{f.stem[:4]}.json"][f"s/{f.name}"] = json.loads(f.read_text(encoding="utf-8"))
for p, x in pack.items(): escribe("datos/" + p, x); mapa.update({f: p for f in x})
escribe("datos/paquetes.json", mapa)
for f in ("indice", "equipos", "nacional", "escudos_nacionales"): shutil.copy(R / f"datos/{f}.json", S / "datos")
(S / "contenido/fotos").mkdir(parents=True); noti, gal = lee("contenido/noticias.json"), lee("contenido/galerias.json")
for f in ("noticias", "galerias", "ligas", "firmas"): shutil.copy(R / f"contenido/{f}.json", S / "contenido")
sueltas = {f[0] for x in noti + gal for f in [x["portada"], *(x["fotos"] if x in noti else [])] if f}
for k in sueltas:
    for s in ("", "-m"): shutil.copy(R / f"contenido/fotos/{k}{s}.webp", S / "contenido/fotos")
for g in gal: escribe(f"contenido/galeria-{g['id']}.json", {f[0]: base64.b64encode((R / f"contenido/fotos/{f[0]}.webp").read_bytes()).decode() for f in g["fotos"] if f[0] not in sueltas})
fs = [f for f in S.rglob("*") if f.is_file()]; print(len(fs), "archivos,", round(sum(f.stat().st_size for f in fs) / 1e6, 1), "MB; el mayor,", max((f.stat().st_size, f.name) for f in fs))
