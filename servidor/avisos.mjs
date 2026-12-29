// Avisos: quién los quiere, cuándo se mandan y a quién. La pareja de claves se crea sola la primera vez y se queda en el almacén
import { createHash } from 'node:crypto';
import * as D from '../js/datos.js';
import * as L from '../js/directo.js';
import * as P from '../js/piezas.js';
import { ruta } from '../js/rutas.js';
import { GET as rffm } from './rffm.mjs';
import { lee, cambia } from './almacen.mjs';
import { fresco, Fallo } from './base.mjs';
const { corto } = D, TEMAS = ['partidos', 'resumen', 'noticias', 'directo'], CAJAS = '0123456789abcdef', clave = e => createHash('sha256').update(e).digest('hex');
const wp = async () => { const m = await import('web-push'); return m.default || m; };
async function claves() { const c = (await lee('claves'))?.v; if (c) return c; const n = (await wp()).generateVAPIDKeys(); return cambia('claves', x => x || n); }
export const publica = async () => (await claves()).publicKey;
// Solo se admiten las direcciones de los servicios de avisos de los navegadores: el servidor no llama a ningún otro sitio
const VALE = /^https:\/\/(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[\w-]+\.notify\.windows\.com|([\w-]+\.)?push\.apple\.com)\//;
export async function alta(o) {
  const s = o.sub, l = (x, r) => [...new Set(Array.isArray(x) ? x.filter(i => typeof i === 'string' && r.test(i)) : [])].slice(0, 60);
  if (!VALE.test(s?.endpoint || '') || s.endpoint.length > 1000 || !/^[\w-]{20,200}=*$/.test(s.keys?.p256dh || '') || !/^[\w-]{10,60}=*$/.test(s.keys?.auth || '')) throw new Fallo(400, 'Este navegador no admite avisos');
  const k = clave(s.endpoint); await cambia('subs/' + k[0], x => ({ ...x, [k]: { s: { endpoint: s.endpoint, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth } }, e: l(o.e, /^\d{1,10}$/), g: l(o.g, /^\d{1,10}$/), t: TEMAS.filter(t => o.t?.includes?.(t)) } })); return { ok: 1 };
}
export async function baja(e) { const k = clave(String(e || '')); await cambia('subs/' + k[0], x => { if (!x?.[k]) return undefined; const { [k]: _, ...r } = x; return r; }); return { ok: 1 }; }
const todos = async () => (await Promise.all([...CAJAS].map(c => lee('subs/' + c)))).flatMap(x => Object.entries(x?.v || {}));

let ENVIO = null; export const prueba = f => { ENVIO = f; };       // las pruebas ponen aquí su propio envío
async function manda(S, para, msg) {
  const l = S.filter(([, x]) => para(x)); if (!l.length) return 0; const { publicKey, privateKey } = await claves(), w = ENVIO ? null : await wp(), sub = process.env.URL || 'https://zonarfef.netlify.app', cae = []; let n = 0;
  for (let i = 0; i < l.length; i += 50) await Promise.all(l.slice(i, i + 50).map(async ([k, x]) => { try { await (ENVIO ? ENVIO(x.s, msg) : w.sendNotification(x.s, JSON.stringify(msg), { vapidDetails: { subject: sub, publicKey, privateKey }, TTL: 3600, urgency: 'high', timeout: 8000 })); n++; } catch (e) { if (e.statusCode === 404 || e.statusCode === 410) cae.push(k); } }));
  for (const c of new Set(cae.map(k => k[0]))) await cambia('subs/' + c, x => Object.fromEntries(Object.entries(x || {}).filter(([k]) => !cae.includes(k)))); return n;
}
const sigue = (x, ...is) => is.some(i => i && x.e.includes(i));

// Lo que narra la redacción sale al momento. Los goles, a quien sigue a uno de los dos equipos
export async function jugada(d, x) {
  if (!x || !['ini', 'fin', 'g', 'p', 'pp'].includes(x.t) || Date.now() - x.ts > 60000) return 0; const S = await todos(); if (!S.length) return 0; const s = L.tanteo(d), m = `${d.l.n} ${s[0]}-${s[1]} ${d.v.n}`, u = ruta('directo-' + d.id);
  if (x.t === 'ini') return manda(S, y => y.t.includes('directo') || (y.t.includes('partidos') && sigue(y, d.l.i, d.v.i)), { t: `${d.l.n} - ${d.v.n}`, b: 'Empieza. Síguelo minuto a minuto.', u, k: 'd' + d.id });
  return manda(S, y => y.t.includes('partidos') && sigue(y, d.l.i, d.v.i), { t: x.t === 'fin' ? `Final: ${m}` : `Gol de ${(x.e ? d.v : d.l).n}`, b: x.t === 'fin' ? d.comp : `${m}${x.m ? `, minuto ${x.m}` : ''}`, u, k: 'd' + d.id });
}

// Cada cinco minutos: goles y finales de los equipos con seguidores, noticias nuevas y resúmenes de jornada
export async function vigila() {
  const S = await todos(); if (!S.length) return { avisos: 0 }; await fresco(120000); let n = 0; const a = D.ahora(), dia = a.m >= 540 && a.m < 1350, E = new Set(S.filter(([, x]) => x.t.includes('partidos')).flatMap(([, x]) => x.e)), G = new Set(S.filter(([, x]) => x.t.includes('resumen')).flatMap(([, x]) => x.g));
  const V = (await lee('vigila'))?.v || {}, prev = V.d === a.d ? V.m || {} : {}, m2 = { ...prev }, nar = new Set((await L.lista()).map(d => d.p).filter(Boolean)), hoy = E.size ? Object.values(await D.dia(a.d)).flat().filter(m => (E.has(m.l) || E.has(m.v)) && !nar.has(m.id)) : [];
  const juego = hoy.filter(m => m.h && a.m >= D.minutos(m.h) && a.m < D.minutos(m.h) + 165 && !prev[m.id]?.f), js = [...new Set(juego.map(m => m.g + '|' + m.nj))].slice(0, 20), vivo = new Map();
  await Promise.all(js.map(async k => { const [g, j] = k.split('|'), r = await rffm({ url: `http://x/api/rffm?ver=jornada&grupo=${g}&jornada=${j}` }); if (r.ok) for (const p of (await r.json()).partidos) vivo.set(p.id, p); }));
  for (const m of hoy) {
    const p = vivo.get(m.id), h = m.gl != null ? { gl: m.gl, gv: m.gv, f: 1 } : p && (p.gl != null || p.juego) ? { gl: p.gl ?? 0, gv: p.gv ?? 0, f: p.juego ? 0 : 1 } : null, q = prev[m.id]; if (!h || (q && q.f)) continue;
    m2[m.id] = h; if (!q && V.d !== a.d && !p) continue;        // el primer repaso del día no avisa de lo que ya había acabado
    const s = `${corto(m.l)} ${h.gl}-${h.gv} ${corto(m.v)}`, gol = h.gl + h.gv > (q ? q.gl + q.gv : 0); if (!h.f && !gol) continue;
    const de = !q || h.gl > q.gl && h.gv > q.gv ? '' : h.gl > q.gl ? corto(m.l) : corto(m.v);
    n += await manda(S, x => x.t.includes('partidos') && sigue(x, m.l, m.v), { t: h.f ? `Final: ${s}` : de ? `Gol de ${de}` : s, b: h.f ? D.titGrupo(m.g).replace(' · ', ', ') : de ? s : 'Hay goles', u: ruta(`partido-${m.g}-${m.id}`), k: 'p' + m.id });
  }
  let ult = V.ult || '', env = V.dn === a.d ? V.env || 0 : 0; const nue = D.NOT.filter(x => x.fecha > ult).sort((x, y) => x.fecha.localeCompare(y.fecha));
  if (!V.ult) ult = D.NOT[0]?.fecha || '2000'; else if (dia) for (const x of nue.slice(-3)) { if (env < 3) { n += await manda(S, y => y.t.includes('noticias'), { t: x.titulo, b: x.entradilla, u: ruta('noticia-' + x.id), k: 'n' + x.id }); env++; } ult = x.fecha; }
  const res = { ...V.res }; if (dia) for (const g of [...G].filter(g => D.GR[g]).slice(0, 80)) { const X = await D.grupo(g).catch(() => null); if (!X) continue; const k = X.jor.findLastIndex((J, i) => P.resumen(X, i)); if (k < 0 || res[g] === k) continue; if (res[g] != null && res[g] < k) { const p = P.resumen(X, k); n += await manda(S, y => y.t.includes('resumen') && y.g.includes(g), { t: p.t, b: p.e, u: ruta(p.id), k: 'r' + g }); } res[g] = k; }
  await cambia('vigila', () => ({ d: a.d, m: m2, ult, dn: a.d, env, res })); return { avisos: n, enJuego: juego.length };
}
