# QWERTY — videojuego (El Ingeniero Basilio)

Prototipo 0.1 (2026-12-10): un holograma «TÚ» (como el del video de la gasolinera) camina por una ciudad digital nocturna con el estilo de la marca (negro, retícula CAD azul, rojo como acento, Montserrat + IBM Plex Mono).

## Abrir
Doble clic en `ABRIR-QWERTY.command` (necesita internet: Three.js 0.170 se carga de jsDelivr). Arranca `servidor.py`, que abre el navegador.

## Cerrar
Botón **SALIR** del juego, o cerrar la pestaña: el servidor se apaga solo a los 15 s sin señal y la ventana de Terminal se cierra.

## Controles
WASD / flechas caminar · Shift correr · arrastrar para girar la cámara · rueda para acercar · en celular, joystick en pantalla.

## Archivos
- `index.html`: pantalla de inicio, HUD (sector, recorrido, velocidad), minimapa y joystick.
- `src/main.js`: render, bloom, controles, cámara en tercera persona que no atraviesa edificios, colisiones.
- `src/ciudad.js`: ciudad de 9×9 manzanas, edificios que se materializan a 90 m, banquetas, postes, partículas.
- `src/materializar.js`: todo lo que aparece se arma con partículas digitales que vuelan a su lugar (alambre → caras → marco de escaneo que sube) y se desarma soltándolas al alejarte.
- `src/holograma.js`: personaje holográfico articulado con ciclo de caminar y correr.
- `assets/logo-basilio.png`: logo blanco de `marca/` (sin modificar).

## Cambios en vivo
Con el juego abierto, cualquier cambio en los archivos recarga la pestaña sola (revisa cada segundo).

## v0.3 (2026-12-10)
- **Controles:** WASD/flechas caminar · Shift correr (86 km/h) · Espacio saltar/subir; al soltar en el aire, **planeas** · Q bajar rápido · Mouse mirar (Esc lo suelta) · Rueda zoom · **T** adelanta una hora · **M** sonido sí/no.
- `src/sonido.js`: todo el sonido es sintetizado (zumbido de ciudad, pasos, viento, tono al materializarse, salto, aterrizaje).
- Barrios (`zonaDe` en `src/ciudad.js`): rascacielos (centro), distrito digital, zona industrial (verde, chimeneas con humo, tanques), parque digital (árboles holográficos) y en construcción (rojo, edificios a medias, grúas que giran).
- Tráfico: 44 autos de luz y 70 personas holográficas que se materializan al acercarte.
- Ciclo de día y noche (6 min por día): amanecer naranja, día azul, atardecer, noche con neón; las ventanas se prenden una por una.
- Azoteas lisas; onda de impacto, partículas y temblor de cámara al caer de alto.
- Respaldo de la versión anterior: `respaldos/v0.2/`.

## Mapas (desde 2026-12-15)
`/mapas`: visor 3D del mapa real de Martínez de la Torre (OpenStreetMap). Detalles en `mapas/LEEME.md`.

## Programa instalable (desde 2026-12-22)
Carpeta `escritorio/` (Electron). El juego web no se toca: `preparar.mjs` lo copia a `escritorio/juego/` y cambia Three.js, letras y Supabase por archivos incluidos, para jugar sin internet (el multijugador sí la necesita).
- Usar Node 24. Primera vez: `cd escritorio && npm install`.
- Probar: `npm run abrir` · Instaladores: `npm run mac` y `npm run windows` → `escritorio/instaladores/` (no se suben a git ni a Vercel).
- Cada vez que cambie el juego, volver a generar los instaladores y subir `version` en `escritorio/package.json`.
- F11 = pantalla completa. `/mapas` no viene incluido.
- Si `preparar.mjs` dice «no encontré…», cambió una línea del juego que ese archivo adapta: actualizarla ahí.
