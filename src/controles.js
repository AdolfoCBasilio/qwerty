export function ejes(K, joy, habilitado) {
  let ix = 0, iz = 0;
  if (habilitado) {
    if (K.KeyW || K.ArrowUp) iz += 1; if (K.KeyS || K.ArrowDown) iz -= 1;
    if (K.KeyA || K.ArrowLeft) ix -= 1; if (K.KeyD || K.ArrowRight) ix += 1;
    if (joy.activo) { ix += joy.x; iz -= joy.y; }
  }
  return { ix, iz };
}

export function crearTeclado(MOVIL, alPulsar, alCerrarRueda) {
  const K = {};
  const teclasPC = [...document.querySelectorAll('#teclasPC .t')];
  const luzTecla = (code, on) => { for (const el of teclasPC) if (el.dataset.k.split(' ').includes(code)) el.classList.toggle('on', on); };
  let quietoPCt = 0;
  const despiertaPC = () => { quietoPCt = performance.now(); document.body.classList.remove('quietoPC'); };
  setInterval(() => { if (!MOVIL && performance.now() - quietoPCt > 4000) document.body.classList.add('quietoPC'); }, 500);
  addEventListener('keydown', e => {
    K[e.code] = true; if (e.code.startsWith('Arrow') || e.code === 'Space' || e.code === 'Tab') e.preventDefault();
    luzTecla(e.code, true); despiertaPC();
    alPulsar(e);
  });
  addEventListener('keyup', e => { K[e.code] = false; luzTecla(e.code, false); if (e.code === 'Tab') alCerrarRueda(true); });
  addEventListener('mousedown', e => { if (!MOVIL) { luzTecla('Mouse' + e.button, true); despiertaPC(); } });
  addEventListener('mouseup', e => { if (!MOVIL) luzTecla('Mouse' + e.button, false); });
  addEventListener('blur', () => { for (const k in K) K[k] = false; for (const el of teclasPC) el.classList.remove('on'); alCerrarRueda(false); });
  return { K, despiertaPC };
}
