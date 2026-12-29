# ZONARFEF

Web de resultados, clasificaciones, equipos, actas, noticias y fotos de la RFFM y la RFEF. HTML, CSS y JavaScript sin compilar.

## Verla en tu ordenador

    node servidor.mjs        # http://localhost:8080

## Publicarla

1. Sube esta carpeta a un repositorio de GitHub.
2. En Netlify, «Add new site» → «Import an existing project» y elige el repositorio. `netlify.toml` ya lleva la configuración.
3. En GitHub, activa Actions para que los datos nacionales, las noticias y las fotos se actualicen solos.
4. Opcional: en Settings → Secrets and variables → Actions → Variables, crea `CONTACTO` con un correo. Wikimedia pide uno a quien descarga sus páginas.

En un alojamiento sin funciones (GitHub Pages) también funciona: plantillas, actas y marcadores en juego se piden a la dirección de reserva de `js/config.js`.

## De dónde sale cada dato

| Dato | Fuente | Cómo se actualiza |
|---|---|---|
| Ligas, partidos, resultados y tablas de la RFFM, con Tercera Federación grupo 7 y Tercera Federación Femenina | Repositorio `marcador-madrid` | Solo, varias veces al día. `datos/` guarda una copia por si no contesta |
| Plantillas, actas, goleadores y marcadores en juego de la RFFM | rffm.es, al abrir cada ficha (`servidor.mjs`) | Al momento. No se guardan |
| Primera, Segunda y Tercera Federación, ligas femeninas nacionales y copas | Wikipedia, CC BY-SA 4.0 (`herramientas/sync_nacional.py`) | Una vez al día y los fines de semana por la noche |
| Noticias, galerías y División de Honor Juvenil | Panel de Base44 (`herramientas/sync_contenido.py`) | Cada noche. Las noticias nuevas se ven además al momento |

No se leen `marcadores.rfef.es` ni `resultados.rfef.es`: su `robots.txt` prohíbe el acceso automatizado.

## Ajustes (`js/config.js`)

- `nombresMenores`: `'completos'` o `'iniciales'`, para los nombres en categorías de menores.
- `lazo`: muestra u oculta el lazo de luto junto al logo.
- `panel`, `datos`, `api`: direcciones de las fuentes.

## Carpetas

- `js/datos.js` lee y calcula los datos, `js/ui.js` tiene las piezas comunes, `js/vistas.js` las páginas y `js/main.js` las rutas y el buscador.
- `css/app.css`: estilos, en ocho bloques. Los colores, los radios y la sombra están al principio, en `:root`.
- `img/`: logos y escudos. Qué logo lleva cada liga se decide en `LOGO`, en `js/ui.js`.
- `herramientas/`: descarga de datos, escudos y vista previa.

## Diseño

- Las secciones llevan cabecera clara y las fichas (liga, equipo, partido) azul, con sus cifras y apartados.
- El dorado marca solo lo activo, al primero y la acción principal. El rojo, lo que está en juego y las derrotas o descensos.
- Los grupos se eligen con pastillas (`pastillas` en `js/ui.js`) y las competiciones con una hoja (`COMUN.sel` en `js/vistas.js`). No hay desplegables.
- Las filas de partido y las tablas se adaptan al hueco que tienen (`@container`), no al ancho de la pantalla.
