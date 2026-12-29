// Direcciones. Dentro de la web cada página se llama «#equipo-94--plantilla». Publicada con servidor tiene además
// su dirección propia, «/equipo/leganes-b-94/plantilla», que es la que ven Google, WhatsApp y quien la comparte.
import * as D from './datos.js';
const { GR, LI, NG, NC, sin } = D;
export const lema = s => sin(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80).replace(/-$/, '');
const dia = d => /^\d{6}$/.test(d || '') ? `20${d.slice(0, 2)}-${d.slice(2, 4)}-${d.slice(4)}` : d, dia6 = d => D.iso(d);
const con = (t, id) => (lema(t) ? lema(t) + '-' : '') + id, cola = (s, n = 1) => s.split('-').slice(-n).join('-');
const nLiga = g => D.titGrupo(g).replace(' · ', ' ');
const FIJAS = ['clasificaciones', 'competiciones', 'equipos', 'noticias', 'galerias', 'mi-zona', 'aviso-legal', 'privacidad', 'contacto', 'fuentes', 'redaccion', 'directos', 'boletin', 'copa-del-rey', 'copa-de-la-reina'];

// «equipo-94--plantilla» → «/equipo/leganes-b-94/plantilla»
export function ruta(h) {
  const [a, ...x] = h.split('--'), i = a.indexOf('-'), t = i < 0 ? a : a.slice(0, i), id = i < 0 ? '' : a.slice(i + 1), fin = x.length ? '/' + x.map(encodeURIComponent).join('/') : '';
  if (a === 'inicio' || !a) return '/';
  if (FIJAS.includes(a)) return '/' + a + fin;
  if (t === 'partidos') return '/partidos' + (id ? '/' + dia(id) : '') + fin;
  if (t === 'clasificaciones') return '/clasificaciones/' + id + fin;
  if (t === 'equipo') return '/equipo/' + con(D.EQ[id] ? D.corto(id) : '', id) + fin;
  if (t === 'club') return '/club/' + id.replace(/^n-/, '') + fin;
  if (t === 'grupo') return '/liga/' + con(GR[id] ? nLiga(id) : '', id) + fin;
  if (t === 'liga') return '/competicion/' + con(LI[id]?.n || '', id) + fin;
  if (t === 'rfef' || t === 'nac') return '/nacional/' + id + fin;
  if (t === 'propia') return '/nacional/' + lema(D.PROPIAS[id]?.n || id) + fin;
  if (t === 'noticia') return '/noticia/' + con(D.NOT.find(n => n.id === id)?.titulo || '', id) + fin;
  if (t === 'galeria') return '/galeria/' + con(D.GAL.find(n => n.id === id)?.titulo || '', id) + fin;
  if (t === 'resumen' || t === 'previa') { const [g, j] = id.split('-'); return `/${t}/${con(GR[g] ? `${nLiga(g)} jornada ${j}` : '', id)}${fin}`; }
  if (t === 'semana') return '/semana/' + dia(id) + fin;
  return `/${t}/${id}${fin}`;      // partido, autor, directo
}

// «/equipo/leganes-b-94/plantilla» → «equipo-94--plantilla»
export function ancla(p) {
  const [t = '', id = '', ...x] = p.split('/').filter(Boolean).map(s => { try { return decodeURIComponent(s); } catch { return s; } }), con = (a, l) => [a, ...l].join('--');
  if (!t || t === 'index.html') return 'inicio';
  if (t === 'partidos') return /^\d{4}-/.test(id) ? con('partidos-' + dia6(id), x) : 'partidos';
  if (t === 'clasificaciones') return id ? con('clasificaciones-' + id, x) : t;
  if (FIJAS.includes(t)) return con(t, id ? [id, ...x] : []);
  if (!id) return t + '-';
  if (t === 'equipo') return con('equipo-' + cola(id), x);
  if (t === 'club') return con('club-n-' + id, x);
  if (t === 'liga') return con('grupo-' + cola(id), x);
  if (t === 'competicion') return con('liga-' + cola(id), x);
  if (t === 'nacional') { const k = D.PROPIAS.findIndex(q => lema(q.n) === id); return con(NC[id] ? 'rfef-' + id : k >= 0 ? 'propia-' + k : 'nac-' + id, x); }
  if (t === 'noticia' || t === 'galeria') return con(`${t}-${cola(id)}`, x);
  if (t === 'resumen' || t === 'previa') return con(`${t}-${cola(id, 2)}`, x);
  if (t === 'semana') return con('semana-' + dia6(id), x);
  return con(`${t}-${id}`, x);
}
export const enlaza = h => h.replace(/href="#([^"]*)"/g, (m, a) => a === 'contenido' ? m : `href="${ruta(a)}"`);
