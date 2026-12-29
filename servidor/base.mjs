// Lo común del servidor: leer los archivos de la web, tener los datos al día y contestar en JSON
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import * as D from '../js/datos.js';
import * as L from '../js/directo.js';
import { SERV } from '../js/api.js';
import { lee } from './almacen.mjs';
globalThis.innerWidth ??= 1280;
export const RAIZ = [process.cwd(), process.env.LAMBDA_TASK_ROOT, import.meta.dirname && path.join(import.meta.dirname, '..')].find(d => d && existsSync(path.join(d, 'index.html'))) || process.cwd();
const MEM = new Map();
export const archivo = f => { if (!MEM.has(f)) { const p = readFile(path.join(RAIZ, f)); p.catch(() => MEM.delete(f)); MEM.set(f, p); } return MEM.get(f); };
export const directos = async () => { const a = Date.now(); return ((await lee('directos'))?.v?.l || []).filter(d => a - d.act < 6 * 864e5 || L.enJuego(d) || D.iso(d.d) >= D.ahora().d).sort((x, y) => y.act - x.act); };
export const directo = async id => /^[a-z0-9]{8,20}$/.test(id || '') ? (await lee('directo/' + id))?.v || null : null;
SERV.hay = true; SERV.lee = async (k, x) => k === 'archivo' ? JSON.parse(await archivo(x)) : k === 'directos' ? directos().catch(() => []) : directo(x);
// Los datos se vuelven a leer cada cuatro minutos, y con ellos lo último del panel de noticias
let HASTA = 0, P = null;
export function fresco(ms = 240000) { if (!P || HASTA < Date.now()) { HASTA = Date.now() + ms; const p = D.arranca().then(() => D.novedades().catch(() => 0)); p.catch(() => { HASTA = 0; }); P = p; } return P; }
export const json = (x, estado = 200, cab = {}) => new Response(JSON.stringify(x), { status: estado, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex', ...cab } });
export class Fallo extends Error { constructor(estado, m) { super(m); this.estado = estado; } }
export const cuerpo = async p => { const t = await p.text(); if (t.length > 20000) throw new Fallo(413, 'Demasiado largo'); try { const x = JSON.parse(t); if (x && typeof x === 'object' && !Array.isArray(x)) return x; } catch { } throw new Fallo(400, 'No se entiende la petición'); };
