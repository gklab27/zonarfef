// Piezas que comparten las vistas
import { esc, may, sin, corto, EQ, IX, NAC, NC, ESCN, NG, CLUBN, ahora, estado, posible, forma, suyos, res, fecha, corta, jornada, evolucion } from './datos.js';

const TR = {
  lupa: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/>', der: '<path d="M9 5l7 7-7 7"/>', izq: '<path d="M15 5l-7 7 7 7"/>', abajo: '<path d="M5 9l7 7 7-7"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  estrella: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1.1 5.8-5.3-2.8-5.3 2.8 1.1-5.8L3.500 9.700l5.900-.800z"/>', casa: '<path d="M4 11l8-7 8 7v9h-5.500v-6h-5v6H4z"/>', balon: '<circle cx="12" cy="12" r="9"/><path d="M12 7.900l4 2.900-1.500 4.700h-5L8 10.800zM12 3.200v4.700M20.300 9.300L16 10.800M17.200 19.200l-2.700-3.700M6.800 19.200l2.700-3.700M3.700 9.300L8 10.800"/>',
  copa: '<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 5.500H3.500C3.500 9 5 10.500 7.300 10.800M17 5.500h3.500c0 3.500-1.500 5-3.800 5.300M12 14v4M8 20.500h8"/>', tabla: '<path d="M9.500 6H20M9.500 12H20M9.500 18H20M4 6h1.500M4 12h1.500M4 18h1.500"/>', prensa: '<path d="M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7.500 9h6M7.500 12.500h6M7.500 16h4"/>',
  lugar: '<path d="M12 21c-4.500-4.600-6.800-8.200-6.800-11.200a6.800 6.800 0 0 1 13.600 0c0 3-2.300 6.600-6.800 11.200z"/><circle cx="12" cy="9.800" r="2.400"/>', silbato: '<circle cx="8.500" cy="14.500" r="5.500"/><path d="M9.500 9L20.500 6v4.300l-6.700 2.300"/>', fuera: '<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>', camara: '<path d="M4 7.500h4L9.500 5h5L16 7.500h4V19H4z"/><circle cx="12" cy="13" r="3.500"/>', cal: '<rect x="3.500" y="5" width="17" height="15.500" rx="1.500"/><path d="M3.500 10h17M8 2.800V7M16 2.800V7"/>',
  campana: '<path d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 2h-15zM10 20.500a2.200 2.200 0 0 0 4 0"/>', lapiz: '<path d="M4 20l1-4.500L16 4.500l3.500 3.500L8.500 19zM13.500 7l3.500 3.500"/>', play: '<path d="M8 5.500v13l11-6.500z"/>', sube: '<path d="M12 15V3.5M7.500 7.500L12 3l4.500 4.500M5 12v8h14v-8"/>', cambio: '<path class="en" d="M8 20V5M4 9l4-4 4 4"/><path class="sa" d="M16 4v15M12 15l4 4 4-4"/>', equipo: '<path d="M12 3l7.500 2.500v6c0 4.800-3.200 7.800-7.500 9.500-4.300-1.700-7.500-4.700-7.500-9.500v-6z"/>'
};
export const ico = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${TR[n]}</svg>`;
export const fuera = (t, u, c = '') => `<a${c ? ` class="${c}"` : ''} href="${esc(u)}" target="_blank" rel="noopener">${t}${ico('fuera')}</a>`;

// ───────── Escudos: de las láminas; si no hay, uno neutro con las iniciales
export const lamina = i => { const n = i in NAC.equipos ? ESCN.e[i] : EQ[i]?.[1]; return typeof n === 'string' && n[0] === 'p' ? ['img/nacional.webp', +n.slice(1), ESCN.cols, ESCN.filas] : typeof n === 'number' && n >= 0 ? [`img/escudos-xl/${Math.floor(n / 36)}.webp`, n % 36, 6, 6] : null; };
const pos = (j, c, f) => `background-size:${c * 100}% ${f * 100}%;background-position:${c > 1 ? j % c * 100 / (c - 1) : 0}% ${f > 1 ? Math.floor(j / c) * 100 / (f - 1) : 0}%`;
const VACIA = new Set('cd cf fc cp ud sd ad ae ce ca club de del la el los las real atletico at deportivo deportiva union sociedad cda cde efmo emf ef'.split(' '));
export const siglas = n => { const w = n.replace(/ [A-Z]$/, '').split(/[\s-]+/).filter(x => /\p{L}/u.test(x)), b = w.filter(x => !VACIA.has(sin(x).replace(/\W/g, ''))); const u = b.length ? b : w; return (u.length > 1 ? u[0][0] + u[1][0] : (u[0] || '?').slice(0, 2)).toUpperCase(); };
export function escudo(i, s = 24, n0 = '') {
  const n = i in NAC.equipos ? ESCN.e[i] : EQ[i]?.[1];
  if (typeof n === 'string' && n[0] === 'p') return `<span class="es" style="--s:${s}px;background-image:url(img/nacional.webp);${pos(+n.slice(1), ESCN.cols, ESCN.filas)}"></span>`;
  if (typeof n === 'number' && n >= 0) return `<span class="es" style="--s:${s}px;background-image:url(img/${s > 40 ? 'escudos-xl' : 'escudos'}/${Math.floor(n / 36)}.webp);${pos(n % 36, 6, 6)}"></span>`;
  return `<svg class="es no" style="--s:${s}px" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 2.500l14.500 4.500v12c0 9.500-6 15.500-14.500 19-8.500-3.500-14.500-9.500-14.500-19V7z"/><text x="20" y="24">${esc(siglas(n0 || corto(i)))}</text></svg>`;
}
export const uEq = i => i in NAC.equipos ? (CLUBN[i] ? `#club-${i}` : '') : `#equipo-${i}`;
export const uGr = (g, t = '') => (NG[g] ? '#nac-' : '#grupo-') + g + (t && '--' + t);
export const uPar = (m, t = '') => `#partido-${m.g}-${m.id}` + (t && '--' + t);
// Cada liga de la RFEF lleva su logo (img/), las copas un trofeo y lo demás el de la RFFM
const LOGO = { 'primera-federacion': 'primera-m', 'segunda-federacion': 'segunda-m', 'tercera-federacion': 'tercera-m', 'tercera-m': 'tercera-m', 'primera-federacion-femenina': 'primera-segunda-f', 'segunda-federacion-femenina': 'primera-segunda-f', 'tercera-federacion-femenina': 'tercera-f', 'tercera-f': 'tercera-f', 'juvenil-dh': 'juvenil-dh' };
export const logoLiga = (c, s = 28) => c.rondas ? `<svg class="lg" viewBox="0 0 40 40" width="${s}" height="${s}" aria-hidden="true"><circle cx="20" cy="20" r="20" fill="#fff"/><circle cx="20" cy="20" r="17" fill="none" stroke="var(--oro)" stroke-width="3"/><g transform="translate(8.6 8.300) scale(.95)" fill="none" stroke="var(--navy)" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round">${TR.copa}</g></svg>` : `<img class="lg" src="img/${LOGO[c.id] || LOGO[c.k] || 'rffm'}.webp" alt="" width="${s}" height="${s}">`;
export const logoPropia = (p, s) => logoLiga({ id: /honor juvenil/i.test(p.n) ? 'juvenil-dh' : '' }, s);
export const MODO = { 1: 'Fútbol 11', 2: 'Fútbol 7', 3: 'Fútbol sala', 4: 'Debutantes' };
export const nº = n => n.toLocaleString('es-ES', { useGrouping: 'always' });
export const aviso = (t, p, h = '') => `<div class="aviso"><b>${t}</b><p>${p}</p>${h}</div>`;
export const seccion = (t, h, mas = '', c = '') => `<section class="sec ${c}"><div class="wrap"><header><h2>${t}</h2>${mas}</header>${h}</div></section>`;
export const mas = (t, u) => `<a class="mas" href="${u}">${t}${ico('der')}</a>`;
export const tabs = (u, act, l) => `<nav class="tabs" aria-label="Apartados"><div class="wrap">${l.map(([k, t]) => `<a href="${u}${k ? '--' + k : ''}"${k === act ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</div></nav>`;
export const segmento = (a, l, act, n) => `<div class="seg" role="group" aria-label="${n}">${l.map(([k, t]) => `<button type="button" data-a="${a}" data-id="${k}" aria-pressed="${k === act}">${t}</button>`).join('')}</div>`;

// ───────── Elegir competición y grupo: los grupos, siempre a la vista y de un toque
const REGION = [[/Comunidad de /, ''], [/Comunidad Valenciana/, 'Valencia'], [/Región de /, ''], [/Islas /, ''], [/ Oriental/, ' Or.'], [/ Occidental/, ' Occ.']];
export const nGrupo = n => { const m = n.match(/^Grupo (\d+) · (.+)$/); return m ? `${m[1]} ${REGION.reduce((s, [a, b]) => s.replace(a, b), m[2])}` : n.replace(/^Grupo (?=\S{1,4}$)/i, ''); };
export const pastillas = (gs, act, url, max = 99) => { const l = gs.slice(0, max), num = l.every(g => nGrupo(g.n) !== g.n), cab = num && !/ /.test(nGrupo(l[0].n)); return `<nav class="gps" aria-label="Grupos">${cab ? '<span>Grupo</span>' : ''}${l.map(g => `<a href="${url(g.id)}"${g.id === act ? ' aria-current="page"' : ''}${num ? ` aria-label="${esc(g.n)}"` : ''}>${esc(nGrupo(g.n))}</a>`).join('')}</nav>`; };
export const urlLiga = c => c.rondas ? '#' + c.id : c.g.length > 1 ? (NC[c.id] ? '#rfef-' : '#liga-') + c.id : uGr(c.g[0].id);
export const urlGrupo = g => g === 'tercera-federacion-7' && madrid7() ? uGr(madrid7()) : uGr(g);
export const madrid7 = () => IX.ligas.find(c => c.k === 'tercera-m')?.g[0].id;
// Una competición en una línea: el nombre y, si tiene varios, sus grupos
export function filaLiga(c, url = urlGrupo, todos = false) {
  const gs = c.g || [], uno = gs.length < 2, lg = c.s ? logoLiga(c, 28) : '', et = `${c.m > 1 ? `<em>${MODO[c.m]}</em>` : ''}${c.copa ? '<em class="cp">Copa</em>' : ''}`;
  if (c.rondas) return `<li><a class="n" href="#${c.id}">${lg}<span>${esc(c.n)}</span><small>${esc(c.rondas.at(-1)[0])}</small>${ico('der')}</a></li>`;
  return `<li>${uno || !todos ? `<a class="n" href="${uno ? url(gs[0].id) : urlLiga(c)}">${lg}<span>${esc(c.n)}</span>${et}${uno ? ico('der') : ''}</a>` : `<p class="n">${lg}<span>${esc(c.n)}</span>${et}</p>`}${uno ? '' : pastillas(gs, '', url, todos ? 99 : 18).replace('<span>Grupo</span>', '') + (!todos && gs.length > 18 ? `<a class="mas" href="${urlLiga(c)}">Todos</a>` : '')}</li>`;
}

// ───────── Hoja (abajo en el móvil, centrada en el ordenador) y avisos breves
const H = () => document.getElementById('hoja');
export function hoja(t, h) { const d = H(); document.getElementById('hoja-t').textContent = t; const c = document.getElementById('hoja-c'); c.innerHTML = h; c.scrollTop = 0; if (!d.open) d.showModal(); }
let tn; export function nube(h) { const n = document.getElementById('nube'); n.innerHTML = h; n.hidden = false; clearTimeout(tn); tn = setTimeout(() => { n.hidden = true; }, 4500); }
export async function comparte() {
  const url = location.href, title = document.title;
  if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ title, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); nube('Enlace copiado'); } catch { nube('No se ha podido copiar. Copia la dirección de la barra del navegador.'); }
}
export const compartir = `<button type="button" class="bt" data-a="comparte" aria-label="Compartir">${ico('sube')}<span>Compartir</span></button>`;

// ───────── Mi zona: se guarda en este navegador
const K = 'zonarfef.sigue'; let SIG; try { SIG = JSON.parse(localStorage.getItem(K)); } catch { } SIG = { e: [], g: [], ...SIG };
export const sigue = SIG;
export const cambia = (t, id) => { const l = SIG[t], i = l.indexOf(id); i < 0 ? l.push(id) : l.splice(i, 1); try { localStorage.setItem(K, JSON.stringify(SIG)); } catch { } return i < 0; };
export const estrella = (t, id, n) => { const s = SIG[t].includes(id); return `<button type="button" class="bt fav" data-a="fav" data-t="${t}" data-id="${id}" data-n="${esc(n)}" aria-pressed="${s}">${ico('estrella')}<span>${s ? 'Siguiendo' : 'Seguir'}</span></button>`; };

// ───────── Partido en una fila. En estrecho va en dos líneas y en ancho en una: lo decide el hueco, no la pantalla
export function fila(m, o = {}) {
  const s = estado(m), hay = s.gl != null, hora = m.h || 'Sin hora', d = m.d ? may(fecha(m.d, { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '')) : 'Sin fecha', gana = hay ? Math.sign(s.gl - s.gv) : 0;
  const cu = s.juego ? '<b class="viv">En juego</b>' : o.fecha ? `<b>${o.fecha === 2 ? corta(m.d) : d}</b>${hay ? '' : `<small class="ho">${hora}</small>`}` : hay ? '<b>Final</b>' : `<b class="ho">${hora}</b>${s.paso ? '<small>Sin resultado</small>' : ''}`;
  const eq = (i, k, r) => `<span class="eq ${k}${o.yo === i ? ' yo' : r > 0 ? ' gan' : r < 0 ? ' per' : ''}">${escudo(i, 26)}<span>${esc(corto(i))}</span></span>`, r = o.yo && s.fin ? res({ ...m, ...s }, o.yo) : '';
  return `<li><a class="par${s.juego ? ' juego' : ''}${hay ? '' : ' por'}" href="${uPar(m)}"${posible(m) ? ` data-vivo="${m.g}|${m.nj}"` : ''}><span class="cu">${cu}</span>${eq(m.l, 'l', gana)}<span class="mk${hay ? '' : m.h ? ' no' : ' no sh'}">${hay ? `<i${gana < 0 ? ' class="m"' : ''}>${s.gl}</i><i${gana > 0 ? ' class="m"' : ''}>${s.gv}</i>` : hora}</span>${eq(m.v, 'v', -gana)}${r ? `<em class="rs ${r}" title="${RES[r]}">${r}</em>` : m.w ? `<span class="lu">${esc(m.w)}</span>` : ''}</a></li>`;
}
const RES = { G: 'Ganado', E: 'Empatado', P: 'Perdido' };
export const filas = (ps, o = {}) => `<ul class="pars${o.solo ? ' sc' : o.fecha ? ' fe' : ''}${o.yo || ps.some(m => m.w) ? '' : ' nv'}">${ps.map(m => fila(m, o)).join('')}</ul>`;
export const racha = (D, i, enlaza = true) => forma(D, i).map(m => { const k = res(m, i), t = esc(`${corto(m.l)} ${m.gl}-${m.gv} ${corto(m.v)}`); return enlaza ? `<a href="${uPar(m)}" class="rs ${k}" title="${t}">${k}</a>` : `<span class="rs ${k}" title="${t}">${k}</span>`; }).join('');
export const proximo = (D, i) => { const a = ahora().d; return suyos(D, i).find(m => m.gl == null && m.d >= a); };

// ───────── Clasificación. En el móvil se elige qué columnas se ven, para no tener que arrastrar la tabla
export const dg = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
export const VISTA = { v: 'corta' };
export function tabla(rs, o = {}) {
  const z = o.z || [], us = z.filter((_, i) => rs.some(r => r[8] === i)), D = o.D && !o.D.nac ? o.D : null, s = rs.filter(r => r[9]), m = o.mini;
  const th = (t, a, c = '') => `<th scope="col"${c ? ` class="${c}"` : ''}><abbr title="${a}">${t}</abbr></th>`, l = rs.map((r, i) => [r, i]).filter(([r, i]) => !o.solo || o.solo(r, i));
  const pie = r => { if (!D) return ''; const p = proximo(D, r[0]), v = p && (p.l === r[0] ? p.v : p.l); return `<td class="fo"><div>${racha(D, r[0])}</div></td><td class="px">${p ? `<a href="${uPar(p)}" title="${esc(`${corta(p.d)}${p.h ? ', ' + p.h : ''}: ${corto(p.l)} - ${corto(p.v)}`)}" aria-label="${esc(`Próximo: ${corto(p.l)} - ${corto(p.v)}`)}">${escudo(v, 24)}</a>` : ''}</td>`; };
  const filaT = ([r, i]) => { const u = uEq(r[0]), n = `${escudo(r[0], 24)}<span>${esc(corto(r[0]))}</span>`; return `<tr${o.yo?.includes(r[0]) ? ' class="yo"' : ''}><td class="ps"><i${r[8] >= 0 && z[r[8]] ? ` class="z${z[r[8]][1]}"` : ''}>${i + 1}</i></td><th class="name" scope="row">${u ? `<a href="${u}">${n}</a>` : `<span class="nl">${n}</span>`}</th><td class="pt">${r[7]}</td><td class="pj">${r[1]}</td>${m ? '' : `<td class="x">${r[2]}</td><td class="x">${r[3]}</td><td class="x">${r[4]}</td><td class="x">${r[5]}</td><td class="x">${r[6]}</td>`}<td class="dg">${dg(r[5] - r[6])}</td>${pie(r)}</tr>`; };
  const ver = m ? '' : `<div class="verm" role="group" aria-label="Columnas">${[['corta', 'Resumida'], ['completa', 'Completa'], ...(D ? [['forma', 'Racha']] : [])].map(([k, t]) => `<button type="button" data-a="ver" data-id="${k}" aria-pressed="${VISTA.v === k}">${t}</button>`).join('')}</div>`;
  return `<div class="tb${m ? ' mini' : ''}">${ver}<div class="scroll"${m ? '' : ` data-ver="${VISTA.v === 'forma' && !D ? 'corta' : VISTA.v}"`}><table><thead><tr>${th('#', 'Puesto', 'ps')}<th class="name" scope="col">Equipo</th>${th('Pts', 'Puntos')}${th('PJ', 'Partidos jugados', 'pj')}${m ? '' : th('G', 'Ganados', 'x') + th('E', 'Empatados', 'x') + th('P', 'Perdidos', 'x') + th('GF', 'Goles a favor', 'x') + th('GC', 'Goles en contra', 'x')}${th('DG', 'Diferencia de goles', 'dg')}${D ? '<th scope="col" class="fo">Últimos 5</th>' + th('Próx.', 'Próximo rival', 'px') : ''}</tr></thead><tbody>${l.map(filaT).join('')}</tbody></table></div>${us.length && !o.solo ? `<ul class="ley">${us.map(x => `<li><i class="z${x[1]}"></i>${esc(x[0])}</li>`).join('')}</ul>` : ''}${s.length && !m ? `<p class="nota">Con sanción de puntos: ${s.map(r => `${esc(corto(r[0]))} (${r[9] > 0 ? '−' : '+'}${Math.abs(r[9])})`).join(', ')}.</p>` : ''}</div>`;
}

// ───────── Puesto en cada jornada
export function grafica(D, i) {
  const p = evolucion(D, i), N = D.t.length; if (p.length < 3) return '';
  const chico = innerWidth < 720, W = chico ? 340 : 640, H = chico ? 200 : 220, x = k => 34 + k * (W - 50) / (p.length - 1), y = v => 14 + (v - 1) * (H - 44) / (N - 1), g = [1, Math.round(N / 2), N], z = p.at(-1), paso = Math.ceil(p.length / (chico ? 5 : 8));
  return `<figure class="pan graf"><figcaption>Puesto al acabar cada jornada</figcaption><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Del puesto ${p[0][1]} al ${z[1]} en ${p.length} jornadas">${g.map(v => `<path class="gr" d="M34 ${y(v)}H${W - 10}"/><text class="gy" x="26" y="${y(v) + 5}">${v}</text>`).join('')}<path class="ln" d="M${p.map((q, k) => `${x(k).toFixed(1)} ${y(q[1]).toFixed(1)}`).join('L')}"/>${p.map((q, k) => `<circle cx="${x(k).toFixed(1)}" cy="${y(q[1]).toFixed(1)}" r="${k === p.length - 1 ? 7 : chico ? 3 : 4}"${k === p.length - 1 ? ' class="fin"' : ''}><title>${esc(jornada(q[0]))}: ${q[1]}.º</title></circle>${(k % paso === 0 && p.length - 1 - k >= paso) || k === p.length - 1 ? `<text class="gx" x="${x(k).toFixed(1)}" y="${H - 4}">${esc(/^\d+$/.test(q[0]) ? 'J' + q[0] : '')}</text>` : ''}`).join('')}</svg></figure>`;
}
export const barra = (a, b, t, f = x => x) => { const s = a + b || 1; return `<li><b>${f(a)}</b><span>${t}</span><b>${f(b)}</b><i style="--a:${(a / s * 100).toFixed(1)}%"></i></li>`; };
export const foto = (f, chica) => !f ? "" : SUELTAS[f[0]] ? SUELTAS[f[0]] : /^https?:/.test(f[0]) ? f[0] : `contenido/fotos/${f[0]}${chica ? '-m' : ''}.webp`;
// Fotos de la vista previa: van juntas en un archivo por galería
const SUELTAS = {};
export async function abreFotos(id) { const p = await (await fetch(`contenido/galeria-${id}.json`)).json(); for (const [k, b] of Object.entries(p)) SUELTAS[k] ||= URL.createObjectURL(new Blob([Uint8Array.from(atob(b), c => c.charCodeAt(0))], { type: "image/webp" })); }
export const fechaL = s => { const f = new Date(s.slice(0, 10) + 'T12:00:00Z'); return new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(f); };
export const TIPO = { noticia: 'Noticia', cronica: 'Crónica', galeria: 'Galería', previa: 'Previa', analisis: 'Análisis', entrevista: 'Entrevista', opinion: 'Opinión', fichaje: 'Fichajes', reportaje: 'Reportaje' };
export const PLURAL = { noticia: 'Noticias', cronica: 'Crónicas', galeria: 'Galerías', previa: 'Previas', analisis: 'Análisis', entrevista: 'Entrevistas', opinion: 'Opinión', fichaje: 'Fichajes', reportaje: 'Reportajes' };
export const tipo = n => TIPO[sin(n.tipo)] || may(n.tipo);
