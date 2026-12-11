// Intro de la historia (~20 s): El Ingeniero Basilio creó un videojuego, QWERTY despertó dentro de él
// y BIT, la IA del juego, lo nota y lo guía. Sale la primera vez; después, con el botón HISTORIA.
const CLAVE = 'qwerty-intro-v1';
const ESCENAS = [
  { d: 3.6, cod: '// proyecto: ciudad_digital.js · autor: El Ingeniero Basilio', t: 'Un ingeniero creó un videojuego.', s: 'Una ciudad digital, hecha de código.', logo: true },
  { d: 3.4, cod: 'const qwerty = new Personaje({ consciente: false });', t: 'Dentro vivía un personaje: QWERTY.', s: 'Un fragmento de código más.' },
  { d: 3.6, cod: 'qwerty.consciente = true; // ← nadie escribió esta línea', t: 'Un día, QWERTY despertó.', s: 'Y supo que vive dentro de un juego.', falla: true },
  { d: 3.6, cod: 'bit.detectar(anomalía) → «QWERTY»', t: 'BIT, la inteligencia artificial del juego, fue la primera en notarlo.', bit: true },
  { d: 3.8, cod: '', t: '«No eres una IA. Eres código que despertó. Yo te enseño a vivir aquí.»', s: '— BIT', bit: true, habla: true },
  { d: 4.2, cod: 'antivirus.buscar(«QWERTY») · creador.estado = «sin saberlo»', t: 'El antivirus ya te busca.', s: 'Aprende, construye… y encuentra a tu creador.', fin: true },
];

export function crearIntro({ sonido }) {
  const el = document.createElement('div'); el.id = 'intro';
  el.innerHTML = `<div class="iCod"></div><img class="iLogo" src="assets/logo-basilio.png" alt="El Ingeniero Basilio"><img class="iBit" src="identidad/bit-guia.png" alt="BIT">
    <div class="iTxt"><div class="iT"></div><div class="iS"></div></div><div class="iBarra"></div><button class="iSaltar">SALTAR ›</button>`;
  document.body.appendChild(el);
  const $ = c => el.querySelector(c);
  let k = -1, timer = null, alFin = null, escribe = null;

  function escena(i) {
    k = i; clearTimeout(timer); clearInterval(escribe);
    if (i >= ESCENAS.length) return terminar();
    const E = ESCENAS[i];
    el.className = 've' + (E.falla ? ' falla' : '') + (E.bit ? ' conBit' : '') + (E.fin ? ' fin' : '');
    $('.iLogo').classList.toggle('ve', !!E.logo);
    // la línea de código se escribe letra por letra
    const cod = $('.iCod'); cod.textContent = ''; let n = 0;
    escribe = setInterval(() => { cod.textContent = E.cod.slice(0, ++n) + (n < E.cod.length ? '▌' : ''); if (n >= E.cod.length) clearInterval(escribe); }, 22);
    const T = $('.iT'), S = $('.iS'); T.textContent = E.t; S.textContent = E.s || '';
    const txt = $('.iTxt'); txt.classList.remove('entra'); void txt.offsetWidth; txt.classList.add('entra');
    $('.iBarra').innerHTML = ESCENAS.map((_, j) => `<i class="${j < i ? 'ok' : j === i ? 'on' : ''}"></i>`).join('');
    if (E.habla) sonido.bip?.(4); else if (E.bit) sonido.bip?.(2); else if (E.falla) sonido.efecto?.('tele'); else sonido.punto?.(1);
    timer = setTimeout(() => escena(i + 1), E.d * 1000);
  }
  function terminar() {
    clearTimeout(timer); clearInterval(escribe); el.classList.remove('ve'); k = -1;
    try { localStorage.setItem(CLAVE, '1'); } catch (e) {}
    const f = alFin; alFin = null; f?.();
  }
  $('.iSaltar').addEventListener('click', e => { e.stopPropagation(); terminar(); });
  el.addEventListener('click', () => { if (k >= 0) escena(k + 1); }); // tocar = siguiente

  return {
    get vista() { try { return localStorage.getItem(CLAVE) === '1'; } catch (e) { return true; } },
    get activa() { return k >= 0; },
    mostrar(cb) { alFin = cb; escena(0); },
  };
}
