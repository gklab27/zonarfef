// Minuto a minuto: lo escribe la redacción desde el móvil y lo sigue quien quiera. Las reglas (nuevo, aplica, minuto) son las mismas en el servidor y en la web.
import * as D from './datos.js';
import * as U from './ui.js';
import * as V from './vistas.js';
import { api, SERV, PRUEBA } from './api.js';
const { esc, may, corto, fecha, iso } = D, { ico, escudo, aviso } = U;

// ───────── Reglas
export const TIPOS = { g: 'Gol', p: 'Gol de penalti', pp: 'Gol en propia puerta', oca: 'Ocasión', a: 'Tarjeta amarilla', r: 'Tarjeta roja', c: 'Cambio', les: 'Lesión', txt: 'Comentario', ini: 'Empieza el partido', des: 'Descanso', seg: 'Empieza la segunda parte', pro: 'Empieza la prórroga', fin: 'Final del partido', sus: 'Partido suspendido' };
const PASO = { ini: '1', des: 'des', seg: '2', pro: 'pro', fin: 'fin', sus: 'sus' }, VIENE = { ini: ['previa'], des: ['1'], seg: ['1', 'des'], pro: ['2'], fin: ['1', 'des', '2', 'pro'], sus: ['previa', '1', 'des', '2', 'pro'] }, BASE = { 1: 0, 2: 45, pro: 90 }, TOPE = { 1: 45, 2: 90, pro: 120 };
export const ESTADO = { previa: 'Por empezar', 1: 'Primera parte', des: 'Descanso', 2: 'Segunda parte', pro: 'Prórroga', fin: 'Final', sus: 'Suspendido' };
export const enJuego = d => ['1', 'des', '2', 'pro'].includes(d.est);
const lim = (s, n) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n), esGol = t => t === 'g' || t === 'p' || t === 'pp';
export const minuto = (d, t = Date.now()) => d.est in BASE && d.t0 ? Math.max(1, BASE[d.est] + Math.floor((t - d.t0) / 60000) + 1) : null;
export const minTx = (m, est) => m == null ? '' : TOPE[est] && m > TOPE[est] ? `${TOPE[est]}+${Math.min(m - TOPE[est], 20)}` : String(m);
export const tanteo = d => d.ev.reduce((s, x) => { if (esGol(x.t)) s[x.e]++; return s; }, [0, 0]);
export function nuevo(o, autor, ahora = Date.now()) {
  const eq = x => ({ i: lim(x?.i, 60), n: lim(x?.n, 60) }), l = eq(o.l), v = eq(o.v); if (!l.n || !v.n) throw Error('Faltan los equipos'); if (l.n === v.n) throw Error('Los dos equipos son el mismo');
  if (!/^\d{4}-\d\d-\d\d$/.test(o.d || '')) throw Error('Falta la fecha'); if (o.h && !/^([01]\d|2[0-3]):[0-5]\d$/.test(o.h)) throw Error('La hora no es válida');
  return { id: ahora.toString(36) + Math.random().toString(36).slice(2, 6), l, v, g: lim(o.g, 40), p: lim(o.p, 12), comp: lim(o.comp, 80), d: o.d, h: o.h || '', lugar: lim(o.lugar, 80), est: 'previa', t0: 0, ev: [], autor: lim(autor, 60), act: ahora };
}
export function aplica(d, o, autor, ahora = Date.now()) {
  const n = structuredClone(d); n.act = ahora;
  if (o.op === 'quita') { const x = n.ev.find(e => e.k === o.k); if (!x) throw Error('Esa jugada ya no está'); n.ev = n.ev.filter(e => e !== x); if (PASO[x.t]) { const u = n.ev.findLast(e => PASO[e.t]); n.est = u ? PASO[u.t] : 'previa'; n.t0 = u ? u.ts : 0; } return n; }
  if (o.op === 'edita') { const x = n.ev.find(e => e.k === o.k); if (!x) throw Error('Esa jugada ya no está'); if (o.x != null) x.x = lim(o.x, 600); if (/^\d{1,3}(\+\d{1,2})?$/.test(o.m || '')) x.m = o.m; return n; }
  if (o.op === 'reloj') { const m = +o.m; if (!(n.est in BASE) || !Number.isInteger(m) || m <= BASE[n.est] || m > BASE[n.est] + 70) throw Error('Ese minuto no encaja con la parte que se está jugando'); n.t0 = ahora - (m - BASE[n.est] - 1) * 60000; return n; }
  if (o.op !== 'ev' || !Object.hasOwn(TIPOS, o.t)) throw Error('No se entiende la petición'); if (n.ev.length >= 400) throw Error('Este directo ya está lleno');
  const x = { k: ahora.toString(36) + Math.random().toString(36).slice(2, 5), t: o.t, ts: ahora, x: lim(o.x, 600), a: lim(autor, 60) };
  if (PASO[o.t]) { if (n.est === PASO[o.t]) throw Error('Eso ya está puesto'); if (!VIENE[o.t].includes(n.est)) throw Error(`Ahora no se puede: el partido está en «${ESTADO[n.est].toLowerCase()}»`); n.est = PASO[o.t]; n.t0 = ahora; x.m = ''; }
  else { if (o.t !== 'txt' && !(o.e === 0 || o.e === 1)) throw Error('Falta el equipo'); if (o.e === 0 || o.e === 1) x.e = o.e; if (o.t === 'txt' && !x.x) throw Error('Falta el texto'); x.m = /^\d{1,3}(\+\d{1,2})?$/.test(o.m || '') ? o.m : minTx(minuto(d, ahora), d.est); }
  n.ev.push(x); return n;
}
export const resumido = d => { const s = tanteo(d); return { id: d.id, l: d.l, v: d.v, g: d.g, p: d.p, comp: d.comp, d: d.d, h: d.h, est: d.est, t0: d.t0, s, act: d.act, u: d.ev.at(-1)?.x || '' }; };

// ───────── Leer y mandar
const KP = 'zonarfef.directos'; let MEM = {}; const local = () => { try { return JSON.parse(localStorage.getItem(KP)) || {}; } catch { return MEM; } }, pon = x => { MEM = x; try { localStorage.setItem(KP, JSON.stringify(x)); } catch { } };
let LIS = [0, null];
export async function lista() {
  if (SERV.lee) return SERV.lee('directos'); if (PRUEBA) return Object.values(local()).map(resumido).sort((a, b) => b.act - a.act); if (!SERV.hay) return [];
  if (LIS[0] < Date.now()) LIS = [Date.now() + 20000, api('directo').then(r => r.l).catch(() => [])]; return Promise.race([LIS[1], new Promise(s => setTimeout(s, 1500, []))]);
}
export async function uno(id) { if (SERV.lee) return SERV.lee('directo', id); if (PRUEBA) return local()[id] || null; if (!SERV.hay) return null; try { return await api('directo?id=' + encodeURIComponent(id)); } catch (e) { if (e.estado === 404) return null; throw e; } }
export async function manda(o, ficha, autor) {
  LIS = [0, null]; if (!PRUEBA) return api('directo', { cuerpo: o, ficha });
  const t = local(); if (o.op === 'crea') { const d = nuevo(o, autor); t[d.id] = d; pon(t); return d; } if (!t[o.id]) throw Error('Ese directo no existe'); if (o.op === 'borra') { delete t[o.id]; pon(t); return { borrado: true }; } t[o.id] = aplica(t[o.id], o, autor); pon(t); return t[o.id];
}

// ───────── Vistas
const deEq = (x, s) => escudo(x.i, s, x.n), nom = x => esc(x.i && (D.EQ[x.i] || D.NAC.equipos[x.i]) ? corto(x.i) : x.n), dia = d => iso(d);
export const rotulo = d => enJuego(d) ? d.est === 'des' ? 'Descanso' : `${minTx(minuto(d), d.est)}’` : ESTADO[d.est];
export const tarjeta = d => { const s = d.s || tanteo(d), v = enJuego(d), h = d.est !== 'previa'; return `<li><a class="hoyp${v ? ' juego' : ''}" href="#directo-${d.id}"><span class="cu">${v ? `<b class="viv">${rotulo(d)}</b>` : `<b>${d.est === 'previa' ? d.h || 'Sin hora' : ESTADO[d.est]}</b>`}<small>${esc(d.comp)}</small></span>${[d.l, d.v].map((x, i) => `<span class="eq">${deEq(x, 26)}<span>${nom(x)}</span>${h ? `<i>${s[i]}</i>` : ''}</span>`).join('')}<em>Minuto a minuto</em></a></li>`; };
export function linea(d, ed) {
  let s = [0, 0]; const l = d.ev.map(x => { if (esGol(x.t)) s[x.e]++; return [x, [...s]]; }).reverse();
  return `<ol class="dir">${l.map(([x, m]) => `<li class="t-${x.t}${esGol(x.t) ? ' gol' : ''}${PASO[x.t] ? ' paso' : ''}"><b>${x.m ? esc(x.m) + '’' : ''}</b><div>${x.t !== 'txt' || !x.x ? `<h3>${x.e != null ? deEq(x.e ? d.v : d.l, 24) : ''}<span>${esGol(x.t) && x.t === 'g' ? `Gol de ${nom(x.e ? d.v : d.l)}` : TIPOS[x.t]}</span>${esGol(x.t) || ['des', 'fin'].includes(x.t) ? `<em>${m.join('-')}</em>` : ''}</h3>` : ''}${x.x ? `<p>${esc(x.x)}</p>` : ''}</div>${ed ? `<button type="button" class="ib" data-a="dquita" data-id="${x.k}" aria-label="Quitar: ${esc(TIPOS[x.t])}${x.m ? ', minuto ' + esc(x.m) : ''}">${ico('x')}</button>` : ''}</li>`).join('')}</ol>`;
}
export const marcador = d => { const s = tanteo(d), e = x => { const u = x.i && U.uEq(x.i), h = `${deEq(x, 88)}<strong>${nom(x)}</strong>`; return u ? `<a href="${u}">${h}</a>` : `<span class="nl">${h}</span>`; }; return `<div class="marc">${e(d.l)}<div><p class="gran${d.est === 'previa' ? ' ho' : ''}">${d.est === 'previa' ? esc(d.h || 'vs') : `${s[0]}<i>-</i>${s[1]}`}</p><p>${enJuego(d) ? `<b class="viv" id="d-rel">${rotulo(d)}</b>` : ESTADO[d.est]}</p></div>${e(d.v)}</div>`; };
const pintaD = d => d.ev.length ? linea(d) : aviso('Todavía no ha empezado', `Aquí se contará el partido${d.h ? ` desde las ${esc(d.h)}` : ''}. La página se actualiza sola.`);
export async function directo([, id]) {
  const d = await uno(id); if (!d) return; const m = d.g && d.p && D.GR[d.g];
  return { t: `${d.l.n} - ${d.v.n}, minuto a minuto`, d, h: `<header class="cab fi"><div class="wrap"><div class="migf">${V.miga([['Partidos', '#partidos'], [d.comp || 'Minuto a minuto', m ? U.uGr(d.g) : '']])}<div class="acc">${U.compartir}</div></div><h1 class="oc">${esc(d.l.n)} - ${esc(d.v.n)}, minuto a minuto</h1><div id="d-mar">${marcador(d)}</div><p class="don"><span>${ico('cal')}${may(fecha(dia(d.d)))}${d.h ? `, ${esc(d.h)}` : ''}</span>${d.lugar ? `<span>${ico('lugar')}${esc(d.lugar)}</span>` : ''}</p></div></header>` + V.cuerpo(`${PRUEBA ? '<p class="avi"><span><b>Directo de prueba.</b> Solo está en este navegador.</span></p>' : ''}<div class="estrecho"><h2 class="oc">Jugadas</h2><div id="d-lin" aria-live="polite">${pintaD(d)}</div>${m ? `<p class="pie1">${U.mas('Ficha y acta del partido', `#partido-${d.g}-${d.p}`)}</p>` : ''}<p class="nota fte">Narrado por ${esc(d.autor || 'la redacción')} para ZONARFEF.</p></div>`),
    tras: () => { let act = d.act, ult = d; const c = document.getElementById('d-lin'), t = setInterval(async () => { if (!c.isConnected) return clearInterval(t); if (document.hidden) return; const r = document.getElementById('d-rel'); if (r) r.textContent = rotulo(ult); try { const n = await uno(id); if (n && n.act !== act) { act = n.act; ult = n; c.innerHTML = pintaD(n); document.getElementById('d-mar').innerHTML = marcador(n); } } catch { } }, PRUEBA ? 3000 : 20000); } };
}
export async function directos() { const l = await lista(), g = (t, v) => v.length ? `<h2 class="fd">${t}</h2><ul class="hoy">${v.map(tarjeta).join('')}</ul>` : ''; return { t: 'Minuto a minuto', h: V.cab([['Inicio', '#inicio'], ['Minuto a minuto']], 'Minuto a minuto', 'Partidos narrados por la redacción') + V.cuerpo(l.length ? g('En juego', l.filter(enJuego)) + g('Por empezar', l.filter(d => d.est === 'previa')) + g('Terminados', l.filter(d => d.est === 'fin' || d.est === 'sus')) : aviso('No hay partidos narrados ahora', 'Cuando la redacción cuente un partido, lo verás aquí y en la portada.', '<a class="btn" href="#partidos">Ver los partidos</a>')) }; }
