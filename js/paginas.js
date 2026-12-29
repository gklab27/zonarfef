// Qué función pinta cada dirección y a qué sección del menú pertenece
import * as V from './vistas.js';
import * as P from './piezas.js';
import * as L from './directo.js';
import * as R from './redaccion.js';
export const RUTAS = { inicio: V.inicio, partidos: V.partidos, competiciones: V.competiciones, clasificaciones: V.clasificaciones, liga: V.liga, rfef: V.rfef, grupo: V.grupo, nac: V.nac, propia: V.propia, copa: V.copa, equipo: V.equipo, club: V.club, equipos: V.equipos, partido: V.partido, noticias: V.noticias, noticia: V.noticia, autor: V.autor, galerias: V.galerias, galeria: V.galeria, mi: V.mizona, aviso: V.texto, privacidad: V.texto, contacto: V.texto, fuentes: V.texto, boletin: V.boletin, resumen: P.pagina, previa: P.pagina, semana: P.pagina, directo: L.directo, directos: L.directos, redaccion: R.redaccion };
export const MENU = { liga: 'competiciones', rfef: 'competiciones', grupo: 'competiciones', nac: 'competiciones', propia: 'competiciones', copa: 'competiciones', club: 'competiciones', equipo: 'equipos', partido: 'partidos', directo: 'partidos', directos: 'partidos', noticia: 'noticias', autor: 'noticias', resumen: 'noticias', previa: 'noticias', semana: 'noticias', galeria: 'galerias', mi: 'mi-zona' };
export async function vista(crudo) {
  const [a, tab, ...x] = crudo.split('--'), p = a.split('-'), v = Object.hasOwn(RUTAS, p[0]) && RUTAS[p[0]];
  return { a, p, r: v ? await v(p, tab === 'resumen' ? '' : tab, ...x) : null };
}
