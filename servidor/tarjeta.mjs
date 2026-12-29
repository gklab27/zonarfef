// La imagen que sale al compartir: /tarjeta/partido/<grupo>-<id>.jpg, /tarjeta/equipo/<id>.jpg, /tarjeta/noticia/<id>.jpg…
import path from 'node:path';
import * as D from '../js/datos.js';
import * as U from '../js/ui.js';
import * as P from '../js/piezas.js';
import * as L from '../js/directo.js';
import { RAIZ, archivo, fresco, directo } from './base.mjs';
const { esc, corto, nombre, GR, NG, titGrupo, fecha } = D, W = 1200, H = 630, ORO = '#e6b84d', letras = ['titular', 'texto', 'fuerte'].map(f => path.join(RAIZ, `servidor/fuentes/${f}.ttf`)), MEM = new Map();
const svg = async (h, w = W, a = H) => { const { Resvg } = await import('@resvg/resvg-js'); return new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${a}" viewBox="0 0 ${w} ${a}">${h}</svg>`, { font: { fontFiles: letras, loadSystemFonts: false, defaultFontFamily: 'Inter' } }); };
const ancho = async (t, c) => (await svg(`<text x="0" y="200" ${c}>${esc(t)}</text>`, 4000, 400)).getBBox()?.width || 0;
const TIT = s => `font-family="Archivo" font-weight="800" font-size="${s}"`, TX = (s, w = 500) => `font-family="Inter" font-weight="${w}" font-size="${s}"`;
// Parte un texto en líneas que caben; si no cabe en las que hay, reduce la letra
async function lineas(t, max, s, n, est) { for (; s > 20; s -= 4) { const l = []; let a = ''; for (const p of t.split(' ')) { const b = a ? a + ' ' + p : p; if (await ancho(b, est(s)) <= max) a = b; else { if (a) l.push(a); a = p; } } l.push(a); if (l.length <= n && (await Promise.all(l.map(x => ancho(x, est(s))))).every(x => x <= max)) return [l, s]; } return [[t], 20]; }
async function dibujo(i, s) {      // escudo recortado de su lámina, en PNG
  const k = i + '|' + s; if (MEM.has(k)) return MEM.get(k); const l = U.lamina(i); let r = null;
  if (l) { const sharp = (await import('sharp')).default, b = await archivo(l[0]), { width, height } = await sharp(b).metadata(), w = Math.floor(width / l[2]), h = Math.floor(height / l[3]); r = 'data:image/png;base64,' + (await sharp(b).extract({ left: l[1] % l[2] * w, top: Math.floor(l[1] / l[2]) * h, width: w, height: h }).resize(s, s, { kernel: 'lanczos3', fit: 'contain', background: '#0000' }).png().toBuffer()).toString('base64'); }
  if (MEM.size > 400) MEM.clear(); MEM.set(k, r); return r;
}
const escudo = async (i, n, x, y, s) => { const d = await dibujo(i, s); return d ? `<image href="${d}" x="${x}" y="${y}" width="${s}" height="${s}"/>` : `<g transform="translate(${x} ${y}) scale(${s / 40})"><path d="M20 2.5l14.5 4.500v12c0 9.500-6 15.500-14.500 19-8.500-3.500-14.500-9.500-14.500-19V7z" fill="#24406e" stroke="#5b76a6"/><text x="20" y="24" text-anchor="middle" fill="#fff" ${TIT(11)}>${esc(U.siglas(n || corto(i)))}</text></g>`; };
const imagen = async (f, w, mime = 'webp') => { const sharp = (await import('sharp')).default; return 'data:image/png;base64,' + (await sharp(await archivo(f)).resize(w, w, { fit: 'contain', background: '#0000' }).png().toBuffer()).toString('base64'); };
async function marco(h, arriba = '') {
  const lo = await imagen('img/logo.png', 56);
  return `<defs><linearGradient id="f" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1a3462"/><stop offset=".55" stop-color="#10203c"/><stop offset="1" stop-color="#0a1424"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#f)"/><path d="M760 0h150L560 630H410z" fill="#fff" opacity=".035"/><path d="M960 0h60L670 630h-60z" fill="#fff" opacity=".035"/><rect width="${W}" height="8" fill="${ORO}"/>${arriba ? `<text x="600" y="76" text-anchor="middle" fill="${ORO}" ${TX(28, 700)}>${esc(arriba)}</text>` : ''}${h}<rect y="536" width="${W}" height="94" fill="#fff"/><image href="${lo}" x="44" y="555" width="56" height="56"/><text x="114" y="595" fill="#10203c" ${TIT(33)}>ZONARFEF</text><text x="1156" y="593" text-anchor="end" fill="#4d5d78" ${TX(24)}>Fútbol semiprofesional y modesto</text>`;
}
async function duelo(l, v, centro, arriba, abajo) {
  const n = async (x, cx) => { const [t, s] = await lineas(x.n, 370, 36, 2, TIT); return t.map((q, k) => `<text x="${cx}" y="${402 + k * s * 1.15}" text-anchor="middle" fill="#fff" ${TIT(s)}>${esc(q)}</text>`).join(''); }, g = /\d-\d/.test(centro);
  return marco(`${await escudo(l.i, l.n, 122, 128, 220)}${await escudo(v.i, v.n, 858, 128, 220)}<text x="600" y="${g ? 296 : 272}" text-anchor="middle" fill="#fff" ${TIT(g ? (centro.length > 4 ? 120 : 150) : 76)}>${esc(centro)}</text>${await n(l, 232)}${await n(v, 968)}${abajo ? `<text x="600" y="502" text-anchor="middle" fill="#c9d4e6" ${TX(27)}>${esc(abajo)}</text>` : ''}`, arriba);
}
async function titular(kick, t, sub, img) {
  const [l, s] = await lineas(t, img ? 720 : 1090, 66, 3, TIT), y = 300 - (l.length - 1) * s * .56; return marco(`${img ? `<image href="${img}" x="850" y="135" width="290" height="290"/>` : ''}<text x="56" y="${y - s - 6}" fill="${ORO}" ${TX(28, 700)}>${esc(kick)}</text>${l.map((q, k) => `<text x="56" y="${y + k * s * 1.12}" fill="#fff" ${TIT(s)}>${esc(q)}</text>`).join('')}${sub ? `<text x="56" y="${y + l.length * s * 1.12 + 6}" fill="#c9d4e6" ${TX(28)}>${esc(sub)}</text>` : ''}`);
}
const logoLiga = g => { const c = (GR[g] || NG[g]).liga; return U.logoLiga(c, 1).match(/src="([^"]+)"/)?.[1]; };
async function foto(f, raiz) { const sharp = (await import('sharp')).default, u = U.foto(f), r = await fetch(/^https?:/.test(u) ? u : raiz + '/' + u, { signal: AbortSignal.timeout(8000) }); if (!r.ok) throw Error(r.status); return sharp(Buffer.from(await r.arrayBuffer())).resize(W, H, { fit: 'cover', position: 'attention' }).jpeg({ quality: 80, mozjpeg: true }).toBuffer(); }

async function dibuja(q, raiz) {
  const [t, ...x] = q.split('/'), id = x.join('/'), dia = d => D.may(fecha(d, { weekday: 'long', day: 'numeric', month: 'long' }));
  if (t === 'noticia' || t === 'galeria') { const n = (t === 'noticia' ? D.NOT : D.GAL).find(y => y.id === id); if (!n) return; const f = n.portada || n.fotos[0]; return f ? foto(f, raiz) : titular(n.liga || 'Noticia', n.titulo, ''); }
  if (t === 'equipo' && D.EQ[id]?.[2].length) { const X = await D.grupo(D.principal(id)), k = X.t.findIndex(r => r[0] === id); return titular(titGrupo(D.principal(id)).replace(' · ', ', '), corto(id), k >= 0 && X.t[k][1] ? `${k + 1}.º con ${X.t[k][7]} puntos` : 'Partidos, tabla y plantilla', await dibujo(id, 290)); }
  if (t === 'club' && D.CLUBN[id]) return titular(titGrupo(D.CLUBN[id]).replace(' · ', ', '), nombre(id), '', await dibujo(id, 290));
  if (t === 'liga' && (GR[id] || NG[id])) { const X = await D.grupo(id), l = logoLiga(id), a = X.t[0]; return titular(`Temporada ${D.IX.temporada}`, titGrupo(id).replace(' · ', ', '), a?.[1] ? `Líder: ${corto(a[0])}, ${a[7]} puntos` : 'Clasificación y resultados', l && await imagen(l, 290)); }
  if (t === 'partido') { const [g, k] = id.split('-'); if (!GR[g]) return; const m = (await D.grupo(g)).ps.find(y => y.id === k); if (!m) return; return duelo({ i: m.l, n: corto(m.l) }, { i: m.v, n: corto(m.v) }, m.gl != null ? `${m.gl}-${m.gv}` : m.h || 'vs', `${titGrupo(g).replace(' · ', ', ')} · ${D.jornada(m.j)}`, m.d ? dia(m.d) : ''); }
  if (t === 'directo') { const d = await directo(id); if (!d) return; return duelo(d.l, d.v, d.est === 'previa' ? d.h || 'vs' : L.tanteo(d).join('-'), d.comp, L.enJuego(d) ? 'Minuto a minuto, en juego' : d.est === 'previa' ? dia(D.iso(d.d)) : L.ESTADO[d.est]); }
  const [k, a, b] = t.split('-'); if (k === 'semana') { const p = await P.semana(a); return p && titular('La semana en números', p.t, `Del ${fecha(p.lun, { day: 'numeric', month: 'long' })} al ${fecha(D.suma(p.lun, 6), { day: 'numeric', month: 'long' })}`); }
  if ((k === 'resumen' || k === 'previa') && GR[a]) { const X = await D.grupo(a), p = P[k](X, b - 1); if (!p) return; const de = `${titGrupo(a).replace(' · ', ', ')} · ${D.jornada(p.n)}`; return k === 'previa' ? duelo({ i: p.m.l, n: corto(p.m.l) }, { i: p.m.v, n: corto(p.m.v) }, p.m.h || 'vs', `Previa · ${de}`, p.m.d ? dia(p.m.d) : '') : titular(de, p.t, 'Resumen de la jornada', await dibujo(p.i, 290)); }
  if (t === 'zonarfef') return titular('Resultados, clasificaciones y noticias', 'El fútbol modesto, al completo', 'RFFM y RFEF, de Primera Federación a prebenjamines');
}
export async function GET(pet) {
  const u = new URL(pet.url), q = decodeURIComponent(u.pathname).slice(9).replace(/\.jpg$/, ''), raiz = (process.env.URL || u.origin).replace(/\/$/, '');
  try {
    await fresco(); let r = await dibuja(q, raiz); if (!r) return new Response('No existe', { status: 404 });
    if (typeof r === 'string') { const sharp = (await import('sharp')).default; r = await sharp((await svg(r)).render().asPng()).jpeg({ quality: 88, mozjpeg: true, chromaSubsampling: '4:4:4' }).toBuffer(); }
    return new Response(r, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=3600', 'netlify-cdn-cache-control': 'public, durable, s-maxage=3600, stale-while-revalidate=86400', 'netlify-vary': 'query=r|d' } });
  } catch (e) { console.error('tarjeta', q, e); return new Response('No se ha podido dibujar', { status: 500, headers: { 'cache-control': 'no-store' } }); }
}
