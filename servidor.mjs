// La web completa en tu ordenador:
//
//   node servidor.mjs                                   en http://localhost:8080
//   REDACCION="Ana:una-clave" node servidor.mjs         además, se puede entrar a narrar partidos
//
// Publicada, el mismo trabajo lo hacen las funciones de netlify/functions.
const { createServer } = await import('node:http'), { readFile } = await import('node:fs/promises'), path = await import('node:path');
const RAIZ = import.meta.dirname, TIPO = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', webp: 'image/webp', woff2: 'font/woff2', jpg: 'image/jpeg', png: 'image/png', webmanifest: 'application/manifest+json' }, puerto = process.env.PORT || 8080;
const { GET } = await import('./servidor/rffm.mjs'), { GET: pagina } = await import('./servidor/pagina.mjs'), { GET: tarjeta } = await import('./servidor/tarjeta.mjs'), { atiende } = await import('./servidor/interno.mjs');
const PUBLICO = /^\/(css|js|img|fuentes|datos|contenido)\/|^\/(sw\.js|manifest\.webmanifest|sin-conexion\.html)$/;
createServer(async (q, r) => {
  const u = new URL(q.url, `http://${q.headers.host || 'localhost'}`), via = u.pathname; let x;
  if (PUBLICO.test(via)) {
    const f = path.join(RAIZ, decodeURIComponent(via)); try { if (!f.startsWith(RAIZ + path.sep) || f.includes(path.sep + '.')) throw 0; const b = await readFile(f); r.writeHead(200, { 'content-type': (TIPO[f.split('.').pop()] || 'application/octet-stream') + '; charset=utf-8', 'cache-control': 'no-cache' }); return r.end(b); } catch { return r.writeHead(404).end('No encontrado'); }
  }
  try {
    const trozos = []; for await (const t of q) trozos.push(t); const pet = new Request(u, { method: q.method, headers: q.headers, ...(trozos.length ? { body: Buffer.concat(trozos) } : {}) });
    x = via === '/api/rffm' ? await GET(pet) : via.startsWith('/api/') ? await atiende(pet, q.socket.remoteAddress) : via.startsWith('/tarjeta/') ? await tarjeta(pet) : await pagina(pet);
  } catch (e) { console.error(via, e); x = new Response('Error', { status: 500 }); }
  r.writeHead(x.status, Object.fromEntries(x.headers)); r.end(Buffer.from(await x.arrayBuffer()));
}).listen(puerto, () => console.log(`ZONARFEF en http://localhost:${puerto}`));
