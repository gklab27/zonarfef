// Lo que necesita servidor propio (directos, avisos, lo más leído). En la vista previa no hay: los directos se quedan en este navegador, como prueba.
import C from './config.js';
export const SERV = { hay: false, lee: null };      // «hay» lo pone main.js cuando la página la ha entregado el servidor; «lee», el propio servidor
export const PRUEBA = C.paquetes;
export async function api(r, o = {}) {
  const { cuerpo, ficha, ...x } = o, p = await fetch('/api/' + r, { method: cuerpo ? 'POST' : 'GET', signal: AbortSignal.timeout(9000), ...x, headers: { ...(cuerpo ? { 'content-type': 'application/json' } : {}), ...(ficha ? { authorization: 'Bearer ' + ficha } : {}) }, ...(cuerpo ? { body: JSON.stringify(cuerpo) } : {}) });
  const d = await p.json().catch(() => null); if (!p.ok || !d) throw Object.assign(Error(d?.error || 'El servidor no ha contestado. Vuelve a intentarlo.'), { estado: p.status }); return d;
}
