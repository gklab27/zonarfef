// Función de Netlify: publica la conexión directa con la RFFM en /api/rffm, en la misma dirección que la app
import { GET } from '../../servidor/rffm.mjs';

export default async peticion => {
  const r = await GET(peticion), vale = r.headers.get('cache-control');
  // La red de Netlify guarda cada respuesta el tiempo que vale: así se piden menos cosas a la RFFM y se gasta menos del plan gratuito
  if (r.ok) r.headers.set('netlify-cdn-cache-control', vale.replace(/, s-maxage.*/, '') + ', durable');
  r.headers.set('netlify-vary', 'query=ver|equipo|grupo|liga|jornada|acta');
  return r;
};
export const config = { path: '/api/rffm', method: 'GET' };
