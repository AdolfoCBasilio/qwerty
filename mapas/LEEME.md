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
- Metros; x = este, z = sur, y = altura. Origen = cruce Alfinio Flores Beltrán / Libramiento (mismo que el video de la ruta de NAVI, donde 1 unidad = 25 m).
- `x = (lon − lon0)·111320·cos(lat0)`, `z = −(lat − lat0)·110574`, `lat0 = 20.0731978`, `lon0 = −97.0645656`.
- Real (OSM): calles, avenidas, río Filobobos, áreas verdes, edificios dibujados, nombres. Generado: las casas (OSM casi no tiene casas).
- Crédito obligatorio: «Mapa: © OpenStreetMap» (ODbL).

## Colores
Provisionales: paleta «Grafito y luz» del video de la ruta. Después se pasa a la identidad QWERTY.

## Probar en local
`python3 -m http.server 8768` desde `~/dev/qwerty` y abrir `http://localhost:8768/mapas/` (con doble clic no carga: necesita servidor).
