// Función programada de Netlify: de 9 a 24 h (en invierno; el horario va en UTC) mira cada cinco minutos si hay algo que avisar
import { vigila } from '../../servidor/avisos.mjs';
export default async () => { console.log(JSON.stringify(await vigila())); };
export const config = { schedule: '*/5 8-22 * * *' };
