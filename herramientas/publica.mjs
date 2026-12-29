// Prepara lo que se publica en Netlify: copia a dist/ solo los archivos de la web. index.html no va: lo entrega la función «pagina» con cada dirección
import { cp, mkdir, rm } from 'node:fs/promises';
const S = 'dist'; await rm(S, { recursive: true, force: true }); await mkdir(S);
for (const f of ['css', 'js', 'img', 'fuentes', 'datos', 'contenido', 'sw.js', 'manifest.webmanifest', 'sin-conexion.html']) await cp(f, `${S}/${f}`, { recursive: true });
console.log('Listo en dist/');
