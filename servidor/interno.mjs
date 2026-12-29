// /api/directo, /api/entrar, /api/avisos y /api/leido
import { createHmac, createHash, timingSafeEqual } from 'node:crypto';
import * as D from '../js/datos.js';
import * as L from '../js/directo.js';
import { lee, cambia, borra } from './almacen.mjs';
import { json, cuerpo, Fallo, fresco, directos, directo } from './base.mjs';
import * as A from './avisos.mjs';

// ───────── Quién puede narrar. La variable REDACCION lleva «Nombre:clave, Otro nombre:otra clave»
const equipo = () => (process.env.REDACCION || '').split(',').map(x => { const i = x.indexOf(':'); return i < 1 ? null : { n: x.slice(0, i).trim(), c: x.slice(i + 1).trim() }; }).filter(x => x && x.c.length >= 8);
const huella = s => createHash('sha256').update(String(s)).digest(), igual = (a, b) => timingSafeEqual(huella(a), huella(b)), sella = (q, fin) => createHmac('sha256', q.c).update(`${q.n}|${fin}`).digest('base64url');
const FALLOS = new Map();
async function entrar(p, ip) {
  const E = equipo(); if (!E.length) throw new Fallo(503, 'Falta crear las claves de la redacción en Netlify (variable REDACCION, de 8 letras o más)');
  const f = FALLOS.get(ip); if (f && f.n >= 6 && f.t > Date.now()) throw new Fallo(429, 'Demasiados intentos. Espera diez minutos.');
  const { clave } = await cuerpo(p), q = E.filter(x => igual(x.c, clave))[0];
  if (!q) { if (FALLOS.size > 2000) FALLOS.clear(); FALLOS.set(ip, { n: (f && f.t > Date.now() ? f.n : 0) + 1, t: Date.now() + 600000 }); await new Promise(s => setTimeout(s, 500)); throw new Fallo(401, 'La clave no es correcta'); }
  const fin = Date.now() + 30 * 864e5; return { n: q.n, f: Buffer.from(JSON.stringify([q.n, fin])).toString('base64url') + '.' + sella(q, fin) };
}
function quien(p) {
  const [a, b] = (p.headers.get('authorization') || '').replace(/^Bearer /, '').split('.'); let n, fin; try { [n, fin] = JSON.parse(Buffer.from(a, 'base64url')); } catch { }
  const q = equipo().find(x => x.n === n); if (!q || !b || !(fin > Date.now()) || !igual(b, sella(q, fin))) throw new Fallo(401, 'Tienes que volver a entrar'); return q.n;
}

// ───────── Directos
const apunta = d => cambia('directos', x => { const l = (x?.l || []).filter(y => y.id !== d.id && Date.now() - y.act < 30 * 864e5); if (!d.borrado) l.push(L.resumido(d)); return { l }; });
async function directoApi(p, u, despues) {
  if (p.method === 'GET') { const id = u.searchParams.get('id'); if (!id) return json({ l: await directos() }, 200, { 'cache-control': 'public, max-age=10' }); const d = await directo(id); if (!d) throw new Fallo(404, 'Ese directo no existe'); return json(d, 200, { 'cache-control': 'public, max-age=5' }); }
  const n = quien(p), o = await cuerpo(p); let d;
  try {
    if (o.op === 'crea') { d = L.nuevo(o, n); await cambia('directo/' + d.id, () => d); }
    else { if (!await directo(o.id)) throw new Fallo(404, 'Ese directo no existe'); if (o.op === 'borra') { await borra('directo/' + o.id); await apunta({ id: o.id, borrado: true }); return json({ borrado: true }); } d = await cambia('directo/' + o.id, x => L.aplica(x, o, n)); }
  } catch (e) { throw e instanceof Fallo ? e : new Fallo(400, e.message); }
  await apunta(d); if (o.op === 'ev') { const q = A.jugada(d, d.ev.at(-1)).catch(e => console.error('avisos', e.message)); if (despues) despues(q); else await q; } return json(d);
}

// ───────── Lo más leído: un contador por día y noticia, sin nada de quien la abre
async function leido(p) {
  if (p.method === 'GET') { const a = D.ahora().d, s = {}; for (const x of await Promise.all(Array.from({ length: 7 }, (_, i) => lee('leido/' + D.suma(a, -i))))) for (const [k, n] of Object.entries(x?.v || {})) s[k] = (s[k] || 0) + n; return json({ l: Object.entries(s).filter(x => x[1] > 1).sort((x, y) => y[1] - x[1]).slice(0, 10).map(x => x[0]) }, 200, { 'cache-control': 'public, max-age=300' }); }
  const { k } = await cuerpo(p); await fresco(); if (!D.NOT.some(n => 'noticia-' + n.id === k)) throw new Fallo(400, 'Noticia desconocida');
  await cambia('leido/' + D.ahora().d, x => ({ ...x, [k]: (x?.[k] || 0) + 1 })); return json({ ok: 1 });
}
// despues: para mandar los avisos cuando quien narra ya tiene su respuesta
export async function atiende(p, ip = '', despues = null) {
  const u = new URL(p.url), r = u.pathname.slice(5);
  try {
    if (r === 'directo' && /^(GET|POST)$/.test(p.method)) return await directoApi(p, u, despues);
    if (r === 'entrar' && p.method === 'POST') return json(await entrar(p, ip));
    if (r === 'leido' && /^(GET|POST)$/.test(p.method)) return await leido(p);
    if (r === 'avisos') return json(p.method === 'GET' ? { clave: await A.publica() } : p.method === 'DELETE' ? await A.baja((await cuerpo(p)).endpoint) : await A.alta(await cuerpo(p)));
    throw new Fallo(404, 'No existe');
  } catch (e) { if (!(e instanceof Fallo)) console.error(r, e); return json({ error: e instanceof Fallo ? e.message : 'Algo ha fallado en el servidor. Vuelve a intentarlo.' }, e.estado || 500); }
}
