# QWERTY

**QWERTY** es la central de mundos de El Ingeniero Basilio. Cada mundo define su personaje, controles, objetivos y presentación para móvil y escritorio.

| Mundo | Entrada | Personaje y mecánica |
| --- | --- | --- |
| [Mundo mágico](https://qwerty-three-topaz.vercel.app/mundomagico) | `/mundomagico` o `/?magia` | Mago, hechizos y escoba |
| Aventura | `/?aventura` | Autómata, exploración y recursos |
| Ciudad | `/?ciudad` | Autómata, recuperación del distrito y taller |
| Laboratorio | `/?central` | Autómata, construcción y pruebas |

La portada y las rutas se definen en `index.html`. Para añadir un mundo, define su entrada, carga su módulo bajo demanda, documenta sus controles y prueba el acceso directo, la recarga y el retorno a la central. Cada mundo debe mantener su propio progreso salvo que comparta explícitamente una partida, como Ciudad y Aventura. Para las rutas sin extensión, conserva la misma correspondencia en `vercel.json` y `servidor.py`.

## Ciudad clásica

- **Jugar en tu computadora:** abre `ABRIR-QWERTY.command` (Mac), o sirve la carpeta con cualquier servidor estático y abre `index.html`.
- **Controles:** WASD/flechas caminar · Shift correr (rompe todo) · Espacio saltar/subir (al soltar, planeas) · Q caída que destruye · Mouse mirar · T hora · M sonido.
- Hecho con Three.js (se carga desde jsDelivr). Más detalles en `LEEME.md`.

## En celular
- Se juega **en horizontal**. Al tocar JUGAR entra a **pantalla completa** (Android). En **iPhone**: Compartir → «Agregar a pantalla de inicio» y ábrelo desde el ícono.
- Joystick para caminar (al borde = correr) · **SALTAR** (mantener = subir) · **CAER** (caída que destruye) · arrastra el dedo para mirar · botones de hora y sonido arriba.
- En celular la calidad baja sola (menos autos y personas, menos brillo) para que vaya fluido.

## Poderes (v0.4)
- **Q en el aire:** caída que explota. Más alto = explosión más grande; **arriba de 120 m, explosión nuclear** con hongo que destruye 3/4 de la ciudad.
- **E:** pone la mira. **E otra vez:** DESCOMPONE lo que apuntas (persona, auto, árbol, grúa, edificio…) en sus piezas, como una vista explotada, y luego en polvo de luz. En celular: botón **MIRA**.
- Mapa tipo radar que gira con la cámara (arriba = hacia donde miras), con N/E/S/O y «VAS AL …».

## Desarrollo y diagnóstico

`src/main.js` coordina el ciclo de juego, los poderes, el salto y las interacciones con la ciudad. Los módulos siguientes se ejecutan en el mismo orden que antes de la separación.

- `controles.js` registra el teclado y combina los ejes con el joystick. Las acciones de juego y los gestos táctiles específicos siguen en `main.js`.
- `movimiento.js` calcula velocidad e impulso y avanza por pasos cortos. Recibe una función de colisión y modifica la posición del jugador.
- `camara.js` mantiene el seguimiento, el zoom por altura, la visibilidad entre edificios y el temblor. Comparte la posición suavizada con el ciclo para cruzar los bordes del mapa.
- `estela.js` mantiene los puntos y las geometrías de la estela roja.
- `calidad.js` controla la calidad y el diagnóstico. F8 o `?fps` muestra FPS y el intervalo máximo entre cuadros en ventanas de aproximadamente medio segundo. El diagnóstico usa tiempo real. El ajuste automático conserva su límite de 50 ms por cuadro.

Con Node.js 22.12 o posterior, ejecuta `node --test tests/*.mjs` desde la raíz. Las pruebas no requieren instalar paquetes. Para revisar la integración, abre el juego, corre con Shift y W, gira la vista, apunta y prueba el teletransporte cerca de un edificio. En móvil comprueba los dos joysticks.

Para abrir la versión anterior en otra carpeta sin cambiar el trabajo actual, ejecuta `git worktree add --detach ../qwerty-anterior qwerty-antes-arquitectura`. La etiqueta es local.

## Central 01

Elige **Central 01 · Guía** en el menú o abre `/?guia`. Es una misión independiente de la ciudad, sin guardado ni multijugador. Usa WASD o flechas para caminar, Shift para correr y E o Espacio para interactuar. En pantallas táctiles usa la palanca y el botón de acción.

Descompón el tanque, acércate al borde iluminado y construye los tres tramos avanzando hasta cada extremo. Cruza la compuerta y pulsa E para repetir. El menú de calidad comparte la preferencia de la ciudad. Alta activa el reflejo del agua, Media conserva las ondas y los niveles menores reducen vegetación, sombras y efectos.

La lógica y colisiones están en `src/central/mision.js`, la geometría en `escena.js`, el reflejo en `agua.js` y los controles y el ciclo en `nivel.js`.

## Laboratorio

Abre `/?central`. El robot empieza en tercera persona. En **G → Partida** puedes iniciar u omitir el tutorial de ocho pasos, elegir las ayudas (Principiante, Normal o Experto) y consultar el guardado local. Cada mundo se guarda automáticamente cada tres segundos y al salir. Los tres mundos y la copia manual son independientes.

- **WASD** activa la cámara y mueve al robot. Desliza un dedo para mirar, **F5** cambia la vista y **F** libera el cursor. **G o Esc** pausa y conserva la construcción. Usa Volver para continuar. Si el navegador no captura el cursor, haz clic en el escenario.
- **Espacio** salta, doble Espacio alterna vuelo. En vuelo, Espacio sube y Shift baja. En tierra, Shift protege los bordes al agacharte. Doble W o Ctrl corre. **G → Cámara y audio** permite ajustar los dos ejes.
- **Tab o N** abre el inventario. Usa **/** para buscar y Enter para equipar. **1–9** eligen piezas y **0** deja las manos libres. **E** toma o suelta la pieza señalada, **R** gira y **K** fija. Esc cancela la manipulación.
- **Clic** coloca, **clic derecho o dos dedos** desmonta y clic central copia el tipo de pieza. Mantén clic para repetir o arrastra para hacer una fila. **B** alterna entre pieza, pared y piso o techo. Arrastra en diagonal para colocar hasta 256 piezas en las celdas verdes. **P** alterna precisión, flechas mueven, **+ / −** o Re Pág / Av Pág cambian la altura, **I** inclina y Enter coloca. Mantén C para apuntar despacio mientras construyes.
- Con las manos libres y el cursor libre usa **Shift + clic** para seleccionar varias piezas. Arrastra para mover y usa la rueda para elevar. Fijar sustituye cualquier bisagra. **Ctrl o Cmd + D** prepara una copia de la selección o la pieza señalada. Flechas y + / − mueven la copia, Enter fija y Esc cancela. Para duplicar la estructura completa abre Partida.
- **Ctrl o Cmd + Z / Y** deshace o rehace. **Ctrl o Cmd + S / O** guarda o carga la copia manual en este navegador. Incluye las piezas y el montaje del auto. Los portales quedan fuera.
- Con las manos libres mantén **T** para herramientas. **Shift + T** alterna la vista blanca. **Enter** inicia el auto, **K** instala cada componente. Conduce con WASD, frena con Espacio y endereza con Z. **H** abre la guía. En móvil usa la izquierda para caminar y la derecha para mirar.

### Protocolo Despertar

Desde el Laboratorio abre **G → Partida → Protocolo Despertar · Combate**. La prueba de escritorio usa una arena independiente y pausa el taller. **Volver al Laboratorio** regresa al menú de tu partida.

- Camina con WASD, mira con el mouse y salta con Espacio. Mantén el clic izquierdo para disparar al núcleo. A corta distancia pulsa E para golpear sin gastar energía.
- El círculo rojo marca dónde caerá el ataque. Sal de él, esquiva con Q o mantén el clic derecho para desplegar el escudo. En un trackpad, mantén el clic secundario con dos dedos. El escudo impide disparar y consume energía. Si se agota, suelta el botón para recuperarlo.
- Pulsa R para gastar 40 de energía y recuperar hasta 30 de integridad y estabilidad. Si cualquiera llega a cero, puedes repetir la ronda. Esc pausa y M alterna el sonido.
- Al vencer, acércate al núcleo turquesa para recogerlo. Cada uno permite mejorar blindaje, emisor o propulsores hasta dos niveles por módulo. El progreso se guarda bajo `qwerty-despertar-v1` en el navegador y solo afecta a la simulación. La posición en la arena y la ronda en curso no se guardan. Puedes volver a jugar las tres rondas con las mejoras obtenidas.
