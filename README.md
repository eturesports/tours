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
| 01 | Portada | 10 | Accommodation |
| 02 | ETURE Spain Tours — qué hacemos | 11 | Cultural Program |
| 03 | Destinations | 12 | Services |
| 04 | Teams We Have Hosted | 13 | Tour Formats |
| 05 | Sample Itinerary | 14 | How Pricing Works |
| 06 | Football Program | 15 | Payment & Cancellation |
| 07 | Friendly Opponents | 16 | How It Works |
| 08 | ETURE Soccer Fields | 17 | Contact |
| 09 | Training Facilities | | |

**Teams We Have Hosted** es la diapositiva de los equipos y sigue el formato de
`msoc.eturesports.com/#30`: a la izquierda una rejilla con los ocho programas, y
al pulsar uno su tour llena el panel de la derecha —foto grande con flechas,
nombre, contador `01 / 24`, fechas, ciudades, enlace a la galería online y una
tira de miniaturas—. Antes eso eran siete diapositivas (un collage más una por
tour destacado); ahora es una sola y las 24 fotos de cada tour, no dos, están a
un clic. En móvil la rejilla y el panel se apilan.

**ETURE Soccer Fields** usa ese mismo formato para los campos: rejilla 2×2 con
los dos estadios y los dos campos de entrenamiento, y el elegido a tamaño grande
al lado. Las dos diapositivas comparten el mismo motor (`PICKERS`, `pickShow`),
así que lo que se arregle en una vale para la otra.

Las fotos de los campos están en `assets/img/fields/` y salen de las páginas de
instalaciones de eturesports.com —aéreas y de partido—, más las que ya había en
`assets/img/`. Sant Jordi tiene cinco; Vinaròs, La Jana y Canet, tres cada uno.
Para añadir más, basta con meter la ruta en el array `FIELDS` del campo que sea:
las flechas, el contador y la tira de miniaturas se ajustan solos (y desaparecen
si un campo se queda con una sola foto).

Del mismo deck vienen otros dos detalles de diseño: las listas llevan una raya
roja fuera del texto en lugar de una raya gris dentro (clases `ul.dash` y
`ul.tick`), y **Services** son tarjetas blancas flotando sobre una fotografía,
con los títulos en rojo.

## El panel — `builder.html`

Se entra en `/builder.html` con el Google de Eture y el panel abre con dos
pestañas:

- **Proposals** — una propuesta es un cliente. Se rellena el formulario y se pulsa
  **Publish**: queda guardada en la plataforma y su dirección
  —`tours.eturesports.com/minnesota`— está viva al instante.
- **Catalogue** — la portada y los contactos, que son de ETURE y no de ningún
  cliente. Lo que se guarda ahí sale en el catálogo general **y en todas las
  propuestas publicadas a la vez**. Una propuesta suelta puede pisarlos desde su
  propia tarjeta, *Cover & contact for this client*.

### Editar una propuesta

La barra de abajo dice siempre qué hay en pantalla, para que nadie guarde encima
del cliente equivocado:

- **Editing · Minnesota United · /minnesota** cuando se abrió una publicada, y el
  botón pasa a decir *Save changes*: guardar escribe en la misma dirección.
- **New proposal** cuando no se ha guardado nunca.
- **Copying from minnesota** si se cambia la dirección de una que ya existía; un
  aviso rojo explica que guardar publica una segunda y deja intacta la primera, y
  si la dirección nueva está ocupada, que la sobrescribe.

Al lado va un distintivo —*Saved*, *Unsaved changes*, *Saving…*— y el navegador
avisa antes de cerrar la pestaña con cambios sin guardar.

**El borrador sobrevive a una recarga.** Lo que hay en el formulario se guarda en
el navegador según se escribe, con la dirección que se estaba editando, así que
una pestaña cerrada por error ya no se lleva el trabajo. *New* lo borra. Lo que se
publica sigue estando en la plataforma; el borrador es solo la comodidad.

El listado de publicadas muestra cuándo se tocó cada una, marca en rojo la que
está abierta y lleva **Edit**, **Open** y **Delete**.

### Portada y contactos de un cliente

La tarjeta **Cover & contact for this client** tiene los mismos campos que la
pestaña *Catalogue*, pero guardados en la propuesta. Todos opcionales: vacío
hereda lo general, y el gris de cada caja **es** ese valor heredado, así que se
ve lo que se estaría reemplazando antes de escribir. El título de la tarjeta
cuenta cuántos hay puestos, y *Clear them all* los quita de golpe.

Título y segunda línea vacíos siguen siendo el nombre del cliente sobre *Spain
Tour*, que es lo que ya hacía una propuesta; sólo lo escrito ahí los cambia.

La foto es la única que necesita **publicar**: se sube con el guardado y se
queda en `proposals/covers/`, y en la propuesta sólo vive su dirección — así el
enlace instantáneo no carga con 400 KB de base64. Al reemplazarla o al borrar la
propuesta, la anterior se borra. El resto de campos sí viajan dentro del enlace.

### Cómo está montado

Sin framework y sin base de datos. Cuatro funciones en `api/` sobre **Vercel Blob**:

| Ruta | Quién | Qué hace |
|---|---|---|
| `api/login.js` | público | `POST` entra, `GET` dice si hay sesión, `DELETE` sale |
| `api/proposals.js` | **solo editores** | lista, guarda y borra propuestas |
| `api/proposal.js` | público | devuelve una propuesta; lo usa el catálogo |
| `api/site.js` | `GET` público, `POST` **solo editores** | portada y contactos del catálogo |

El índice de propuestas **es** el listado del Blob (`list({prefix:'proposals/'})`),
así que no hace falta base de datos. El `pathname` es la dirección, por eso se
guarda con `addRandomSuffix:false`.

### Acceso

Se entra con el **Google de Eture**: el dominio del correo es la lista de acceso,
así que no hay usuarios que dar de alta ni contraseñas que guardar — y por eso
esto no necesita base de datos.

El flujo es OAuth 2.0 con PKCE: `api/auth/google.js` guarda `state`, `nonce` y el
verificador en una cookie firmada de 10 minutos y manda a Google;
`api/auth/callback.js` comprueba el `state`, canjea el código y valida el
`id_token` —emisor, `aud`, caducidad, `nonce` y correo verificado— antes de
aceptar a nadie. Solo pasan las direcciones de `ALLOWED_EMAIL_DOMAINS`
(más las sueltas de `ALLOWED_EMAILS`).

Después recibe la misma cookie `HttpOnly` firmada con HMAC-SHA256 usando
`SESSION_SECRET`, que caduca a las 12 horas. **Cada escritura se vuelve a
comprobar en el servidor.**

`EDITOR_PASSWORDS` (`nombre:contraseña` separados por comas) sigue funcionando
como respaldo, escondido tras un desplegable, por si Google falla.

No hay registro de quién editó qué, aunque la sesión sí sabe quién es.

### Variables y almacén

- `SESSION_SECRET` — clave HMAC de la cookie (ya creada).
- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` — credenciales OAuth del cliente de
  Google. Hay que registrar `https://tours.eturesports.com/api/auth/callback`
  como *Authorized redirect URI*.
- `ALLOWED_EMAIL_DOMAINS` — `eturesports.com` (ya creada).
- `OAUTH_REDIRECT_URI` — fija la URI exacta en producción (ya creada).
- `EDITOR_PASSWORDS` — respaldo opcional, `nombre:contraseña` separados por comas.
- `BLOB_READ_WRITE_TOKEN` — lo crea Vercel al conectar el almacén de Blob al
  proyecto, marcando *Add a read-write token env var*.

Sin almacén conectado, el panel avisa y el catálogo sigue funcionando con los
ficheros de `proposals/`.

### Portada y contactos — `api/site.js`

Tres capas, cada una pisando sólo lo que de verdad trae:

1. el **`index.html`**, que ya lleva un catálogo entero escrito;
2. los **ajustes guardados**, que son de ETURE y llegan a todas las direcciones;
3. la **propuesta**, para el cliente que necesita otra cosa.

Un campo vacío cae a la capa de abajo, así que nadie tiene que repetir lo que no
cambia, y si la lectura falla se pierden las ediciones, no la página. La línea de
arriba y el titular son la excepción: una propuesta escribe los suyos y ganan a
los generales, y sólo lo escrito para ese cliente les gana a ellos.

La capa de en medio es un solo registro en `site/settings.json`:

```json
{
  "cover":   { "image": "…", "kick": "…", "title": "ETURE", "accent": "Spain Tours",
               "lead": "…", "sig": "…" },
  "contact": { "lead": "…", "general": "…", "tours": "…",
               "phone": "…", "offices": "…", "formUrl": "…" }
}
```

Guardar **reemplaza el registro entero**: el panel devuelve siempre todos los
campos que cargó, así que un campo que falta es uno que se vació. La propuesta
usa esta misma forma bajo `cover` y `contact` en su propio JSON.

La foto nueva se encoge en el navegador a 1920px y se manda como *data URL*; el
servidor la guarda como imagen de verdad en `site/cover-<marca>.jpg` y en los
ajustes solo queda su dirección, así que el deck se baja un JPEG y no base64. Al
reemplazarla se borra la anterior. *Use the original* vuelve a la foto del repo.

El deck pide `/api/site` en cada visita y se queda con una copia para la sesión,
que aplica antes del primer pintado; la primera visita retiene el deck un momento
—como mucho 1,2 s— en vez de cambiar la portada delante del lector.

## El constructor sin sesión — `builder.html`

Antes, cada propuesta se montaba duplicando el deck en una carpeta y editándola a
mano. Ahora se abre **`/builder.html`**, se rellenan unas pocas cosas —equipo y
escudo, coste por persona, número de personas, fechas, hoteles y ruta— y sale un
enlace. No se sube nada ni se despliega
nada: la propuesta entera viaja dentro del enlace.

Hay dos formas de entregarla, y el constructor da las dos:

**Dirección publicada** — `tours.eturesports.com/minnesota`. Se descarga el fichero
que genera el formulario, se deja en `proposals/` y se hace commit. Es la que se
manda a un cliente: corta, se puede decir por teléfono y queda guardada para
editarla más adelante. Cuesta un commit por propuesta.

**Enlace instantáneo** — el catálogo de siempre con un `#p=<config>` detrás. No se
publica nada, la propuesta entera viaja dentro del enlace, así que sirve para
mandar un presupuesto en el momento sin tocar el repo. A cambio es un enlace largo.

`index.html` resuelve primero el `#p=`, y si no lo hay, el último tramo de la ruta:
`/minnesota` busca `proposals/minnesota.json`. **Sin ninguno de los dos, `PROPOSAL`
es `null` y todo se dibuja como el catálogo general**, así que la dirección limpia
sigue sirviendo para lo de siempre, y una dirección que no existe cae en el catálogo
en vez de romperse.

El `vercel.json` manda cualquier ruta de un solo tramo sin punto a `index.html`. Las
reglas `rewrites` se aplican **después** del sistema de ficheros, así que
`/builder.html`, `/Fotos/…` y `/proposals/…` se siguen sirviendo tal cual.

Qué cambia con una propuesta:

| Sección | Con `PROPOSAL` |
|---|---|
| Portada | escudo junto al logo de ETURE, nombre del equipo en el titular, la ruta en el antetítulo y, debajo, fechas · noches · personas |
| Destinations | pasa a *Your Route*: las paradas elegidas, numeradas en el orden de viaje |
| Accommodation | solo los hoteles marcados, y la rejilla se ajusta a cuántos son |
| How Pricing Works | pasa a *Your Price* con el coste por persona, el tamaño del grupo, las noches y las fechas |
| Contact | bloque «Prepared for» con escudo y nombre |

Las noches no se escriben: salen de las dos fechas, y las calculan igual el panel y
el deck, así que no pueden discrepar. Las fechas se guardan como `YYYY-MM-DD` y se
leen a mano —`Date.parse` las clavaría a medianoche UTC y restaría un día al oeste
de Greenwich—. Una salida que no sea posterior a la llegada no es un rango: el
selector del panel la rechaza y el deck, si le llega por un enlace editado a mano,
muestra solo la fecha de llegada.

El orden de las paradas es el orden en que se marcan, no el orden en que están
puestas en el panel: cada chip lleva su número y debajo se ve la ruta entera. Para
mover una parada se desmarca y se vuelve a marcar, y pasa al final.

El escudo se mete en el enlace, así que `builder.html` lo reduce en un canvas hasta
que cabe: prueba 192, 160, 128 y 104 px y se queda con el primero que baja de 9.000
caracteres en WebP (PNG si el navegador no sabe codificar WebP). Un escudo normal
deja el enlace sobre los 9 KB; el contador avisa si se pasa de 14.000.

Las listas de ciudades y hoteles del formulario tienen que seguir a `DESTINATIONS` y
`HOTELS` de `index.html`: los hoteles se emparejan por el campo `id`.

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
