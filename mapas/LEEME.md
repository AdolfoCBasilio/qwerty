# QWERTY · Mapas (v0.1, 2026-12-15)

Visor 3D de **Martínez de la Torre, Veracruz** (ciudad real) para que sea el mundo de QWERTY. Ruta: `/mapas`.
Toda la explicación también está dentro de la página, en el botón **«Acerca del mapa»**.

## Archivos
- `index.html` + `visor.js`: el visor (Three.js 0.170 por CDN, igual que el juego).
- `datos/martinez.json`: el mapa ya convertido (en metros).
- `referencias/martinez-poligono.kml`: zona y pines que trazó el usuario en Google «Mis mapas».
- `tools/bajar_osm.py`: baja OpenStreetMap dentro del polígono → `tools/cache/` (no va a git).
- `tools/generar_mapa.py`: convierte a `datos/martinez.json` y genera las casas (≈15 s).

## Datos
- Metros; x = este, z = sur, y = altura. Origen = cruce Alfinio Flores Beltrán / Libramiento.
- `x = (lon − lon0)·111320·cos(lat0)`, `z = −(lat − lat0)·110574`, `lat0 = 20.0731978`, `lon0 = −97.0645656`.
- Real (OSM): calles, avenidas, río Filobobos, áreas verdes, edificios dibujados, nombres. Generado: las casas (OSM casi no tiene casas).
- Crédito obligatorio: «Mapa: © OpenStreetMap» (ODbL).

## Colores
Provisionales: paleta «Grafito y luz» del video de la ruta. Después se pasa a la identidad QWERTY.

## Probar en local
`python3 -m http.server 8768` desde `~/dev/qwerty` y abrir `http://localhost:8768/mapas/` (con doble clic no carga: necesita servidor).

## Modo jugar (v0.2, 2026-12-15)
`jugador.js`: botón «▶ Jugar con Martín de la Torre» (otro QWERTY, el de este mapa; mismo holograma por ahora). Usa `../src/holograma.js`, `sonido.js`, `materializar.js` y `explosion.js` del juego y copia su física y su cámara (caminar, Shift correr sin tope, Espacio salto sostenido, Q picada con impacto, estela roja, joystick flotante + SALTAR/CAER en celular, minimapa radar). Choca con casas (cajas giradas) y edificios OSM (polígonos) por una rejilla de 25 m; se sube a las azoteas. Falta: poderes, drones, bomba, construir, multijugador.

## Lugares modelados a mano (v0.3)
- `modelos/chedraui.js`: Chedraui del Boulevard Alfinio Flores Beltrán hecho a partir de fotos de calle (feb 2024). Usa los polígonos reales de OSM para el edificio, el cine, el terreno, los estacionamientos y la parada de autobuses. Incluye fachada con la entrada naranja, pasillo techado, cajones, árboles encalados, torres de luz, anuncio alto, barda amarilla con ENTRADA, taxis y postes con cables. Todo choca con Martín.
- `referencias/modelos.json`: los ids de OSM de cada lugar modelado. El generador los quita de los edificios genéricos y deja su terreno sin casas inventadas.
- Para agregar otro lugar: sus ids en `modelos.json` → `python3 tools/generar_mapa.py` → un `modelos/<lugar>.js` como el de Chedraui → importarlo en `visor.js`.
- Los nombres de los comercios van en texto simple, sin logotipos.
- `modelos/bulevar.js`: el tramo del Boulevard Alfinio Flores Beltrán entre el cruce con el Libramiento y Chedraui, hecho con fotos de calle (feb 2024). Tiene comercios de colores de 1 y 2 pisos con letreros por giro, lonas, cortinas, tinacos, banqueta con guarnición amarilla, raya central, postes con cables, la torre de la farmacia y espectaculares. En el cruce: **semáforos que funcionan** (ciclo de 25 s), cebras, letreros verdes de destinos y el súper verde de la esquina. La franja del bulevar se define en `referencias/modelos.json` (`bulevar`).
- Martín aparece siempre frente a la entrada de Chedraui mientras modelamos esa zona (`ched.aparecer` en `visor.js`).
