# ZONARFEF

Web de resultados, clasificaciones, equipos, actas, noticias, fotos y minuto a minuto de la RFFM y la RFEF. HTML, CSS y JavaScript sin compilar, con unas pocas funciones de servidor.

## Verla en tu ordenador

    npm install
    node servidor.mjs                                   # http://localhost:8080
    REDACCION="Ana:una-clave-larga" node servidor.mjs   # además, se puede entrar a narrar

## Publicarla

1. En Netlify, «Add new site» → «Import an existing project» y elige este repositorio. `netlify.toml` ya lleva la configuración.
2. En «Site configuration» → «Environment variables», crea `REDACCION` con quién puede narrar: `Ana:clave-de-ana, Luis:clave-de-luis`. Claves de 8 letras o más; si una se pierde, se cambia ahí. Vuelve a publicar para que valga.
3. En GitHub, activa Actions para que los datos nacionales, las noticias y las fotos se actualicen solos.
4. Opcional: en Settings → Secrets and variables → Actions → Variables, crea `CONTACTO` con un correo. Wikimedia pide uno a quien descarga sus páginas.
5. Al tener el dominio definitivo, da de alta `https://tu-dominio/sitemap.xml` en Google Search Console.

Los avisos no necesitan cuenta ni clave: el servidor crea las suyas la primera vez y las guarda en Netlify Blobs, con los directos y los contadores. Si se borra ese almacén, quien los tenía activados tendrá que volver a activarlos.

**Gasto.** El plan gratuito de Netlify da 300 créditos al mes y para la web si se acaban. Publicar cuesta 15; cada GB servido, 20. Por eso las actualizaciones de datos no publican (regla `ignore` de `netlify.toml`): la web los lee del repositorio al momento y solo se vuelve a publicar los martes o al cambiar el código.

En un alojamiento sin funciones (GitHub Pages) la web también funciona, con direcciones `#…`, pero sin páginas propias para Google, minuto a minuto, avisos ni lo más leído.

## Para la redacción

- **Narrar un partido:** pie de página → Redacción → Minuto a minuto. Se entra con la clave y se hace desde el móvil. El directo sale en la portada, en la ficha del partido y como aviso a quien sigue a los equipos.
- **Ideas y borradores:** en la misma página, propuestas de crónica, entrevista y previa con los datos puestos. Lo que falta va `[entre corchetes]`.
- **Firmas:** `contenido/firmas.json`. La clave es el nombre como sale en la dirección de su página (`/autor/vlad-revnic`); se puede poner cargo, foto (por ejemplo `contenido/firmas/vlad.webp`), biografía y X.
- **Tipos de noticia:** el panel admite `noticia`, `cronica`, `previa`, `entrevista`, `analisis`, `opinion`, `fichaje`, `reportaje` y `galeria`. El filtro de Noticias sale solo con los que se usan.
- **Vídeo:** con la dirección de YouTube en el campo de vídeo, se ve dentro de la noticia.
- **Boletín:** `/boletin` es la página y `/boletin.xml` lo que lee un servicio de correo con envío desde RSS (Mailchimp, Brevo, MailerLite). La dirección de alta que dé ese servicio se pone en `boletin`, en `js/config.js`, y aparece el botón.

## Piezas automáticas

`js/piezas.js` escribe el resumen de cada jornada, la previa y la semana en números. Reglas: solo dicen lo que sale de los resultados, llevan el rótulo «Pieza automática» y en infantil y categorías más pequeñas no señalan goleadas ni malas rachas. Una noticia propia manda en la portada sobre una pieza automática hasta cinco días más nueva. A Google van solo las de las ligas destacadas.

## De dónde sale cada dato

| Dato | Fuente | Cómo se actualiza |
|---|---|---|
| Ligas, partidos, resultados y tablas de la RFFM, con Tercera Federación grupo 7 y Tercera Federación Femenina | Repositorio `marcador-madrid` | Solo, varias veces al día. `datos/` guarda una copia por si no contesta |
| Plantillas, actas, goleadores y marcadores en juego de la RFFM | rffm.es, al abrir cada ficha (`servidor/rffm.mjs`) | Al momento. No se guardan |
| Primera, Segunda y Tercera Federación, ligas femeninas nacionales y copas | Wikipedia, CC BY-SA 4.0 (`herramientas/sync_nacional.py`) | Una vez al día y los fines de semana por la noche |
| Noticias, galerías y División de Honor Juvenil | Panel de Base44 (`herramientas/sync_contenido.py`) | Cada noche. Las noticias nuevas se ven además al momento |
| Minuto a minuto | La redacción, desde `/redaccion` | Al momento |

No se leen `marcadores.rfef.es` ni `resultados.rfef.es`: su `robots.txt` prohíbe el acceso automatizado.

## Ajustes (`js/config.js`)

- `nombresMenores`: `'completos'` o `'iniciales'`, para los nombres en categorías de menores.
- `lazo`: muestra u oculta el lazo de luto junto al logo.
- `boletin`: página de alta del boletín por correo.
- `panel`, `datos`, `nacional`, `api`: direcciones de las fuentes.

## Carpetas

- `js/datos.js` lee y calcula los datos, `js/ui.js` tiene las piezas comunes, `js/vistas.js` las páginas y `js/main.js` las rutas y el buscador.
- `js/rutas.js` y `js/paginas.js`: qué dirección lleva a qué página. `js/directo.js`, `js/redaccion.js` y `js/avisos.js`: minuto a minuto, mesa de redacción y avisos.
- `servidor/`: páginas ya escritas para Google y WhatsApp (`pagina.mjs`), imágenes para compartir (`tarjeta.mjs`), directos, claves y contadores (`interno.mjs`), avisos (`avisos.mjs`) y conexión con la RFFM (`rffm.mjs`). `netlify/functions/` solo las publica.
- `sw.js` y `manifest.webmanifest`: app instalable y uso sin conexión.
- `css/app.css`: estilos, por bloques. Los colores, los radios y la sombra están al principio, en `:root`.
- `img/`: logos y escudos. Qué logo lleva cada liga se decide en `LOGO`, en `js/ui.js`.
- `herramientas/`: descarga de datos, escudos y vista previa.

## Diseño

- Las secciones llevan cabecera clara y las fichas (liga, equipo, partido) azul, con sus cifras y apartados.
- El dorado marca solo lo activo, al primero y la acción principal. El rojo, lo que está en juego y las derrotas o descensos.
- Los grupos se eligen con pastillas (`pastillas` en `js/ui.js`) y las competiciones con una hoja (`COMUN.sel` en `js/vistas.js`). No hay desplegables.
- Las filas de partido y las tablas se adaptan al hueco que tienen (`@container`), no al ancho de la pantalla.
