// Ajustes de la web. Es lo único que hay que tocar para cambiar de dónde salen los datos.
export default {
  // Resultados, calendarios y clasificaciones de la RFFM: se prueba cada dirección por orden y la última es la copia que viaja con la web.
  datos: ['https://gklab27.github.io/marcador-madrid/datos/', 'datos/'],
  // Competiciones nacionales: se leen del repositorio, donde se renuevan solas, para no tener que publicar la web cada día. Si no contesta, vale la copia de datos/.
  nacional: 'https://raw.githubusercontent.com/gklab27/zonarfef/main/datos/nacional.json',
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
  // Página de alta del boletín por correo (Mailchimp, Brevo…). Vacía, no sale el botón. El servicio lee la semana en /boletin.xml.
  boletin: '',
  instagram: 'https://www.instagram.com/zonarfef/', x: 'https://x.com/zona_rfef'
};
