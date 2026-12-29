// Función de Netlify: la imagen que sale al compartir una página
export { GET as default } from '../../servidor/tarjeta.mjs';
export const config = { path: '/tarjeta/*', method: 'GET' };
