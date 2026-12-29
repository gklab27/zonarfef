// Ajustes de la web. Es lo único que hay que tocar para cambiar de dónde salen los datos.
export default {
  // Resultados, calendarios y clasificaciones de la RFFM: se prueba cada dirección por orden y la última es la copia que viaja con la web.
  datos: ['https://gklab27.github.io/marcador-madrid/datos/', 'datos/'],
  // Conexión en directo con la RFFM (actas, plantillas, goleadores y marcadores en juego).
  api: ['/api/rffm', 'https://livescoremad.netlify.app/api/rffm'],
  // Panel donde se publican las noticias y las galerías.
  panel: 'https://lazonarfef.base44.app/api/apps/69eaaadc0f8ba874c452ebf2/entities/',
  // Nombres en plantillas, actas y goleadores de menores de 14 años (infantil y más pequeños): 'completos' o 'iniciales'.
  nombresMenores: 'completos',
  // Lazo de luto junto al logo.
  lazo: true,
  // Datos agrupados en pocos archivos. Solo para la vista previa.
  paquetes: false,
  instagram: 'https://www.instagram.com/zonarfef/', x: 'https://x.com/zona_rfef'
};
