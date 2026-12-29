// Conexión directa con rffm.es para lo que no se guarda en datos/: plantillas, actas, goleadores y marcadores en juego.
// La RFFM no deja que otra web lea sus páginas desde el navegador, así que la app se lo pide a este servidor y él a la RFFM.
//
//   node servidor.mjs          sirve la app completa en http://localhost:8080
//   netlify/functions/rffm.mjs     la misma conexión, publicada en Netlify (la web de la app)
//
// Solo pide la ficha que alguien acaba de abrir, no la guarda en el proyecto (solo se reutiliza la respuesta unas horas como mucho) y descarta lo que la app no enseña (domicilios, teléfonos, correos y fotos).
const RFFM = 'https://www.rffm.es', MEM = new Map(), num = v => +v || 0, cod = v => /^\d{1,10}$/.test(v || '') ? v : null;
const mayus = p => p.toLowerCase().replace(/(^|[\s'’.-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase()).replace(/ (De|Del|La|Las|Los|Y|E)(?= )/g, m => m.toLowerCase());
const persona = s => { const [a, n] = String(s || '').replace(/\s+/g, ' ').trim().split(/\s*,\s*/); return mayus(n ? `${n} ${a}` : a); };      // «PÉREZ GIL, ANA» → «Ana Pérez Gil»
class Fallo extends Error { constructor(estado, m) { super(m); this.estado = estado; } }

async function pide(ruta, signal = AbortSignal.timeout(9000)) {
  let r; try { r = await fetch(RFFM + ruta, { headers: { 'user-agent': 'Mozilla/5.0' }, signal }); } catch { throw new Fallo(502, 'rffm.es no responde'); }
  if (!r.ok) throw new Fallo(502, `rffm.es responde ${r.status}`); return r;
}
const pagina = async (ruta, limite) => { const m = (await (await pide(ruta, limite)).text()).match(/<script id="__NEXT_DATA__"[^>]*>(.*?)<\/script>/s); return m && JSON.parse(m[1]).props?.pageProps || {}; };
// La RFFM contesta a veces una ficha vacía la primera vez que se le pide: se intenta hasta tres veces, sin pasar de 9 segundos en total
async function lee(ruta, dato) {
  const limite = AbortSignal.timeout(9000); for (let n = 1; ; n++) { const x = dato(await pagina(ruta, limite)); if (x || n === 3) return x; await new Promise(s => setTimeout(s, 300 * n)); }
}
const hay = s => /\p{L}/u.test(s || '') && !/^\s*no presenta\s*$/i.test(s), entero = v => /^\d+$/.test(v || '') ? +v : null, cargo = s => { const t = String(s || '').replace(/\s+/g, ' ').trim(); return t.length < 4 ? t : t[0] + t.slice(1).toLowerCase().replace(/ fisico\b/, ' físico').replace(/\barbitro\b/, 'árbitro'); };

const VER = {
  // segundos que vale la respuesta, y cómo se obtiene
  plantilla: [6 * 3600, async q => {
    const id = cod(q.get('equipo')); if (!id) throw new Fallo(400, 'Falta el equipo');
    const t = await lee('/fichaequipo/' + id, p => p.team?.nombre_equipo && p.team);
    if (!t) throw new Fallo(404, 'La RFFM no tiene ficha de este equipo');
    const l = (k, c) => (t[k] || []).filter(x => x.nombre?.trim()).map(x => ({ id: x[c], n: persona(x.nombre) }));
    return { jugadores: l('jugadores_equipo', 'cod_jugador'), tecnicos: l('tecnicos_equipo', 'cod_tecnico'), auxiliares: l('auxiliares_equipo', 'cod_auxiliar'), delegados: l('delegados_equipo', 'cod_delegado') };
  }],
  acta: [300, async q => {
    const id = cod(q.get('acta')); if (!id) throw new Fallo(400, 'Falta el partido');
    const a = await lee('/acta-partido/' + id, p => p.game?.codacta === id && p.game); if (!a) throw new Fallo(404, 'La RFFM no tiene el acta de este partido');
    // hechos: { l equipo (0 local, 1 visitante), m minuto, t tipo, id y n persona }. Tipos: g gol, p de penalti, pp en propia puerta (cuenta para el rival), a amarilla, aa segunda amarilla, r roja y c cambio (s: quien sale)
    const hechos = [], equipos = ['local', 'visitante'].map((s, l) => {
      const de = k => a[`${k}_equipo_${s}`] || [], pon = (x, t, o) => hechos.push({ l, m: entero(x.minuto), t, id: x.codjugador, n: persona(x.nombre_jugador), ...o });
      const jugadores = de('jugadores').filter(x => hay(x.nombre_jugador)).map(x => ({ id: x.codjugador, n: persona(x.nombre_jugador), d: entero(x.dorsal), t: x.titular === '1', c: x.capitan === '1', p: x.portero === '1' })).sort((x, y) => y.p - x.p || x.d - y.d);
      const tecnicos = [[a[`cod_entrenador_${s}`], a[`entrenador_${s}`], 'Entrenador/a'], [a[`cod_entrenador2_${s}`] ?? a[`cod_entrenador_${s}2`], a[`entrenador2_${s}`], '2.º entrenador/a'], ...(a[`otros_tecnicos_${s}`] || []).map(x => [x.cod_tecnico, x.nombre, cargo(x.tipo)]), ['', a[`delegado${s}`] ?? a[`delegado_${s}`], 'Delegado/a'], ['', l ? '' : a.delegadocampo, 'Delegado/a de campo']]
        .filter((x, i, t) => hay(x[1]) && t.findIndex(y => y[1] === x[1]) === i).map(([id, n, c]) => ({ id, n: persona(n), c }));
      de('goles').forEach(x => pon(x, { 101: 'p', 102: 'pp' }[x.tipo_gol] || 'g', x.tipo_gol === '102' ? { l: 1 - l } : {}));
      de('tarjetas').forEach(x => pon(x, x.codigo_tipo_amonestacion === '101' ? 'r' : x.segunda_amarilla === '1' ? 'aa' : 'a', jugadores.some(j => j.id === x.codjugador) ? {} : { c: tecnicos.find(y => y.id === x.codjugador)?.c || 'Cuerpo técnico' }));
      de('sustituciones').forEach(x => pon({ ...x, codjugador: x.codjugador_entra, nombre_jugador: x.nombre_jugador_entra }, 'c', { s: { id: x.codjugador_sale, n: persona(x.nombre_jugador_sale) } }));
      return { sistema: a[`esquema_${s}`] || '', jugadores, tecnicos: tecnicos.map(({ n, c }) => ({ n, c })) };
    });
    return {
      cerrada: a.acta_cerrada === '1', gl: entero(a.goles_local), gv: entero(a.goles_visitante), equipos, hechos: hechos.sort((x, y) => (x.m ?? 999) - (y.m ?? 999)), arbitros: (a.arbitros_partido || []).filter(x => hay(x.nombre_arbitro)).map(x => ({ n: persona(x.nombre_arbitro), c: cargo(x.tipo_arbitro).replace(/^Arb/, 'Árb') })),
      penaltis: a.hay_penaltis === '1' ? { r: [num(a.penaltis_casa), num(a.penaltis_fuera)], t: (a.goles_penalti || []).sort((x, y) => x.orden - y.orden).map(x => ({ l: x.codequipo === a.codigo_equipo_local ? 0 : 1, n: persona(x.nombre), ok: x.marcado === '1' })) } : null
    };
  }],
  goleadores: [3600, async q => {
    const g = cod(q.get('grupo')), c = cod(q.get('liga')); if (!g || !c) throw new Fallo(400, 'Falta el grupo');
    const d = await (await pide(`/api/scorers?idGroup=${g}&idCompetition=${c}`)).json();
    return { goles: (d?.goles || []).map(x => ({ id: x.codigo_jugador, n: persona(x.jugador), e: x.codigo_equipo, pj: num(x.partidos_jugados), g: num(x.goles), p: num(x.goles_penalti) })) };
  }],
  jornada: [45, async q => {
    const g = cod(q.get('grupo')), j = cod(q.get('jornada')); if (!g || !j) throw new Fallo(400, 'Falta el grupo');
    const d = await (await pide(`/api/results?idGroup=${g}&round=${j}`)).json(), gol = v => /^\d+$/.test(v || '') ? +v : null;
    return { partidos: (d?.partidos || []).map(p => ({ id: p.codacta, gl: gol(p.Goles_casa), gv: gol(p.Goles_visitante), juego: p.partido_en_juego === '1', nota: String(p.motivo_estado || '').trim() })) };
  }]
};

export async function GET(peticion) {
  const cab = { 'content-type': 'application/json; charset=utf-8', 'access-control-allow-origin': '*', 'x-robots-tag': 'noindex, nofollow' }, q = new URL(peticion.url, 'http://x').searchParams, ver = Object.hasOwn(VER, q.get('ver') || '') && VER[q.get('ver')];
  try {
    if (!ver) throw new Fallo(400, 'Petición desconocida');
    const k = ['ver', 'equipo', 'grupo', 'liga', 'jornada', 'acta'].map(x => q.get(x)).join('|'); let e = MEM.get(k);
    if (!e || e.fin < Date.now()) { e = { fin: Date.now() + ver[0] * 1000, dato: ver[1](q) }; if (MEM.size > 300) MEM.delete(MEM.keys().next().value); MEM.set(k, e); e.dato.catch(() => MEM.delete(k)); }
    return new Response(JSON.stringify(await e.dato), { headers: { ...cab, 'cache-control': `public, max-age=${ver[0]}, s-maxage=${ver[0]}` } });
  } catch (e) { return new Response(JSON.stringify({ error: e instanceof Fallo ? e.message : 'No se ha podido leer la respuesta de la RFFM' }), { status: e.estado || 502, headers: { ...cab, 'cache-control': 'no-store' } }); }
}

if (process.argv[1] && import.meta.url === (await import('node:url')).pathToFileURL(process.argv[1]).href) {
  const { createServer } = await import('node:http'), { readFile } = await import('node:fs/promises'), path = await import('node:path');
  const RAIZ = import.meta.dirname, TIPO = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', webp: 'image/webp', woff2: 'font/woff2', jpg: 'image/jpeg', png: 'image/png', webmanifest: 'application/manifest+json' }, puerto = process.env.PORT || 8080;
  createServer(async (q, r) => {
    const u = new URL(q.url, 'http://x');
    if (u.pathname === '/api/rffm') { const x = await GET({ url: u.href }); r.writeHead(x.status, Object.fromEntries(x.headers)); return r.end(await x.text()); }
    const f = path.join(RAIZ, decodeURIComponent(u.pathname).replace(/\/$/, '/index.html'));
    try { if (!f.startsWith(RAIZ + path.sep) || f.includes(path.sep + '.')) throw 0; const b = await readFile(f); r.writeHead(200, { 'content-type': (TIPO[f.split('.').pop()] || 'application/octet-stream') + '; charset=utf-8', 'cache-control': 'no-cache' }); r.end(b); }
    catch { r.writeHead(404).end('No encontrado'); }
  }).listen(puerto, () => console.log(`ZONARFEF en http://localhost:${puerto}`));
}
