// Piezas automáticas: resumen de cada jornada, previa y la semana en números. Las escribe la web con los resultados de la RFFM.
// Reglas: solo se dice lo que sale de los datos; en infantil y categorías más pequeñas no se señala ninguna goleada ni ninguna mala racha.
import * as D from './datos.js';
import * as U from './ui.js';
import * as V from './vistas.js';
const { esc, corto, GR, NG, ahora, fecha, corta, suma, jornada, titGrupo, minutos } = D, { ico, escudo, uGr, uPar, uEq, filas, tabla, mas, nº } = U;
const pl = (n, s, p = s + 's') => `${n === 1 ? (/a$/.test(s) ? 'una' : 'un') : nº(n)} ${n === 1 ? s : p}`, elige = (k, l) => l[[...String(k)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % l.length];
const isoD = d => `20${d.slice(0, 2)}-${d.slice(2, 4)}-${d.slice(4)}`, junto = l => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} ${/^h?i(?!e)/i.test(D.sin(l.at(-1))) ? 'e' : 'y'} ${l.at(-1)}`;
const hecho = m => m.gl != null, gana = m => m.gl > m.gv ? m.l : m.gl < m.gv ? m.v : null, rival = (m, i) => m.l === i ? m.v : m.l, tanteo = (m, i) => m.l === i ? `${m.gl}-${m.gv}` : `${m.gv}-${m.gl}`;
const diaL = d => fecha(d, { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', '');

// Clasificación al acabar la jornada k, contada con los resultados
function tras(X, k) {
  const c = Object.fromEntries(X.t.map(r => [r[0], [r[0], 0, 0, 0, 0, 0, 0, 0, -1, 0]]));
  for (const J of X.jor.slice(0, k + 1)) for (const m of J.ps) if (hecho(m)) for (const [i, a, b] of [[m.l, m.gl, m.gv], [m.v, m.gv, m.gl]]) { const r = c[i]; if (!r) continue; r[1]++; r[a > b ? 2 : a < b ? 4 : 3]++; r[5] += a; r[6] += b; r[7] += a > b ? 3 : a === b ? 1 : 0; }
  const l = Object.values(c).sort((a, b) => b[7] - a[7] || (b[5] - b[6]) - (a[5] - a[6]) || b[5] - a[5]); l.forEach((r, i) => { r[8] = X.t[i][8]; }); return l;
}
const cabeza = T => T.filter(r => r[7] === T[0][7]).map(r => r[0]);
// Partidos seguidos, contando desde la jornada k hacia atrás, que cumplen una condición
const seguidos = (X, i, k, f) => { let n = 0; for (let j = k; j >= 0; j--) { const m = X.jor[j].ps.find(x => (x.l === i || x.v === i) && hecho(x)); if (!m) continue; if (!f(D.res(m, i))) break; n++; } return n; };
// Una jornada está cerrada si se ha jugado casi toda y no queda nada pendiente de hoy hacia atrás, salvo aplazados sueltos
const cerrada = J => { const n = J.ps.filter(hecho).length, a = ahora(); return n > 0 && n >= J.ps.length * .7 && !J.ps.some(m => !hecho(m) && m.d === a.d); };
const ultimaCerrada = X => X.jor.findLastIndex(cerrada);
const vale = X => X.t.length > 3 && X.jor.length > 3;

export function resumen(X, k) {
  const J = X.jor[k]; if (!vale(X) || !J || !cerrada(J)) return null;
  const g = J.ps[0].g, G = GR[g], nino = D.esMenor(g), js = J.ps.filter(hecho), ult = k === ultimaCerrada(X), calc = tras(X, k), T = ult && X.t.every(r => calc.find(x => x[0] === r[0])[7] === r[7] - 0) ? X.t : ult ? X.t : calc, T0 = k ? tras(X, k - 1) : null, sem = g + '-' + k;
  const [A, B] = T, a = A[0], na = corto(a), ven = A[7] - B[7], cab1 = cabeza(T), cab0 = T0 && T0[0][7] ? cabeza(T0) : [], mA = js.find(m => m.l === a || m.v === a), rA = mA && D.res(mA, a), ven0 = T0 ? T0[0][7] - T0[1][7] : 0;
  const goles = js.reduce((s, m) => s + m.gl + m.gv, 0), pal = [...js].sort((x, y) => Math.abs(y.gl - y.gv) - Math.abs(x.gl - x.gv) || y.gl + y.gv - x.gl - x.gv)[0], dif = Math.abs(pal.gl - pal.gv), muchos = [...js].sort((x, y) => y.gl + y.gv - x.gl - x.gv)[0], n = jornada(J.n).toLowerCase();
  // Titular: el cambio de líder manda; después, la ventaja, el tropiezo y la goleada
  let t, m = mA || pal; const caido = cab0.length === 1 && cab0[0] !== a ? cab0[0] : '', ea = mA && corto(rival(mA, a));
  if (cab1.length > 1 && ven === 0) t = cab1.length === 2 ? elige(sem, [`${junto(cab1.map(corto))} comparten el liderato`, `${junto(cab1.map(corto))}, empatados en cabeza`]) : `${cab1.length === 3 ? 'Tres' : cab1.length === 4 ? 'Cuatro' : nº(cab1.length)} equipos empatados en cabeza`;
  else if (cab0.length && !cab0.includes(a)) t = rA === 'G' ? elige(sem, [`${na} asalta el liderato`, `${na} gana a ${ea} y se pone líder`, `${na} es el nuevo líder`]) : `${na}, nuevo líder${caido ? ` tras el tropiezo de ${corto(caido)}` : ''}`;
  else if (cab0.length > 1) t = `${na} se queda solo en cabeza`;
  else if (rA === 'G' && ven >= 4 && ven > ven0) t = elige(sem, [`${na} gana y abre hueco en cabeza`, `${na} se escapa: ${pl(ven, 'punto')} de ventaja`]);
  else if (!nino && dif >= 5) { m = pal; t = `${corto(gana(pal))} golea a ${corto(rival(pal, gana(pal)))} (${tanteo(pal, gana(pal))})`; }
  else if (rA === 'P') t = ven <= 1 ? `${na} pierde y la cabeza se aprieta` : `${na} pierde, pero sigue líder`;
  else if (rA === 'E') t = ven <= 1 ? `${na} empata y la cabeza se aprieta` : elige(sem, [`${na} empata y sigue líder`, `A ${na} le basta un empate para seguir en cabeza`]);
  else if (rA === 'G') t = elige(sem, [`${na} gana y sigue líder`, `${na} no afloja en cabeza`, `${na} supera a ${ea} y conserva el liderato`]);
  else t = `${na} sigue líder tras la ${n}`;
  const e = `${pl(js.length, 'partido')} y ${pl(goles, 'gol', 'goles')} en la ${n} de ${titGrupo(g).replace(' · ', ', ')}. ${ven ? `${na} suma ${pl(A[7], 'punto')}, ${ven === 1 ? 'uno' : ven} más que ${corto(B[0])}.` : `Mandan con ${pl(A[7], 'punto')}.`}`;
  // Lo que pasó, en frases
  const P = [], jug = (x, i) => { const r = D.res(x, i), d = Math.abs(x.gl - x.gv), o = corto(rival(x, i)), s = tanteo(x, i), c = x.l === i ? 'en casa' : 'a domicilio'; return r === 'G' ? `${d >= 4 && !nino ? 'goleó' : 'ganó'} ${s} a ${o} ${c}` : r === 'E' ? `empató ${s} con ${o} ${c}` : `perdió ${s} ante ${o} ${c}`; };
  P.push(mA ? `${na} ${jug(mA, a)}${ven ? `${rA === 'G' ? ' y' : ', pero'} ${cab0.includes(a) ? 'sigue al frente' : 'queda al frente'} con ${pl(A[7], 'punto')}` : ''}.${caido && !(mA.l === caido || mA.v === caido) ? ` ${corto(caido)}, líder hasta ahora, ${js.some(x => x.l === caido || x.v === caido) ? jug(js.find(x => x.l === caido || x.v === caido), caido) : 'no jugó'}.` : caido ? ` ${corto(caido)} era líder hasta esta jornada.` : ''}` : `${na} encabeza la tabla con ${pl(A[7], 'punto')}.`);
  if (m === pal && m !== mA) { const w = gana(pal), i = T.findIndex(r => r[0] === w); P.unshift(`${corto(w)} ${jug(pal, w)}, la diferencia más amplia de la jornada, y es ${i + 1}.º con ${pl(T[i][7], 'punto')}.`); }
  const mB = js.find(x => [x.l, x.v].includes(B[0])); if (B[0] !== caido && mB && mB !== mA) P.push(`${corto(B[0])}, segundo ${ven ? `a ${pl(ven, 'punto')}` : 'con los mismos puntos'}, ${jug(mB, B[0])}.`);
  const L = [], pos0 = T0 && Object.fromEntries(T0.map((r, i) => [r[0], i + 1]));
  if (T0) { const d = js.filter(x => x !== mA && pos0[x.l] <= 5 && pos0[x.v] <= 5)[0]; if (d) L.push([d, 'Duelo arriba', gana(d) ? `${corto(gana(d))} se llevó el partido entre el ${Math.min(pos0[d.l], pos0[d.v])}.º y el ${Math.max(pos0[d.l], pos0[d.v])}.º.` : `Empate entre el ${Math.min(pos0[d.l], pos0[d.v])}.º y el ${Math.max(pos0[d.l], pos0[d.v])}.º.`]); }
  if (!nino && dif >= 4 && m !== pal) L.push([pal, 'La goleada', `${corto(gana(pal))} ganó por ${pl(dif, 'gol', 'goles')} de diferencia.`]);
  if (muchos !== pal && muchos.gl + muchos.gv >= 6 && !L.some(x => x[0] === muchos)) L.push([muchos, 'El partido con más goles', `${muchos.gl + muchos.gv} tantos entre los dos equipos.`]);
  const ids = T.map(r => r[0]), R = [];
  for (const i of ids) { const v = seguidos(X, i, k, r => r === 'G'), inv = seguidos(X, i, k, r => r !== 'P'), row = T.find(r => r[0] === i), jugo = js.some(x => x.l === i || x.v === i); if (!jugo) continue; if (v >= 4) R.push([v * 2, i, `${v} victorias seguidas${inv > v + 2 ? ` y ${inv} jornadas sin perder` : ''}`]); else if (inv >= 6) R.push([inv, i, row[4] ? `${inv} partidos sin perder` : `sigue invicto: ${inv} partidos`]); }
  for (const i of ids) { const row = T.find(r => r[0] === i), x = js.find(q => q.l === i || q.v === i); if (!x) continue; const r = D.res(x, i); if (r === 'G' && row[2] === 1 && row[1] >= 5) R.push([20, i, 'primera victoria de la temporada']); if (!nino && r === 'P' && row[4] === 1 && row[1] >= 6) R.push([15, i, `primera derrota, tras ${row[1] - 1} partidos invicto`]); if (T0) { const p1 = ids.indexOf(i) + 1, z1 = X.z[row[8]]?.[1], z0 = X.z[X.t[pos0[i] - 1][8]]?.[1]; if (r === 'G' && /[ap]/.test(z1 || '') && !/[ap]/.test(z0 || '') && k > 3) R.push([9, i, `entra en puestos de ${z1 === 'a' ? 'ascenso' : 'playoff'} (${p1}.º)`]); } }
  const vis = new Set(), rachas = R.sort((x, y) => y[0] - x[0]).filter(x => !vis.has(x[1]) && vis.add(x[1])).slice(0, 5), sig = X.jor[k + 1];
  return { k: 'resumen', id: `resumen-${g}-${k + 1}`, g, j: k, n: J.n, t, e, m, i: m === mA ? a : gana(m) || a, f: isoD(js.map(x => x.d).sort().at(-1)), liga: G.liga.n, P, L, rachas, T, ps: J.ps, sig: sig?.ps.length ? sig : null, ult };
}

export function previa(X, k) {
  const J = X.jor[k], ya = J?.ps.some(hecho), pri = J?.ps.map(x => x.d).filter(Boolean).sort()[0]; if (!vale(X) || !J || !J.d || !pri || !X.t.some(r => r[1])) return null;
  if (ya && (cerrada(J) || pri < suma(ahora().d, -4))) return null;        // vale mientras se juega la jornada; después, el resumen
  const g = J.ps[0].g, nino = D.esMenor(g), T = ya && k ? tras(X, k - 1) : X.t, pos = Object.fromEntries(T.map((r, i) => [r[0], i + 1])), row = i => T[pos[i] - 1], ps = J.ps.filter(m => pos[m.l] && pos[m.v]); if (!ps.length) return null;
  const m = [...ps].sort((a, b) => (pos[a.l] + pos[a.v] + Math.abs(row(a.l)[7] - row(a.v)[7]) * .6) - (pos[b.l] + pos[b.v] + Math.abs(row(b.l)[7] - row(b.v)[7]) * .6))[0], [l, v] = [m.l, m.v], d = Math.abs(row(l)[7] - row(v)[7]), n = jornada(J.n).toLowerCase(), lid = T[0][0], mL = ps.find(x => x.l === lid || x.v === lid), sem = g + 'p' + k;
  const t = pos[l] + pos[v] === 3 ? `${corto(l)} - ${corto(v)}, el liderato en juego` : m === mL ? elige(sem, [`${corto(l)} - ${corto(v)}, la prueba del líder`, `El líder, a prueba: ${corto(l)} - ${corto(v)}`]) : pos[l] <= 6 && pos[v] <= 6 ? elige(sem, [`${corto(l)} - ${corto(v)}, duelo en la zona alta`, `${corto(l)} y ${corto(v)} se cruzan arriba`]) : `${corto(l)} - ${corto(v)}, el partido de la ${n}`;
  const e = `${corto(l)} (${pos[l]}.º, ${pl(row(l)[7], 'punto')}) recibe a ${corto(v)} (${pos[v]}.º, ${pl(row(v)[7], 'punto')}) ${m.d ? `el ${diaL(m.d)}${m.h ? ` a las ${m.h}` : ''}` : `en la ${n}`}.`;
  const P = [d ? `${pl(d, 'punto')[0].toUpperCase() + pl(d, 'punto').slice(1)} ${d === 1 ? 'separa' : 'separan'} a los dos equipos.` : 'Los dos equipos llegan con los mismos puntos.'];
  for (const [i, c] of [[l, 'casa'], [v, 'fuera']]) { const r = D.lado(X, c).find(x => x[0] === i); if (r?.[1]) P.push(`${corto(i)} ${r[1] > 1 && r[2] === r[1] ? `ha ganado sus ${r[1]} partidos` : r[2] ? `ha ganado ${r[2]} de sus ${pl(r[1], 'partido')}` : `todavía no ha ganado`} ${c === 'casa' ? 'en casa' : 'como visitante'}${nino ? '' : `, con ${pl(r[5], 'gol', 'goles')} a favor y ${r[6]} en contra`}.`); }
  if (mL && mL !== m) P.push(`${corto(lid)}, el líder, ${mL.l === lid ? 'recibe a' : 'visita a'} ${corto(rival(mL, lid))} (${pos[rival(mL, lid)]}.º).`);
  const u = ultimaCerrada(X), rachas = T.map(r => r[0]).map(i => { const w = seguidos(X, i, u, r => r === 'G'), z = seguidos(X, i, u, r => r !== 'P'); return w >= 3 ? [w * 2, i, `${w} victorias seguidas`] : z >= 5 ? [z, i, row(i)[4] ? `${z} partidos sin perder` : `invicto tras ${z} partidos`] : null; }).filter(Boolean).sort((a, b) => b[0] - a[0]).slice(0, 5);
  const pub = suma(pri, -3), hoy = ahora().d;
  return { k: 'previa', id: `previa-${g}-${k + 1}`, g, j: k, n: J.n, t, e, m, f: isoD(pub < hoy ? pub : hoy), pri, liga: GR[g].liga.n, P, L: [], rachas, T, ps: J.ps };
}

// La semana de toda la RFFM. Los partidos destacados son solo de fútbol 11 de juveniles y mayores
const MAYOR = c => c.m === 1 && /^(tercera|aficionado|juvenil)/.test(c.k);
export async function semana(lun) {
  const s = await D.pide(`s/${lun}.json`).catch(() => null); if (!s) return null; const js = [], cat = {};
  for (const [d, gs] of Object.entries(s)) for (const [g, ps] of Object.entries(gs)) if (GR[g]) for (const x of ps) if (x[2] != null) { const m = { g, l: x[0], v: x[1], gl: x[2], gv: x[3], d, h: x[4], id: x[5], j: x[6], nj: x[7] ?? x[6] }, k = GR[g].liga.k; js.push(m); const c = cat[k] ||= [0, 0]; c[0]++; c[1] += m.gl + m.gv; }
  if (js.length < 50) return null; const goles = js.reduce((a, m) => a + m.gl + m.gv, 0), M = js.filter(m => MAYOR(GR[m.g].liga)), por = f => [...M].sort((a, b) => f(b) - f(a) || b.gl + b.gv - a.gl - a.gv), pal = por(m => Math.abs(m.gl - m.gv)).slice(0, 3), mu = por(m => m.gl + m.gv).filter(m => !pal.includes(m)).slice(0, 3), casa = js.filter(m => m.gl > m.gv).length, emp = js.filter(m => m.gl === m.gv).length, f = js.map(m => m.d).sort().at(-1);
  return { k: 'semana', id: 'semana-' + lun, lun, t: elige(lun, [`${nº(js.length)} partidos y ${nº(goles)} goles en una semana`, `La semana en Madrid: ${nº(goles)} goles en ${nº(js.length)} partidos`]), e: `Todas las categorías de la RFFM, del ${fecha(lun, { day: 'numeric', month: 'long' })} al ${fecha(suma(lun, 6), { day: 'numeric', month: 'long' })}. Media de ${(goles / js.length).toFixed(1).replace('.', ',')} goles por partido.`, m: pal[0] || js[0], f: isoD(f), liga: 'Fútbol madrileño', js: js.length, goles, casa, emp, pal, mu, cat };
}
const lunes = d => suma(d, -((D.aFecha(d).getUTCDay() + 6) % 7));

// Lo último de los grupos destacados, de lo más nuevo a lo más viejo
export async function ultimas(gs) {
  const hoy = ahora().d, out = [];
  await Promise.all([...gs.map(async g => { const X = await D.grupo(g).catch(() => null); if (!X) return; const u = ultimaCerrada(X), r = u >= 0 && resumen(X, u), p = X.jor[u + 1] && previa(X, u + 1); if (r) out.push(r); if (p && !hecho(p.m) && p.pri >= suma(hoy, -2) && p.pri <= suma(hoy, 4)) out.push(p); }), (async () => { for (const n of [0, -7, -14]) { const l = suma(lunes(hoy), n), w = (n || D.aFecha(hoy).getUTCDay() === 0) && await semana(l).catch(() => null); if (w) { out.push(w); break; } } })()]);
  const pos = Object.fromEntries(gs.map((g, i) => [g, i])); return out.sort((a, b) => b.f.localeCompare(a.f) || (pos[a.g] ?? 5) - (pos[b.g] ?? 5));
}

// Ilustración de una pieza: los dos escudos y el marcador
export const arte = (p, c = '') => { const m = p.m, h = hecho(m); if (p.k === 'semana') return `<div class="arte sem ${c}" aria-hidden="true"><b>${nº(p.goles)}</b><small>goles</small></div>`; return `<div class="arte ${c}" aria-hidden="true">${escudo(m.l, 88)}<b>${h ? `${m.gl}<i>-</i>${m.gv}` : m.h || 'vs'}</b>${escudo(m.v, 88)}<small>${p.k === 'previa' ? corta(m.d || p.pri) : esc(jornada(p.n))}</small></div>`; };
const NOM = { resumen: 'Resumen de la jornada', previa: 'Previa', semana: 'La semana en números' };
export const tarjeta = (p, c = '') => `<li class="${c}"><a href="#${p.id}">${arte(p)}<p class="meta"><b>${esc(p.liga)}</b><span>${U.fechaL(p.f)}</span></p><h3>${esc(p.t)}</h3>${c === 'gr' || c === 'con' ? `<p>${esc(p.e)}</p>` : ''}</a></li>`;

export async function pagina([k, a, b]) {
  let p, X; if (k === 'semana') p = await semana(a); else { if (!GR[a]) return; X = await D.grupo(a); p = k === 'previa' ? previa(X, b - 1) || resumen(X, b - 1) : resumen(X, b - 1); }
  if (!p) return; const G = p.g && GR[p.g], sec = (t, h) => `<h2>${t}</h2>${h}`, eq = i => { const u = uEq(i); return `<a href="${u}">${escudo(i, 28)}<span>${esc(corto(i))}</span></a>`; };
  const cuerpo = p.k === 'semana'
    ? V.kpis([['Partidos', nº(p.js)], ['Goles', nº(p.goles)], ['Gana el local', Math.round(p.casa / p.js * 100) + ' %'], ['Empates', Math.round(p.emp / p.js * 100) + ' %']]) + (p.pal.length ? sec('Las victorias más amplias', filas(p.pal, { fecha: 1 }) + sec('Los partidos con más goles', filas(p.mu, { fecha: 1 }))) + '<p class="nota">De tercera, aficionados y juveniles de fútbol 11, masculino y femenino.</p>' : '') + sec('Por categorías', `<div class="tb"><div class="scroll"><table class="gol"><thead><tr><th class="name">Categoría</th><th>Partidos</th><th>Goles</th><th>Media</th></tr></thead><tbody>${D.IX.categorias.filter(c => p.cat[c[0]]).map(([c, n]) => `<tr><th class="name" scope="row"><a href="#competiciones--${c}"><span>${esc(n)}</span></a></th><td>${nº(p.cat[c][0])}</td><td class="pt">${nº(p.cat[c][1])}</td><td>${(p.cat[c][1] / p.cat[c][0]).toFixed(1).replace('.', ',')}</td></tr>`).join('')}</tbody></table></div></div>`)
    : p.P.map(x => `<p>${esc(x)}</p>`).join('')
      + (p.L.length ? sec('Lo más destacado', p.L.map(([m, t, x]) => `<div class="hito"><h3>${t}</h3><p>${esc(x)}</p>${filas([m], { solo: 1 })}</div>`).join('')) : '')
      + (p.rachas.length ? sec(p.k === 'previa' ? 'Quién llega mejor' : 'Rachas y cambios', `<ul class="rac">${p.rachas.map(([, i, x]) => `<li>${eq(i)}<em>${esc(x)}</em></li>`).join('')}</ul>`) : '')
      + sec(p.k === 'previa' ? 'Todos los partidos' : 'Resultados', filas([...p.ps].sort(D.orden), p.k === 'previa' && !p.ps.some(hecho) ? { fecha: 2 } : { solo: 1 }))
      + sec(p.k === 'previa' ? 'Así está la tabla' : p.ult ? 'Así queda la tabla' : 'Así quedó la tabla', tabla(p.T, { z: X.z, mini: 1 }) + (p.k === 'resumen' && !p.ult ? '<p class="nota">Contada con los resultados hasta esa jornada; a igualdad de puntos, por diferencia de goles.</p>' : ''))
      + (p.sig ? sec('Próxima jornada', filas([...p.sig.ps].sort(D.orden), p.sig.ps.some(hecho) ? { solo: 1 } : { fecha: 2 })) : '');
  const nav = G ? `<nav class="saltos" aria-label="Más piezas de este grupo">${p.j > 0 && resumen(X, p.j - 1) ? `<a href="#resumen-${p.g}-${p.j}">${ico('izq')}Resumen de la ${esc(jornada(X.jor[p.j - 1].n).toLowerCase())}</a>` : '<span></span>'}${X.jor[p.j + 1] && resumen(X, p.j + 1) ? `<a href="#resumen-${p.g}-${p.j + 2}">Resumen de la ${esc(jornada(X.jor[p.j + 1].n).toLowerCase())}${ico('der')}</a>` : X.jor[p.j + 1] && previa(X, p.j + 1) ? `<a href="#previa-${p.g}-${p.j + 2}">Previa de la ${esc(jornada(X.jor[p.j + 1].n).toLowerCase())}${ico('der')}</a>` : ''}</nav>` : '';
  return { t: p.t, p, h: `<article class="art auto"><header><div class="wrap">${V.miga([['Noticias', '#noticias'], G ? [titGrupo(p.g).replace(' · ', ', '), uGr(p.g)] : [p.liga]])}<h1>${esc(p.t)}</h1><p class="ent">${esc(p.e)}</p><div class="fir"><p class="meta"><b>${NOM[p.k]}</b><span>${U.fechaL(p.f)}</span></p>${U.compartir}</div></div></header><figure class="wrap">${arte(p, 'gra')}</figure><div class="txt"><p class="avi">${ico('tabla')}<span><b>Pieza automática.</b> La escribe la web con los resultados publicados por la RFFM y se corrige sola si alguno cambia.</span></p>${cuerpo}${nav}</div></article>` };
}
