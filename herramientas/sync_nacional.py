#!/usr/bin/env python3
"""Competiciones nacionales de la RFEF: clasificaciones, resultados, goleadores y Copa del Rey → datos/nacional.json

    python3 herramientas/sync_nacional.py              descarga de Wikipedia y escribe datos/nacional.json
    python3 herramientas/sync_nacional.py --cache DIR  guarda y reutiliza en DIR las páginas ya descargadas

Por qué Wikipedia: los portales de resultados de la RFEF (marcadores.rfef.es y resultados.rfef.es) prohíben en su robots.txt
cualquier acceso automatizado. Wikipedia publica los mismos datos con licencia CC BY-SA 4.0, que permite usarlos citando la fuente
(la web lo hace al pie de cada tabla). Wikimedia pide que quien descarga deje un contacto: se pone en la variable CONTACTO.
Si una página falla o llega vacía se conserva lo que ya había de esa competición."""
import json, os, re, sys, time, unicodedata, urllib.error, urllib.parse, urllib.request
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
SALIDA = RAIZ / "datos" / "nacional.json"
UA = "LeagueTablesBot/1.0 (" + os.environ.get("CONTACTO", "low-volume read-only league table reader") + ")"
CACHE = Path(sys.argv[sys.argv.index("--cache") + 1]) if "--cache" in sys.argv else None
ROM = "I II III IV V VI VII VIII IX X XI XII XIII XIV XV XVI XVII XVIII".split()
ZONAS_3 = ["Galicia", "Asturias", "Cantabria", "País Vasco", "Cataluña", "Comunidad Valenciana", "Comunidad de Madrid", "Castilla y León", "Andalucía Oriental y Melilla", "Andalucía Occidental y Ceuta", "Islas Baleares", "Canarias", "Región de Murcia", "Extremadura", "Navarra", "La Rioja", "Aragón", "Castilla-La Mancha"]
T = "2026-27"; TE = T.replace("-", "–")

# id, nombre, sexo, wiki, página
COMPETICIONES = [
    ("primera-federacion", "Primera Federación", "m", "es", f"Primera Federación {T}"),
    ("segunda-federacion", "Segunda Federación", "m", "es", f"Segunda Federación {T}"),
    ("tercera-federacion", "Tercera Federación", "m", "en", f"{TE} Tercera Federación"),
    ("primera-federacion-femenina", "Primera Federación Femenina", "f", "es", f"Anexo:Primera Federación Femenina {T}"),
    ("segunda-federacion-femenina", "Segunda Federación Femenina", "f", "es", f"Anexo:Segunda Federación Femenina de España {T}"),
    ("tercera-federacion-femenina", "Tercera Federación Femenina", "f", "es", f"Anexo:Tercera Federación Femenina de España {T}"),
]
COPAS = [("copa-del-rey", "Copa del Rey", "m", "en", f"{TE} Copa del Rey"), ("copa-de-la-reina", "Copa de la Reina", "f", "en", f"{TE} Copa de la Reina de Fútbol")]

# Nombres con los que la página de la Copa (en inglés) llama a clubes que en España se escriben de otra forma
ALIAS = {"m": {"Athletic Bilbao": "Athletic Club", "Sporting Gijón": "Sporting de Gijón", "Racing Santander": "Racing de Santander", "Deportivo A Coruña": "Deportivo de La Coruña", "Celta Vigo": "Celta de Vigo", "Atlético Madrid": "Atlético de Madrid", "Oviedo": "Real Oviedo", "Valladolid": "Real Valladolid",
        "Cultural Leonesa": "Cultural y Deportiva Leonesa", "Alcalá": "RSD Alcalá", "Sant Andreu": "UE Sant Andreu", "Zaragoza": "Real Zaragoza", "Numancia": "CD Numancia de Soria", "Ávila": "Real Ávila CF", "Unionistas": "Unionistas de Salamanca CF", "Conquense": "UB Conquense", "Jaén": "Real Jaén CF",
        "Calvo Sotelo": "Calvo Sotelo de Puertollano CF", "Salamanca": "Salamanca CF UDS", "Real Unión": "Real Unión de Irún", "Reus FCR": "Reus FC Reddis", "Minera": "Deportiva Minera"},
    "f": {"Athletic Bilbao": "Athletic Club", "Sporting Gijón": "Sporting de Gijón", "Atlético Madrid": "Atlético de Madrid", "RU Tenerife": "Real Unión de Tenerife Santa Cruz", "Sport Extremadura": "Sportextremadura CD", "CD Samper": "CD Samper - Coslada", "Olympia Las Rozas": "CDFF Olympia Las Rozas", "AEM": "SE AEM"}}

def lee(wiki, titulo):
    """Texto de una página, con calma: una petición cada pocos segundos y respetando Retry-After. None si no existe o no contesta"""
    f = CACHE and CACHE / (wiki + "__" + titulo.replace(" ", "_").replace("/", "-") + ".txt")
    if f and f.exists(): return f.read_text(encoding="utf-8")
    u = f"https://{wiki}.wikipedia.org/w/index.php?" + urllib.parse.urlencode({"title": titulo, "action": "raw"})
    for n in range(6):
        time.sleep(5)
        try:
            with urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": UA}), timeout=30) as r: s = r.read().decode("utf-8")
            if f: f.write_text(s, encoding="utf-8")
            m = re.match(r"#REDIREC\w*\s*\[\[([^]]+)\]\]", s, re.I)
            return lee(wiki, m[1]) if m else s
        except urllib.error.HTTPError as e:
            if e.code != 429: print("  ", e.code, titulo); return None
            time.sleep(max(int(e.headers.get("Retry-After") or 0), 10 * (n + 1)))
        except OSError as e: print("  ", e, titulo)
    print("   sin respuesta:", titulo); return None

def limpia(s):
    """Quita el marcado de wiki y deja el texto"""
    s = re.sub(r"<ref[^>/]*/>|<ref.*?</ref>|<!--.*?-->", "", s, flags=re.S)
    s = re.sub(r"\{\{(?:nowrap|small|nobr)\|((?:[^{}]|\{\{[^{}]*\}\})*)\}\}", r"\1", s, flags=re.I)
    s = re.sub(r"\{\{[^{}]*\}\}", "", s); s = re.sub(r"\[\[(?:[^]|]*\|)?([^]]*)\]\]", r"\1", s)
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>|'{2,}", "", s)).strip()

def club(s):
    """«C. D. Lugo» → «CD Lugo», «S. D. Eibar "B"» → «SD Eibar B»"""
    s = limpia(s).replace('"', "").replace("«", "").replace("»", "")
    s = re.sub(r"\b((?:[A-ZÑ]\. ?){2,})", lambda m: re.sub(r"[. ]", "", m[1]) + " ", s)
    return re.sub(r"\s+", " ", re.sub(r"\s*\(\d\)\s*$", "", s)).strip(" .")

def slug(s): return re.sub(r"[^a-z0-9]+", "-", unicodedata.normalize("NFD", s.lower()).encode("ascii", "ignore").decode()).strip("-")

SOBRA = set("cd cf fc cp ud sd ad ae ce ca cda udg rcd rc rs r sad sc ss uda adc ef c d f u s club de del la el los las futbol football femenino fcf cff b sociedad agrupacion balompie i y".split())
def esencia(n):
    """Las palabras que distinguen a un club: «U. D. Almería» y «Almería» → «almeria»"""
    n = unicodedata.normalize("NFD", n.lower()).encode("ascii", "ignore").decode(); return " ".join(sorted(w for w in re.findall(r"[a-z0-9]+", n) if w not in SOBRA))

def params(s):
    """|clave=valor de una plantilla; cada valor acaba en la siguiente barra que no esté dentro de [[ ]] ni {{ }}"""
    s = re.sub(r"<!--.*?-->", "", s, flags=re.S); out, i, n, ini, prof = {}, 0, len(s), 0, 0; trozos = []
    while i < n:
        d = s[i:i + 2]
        if d in ("[[", "{{"): prof += 1; i += 2; continue
        if d in ("]]", "}}"): prof -= 1; i += 2; continue
        if s[i] == "|" and prof == 0: trozos.append(s[ini:i]); ini = i + 1
        i += 1
    for t in trozos + [s[ini:]]:
        k, igual, v = t.partition("=")
        if igual: out[k.strip()] = v.strip()
    return out

def plantillas(s, patron):
    """Contenido de cada {{plantilla}} cuyo comienzo cumpla el patrón, con su posición"""
    for m in re.finditer(patron, s, re.I):
        i, prof = m.start(), 0
        while i < len(s):
            if s[i:i + 2] == "{{": prof += 1; i += 2
            elif s[i:i + 2] == "}}":
                prof -= 1; i += 2
                if not prof: yield m.start(), s[m.end():i - 2]; break
            else: i += 1

MES = {m: i for i, l in enumerate(("enero january", "febrero february", "marzo march", "abril april", "mayo may", "junio june", "julio july", "agosto august", "septiembre september", "octubre october", "noviembre november", "diciembre december"), 1) for m in l.split()}
def fecha(s):
    m = re.search(r"(\d{1,2})\|(\d{1,2})\|(\d{4})", s or "")
    if m: return f"{m[3]}-{int(m[2]):02}-{int(m[1]):02}"
    m = re.search(r"(\d{1,2})\s+(?:de\s+)?([A-Za-z]+)\s+(?:de\s+)?(\d{4})", s or "")
    return f"{m[3]}-{MES[m[2].lower()]:02}-{int(m[1]):02}" if m and m[2].lower() in MES else ""

def zona(cod, texto):
    """Nombre corto y tipo de cada zona: a ascenso, p promoción, k copa, m permanencia, d descenso"""
    t = limpia(texto).lower()
    if re.search(r"relegat|descenso", t) and not re.search("play|promoci", t): return ["Descenso", "d"]
    if re.search(r"permanencia|relegation play|descenso", t): return ["Promoción de permanencia", "m"]
    if re.search(r"play-?offs?|promoción de ascenso|promocion", t): return ["Promoción de ascenso", "p"]
    if re.search(r"^promotion|ascenso", t): return ["Ascenso directo", "a"]
    return ["Copa Federación" if "federación" in t or "federation" in t else "Copa de la Reina" if "reina" in t else "Copa del Rey", "k"] if re.search("copa", t) else None

def tabla(cuerpo):
    p = params(cuerpo); es = "orden_equipo" in p; K = dict(g="ganados", e="empates", p="perdidos", f="gf", c="gc", n="nombre", r="resultado", t="texto", s="ajustar_puntos") if es else dict(g="win", e="draw", p="loss", f="gf", c="ga", n="name", r="result", t="text", s="adjust_points")
    orden = [x.strip() for x in (p.get("orden_equipo") or p.get("team_order") or "").split(",") if x.strip()]; zonas, filas = [], []
    num = lambda k: int(re.match(r"-?\d+", p.get(k, "") or "0")[0]) if re.match(r"-?\d+", p.get(k, "") or "0") else 0
    for i, c in enumerate(orden, 1):
        g, e, d, f, a = (num(f"{K[k]}_{c}") for k in "gepfc"); z = -1; r = p.get(f"{K['r']}{i}", "").strip(); v = r and zona(r, p.get(f"{K['t']}_{r}", ""))
        if v:
            if v not in zonas: zonas.append(v)
            z = zonas.index(v)
        s = num(f"{K['s']}_{c}"); filas.append([c, g + e + d, g, e, d, f, a, g * 3 + e + s, z, -s])
    return {"act": fecha(p.get("actualizado") or p.get("update")), "z": zonas, "t": filas, "nt": {c: club(p.get(f"{K['n']}_{c}", c)) for c in orden}}

def cruces(cuerpo):
    p = params(cuerpo); nombres = {k.split("_", 1)[1]: club(v) for k, v in p.items() if re.match(r"(nombre|name)_", k)}; out = []
    for k, v in p.items():
        m = re.match(r"(?:partido|match)_(\w+?)_(\w+)$", k); r = re.search(r"(\d+)\s*[-–]\s*(\d+)", limpia(v)) if m else None
        if r: out.append([m[1], m[2], int(r[1]), int(r[2])])
    return nombres, out

def goleadores(trozo):
    """Tabla «Máximos goleadores»: [jugador, equipo, goles, partidos]"""
    m = re.search(r"\{\|(.*?)\n\|\}", trozo, re.S); out = []
    if not m: return out
    for fila in re.split(r"\n\|-", m[1])[1:]:
        cel = [limpia(re.sub(r"^\s*(?:(?:align|style|rowspan|colspan|width|bgcolor|data-sort-value)\s*=\s*(?:\"[^\"]*\"|\w+)\s*)+\|", "", c)) for c in re.split(r"\n\||\|\|", fila) if c.strip() and not c.lstrip().startswith("!")]
        nums = [int(c) for c in cel if re.fullmatch(r"\d+", c)]; txt = [c for c in cel if re.search(r"[^\W\d_]{2}", c) and not re.fullmatch(r"\d+\.?º?", c)]
        if len(txt) >= 2 and nums: out.append([txt[0], club(txt[1]), nums[0], nums[1] if len(nums) > 1 else None])
    return out[:20]

def grupo_de(s, pos):
    """El grupo de un trozo de página: el último título «Grupo N» o «Group N» antes de él"""
    ts = [m for m in re.finditer(r"^=+\s*(?:Grupo|Group)\s+([IVX]+|\d+)", s, re.M) if m.start() < pos]
    if not ts: return 1
    v = ts[-1][1]; return int(v) if v.isdigit() else ROM.index(v) + 1

def pagina(s, solo=None):
    """Los grupos que hay en una página: {número: clasificación, resultados y goleadores}. solo: la página es de un único grupo"""
    gs, cual = {}, lambda pos: solo or grupo_de(s, pos)
    for pos, c in plantillas(s, r"\{\{\s*#invoke:\s*(?:Football|Sports) table\s*\|"):
        t = tabla(c); g = cual(pos)
        if len(t["t"]) > 3 and g not in gs: gs[g] = {**t, "xn": {}, "x": [], "gol": []}
    for pos, c in plantillas(s, r"\{\{\s*#invoke:\s*(?:football|sports) results\s*\|"):
        g = cual(pos)
        if g in gs and not gs[g]["x"]: gs[g]["xn"], gs[g]["x"] = cruces(c)
    for m in re.finditer(r"^=+\s*(?:Máxim[oa]s goleador[ea]s|Top scorers)\s*=+\n(.*?)(?=^=|\Z)", s, re.M | re.S):
        g = cual(m.start())
        if g in gs and not gs[g]["gol"]: gs[g]["gol"] = goleadores(m[1])
    return gs

enlace = lambda w, t: f"https://{w}.wikipedia.org/wiki/" + urllib.parse.quote(t.replace(" ", "_"))
jugados = lambda g: sum(r[1] for r in g["t"])

def competicion(cid, nombre, sexo, wiki, titulo):
    s = lee(wiki, titulo); gs = pagina(s) if s else {}
    for g in gs.values(): g["url"] = enlace(wiki, titulo)
    if cid == "tercera-federacion":           # cada grupo tiene además su propia página, con los resultados; vale la que esté más al día
        for g in range(1, 19):
            if g == 7: continue               # Madrid ya está completo con los datos de la RFFM
            t = f"Tercera Federación - Grupo {ROM[g - 1]} {T}"; h = lee("es", t); d = pagina(h, g).get(g) if h else None
            if d and (g not in gs or jugados(d) >= jugados(gs[g]) - 4): gs[g] = {**d, "url": enlace("es", t)}
            elif d: gs[g].update(gol=d["gol"], x=d["x"], xn=d["xn"], xu=1)      # clasificación de una página y resultados de la otra
    if not gs: return None
    nom = lambda g: "Grupo único" if len(gs) == 1 else f"Grupo {g}" + (f" · {ZONAS_3[g - 1]}" if cid == "tercera-federacion" else "")
    return {"id": cid, "n": nombre, "s": sexo, "g": [{"id": f"{cid}-{g}", "num": g, "n": nom(g), **d} for g, d in sorted(gs.items())]}

RONDAS = {"Preliminary round": "Ronda preliminar", "First round": "Primera ronda", "Second round": "Segunda ronda", "Third round": "Tercera ronda", "Round of 32": "Dieciseisavos de final", "Round of 16": "Octavos de final", "Quarter-finals": "Cuartos de final", "Quarterfinals": "Cuartos de final", "Semi-finals": "Semifinales", "Semifinals": "Semifinales", "Final": "Final"}
def copa(cid, nombre, sexo, wiki, titulo):
    s = lee(wiki, titulo)
    if not s: return None
    marcas = [(m.start(), RONDAS[m[1].strip()]) for m in re.finditer(r"^==([^=].*?)==\s*$", s, re.M) if m[1].strip() in RONDAS]; rondas = {}
    vuelta = [(m.start(), m[1].strip()) for m in re.finditer(r"^===([^=].*?)===\s*$", s, re.M)]
    def goles(t): return [[limpia(m[1]).strip("* "), re.sub(r"\s", "", "’, ".join(x for x in re.split(r"\|+", limpia(m[2])) if re.match(r"\d", x.strip()))).replace(",", ", ") + "’"] for m in re.finditer(r"\*\s*(.*?)\{\{goal\|(.*?)\}\}", t or "", re.I)]
    for pos, c in plantillas(s, r"\{\{\s*football ?box(?: collapsible)?"):
        r = [n for p, n in marcas if p < pos]
        if not r: continue
        p = params(c); m = re.search(r"(\d+)\s*[-–]\s*(\d+)", limpia(p.get("score", ""))); sub = [n for q, n in vuelta if q < pos]
        nivel = [(re.search(r"\((\d)\)", limpia(p.get(k, ""))) or [0, 0])[1] for k in ("team1", "team2")]; pen = re.search(r"(\d+)\s*[-–]\s*(\d+)", limpia(p.get("penaltyscore", "")))
        rondas.setdefault(r[-1], []).append({"d": fecha(p.get("date", "")), "h": (re.search(r"\d{1,2}:\d\d", p.get("time", "")) or [""])[0], "l": club(p.get("team1", "")), "v": club(p.get("team2", "")), "nl": nivel, "r": [int(m[1]), int(m[2])] if m else None,
            "pr": bool(re.search("yes|a\\.?e\\.?t", p.get("aet", "") + p.get("score", ""), re.I)), "pen": [int(pen[1]), int(pen[2])] if pen else None, "gl": goles(p.get("goals1")), "gv": goles(p.get("goals2")), "c": ", ".join(x for x in (limpia(p.get("stadium", "")), limpia(p.get("location", ""))) if x), "a": limpia(p.get("referee", "")), "as": re.sub(r"\D", "", limpia(p.get("attendance", ""))), "i": {"First leg": "Ida", "Second leg": "Vuelta"}.get(sub[-1] if sub else "", "")})
    return {"id": cid, "n": nombre, "s": sexo, "url": enlace(wiki, titulo), "rondas": [[n, sorted(ps, key=lambda x: (x["d"], x["h"]))] for n, ps in rondas.items()]} if rondas else None

def main():
    ant = json.loads(SALIDA.read_text(encoding="utf-8")) if SALIDA.exists() else {"comps": [], "equipos": {}}; viejo = {c["id"]: c for c in ant["comps"]}; comps, eq = [], {}
    def clave(nombre, sexo):
        """Un equipo por nombre y sexo; la clave sirve de dirección en la web"""
        k = "n-" + slug(nombre) + ("-f" if sexo == "f" else ""); eq.setdefault(k, nombre); return k
    def conserva(cid, por):
        print(f"{cid}: {por}" + ("; se conserva lo que había" if cid in viejo else ""))
        if cid in viejo: comps.append(viejo[cid]); eq.update({k: v for k, v in ant["equipos"].items() if json.dumps(viejo[cid], ensure_ascii=False).count(f'"{k}"')})
    for c in COMPETICIONES:
        d = competicion(*c)
        if not d: conserva(c[0], "sin datos"); continue
        for g in d["g"]:
            nt, xn = g.pop("nt"), g.pop("xn"); k = {x: clave(n, d["s"]) for x, n in nt.items()}; porn = {slug(n): v for v, n in ((k[x], n) for x, n in nt.items())}
            for r in g["t"]: r[0] = k[r[0]]
            pore = {}; [pore.setdefault(esencia(n), []).append(k[x]) for x, n in nt.items()]; unico = lambda n: pore[esencia(n)][0] if len(pore.get(esencia(n), [])) == 1 else None
            def parecido(n):                 # el nombre corto de una página cabe entero en el largo de la otra
                e = set(esencia(n).split()); c = {v[0] for y, v in pore.items() if len(v) == 1 and e and (e <= set(y.split()) or set(y.split()) <= e)}; return c.pop() if len(c) == 1 else None
            if g.pop("xu", 0): kx = {x: unico(n) or parecido(n) for x, n in xn.items()}
            else: kx = {x: k.get(x) if x in k and (x not in xn or slug(xn[x])[:4] == slug(nt[x])[:4]) else porn.get(slug(xn.get(x, ""))) or k.get(x) for x in {y for m in g["x"] for y in m[:2]}}
            g["x"] = [[kx[a], kx[b], x, y] for a, b, x, y in g["x"] if kx.get(a) and kx.get(b)]
        comps.append(d)
        for g in d["g"]: print(f"{d['n']} · {g['n']}: {len(g['t'])} equipos, {jugados(g) // 2} partidos en la tabla, {len(g['x'])} resultados, {len(g['gol'])} goleadores, a {g['act']}")
    liga = {}; [liga.setdefault((c["s"], esencia(eq[r[0]])), []).append(r[0]) for c in comps for g in c.get("g", []) for r in g["t"] if not re.search(r" [BCD]$| Promesas$", eq[r[0]])]
    def de_copa(n, sexo):                    # en la Copa se usa el nombre corto: si solo hay un equipo de liga que cuadre, es ese
        n = ALIAS[sexo].get(n, n); l = liga.get((sexo, esencia(n)), []); return l[0] if len(set(l)) == 1 else clave(n, sexo)
    for c in COPAS:
        d = copa(*c)
        if not d: conserva(c[0], "sin datos"); continue
        for _, ps in d["rondas"]:
            for p in ps:
                for l in "lv": p[l] = de_copa(p[l], d["s"]) if p[l] else None
        comps.append(d); print(f"{d['n']}: " + ", ".join(f"{n} {len(ps)}" for n, ps in d["rondas"]))
    if not comps: sys.exit("No ha llegado ninguna competición; no se toca nada")
    SALIDA.write_text('{"temporada":' + json.dumps(T) + ',"equipos":' + json.dumps(dict(sorted(eq.items())), ensure_ascii=False, separators=(",", ":")) + ',"comps":[\n' + ",\n".join(json.dumps(c, ensure_ascii=False, separators=(",", ":")) for c in comps) + "\n]}\n", encoding="utf-8")

if __name__ == "__main__": main()
