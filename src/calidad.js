// QWERTY — calidad automática: mide los cuadros por segundo y baja o sube la resolución, el brillo (bloom)
// y la cantidad de partículas para que el juego vaya fluido en cualquier celular.
// Medidor oculto: abre el juego con ?fps o presiona F8.
export function crearCalidad({ R, comp, smaa, bloom, fx, MOVIL, alCambiar }) {
  const dpr = Math.min(devicePixelRatio || 1, MOVIL ? 1.6 : 2);
  // nivel 0 = alta · 1 = media · 2 = baja · 3 = mínima
  const NIV = [
    { pr: dpr, aa: 4, bloom: true, part: 1, n: 'ALTA' },
    { pr: Math.min(dpr, 1.25), aa: 4, bloom: true, part: .7, n: 'MEDIA' },
    { pr: Math.min(dpr, 1), aa: 0, bloom: true, part: .45, n: 'BAJA' },
    { pr: Math.min(dpr, 1), aa: 0, bloom: false, part: .25, n: 'MÍNIMA' }, // nunca menos de 1×: más bajo se veía borroso
  ];
  // celulares básicos empiezan en media
  const basico = MOVIL && ((navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3);
  // celular: arranca en media (sin tirones al inicio) y sube sola si va fluido. Se puede fijar en ⚙ AJUSTES.
  const guardada = localStorage.getItem('qwerty-calidad'); let fija = guardada !== null && guardada !== '' ? +guardada : null;
  const piso = basico ? 1 : 0;
  let nivel = fija ?? (MOVIL ? 1 : 0), prom = 1 / 60, cuenta = 0, bien = 0;
  const hFps = document.getElementById('fps');
  let verFps = /[?&]fps/.test(location.search);
  addEventListener('keydown', e => { if (e.code === 'F8') { verFps = !verFps; hFps.style.display = verFps ? 'block' : 'none'; } });
  if (verFps) hFps.style.display = 'block';

  const medir = crearMedidor();

  function aplica() {
    const N = NIV[nivel];
    R.setPixelRatio(N.pr); R.setSize(innerWidth, innerHeight, false);
    // el composer guarda su propia resolución y suavizado: hay que cambiarlos también (antes no bajaba de verdad)
    if (comp) { comp.setPixelRatio(N.pr); comp.setSize(innerWidth, innerHeight); }
    if (smaa) smaa.enabled = N.aa > 0;
    bloom.enabled = N.bloom; fx.calidad = N.part; alCambiar?.(nivel);
  }
  aplica();

  return {
    NIVELES: NIV.map(n => n.n),
    get nivel() { return nivel; }, get fija() { return fija; }, get verFps() { return verFps; },
    fijar(n) { fija = n; localStorage.setItem('qwerty-calidad', n === null ? '' : n); if (n !== null) { nivel = n; aplica(); } bien = 0; },
    fps(v) { verFps = v; hFps.style.display = v ? 'block' : 'none'; },
    update(dtR, intervalo = dtR) {
      prom += (dtR - prom) * .05; // promedio suave del tiempo por cuadro
      const fps = 1 / prom;
      const muestra = medir(verFps ? intervalo : 0);
      if (muestra) hFps.textContent = `${muestra.fps} FPS · máx ${muestra.maxMs} ms · ${NIV[nivel].n}${fija === null ? ' · AUTO' : ''}`;
      if ((cuenta += dtR) < 2 || fija !== null) return; cuenta = 0; // decide cada 2 s (si la fijaste, no la cambia)
      if (fps < 40 && nivel < NIV.length - 1) { nivel++; bien = 0; aplica(); }       // va lento: baja la calidad
      else if (fps > 58) { if (++bien >= 8 && nivel > piso) { nivel--; bien = 0; aplica(); } } // 16 s fluido: sube un nivel
      else bien = 0;
    },
  };
}

// Usa los intervalos reales, incluso si la simulación limita el paso a 50 ms.
export function crearMedidor() {
  let tiempo = 0, cuadros = 0, maximo = 0;
  return intervalo => {
    if (intervalo <= 0) {
      tiempo = cuadros = maximo = 0;
      return null;
    }
    tiempo += intervalo;
    cuadros++;
    maximo = Math.max(maximo, intervalo);
    if (tiempo < .5) return null;
    const muestra = { fps: Math.round(cuadros / tiempo), maxMs: Math.round(maximo * 1000) };
    tiempo = cuadros = maximo = 0;
    return muestra;
  };
}
