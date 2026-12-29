// Avisos en el móvil o el ordenador: goles y finales de tus equipos, el resumen de tus ligas y las noticias. Y el boletín.
import C from './config.js';
import * as U from './ui.js';
import { api, SERV, PRUEBA } from './api.js';
const { ico, mas } = U, KA = 'zonarfef.avisos', TEMAS = [['partidos', 'Goles y finales', 'De los equipos que sigues'], ['resumen', 'Resumen de la jornada', 'De las ligas que sigues, al cerrarse'], ['noticias', 'Noticias', 'Como mucho, tres al día'], ['directo', 'Minuto a minuto', 'Cuando empieza a narrarse un partido']];
let T = null; try { T = JSON.parse(localStorage.getItem(KA)); } catch { }
const guarda = v => { T = v; try { v ? localStorage.setItem(KA, JSON.stringify(v)) : localStorage.removeItem(KA); } catch { } };
const puede = () => SERV.hay && 'serviceWorker' in navigator && 'PushManager' in globalThis && 'Notification' in globalThis, esIOS = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), instalada = () => matchMedia('(display-mode:standalone)').matches || navigator.standalone;
const b64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - s.length % 4) % 4)), c => c.charCodeAt(0));
let PIDE = null; if (globalThis.document) addEventListener('beforeinstallprompt', e => { e.preventDefault(); PIDE = e; });

async function manda(temas) {
  const r = await navigator.serviceWorker.ready; let s = await r.pushManager.getSubscription(); if (!s) s = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64((await api('avisos')).clave) });
  await api('avisos', { cuerpo: { sub: s.toJSON(), e: U.sigue.e, g: U.sigue.g, t: temas } }); guarda(temas);
}
// Al seguir o dejar de seguir un equipo, el servidor tiene que enterarse
export const alDia = () => { if (T && puede() && Notification.permission === 'granted') manda(T).catch(() => { }); };
async function quita() { const s = await (await navigator.serviceWorker.ready).pushManager.getSubscription(); if (s) { await api('avisos', { method: 'DELETE', cuerpo: { endpoint: s.endpoint } }); await s.unsubscribe(); } guarda(null); }

function panel() {
  if (PRUEBA || !SERV.hay) return '<p>Los avisos funcionan en la web publicada. Desde aquí no se pueden activar.</p>';
  if (esIOS() && !instalada()) return `<p>En el iPhone y el iPad, los avisos llegan solo si la web está en la pantalla de inicio:</p><ol class="pasos"><li>Pulsa ${ico('sube')} Compartir en Safari.</li><li>Elige «Añadir a pantalla de inicio».</li><li>Ábrela desde el icono nuevo y vuelve a pulsar «Avisos».</li></ol>`;
  if (!puede()) return '<p>Este navegador no admite avisos. Prueba con Chrome, Edge, Firefox o Safari al día.</p>';
  if (Notification.permission === 'denied') return '<p>Tienes bloqueados los avisos de esta web. Permítelos en los ajustes del navegador y vuelve aquí.</p>';
  const n = U.sigue.e.length, on = T || ['partidos', 'resumen', 'noticias', 'directo'];
  return `<form id="av"><p>${n ? `Sigues a ${n === 1 ? 'un equipo' : `${n} equipos`}.` : 'Todavía no sigues a ningún equipo. Búscalo y pulsa «Seguir» para recibir sus goles.'}</p><ul class="tem">${TEMAS.map(([k, t, s]) => `<li><label><input type="checkbox" name="t" value="${k}"${on.includes(k) ? ' checked' : ''}><span><b>${t}</b><small>${s}</small></span></label></li>`).join('')}</ul><p id="av-mal" class="mal" role="alert"></p><p class="fas"><button class="btn" type="submit">${T ? 'Guardar' : 'Activar avisos'}</button>${T ? '<button type="button" class="bt" id="av-no">Desactivar</button>' : ''}</p></form>`;
}
function abre() {
  U.hoja('Avisos', `<div class="avs">${panel()}${PIDE ? '<p class="fas"><button type="button" class="bt" id="av-app">Instalar la app</button></p>' : ''}</div>`); const d = document, f = d.getElementById('av'), mal = t => { d.getElementById('av-mal').textContent = t; };
  d.getElementById('av-app')?.addEventListener('click', async () => { PIDE.prompt(); PIDE = null; d.getElementById('hoja').close(); });
  if (!f) return; const fin = t => { d.getElementById('hoja').close(); U.nube(t); d.querySelectorAll('[data-a=avisos] span').forEach(x => { x.textContent = T ? 'Avisos activados' : 'Activar avisos'; }); };
  f.onsubmit = async e => { e.preventDefault(); const t = [...f.querySelectorAll('input:checked')].map(x => x.value); if (!t.length) return mal('Elige al menos uno.'); const b = f.querySelector('.btn'); b.disabled = true; try { if (await Notification.requestPermission() !== 'granted') { b.disabled = false; return mal('El navegador no ha dado permiso para los avisos.'); } await manda(t); fin('Avisos activados'); } catch (x) { b.disabled = false; mal(x.message || 'No se han podido activar. Vuelve a intentarlo.'); } };
  d.getElementById('av-no')?.addEventListener('click', async () => { try { await quita(); fin('Avisos desactivados'); } catch { mal('No se han podido desactivar. Vuelve a intentarlo.'); } });
}
export const acc = { avisos: abre };
export const banda = (corta, aqui) => `<div class="banda"><div>${ico('campana')}<p><b>${corta ? 'Que te avise' : 'No te pierdas la jornada'}</b>${corta ? 'Goles y finales de tus equipos, en el móvil.' : 'Goles y finales de tus equipos, resúmenes y noticias.'}</p></div><p class="fas"><button type="button" class="btn" data-a="avisos"><span>${T ? 'Avisos activados' : 'Activar avisos'}</span></button>${corta || aqui ? '' : `<a class="bt" href="#boletin">La semana en ZONARFEF</a>`}${C.boletin ? U.fuera('Recibirla por correo', C.boletin, 'bt') : ''}</p></div>`;
