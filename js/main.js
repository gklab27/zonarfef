import C from './config.js';
import * as D from './datos.js';
import * as U from './ui.js';
import * as V from './vistas.js';
import { vista, MENU } from './paginas.js';
import { ruta, ancla } from './rutas.js';
import { SERV, api } from './api.js';
import { alDia } from './avisos.js';
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)], main = $('#contenido'), { esc, sin } = D;
let ACC = {}, vuelta = 0, antes = '';

// ───────── Rutas. Entregada por el servidor, cada página tiene su dirección; si no, todo va detrás de la almohadilla
const LIM = SERV.hay = 'limpias' in document.documentElement.dataset, donde = () => LIM ? ancla(location.pathname) : decodeURIComponent(location.hash.slice(1)) || 'inicio', anc = e => { const h = e.getAttribute('href') || ''; return h[0] === '#' ? h.slice(1) : ancla(h); }, POS = new Map();
if (LIM) {
  const pon = e => { if (e.nodeType !== 1) return; for (const a of e.matches('a[href^="#"]') ? [e] : e.querySelectorAll('a[href^="#"]')) { const h = a.getAttribute('href').slice(1); if (h && h !== 'contenido') a.setAttribute('href', ruta(h)); } };
  new MutationObserver(l => l.forEach(m => m.addedNodes.forEach(pon))).observe(document.body, { childList: true, subtree: true }); globalThis.enlazaTodo = () => pon(document.body);
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]'); if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || a.origin !== location.origin || /\.\w+$|^\/(api|tarjeta)\//.test(a.pathname)) return;
    e.preventDefault(); if (a.classList.contains('salta')) return main.focus(); va(a.getAttribute('href'));
  });
  addEventListener('popstate', () => pinta(POS.get(location.pathname) || 0));
}
const va = u => { POS.set(location.pathname, scrollY); history.pushState(null, '', u); pinta(); };
async function pinta(mueve = true) {
  const n = ++vuelta, crudo = donde(); if (crudo === 'contenido') return;
  const a = crudo.split('--')[0], p = a.split('-'); main.setAttribute('aria-busy', 'true');
  let r; try { r = (await vista(crudo)).r; } catch (e) { console.error(e); r = { t: 'Error', h: `<div class="wrap cuerpo">${U.aviso('No se han podido cargar los datos', 'Comprueba la conexión y vuelve a intentarlo.', '<button type="button" class="btn" data-a="otra">Volver a intentarlo</button>')}</div>`, acc: { otra: () => 1 } }; }
  if (n !== vuelta) return;
  r ||= { t: 'No encontrado', h: `<div class="wrap cuerpo">${U.aviso('Esta página no existe', 'Puede que el equipo o el partido ya no esté en la competición.', '<a class="btn" href="#inicio">Ir al inicio</a>')}</div>` };
  ACC = r.acc || {}; main.innerHTML = r.h; main.className = r.c || ''; main.removeAttribute('aria-busy'); document.body.dataset.pag = p[0]; document.title = r.t ? `${r.t} · ZONARFEF` : 'ZONARFEF';
  const act = MENU[p[0]] || p[0]; $$('[data-nav]').forEach(e => e.dataset.nav === act ? e.setAttribute('aria-current', 'page') : e.removeAttribute('aria-current')); $$('#tira a').forEach(e => { const u = anc(e); a === u || a.startsWith(u.replace(/^rfef-/, 'nac-') + '-') ? e.setAttribute('aria-current', 'page') : e.removeAttribute('aria-current'); });
  if (typeof mueve === 'number') scrollTo(0, mueve); else if (mueve && a !== antes) scrollTo(0, 0); if (a !== antes) cuenta(a); antes = a; const t = $('.tabs [aria-current]', main); if (t) { const s = t.parentNode; s.scrollLeft = t.offsetLeft - s.offsetLeft - 40; }
  r.tras?.(main); vivos();
}
addEventListener('hashchange', () => { const h = decodeURIComponent(location.hash.slice(1)); if (!LIM) return pinta(); if (h && h !== 'contenido') { history.replaceState(null, '', ruta(h)); pinta(); } });
addEventListener('repinta', () => pinta(false));
// Lo más leído: solo se suma la noticia, sin nada de quien la abre
const cuenta = a => { if (SERV.hay && a.startsWith('noticia-')) api('leido', { cuerpo: { k: a } }).catch(() => { }); };

// ───────── Acciones
const haz = async (e, ev) => {
  const a = e.dataset.a;
  if (a === 'fav') { const s = U.cambia(e.dataset.t, e.dataset.id); alDia(); e.setAttribute('aria-pressed', s); $('span', e).textContent = s ? 'Siguiendo' : 'Seguir'; U.nube(s ? `Sigues a ${esc(e.dataset.n)}<a href="#mi-zona">Mi zona</a>` : `Ya no sigues a ${esc(e.dataset.n)}`); return; }
  if (a === 'menu') return U.hoja('Menú', V.menu());
  if (a === 'buscar') return busca();
  const f = ACC[a] || V.COMUN[a]; if (!f) return; const id = e.id, sel = e.selectionStart, r = await f(e, ev);
  if (r) { await pinta(false); if (id) { const n = document.getElementById(id); n?.focus({ preventScroll: true }); if (r === 2 && n) n.setSelectionRange?.(sel, sel); } }
};
document.addEventListener('click', e => { const b = e.target.closest('button[data-a]'); if (b) haz(b, e); });
let tq; document.addEventListener('input', e => { if (e.target.matches('input[type=search][data-a]')) { clearTimeout(tq); tq = setTimeout(() => haz(e.target, e), 160); } });
document.addEventListener('change', e => { if (e.target.matches('select[data-a]')) haz(e.target, e); });

// ───────── Buscador
const dlg = $('#buscador'), caja = $('#q'); let IND;
function indice() {
  const pos = new Map(D.IX.ligas.map((c, i) => [c.id, i])), l = [];
  for (const c of D.NAC.comps) l.push({ q: sin(c.n), n: c.n, s: 'RFEF', u: c.rondas ? '#' + c.id : c.g.length > 1 ? '#rfef-' + c.id : '#nac-' + c.g[0].id, i: U.logoLiga(c, 30), p: 0 });
  for (const c of D.IX.ligas) l.push({ q: sin(c.n + ' ' + U.MODO[c.m]), n: c.n, s: 'RFFM, ' + U.MODO[c.m], u: c.g.length > 1 ? '#liga-' + c.id : '#grupo-' + c.g[0].id, i: U.logoLiga(c, 30), p: 1 });
  for (const [i, g] of Object.entries(D.CLUBN)) if (g !== 'tercera-federacion-7' || !U.madrid7()) l.push({ q: sin(D.NAC.equipos[i]), n: D.NAC.equipos[i], s: D.titGrupo(g), u: '#club-' + i, e: i, p: 2 + (/^primera/.test(g) ? 0 : /^segunda/.test(g) ? .1 : .3) });
  for (const i in D.EQ) if (D.EQ[i][2].length) { const g = D.principal(i); l.push({ q: sin(D.EQ[i][0] + ' ' + D.corto(i)), n: D.corto(i), s: D.titGrupo(g), u: '#equipo-' + i, e: i, p: 2.2 + pos.get(D.GR[g].liga.id) / 100 }); }
  for (const n of D.NOT) l.push({ q: sin(n.titulo + ' ' + n.liga), n: n.titulo, s: 'Noticia', u: '#noticia-' + n.id, i: U.ico('prensa'), p: 5 });
  return l;
}
// Las letras buscadas se marcan sin perder las tildes del nombre
const marca = (t, w) => {
  const p = sin(t); if (p.length !== t.length) return esc(t);
  const m = new Uint8Array(t.length); for (const k of w) { const i = p.indexOf(k); if (i >= 0) m.fill(1, i, i + k.length); }
  let o = ''; for (let i = 0; i < t.length;) { let j = i; while (j < t.length && m[j] === m[i]) j++; const x = esc(t.slice(i, j)); o += m[i] ? `<mark>${x}</mark>` : x; i = j; }
  return o;
};
const KB = 'zonarfef.busca', ult = () => { try { return JSON.parse(localStorage.getItem(KB)) || []; } catch { return []; } };
const linea = (x, w = []) => `<li><a href="${x.u}">${x.e ? U.escudo(x.e, 32) : x.i}<span>${marca(x.n, w)}<small>${esc(x.s)}</small></span></a></li>`;
function resultados() {
  IND ||= indice(); const w = sin(caja.value).split(/[\s.]+/).filter(Boolean), o = $('#res');
  if (!w.length) {
    const u = ult().map(k => IND.find(x => x.u === k)).filter(Boolean), s = U.sigue.e.map(i => IND.find(x => x.e === i)).filter(Boolean).slice(0, 5), l = (t, v) => v.length ? `<h3>${t}</h3><ul>${v.map(x => linea(x)).join('')}</ul>` : '';
    o.innerHTML = l('Lo último que has buscado', u) + l('Tus equipos', s) + `<h3>Accesos rápidos</h3><div class="chips">${V.tira(0)}</div>`; return;
  }
  const r = IND.map(x => { let s = 0; for (const k of w) { const j = x.q.indexOf(k); if (j < 0) return null; s += j && x.q[j - 1] !== ' ' ? 2 : 0; } return [s + x.p + (x.q.startsWith(w[0]) ? 0 : .4), x]; }).filter(Boolean).sort((a, b) => a[0] - b[0]);
  o.innerHTML = r.length ? `<ul>${r.slice(0, 40).map(([, x]) => linea(x, w)).join('')}</ul>${r.length > 40 ? `<p class="nota">Hay ${U.nº(r.length)} resultados. Escribe algo más para afinar.</p>` : ''}` : '<p class="nota">Nada con ese nombre. Prueba con menos letras.</p>'; o.scrollTop = 0;
}
const hj = $('#hoja');
function busca() { if (hj.open) hj.close(); dlg.showModal(); caja.select(); resultados(); }
const guarda = u => { try { localStorage.setItem(KB, JSON.stringify([u, ...ult().filter(x => x !== u)].slice(0, 5))); } catch { } };
caja.addEventListener('input', resultados);
$('form', dlg).addEventListener('submit', e => { e.preventDefault(); const a = caja.value.trim() && $('#res li a'); if (a) a.click(); });
dlg.addEventListener('click', e => { const a = e.target.closest('a'); if (a) guarda('#' + anc(a)); if (e.target === dlg || a || e.target.closest('[data-v]')) dlg.close(); });
dlg.addEventListener('keydown', e => {
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
  const l = $$('#res li a'), n = l.indexOf(document.activeElement) + (e.key === 'ArrowDown' ? 1 : -1); e.preventDefault(); (n < 0 ? caja : l[Math.min(n, l.length - 1)])?.focus();
});
hj.addEventListener('click', e => { if (e.target === hj || e.target.closest('a') || e.target.closest('[data-v]')) hj.close(); });
document.addEventListener('keydown', e => { if (e.key === '/' && !e.target.closest('input,select,textarea') && !$('dialog[open]')) { e.preventDefault(); busca(); } });

// ───────── Marcadores en juego: cada minuto, y solo las jornadas que se están viendo
async function vivos() {
  if (document.hidden) return; const js = new Set($$('[data-vivo]').filter(e => e.offsetParent).map(e => e.dataset.vivo)); if (!js.size) return; let c = 0;
  await Promise.all([...js].slice(0, 10).map(async k => { const [g, j] = k.split('|'); try { (await D.rffm({ ver: 'jornada', grupo: g, jornada: j }, 45)).partidos.forEach(p => { const a = D.VIVO.get(p.id); if (!a || a.gl !== p.gl || a.gv !== p.gv || a.juego !== p.juego) { D.VIVO.set(p.id, p); if (p.juego || p.gl != null) c++; } }); } catch { } }));
  if (c) { const y = scrollY; await pinta(false); scrollTo(0, y); }
}
setInterval(vivos, 60000); document.addEventListener('visibilitychange', vivos);

// ───────── Arranque
if (C.lazo) $('#lazo').hidden = false;
try {
  if (LIM && location.hash.length > 1 && location.hash !== '#contenido') { await D.arranca(); history.replaceState(null, '', ruta(decodeURIComponent(location.hash.slice(1)))); } else await D.arranca();
  $('#tira').innerHTML = V.tira(); globalThis.enlazaTodo?.(); await pinta(false); D.novedades().then(n => { if (n && /^(inicio|noticias|galerias)$/.test(donde())) pinta(false); }).catch(() => { });
  if (LIM && 'serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => { });
}
catch (e) { console.error(e); main.innerHTML = `<div class="wrap cuerpo">${U.aviso('No se han podido cargar los datos', 'Comprueba la conexión y recarga la página.')}</div>`; }
