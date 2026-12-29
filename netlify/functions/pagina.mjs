// Función de Netlify: entrega cada página ya escrita (y el mapa del sitio, el RSS y el boletín)
export { GET as default } from '../../servidor/pagina.mjs';
export const config = { path: '/*', excludedPath: ['/api/*', '/tarjeta/*'], preferStatic: true, method: 'GET' };
