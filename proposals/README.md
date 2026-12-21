# Propuestas guardadas

Un fichero por cliente. El nombre del fichero es la dirección web:
`minnesota.json` se sirve en `/minnesota`.

`builder.html` genera este fichero ya listo — se rellena el formulario y se pulsa
**Download file**. Luego se deja aquí, commit, y la dirección queda publicada.

## Formato

```json
{
  "team": "Minnesota State University",
  "logo": "data:image/webp;base64,…",
  "price": "€2,400",
  "priceNote": "Per player · 8 nights",
  "cities": ["Barcelona", "Vinaròs", "Valencia"],
  "hotels": ["peniscola", "reydonjaime"]
}
```

| Campo | Obligatorio | Nota |
|---|---|---|
| `team` | sí | sin él, la dirección muestra el catálogo general |
| `logo` | no | data URI; lo genera el constructor al reducir el escudo |
| `price` / `priceNote` | no | si falta el precio, la sección sigue siendo *How Pricing Works* |
| `cities` | no | **en orden de viaje**; sin él, Destinations no cambia |
| `hotels` | no | los `id` de `HOTELS` en `index.html`: `saler`, `reydonjaime`, `peniscola`, `acuazul` |

Todo lo que no está aquí —programa deportivo, campos, instalaciones, itinerario
modelo, rivales, servicios— es la plantilla común y vive en `index.html`, así que
un cambio de diseño alcanza a todas las propuestas a la vez.

`example.json` queda publicado en `/example` como demostración del mecanismo.
