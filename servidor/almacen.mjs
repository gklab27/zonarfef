// Dónde se guardan los directos, los avisos y lo más leído: en Netlify, su propio almacén (Blobs, sin cuenta aparte); en tu ordenador, la carpeta .datos-locales
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
const enNetlify = () => !!(globalThis.netlifyBlobsContext || process.env.NETLIFY_BLOBS_CONTEXT);
const tienda = async () => (await import('@netlify/blobs')).getStore({ name: 'zonarfef', consistency: 'strong' });
const DIR = process.env.DATOS_LOCALES || path.join(process.cwd(), '.datos-locales'), fich = k => path.join(DIR, k.replace(/[^\w-]/g, '_') + '.json'); let COLA = Promise.resolve();
export async function lee(k) {
  if (enNetlify()) { const r = await (await tienda()).getWithMetadata(k, { type: 'json' }); return r && { v: r.data, etag: r.etag }; }
  try { return { v: JSON.parse(await readFile(fich(k), 'utf-8')) }; } catch { return null; }
}
// Lee, cambia y guarda, de uno en uno. Si otra copia del servidor ha guardado entretanto, vuelve a empezar: así no se pierde ninguna jugada
export function cambia(k, f) { const p = COLA.then(() => uno(k, f)); COLA = p.catch(() => { }); return p; }
async function uno(k, f) {
  if (!enNetlify()) { const n = f((await lee(k))?.v ?? null); if (n !== undefined) { await mkdir(DIR, { recursive: true }); await writeFile(fich(k), JSON.stringify(n)); } return n; }
  const t = await tienda();
  for (let i = 0; i < 8; i++) {
    const r = await t.getWithMetadata(k, { type: 'json' }), n = f(r?.data ?? null); if (n === undefined) return n;
    const x = await t.setJSON(k, n, r ? { onlyIfMatch: r.etag } : { onlyIfNew: true }); if (x?.modified !== false) return n;
    await new Promise(s => setTimeout(s, 40 * 2 ** i * (0.5 + Math.random())));
  }
  throw Error('No se ha podido guardar');
}
export async function borra(k) { if (enNetlify()) return (await tienda()).delete(k); return cambia(k, () => null); }
