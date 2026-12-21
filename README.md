# ETURE Spain Tours — Catálogo general

Catálogo general de tours de ETURE Sports. Deck horizontal de 25 secciones en un
único `index.html` sin dependencias ni build: se abre tal cual, o se sirve como
estático desde cualquier hosting.

Hereda la arquitectura del deck de [`eturesports/PDA`](https://github.com/eturesports/PDA)
(rail lateral, HUD, navegación, carruseles) y el **sistema visual de
[msoc.eturesports.com](https://msoc.eturesports.com) y eturesports.com**: lienzo
casi blanco, tinta casi negra, rojo de marca puntual, esquinas de 30 px y las
tipografías Geist (texto) + United Sans (display), servidas desde `assets/fonts/`.

El contenido está generalizado: donde el de PDA es una propuesta cerrada para un
cliente —fechas, plantilla, precio—, este describe la oferta completa y el
histórico de experiencias realizadas.

## Estructura del deck

| # | Sección | # | Sección |
|---|---|---|---|
| 01 | Portada | 12 | Friendly Opponents |
| 02 | ETURE Spain Tours — qué hacemos | 13 | ETURE Soccer Fields |
| 03 | Destinations | 14 | Training Facilities |
| 04 | Teams We Have Hosted (los 8) | 15 | Accommodation |
| 05 | Previous Experiences (collage) | 16 | Cultural Program |
| 06–10 | Una sección por tour destacado | 17 | Services |
| | (St. Louis City SC, ODP USYS, | 18 | Tour Formats |
| | Creighton, Clemson, Clarkson) | 19 | How Pricing Works |
| 11 | Sample Itinerary | 20 | Payment & Cancellation |
| | | 21 | How It Works |
| | | 22 | Contact |

## Cómo se edita

Todo el contenido variable vive en cinco arrays al principio del `<script>`:

- **`TOURS`** — los tours realizados. Cada entrada genera su tarjeta en *Teams We
  Have Hosted* y su recuento en *Destinations*. Añadir un tour = añadir un objeto
  al array y su carpeta en `Tours/<slug>/`.
  Las que llevan `showcase:true` —programas universitarios, clubes MLS y
  selecciones ODP— son además las únicas que aparecen en fotos: tienen sección de
  galería propia y columna en el collage. Para destacar otro tour basta con
  añadirle la bandera.
- **`DESTINATIONS`** — las ciudades. El número de tours de cada una se cuenta solo
  a partir de `TOURS`, no se escribe a mano.
- **`HOTELS`** — los hoteles de muestra.
- **`OPPONENTS`** — los clubes contra los que se han organizado amistosos. Solo
  nombres: si algún día se tiene el set completo de escudos, se añade el campo y
  se pintan todos a la vez, en lugar de mezclar unos con escudo y otros sin él.
- **`ITINERARY`** — el itinerario modelo de 9 días. Los días marcados
  `tag:'Match Day'` se resaltan en rojo solos, y los contadores de la cabecera
  (entrenamientos, partidos) se cuentan desde las propias filas.

El índice de secciones (`TOTAL`, `NAMES`, qué secciones son claras) se deriva del
DOM leyendo el atributo `data-name` de cada `<section class="slide">`, así que
reordenar o añadir secciones no obliga a tocar el motor de navegación.

## Rendimiento

Hay cinco galerías en la página. Cada carrusel monta sus imágenes solo cuando su
sección entra en la ventana de navegación (`updateFar` → `ensureCarousel`), y las
secciones lejanas se saltan con `content-visibility`. Sin eso, el centenar largo
de fotos se cargaría de golpe al abrir.

## Origen del material

- **Fotos de los tours** (`Tours/`): galerías de `eturesports.com/eture-tours/<tour>`.
- **Logos y fotos de portada de clientes** (`Clientes/`), **hoteles** (`Hoteles/`),
  **escudos** (`Escudos/`), **campos** (`assets/img/`), **vídeos**: repo `eturesports/PDA`.
- **Datos de cada tour** (ciudades, fechas): página `eturesports.com/tours`.
- **Itinerario modelo**: `itinerario_tour.xlsx`, traducido al inglés del deck.
- **Tipografías** (`assets/fonts/`): las mismas que sirve msoc.eturesports.com.
