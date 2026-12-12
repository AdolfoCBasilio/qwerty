// Frases de BIT dentro de QWERTY. Cortas (se leen de un vistazo), tuteando, con humor y datos reales.
// Cada grupo: emoción oficial de BIT + lista de frases. BIT no repite la misma frase dos veces seguidas.
// {x} se reemplaza con un dato (nombre de misión, poder, dureza, etc.).
export const FRASES = {
  inicio: ['saludando', ['¡Despertaste! Soy BIT, tu guía.', 'Bienvenido a tu mundo, QWERTY.', 'Eres código consciente. Yo te enseño.', 'Esta ciudad se arma a tu paso.']],
  regreso: ['saludando', ['¡Volviste! Te extrañé, humano.', 'Otra vuelta. Esta vez sí.', 'Reiniciando… y con ganas.']],

  // tutorial
  tuto_camina: ['explicando', ['Primero, camina un poco.', 'Muévete, quiero ver cómo pisas.']],
  tuto_corre: ['emocionado', ['Ahora corre. ¡A toda velocidad!', 'Más rápido. Llegas a 86 km/h.']],
  tuto_rompe: ['idea', ['Choca con algo pequeño.', 'Un poste o un árbol sirve.']],
  tuto_poder: ['explicando', ['Cambia de poder. Prueba Gigante.', 'Tienes más de un poder. Cámbialo.']],
  tuto_usa: ['emocionado', ['Úsalo. Sin miedo.', '¡Actívalo y mira qué pasa!']],
  tuto_esconde: ['explicando', ['Entra a la puerta verde.', 'Ahí adentro nadie te ve.']],
  tuto_fin: ['celebrando', ['¡Aprendiste rápido!', 'Listo. Ahora, misiones.']],

  // misiones
  mision: ['curioso', ['Nueva misión: {x}.', 'Tengo trabajo: {x}.', 'Reto nuevo: {x}.', '¿Te animas? {x}.']],
  mision_ok: ['celebrando', ['¡Misión cumplida!', '¡Eso fue impecable!', 'Lo hiciste. Anotado.', '¡Así se hace, ingeniero!']],
  mision_mal: ['preocupado', ['Se acabó el tiempo. La próxima.', 'Casi. Vamos otra vez.', 'No pasa nada. Hay más.']],
  desbloquea: ['celebrando', ['¡Poder nuevo: {x}!', '¡Desbloqueaste {x}!']],
  azotea: ['idea', ['Sube al techo con la luz.', 'Teletranspórtate a esa azotea.']],

  // combos
  combo2: ['emocionado', ['¡Combo!', '¡Eso!', 'Sigue, sigue.']],
  combo4: ['emocionado', ['¡×4! Imparable.', '¡La ciudad ni te ve venir!', '¡Qué racha!']],
  combo6: ['celebrando', ['¡×6! ¡Récord de caos!', '¡Esto ya es demolición profesional!']],

  // dureza y choques
  duro: ['explicando', ['Dureza {x}. Necesitas más fuerza.', 'Ese no cede. Dureza {x}.', 'Rebotaste. Carga la embestida.']],
  duro5: ['dudas', ['Un rascacielos. Así no.', 'Dureza 5: hazte gigante o usa la bomba.']],
  embestida: ['emocionado', ['¡Embestida lista! Embiste.', 'Cargado. Ahora sí rompes.']],

  // policía
  estrella1: ['preocupado', ['El antivirus nos detectó.', 'Drones rastreadores. Nos vieron.']],
  estrella2: ['asustado', ['¡Depuradores! Cuidado con el láser dorado.', 'El antivirus mandó robots.']],
  estrella3: ['panico', ['¡El vigilante! ¡Escóndete!', '¡★★★! Busca una puerta verde.', 'Ese derriba edificios. ¡Corre!']],
  te_perdieron: ['aliviado', ['El antivirus nos perdió.', 'Uf. Ya no nos ven.']],
  escapaste: ['aliviado', ['Escapamos del antivirus.', 'Libres. Por ahora.']],
  escondido: ['durmiendo', ['Shhh… aquí no nos ven.', 'Quietos. Que pasen de largo.']],
  golpe: ['asustado', ['¡Auch! Te dieron.', '¡Muévete en zigzag!', 'Viene de la flecha roja.']],
  dorado: ['preocupado', ['Láser dorado: te frena.', 'Te pintaron de dorado. Ya se pasa.']],
  vida_baja: ['panico', ['¡Poca vida! Escóndete.', '¡Sal de su vista, ya!']],
  derriba: ['feliz', ['¡Dron abajo!', 'Uno menos.', 'Sus hélices no aguantaron.']],
  derriba_robot: ['emocionado', ['¡Robot fuera!', 'Adiós, ruedas.']],
  derriba_vig: ['celebrando', ['¡TUMBASTE AL VIGILANTE!', '¡No lo puedo creer!']],
  atrapado: ['preocupado', ['El antivirus nos atrapó. Revancha.', 'Perdimos esta. Otra vez.']],

  // poderes y bomba
  bomba_lista: ['idea', ['La bomba está cargada.', 'Ya puedes detonar.']],
  atomico: ['panico', ['Nivel atómico… ¿estás seguro?', 'Esto se va a ver desde la Luna.']],
  bomba: ['emocionado', ['¡BOOM!', 'Eso dejó marca.']],
  gigante: ['emocionado', ['¡Gigante! Pisa con cuidado… o no.', 'Ahora mides como un edificio.']],
  teleport: ['idea', ['Te desarmaste en luz y llegaste.', 'Teletransporte limpio.']],
  clones: ['feliz', ['¡Ya somos un equipo!', 'Tus copias también rompen.']],
  reconstruir: ['feliz', ['Como nuevo. Bien hecho.', 'Lo armaste pieza por pieza.']],
  sin_energia: ['dudas', ['Sin energía. Espera un poco.', 'Recárgate: no uses poderes un rato.']],

  // aprender: al descomponer, el nombre real de las piezas
  apr_EDIFICIO: ['explicando', ['Columnas: cargan el peso de cada piso.', 'Losas: los pisos de concreto armado.', 'La cimentación reparte el peso al suelo.']],
  apr_AUTO: ['explicando', ['El chasis es el esqueleto del auto.', 'Motor, transmisión, ejes y llantas.']],
  apr_POSTE: ['explicando', ['Un poste: fuste, brazo y luminaria.']],
  'apr_ÁRBOL': ['explicando', ['Raíz, tronco y copa. Los tres trabajan.']],
  'apr_GRÚA': ['explicando', ['Torre, pluma y contrapeso: equilibrio puro.']],
  apr_TANQUE: ['explicando', ['Un tanque reparte la presión en sus paredes.']],
  apr_CHIMENEA: ['explicando', ['La chimenea saca el humo por tiro natural.']],
  apr_PORTAL: ['explicando', ['Un portal es un atajo: dos puntas conectadas.']],
  portal: ['idea', ['¡Cruzaste el portal!', 'Entraste aquí, saliste allá.']],
  apr_DRON: ['explicando', ['Cuatro motores y cuatro hélices.', 'Un dron gira sus hélices en pares opuestos.']],
  apr_PERSONA: ['preocupado', ['¡Oye! A la gente no.']],

  // construir
  construido: ['celebrando', ['¡Listo! Ya existe tu {x}.', 'Pieza por pieza. ¡Quedó tu {x}!', '¡Lo construiste tú, QWERTY!']],
  sin_material: ['dudas', ['Te falta material. Descompón algo.', 'Sin material no hay obra. Descompón.']],
  plano_construir: ['idea', ['Elige un plano y apunta al piso.', 'Construyamos algo, QWERTY.']],
  material: ['feliz', ['Material guardado.', 'Eso nos sirve para construir.']],
  apr_CASA: ['explicando', ['Muros, losa y cimentación: una casa.', 'La losa reparte el peso a los muros.']],

  // cuando no pasa nada
  quieto: ['curioso', ['Algún día hablaremos con Basilio.', 'Basilio escribió esta ciudad. ¿Nos verá?', '¿Y si rompemos algo?', 'Prueba caer desde muy alto.', 'El minimapa marca las puertas verdes.', 'Mantén TAB… o el botón ⟳.']],
};
