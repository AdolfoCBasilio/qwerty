# Mundo mágico · Roadmap

La prioridad es que cada visita al castillo permita descubrir algo haciendo magia. Los números indican orden de trabajo, sin fechas de lanzamiento comprometidas.

| Orden | Entrega | Qué debería poder hacer el jugador | Estado |
| --- | --- | --- | --- |
| 1 | Los tres sellos | Tras restaurar la torre, usar los tres hechizos en las salas y ganar una estela de vuelo. | Implementada |
| 2 | Cámara y controles | Rueda con Q o Hechizos, accesos 1–4, sensibilidad local y recuperación gradual de distancia. | Implementada. Pendiente probar dispositivos físicos y favoritos personalizables. |
| 3 | Castillo e interiores | Descubrir con Revelio una estantería móvil y cruzar la galería cubierta hasta los invernaderos. | Implementada la galería. Quedan mazmorras y escaleras. |
| 4 | Vida en la academia | Iria enseña Revelio y Elio prepara la poción de brisa. Ocho alumnos, cambio de actividad y ciclo de luz de 12 minutos de simulación. | Implementada la primera versión. Queda ambientación sonora por zona. |
| 5 | Magia y duelos | Aprender defensa, esquiva y combinaciones en un duelo de práctica antes de explorar el bosque. | Pendiente |
| 6 | Vuelo y deporte | Completar un circuito de aros en el campo, aterrizar con precisión y guardar la mejor marca. Quidditch individual con tiros durante 60 s y guardián móvil. | Implementado |
| 7 | Espacio propio | Construir y decorar una habitación, cultivar ingredientes y conservar la distribución. | Pendiente |
| 8 | Estaciones y secretos | Activar lluvia, nieve y celebraciones, con variantes de calidad y rutas que cambien con el clima. | Pendiente |

## Criterios para cada entrega

- Mantener partidas existentes, la entrada directa en `/mundomagico` y el regreso a la central.
- Probar ratón y teclado, orientación horizontal y vertical, interacción táctil, pausa y reanudación.
- Medir tiempos de cuadro en dispositivos físicos antes de afirmar que se alcanzan 30 FPS en móvil básico o 60 FPS en gama alta. Ajustar primero materiales, luces y distancia de dibujo.
- Ejecutar `node --test tests/*.mjs` y revisar la escena y la consola. Distinguir validación local de despliegue.
