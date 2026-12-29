// Función de Netlify: minuto a minuto, avisos y lo más leído
import { atiende } from '../../servidor/interno.mjs';
export default (p, c) => atiende(p, c.ip, c.waitUntil ? q => c.waitUntil(q) : null);
export const config = { path: ['/api/directo', '/api/entrar', '/api/avisos', '/api/leido'] };
