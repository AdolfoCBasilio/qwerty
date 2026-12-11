// QWERTY — calidad automática: mide los cuadros por segundo y baja o sube la resolución, el brillo (bloom)
// y la cantidad de partículas para que el juego vaya fluido en cualquier celular.
// Medidor oculto: abre el juego con ?fps o presiona F8.
export function crearCalidad({ R, bloom, fx, MOVIL }) {
  const dpr = Math.min(devicePixelRatio || 1, MOVIL ? 1.25 : 2);
  // nivel 0 = alta · 1 = media · 2 = baja · 3 = mínima
  const NIV = [
    { pr: dpr, bloom: true, part: 1, n: 'ALTA' },
    { pr: Math.min(dpr, 1), bloom: true, part: .7, n: 'MEDIA' },
    { pr: Math.min(dpr, .8), bloom: false, part: .45, n: 'BAJA' },
    { pr: .62, bloom: false, part: .25, n: 'MÍNIMA' },
  ];
  // celulares básicos empiezan en media
  const basico = MOVIL && ((navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3);
  let nivel = basico ? 1 : 0, prom = 1 / 60, cuenta = 0, bien = 0;
  const hFps = document.getElementById('fps');
  let verFps = /[?&]fps/.test(location.search);
  addEventListener('keydown', e => { if (e.code === 'F8') { verFps = !verFps; hFps.style.display = verFps ? 'block' : 'none'; } });
  if (verFps) hFps.style.display = 'block';

  function aplica() {
    const N = NIV[nivel];
    R.setPixelRatio(N.pr); R.setSize(innerWidth, innerHeight, false);
    bloom.enabled = N.bloom; fx.calidad = N.part;
  }
  aplica();

  return {
    get nivel() { return nivel; },
    update(dtR) {
      prom += (dtR - prom) * .05; // promedio suave del tiempo por cuadro
      const fps = 1 / prom;
      if (verFps) hFps.textContent = `${fps.toFixed(0)} FPS · ${NIV[nivel].n}`;
      if ((cuenta += dtR) < 2) return; cuenta = 0; // decide cada 2 s
      if (fps < 45 && nivel < NIV.length - 1) { nivel++; bien = 0; aplica(); }       // va lento: baja la calidad
      else if (fps > 58) { if (++bien >= 5 && nivel > (basico ? 1 : 0)) { nivel--; bien = 0; aplica(); } } // 10 s fluido: sube un nivel
      else bien = 0;
    },
  };
}
