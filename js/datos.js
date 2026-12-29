// Datos: RFFM (por grupos y por semanas), RFEF nacional, noticias y galerías. Todo acaba con la misma forma para que las vistas no distingan el origen.
import C from './config.js';
import { SERV } from './api.js';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const sin = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export const may = s => s ? s[0].toUpperCase() + s.slice(1) : s;

// ───────── Lectura
let base = '', PAQ = null;
const memo = new Map();
const json = async (u, ms = 12000) => { if (SERV.lee && !/^https?:/.test(u)) return SERV.lee('archivo', u); const r = await fetch(u, { signal: AbortSignal.timeout(ms) }); if (!r.ok) throw Error(r.status); return r.json(); };
export function pide(f) {
  if (!memo.has(f)) {
    const p = PAQ?.[f] ? pide(PAQ[f]).then(a => a[f]) : json(f.startsWith('contenido/') || f.startsWith('datos/') ? f : base + f + (base.startsWith('http') ? '?v=' + encodeURIComponent(IX.actualizado) : ''));
    p.catch(() => memo.delete(f)); memo.set(f, p);
  }
  return memo.get(f);
}

export let IX, EQ, NAC, ESCN, NOT = [], GAL = [], PROPIAS = [], FIRMAS = {};
export const GR = {}, LI = {}, DE = {}, NG = {}, CLUBN = {}, NC = {};

export async function arranca() {      // el servidor la repite cada pocos minutos: lee primero y cambia todo de golpe, para que nadie vea los datos a medias
  const pa = C.paquetes ? await json('datos/paquetes.json') : null; let ix, ba;
  for (const [i, b] of C.datos.entries()) {
    try { ix = pa ? await json('datos/indice.json') : await json(b + 'indice.json', i < C.datos.length - 1 ? 4000 : 20000); ba = pa ? 'datos/' : b; break; } catch { }
  }
  if (!ix) throw Error('sin datos');
  const eqs = json(ba + 'equipos.json' + (ba.startsWith('http') ? '?v=' + encodeURIComponent(ix.actualizado) : ''));
  const [eq, nac, escn, not, gal, pro, fir] = await Promise.all([eqs, C.nacional ? json(C.nacional, 5000).then(x => x.comps && x.equipos ? x : Promise.reject()).catch(() => json('datos/nacional.json')) : json('datos/nacional.json'), json('datos/escudos_nacionales.json').catch(() => ({ e: {} })), json('contenido/noticias.json').catch(() => []), json('contenido/galerias.json').catch(() => []), json('contenido/ligas.json').catch(() => []), json('contenido/firmas.json').catch(() => ({}))]);
  memo.clear(); CO.clear(); BR.clear(); for (const o of [GR, LI, DE, NG, CLUBN, NC]) for (const k in o) delete o[k];
  PAQ = pa; IX = ix; base = ba; EQ = eq; NAC = nac; ESCN = escn; NOT = not; GAL = gal; PROPIAS = pro; FIRMAS = fir;
  for (const c of IX.ligas) { LI[c.id] = c; for (const g of c.g) { GR[g.id] = { ...g, liga: c }; DE[g.id] = []; } }
  for (const i in EQ) { EQ[i][2] = EQ[i][2].filter(g => GR[g]); for (const g of EQ[i][2]) DE[g].push(i); }
  for (const c of NAC.comps) { NC[c.id] = c; for (const g of c.g || []) { NG[g.id] = { ...g, liga: c }; for (const r of g.t) CLUBN[r[0]] = g.id; } }
}
// Lo publicado en el panel después de la última copia
export async function novedades() {
  const lee = e => json(C.panel + e, 8000);
  const [n, g] = await Promise.all([lee('NewsPost?q=%7B%22status%22:%22published%22%7D&sort=-created_date&limit=40'), lee('PhotoGallery?sort=-created_date&limit=30')]);
  const hay = new Set([...NOT, ...GAL].map(x => x.id)), t = v => String(v || '').replace(/\s+/g, ' ').trim(), f = u => u ? [u, 1200, 800] : null;
  const nn = n.filter(x => !hay.has(x.id)).map(x => ({ id: x.id, titulo: t(x.title), entradilla: t(x.subtitle) || t(x.summary), resumen: t(x.summary), html: x.content || '', tipo: x.category || 'noticia', liga: t(x.league_name), autor: t(x.author), fecha: x.created_date.slice(0, 16), portada: f(x.cover_image), pie: t(x.cover_caption), video: t(x.video_url), fotos: (x.extra_images || []).map(f) }));
  const gg = g.filter(x => !hay.has(x.id)).map(x => ({ id: x.id, titulo: t(x.title), autor: t(x.photographer), fecha: x.created_date.slice(0, 10), portada: f(x.cover_image), fotos: (x.photos || []).map(f) }));
  const orden = (a, b) => b.fecha.localeCompare(a.fecha); NOT = [...nn, ...NOT].sort(orden); GAL = [...gg, ...GAL].sort(orden); return nn.length + gg.length;
}

// ───────── Conexión en directo con la RFFM
let API = null; const vivas = new Map();
export async function rffm(q, dura = 300) {
  const s = new URLSearchParams(q).toString(), m = vivas.get(s); if (m && m.fin > Date.now()) return m.p;
  const p = (async () => {
    let err = Error('red');
    for (const b of API ? [API] : C.api) {
      let r; try { r = await fetch(`${b}?${s}`, { signal: AbortSignal.timeout(11000) }); } catch { continue; }
      if (!/json/.test(r.headers.get('content-type') || '')) continue;
      const d = await r.json().catch(() => null); if (!d) continue; API = b;
      if (r.ok) return d; err = Error(d.error || 'La RFFM no ha contestado'); err.rffm = true; break;
    }
    throw err;
  })();
  vivas.set(s, { fin: Date.now() + dura * 1000, p }); p.catch(() => vivas.delete(s)); return p;
}

// ───────── Fechas: siempre en hora de Madrid. Clave de día: AAMMDD
const TZ = { timeZone: 'Europe/Madrid' };
export const ahora = () => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { ...TZ, year: '2-digit', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map(x => [x.type, x.value])); return { d: p.year + p.month + p.day, m: p.hour * 60 + +p.minute }; };
export const aFecha = d => new Date(Date.UTC(2000 + +d.slice(0, 2), d.slice(2, 4) - 1, +d.slice(4, 6), 12));
export const aClave = f => f.toISOString().slice(2, 10).replace(/-/g, '');
export const suma = (d, n) => { const f = aFecha(d); f.setUTCDate(f.getUTCDate() + n); return aClave(f); };
export const fecha = (d, o = { weekday: 'long', day: 'numeric', month: 'long' }) => d ? new Intl.DateTimeFormat('es-ES', { ...o, timeZone: 'UTC' }).format(aFecha(d)).replace(/\.(?=,| |$)/g, '') : 'Sin fecha';
export const corta = d => fecha(d, { day: 'numeric', month: 'short' });
export const iso = s => s ? s.slice(2, 4) + s.slice(5, 7) + s.slice(8, 10) : '';
const lunes = d => suma(d, -((aFecha(d).getUTCDay() + 6) % 7));
export const minutos = h => +h.slice(0, 2) * 60 + +h.slice(3);

// ───────── Partidos y grupos de la RFFM
export const orden = (a, b) => (a.d || '999999').localeCompare(b.d || '999999') || (a.h || '99').localeCompare(b.h || '99');
const deJornada = (g, r, m, f) => ({ g, l: m[0], v: m[1], gl: m[2], gv: m[3], d: m[4], h: m[5], w: m[6] >= 0 ? f[m[6]] : '', id: m[7], j: r[0], nj: r[4] });
export async function grupo(g) {
  if (NG[g]) return grupoN(g);
  const a = await pide(`c/${GR[g].liga.id}.json`), d = a.g[g];
  return { ...d, z: d.z.map(z => [z[0] || 'Ascenso', tipoZona(z[0])]), jor: d.r.map(r => ({ n: r[0], d: r[1], ps: r[2].map(m => deJornada(g, r, m, a.f)), descansan: r[3], nj: r[4] })), ps: d.r.flatMap(r => r[2].map(m => deJornada(g, r, m, a.f))) };
}
const grupoN = g => ({ t: NG[g].t, z: NG[g].z, jor: [], ps: NG[g].x.map(([l, v, gl, gv], i) => ({ g, l, v, gl, gv, d: '', h: '', id: 'x' + i })), nac: true });
export const tipoZona = n => /^playoff/i.test(n) ? 'p' : /mejores/i.test(n) ? 'p' : /^(ascenso|$)/i.test(n || '') ? 'a' : /peores/i.test(n) ? 'm' : /^descenso/i.test(n) ? 'd' : 'k';
export async function dia(d) {
  const s = await pide(`s/${lunes(d)}.json`).catch(() => ({})), out = {};
  for (const [g, ps] of Object.entries(s[d] || {})) if (GR[g]) out[g] = ps.map(m => ({ g, l: m[0], v: m[1], gl: m[2], gv: m[3], d, h: m[4], id: m[5], j: m[6], nj: m[7] ?? m[6] })).sort(orden);
  return out;
}
export const jornada = j => /^\d+$/.test(j) ? 'Jornada ' + j : may(String(j || '').toLowerCase());
export const varios = g => (GR[g] || NG[g]).liga.g.length > 1;
export const titGrupo = g => { const x = GR[g] || NG[g]; return x.liga.n + (varios(g) ? ' · ' + x.n : ''); };
export const principal = i => EQ[i][2].find(x => !GR[x].liga.copa) || EQ[i][2][0];
export const esMenor = g => /^(infantil|alevin|benjamin|prebenjamin|debutante)/.test(GR[g]?.liga.k || '');
export const persona = (n, g) => C.nombresMenores === 'iniciales' && esMenor(g) ? n.split(' ').map((p, i) => i ? p[0] + '.' : p).join(' ') : n;

// En juego
export const VIVO = new Map();
export const posible = m => { const a = ahora(), t = m.h ? a.m - minutos(m.h) : -1; return m.gl == null && m.d === a.d && t >= 0 && t < 150; };
export function estado(m) {
  const p = VIVO.get(m.id); if (p && m.gl == null && (p.gl != null || p.juego)) return { gl: p.gl ?? 0, gv: p.gv ?? 0, juego: p.juego, fin: !p.juego };
  if (m.gl != null) return { gl: m.gl, gv: m.gv, fin: true };
  const a = ahora(); return { gl: null, gv: null, paso: !!m.d && (m.d < a.d || (m.d === a.d && m.h && a.m - minutos(m.h) >= 150)) };
}

// ───────── Clasificaciones calculadas (casa y fuera), forma y estadísticas
export function lado(D, cual) {
  const c = Object.fromEntries(D.t.map(r => [r[0], [r[0], 0, 0, 0, 0, 0, 0, 0, -1, 0]]));
  for (const m of D.ps) { if (m.gl == null) continue; for (const casa of cual === 'casa' ? [1] : cual === 'fuera' ? [0] : [1, 0]) { const r = c[casa ? m.l : m.v]; if (!r) continue; const a = casa ? m.gl : m.gv, b = casa ? m.gv : m.gl; r[1]++; r[a > b ? 2 : a < b ? 4 : 3]++; r[5] += a; r[6] += b; r[7] += a > b ? 3 : a === b ? 1 : 0; } }
  return Object.values(c).sort((a, b) => b[7] - a[7] || (b[5] - b[6]) - (a[5] - a[6]) || b[5] - a[5]);
}
export const res = (m, i) => { const d = (m.gl - m.gv) * (m.l === i ? 1 : -1); return d > 0 ? 'G' : d ? 'P' : 'E'; };
export const suyos = (D, i) => D.ps.filter(m => m.l === i || m.v === i).sort(orden);
export const forma = (D, i, n = 5) => D.nac ? [] : suyos(D, i).filter(m => m.gl != null).slice(-n);
export function evolucion(D, i) {   // puesto al acabar cada jornada
  const pts = Object.fromEntries(D.t.map(r => [r[0], [0, 0, 0]])), out = [];
  for (const j of D.jor) {
    if (!j.ps.some(m => m.gl != null)) continue;
    for (const m of j.ps) if (m.gl != null && pts[m.l] && pts[m.v]) for (const [e, a, b] of [[m.l, m.gl, m.gv], [m.v, m.gv, m.gl]]) { const p = pts[e]; p[0] += a > b ? 3 : a === b ? 1 : 0; p[1] += a - b; p[2] += a; }
    out.push([j.n, 1 + Object.entries(pts).filter(([e, p]) => e !== i && (p[0] - pts[i][0] || p[1] - pts[i][1] || p[2] - pts[i][2]) > 0).length]);
  }
  return out;
}
export function cifras(D) {
  const j = D.ps.filter(m => m.gl != null), n = j.length; if (!n) return null;
  const g = j.reduce((s, m) => s + m.gl + m.gv, 0), l = j.filter(m => m.gl > m.gv).length, e = j.filter(m => m.gl === m.gv).length, pj = D.t.filter(r => r[1]);
  const mejor = f => pj.length ? pj.reduce((a, b) => f(b) > f(a) ? b : a) : null;
  return { n, g, media: g / n, l, e, v: n - l - e, cero: j.filter(m => !m.gl || !m.gv).length, paliza: j.reduce((a, b) => Math.abs(b.gl - b.gv) > Math.abs(a.gl - a.gv) || (Math.abs(b.gl - b.gv) === Math.abs(a.gl - a.gv) && b.gl + b.gv > a.gl + a.gv) ? b : a), goles: j.reduce((a, b) => b.gl + b.gv > a.gl + a.gv ? b : a), ataque: mejor(r => r[5] / r[1]), defensa: mejor(r => -r[6] / r[1]) };
}

// ───────── Nombres cortos: «A.D. Unión Adarve A» → Unión Adarve A. El completo está en la ficha
const ABREV = [[/\bEsc(?:uelas?)?\.? (?:Mpal\.|Mun\.|Municipal) (?:de )?(?:Fut\.|Fútbol|F\.) (?:Pvo\. |de )?/, 'EMF '], [/\b(?:Escuelas? (?:de )?(?:Fútbol|Fut\.|F\.)|Esc\. ?(?:de )?F(?:ut)?\.) (?:de )?/, 'EF '], [/\bEsc(?:uelas?)?\.? (?:Dep\.|Deportivas?) (?:de )?(?:Fútbol )?(?:Mpal\. )?(?:de )?/, 'ED '], [/\bEsc(?:uela)?\.? (?:Mun\.|Municipal) (?:de )?/, 'EM '],
  [/Gredos San Diego - /, 'GSD '], [/ \(FS\) /, ' '], [/\bFútbol Sala\b/g, 'FS'], [/\bUnión Deportiva\b/, 'UD'], [/\bUniversidad\b/, 'Univ.'], [/\bAsoc\. ?Vec\./, 'A.V.'], [/\bAsoc\. ?Dep\. /, ''], [/\bReal C\.D\./, 'R.C.D.'], [/ (Madrid) (?:Club de Fútbol|C\.F\.) Femenino/, ' $1 C-FF']];
const CLUB = [/^ (?:S\.A\.D\.?|SAD) /, /^ (?:Club|Agrupación) (?:Deportivo Elemental |Deportiv[oa] |de Fútbol |de Atletismo |Polid\. )?/, /^ (?:A\. ?D\.?(?:Y\.? ?C\.)?|A\.D\.C\.(?:R\.)?|A\.C\.[DR]\.|A\.J\.D\.C\.|A\.S\.D\.|AD|ASD|C\.F\.(?:D\.)?|C\.D\.?|C\.D\.[EBA]\.?|C\.P\.|C\.R\.|C\.S\.D\.|C\.|CDE\.?|CDB|CD|U\.D\.|F\.C\.|FC) (?:de Fútbol )?/,
  / (?:S\.?A\.?D\.?|C\.?F\.?F?|F\.?C\.?|C\.?D|C\.D\.|F\.S\.[FM]\.?|FSF|Club de Fútbol|Fútbol Club)(?= $| - )/];
function breve(s) {
  const [, n, l = ''] = s.match(/^(.*?)(?: ([A-Z]))?$/), junta = x => x.replace(/ +/g, ' '); let x = junta(` ${n} `); for (const [a, b] of ABREV) x = junta(x.replace(a, b)); const largo = x.replace(CLUB[0], ' ').replace(/ (?:S\.A\.D\.|SAD) $/, ' ');
  for (let a = ''; a !== x;) { a = x; for (const r of CLUB) { const y = junta(x.replace(r, ' ')); if (y.trim()) x = y; } }
  if (x.trim().length < 6) x = largo; x = x.replace('C-FF', 'CFF').replace(/\b(?:[A-ZÁÉÍÓÚ]\.)+(?:[A-Z]\b\.?)?(?= |$)/g, m => m.length > 2 ? m.replace(/\./g, '') : m).trim().replace(/\.$/, ''); return (may(x) + ' ' + l).trim();
}
const BR = new Map(), CO = new Map(), br = i => BR.get(i) || BR.set(i, breve(EQ[i][0])).get(i);
export const nombre = i => NAC.equipos[i] || EQ[i]?.[0] || 'Equipo';
export function corto(i) {      // si dos equipos del mismo grupo quedaran igual, se usa el nombre completo
  if (NAC.equipos[i]) return NAC.equipos[i];
  if (!EQ[i]) return 'Equipo';
  if (!CO.has(i)) { const k = br(i); let s = EQ[i][2].some(g => DE[g].some(o => o !== i && br(o) === k)) ? EQ[i][0] : k; if (/ A$/.test(s) && !EQ[i][2].some(g => DE[g].some(o => o !== i && br(o).slice(0, -2) === k.slice(0, -2)))) s = s.slice(0, -2); CO.set(i, s); }
  return CO.get(i);
}
