// QWERTY — prototipo 0.1: un holograma camina por una ciudad digital (estilo El Ingeniero Basilio).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { crearCiudad, MITAD, PASO, CALLE, NOMBRE_ZONA, envD, envC, cerca } from './ciudad.js';
import { crearSonido } from './sonido.js';
import { crearExplosiones, ALTURA_NUCLEAR } from './explosion.js';
import { crearPoder, MODOS } from './poder.js';
import { crearHolograma } from './holograma.js';
import { crearMulti } from './multi.js';
import { crearDrones } from './drones.js';
import { crearJuego, DESBLOQUEO } from './juego.js';
import { crearCalidad } from './calidad.js';
import { crearBit } from './bit/guia.js';
import { crearIntro } from './intro.js';
import { crearConstruir } from './construir.js';

const cv = document.getElementById('gl');
// celular / tableta: pantalla táctil → controles en pantalla y calidad más ligera
const MOVIL = matchMedia('(pointer: coarse)').matches;
// PLANETA: todo lo que está lejos de la cámara se dibuja más abajo, así el horizonte se curva como en un mundo pequeño.
// Solo cambia lo que se ve (la lógica sigue plana). El sol, la luna y las estrellas llevan SIN_CURVA.
{
  const CURVA = `
#ifndef SIN_CURVA
  { vec3 arribaV = ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz;
    float hV = dot( mvPosition.xyz, arribaV );
    float d2 = max( 0.0, dot( mvPosition.xyz, mvPosition.xyz ) - hV * hV );
    mvPosition.xyz -= arribaV * d2 * 0.0007; }
  gl_Position = projectionMatrix * mvPosition;
#else
  gl_Position = projectionMatrix * mvPosition;
  gl_Position.z = gl_Position.w * 0.99999; /* cielo: siempre al fondo, aunque la cámara dibuje menos lejos */
#endif`;
  const fin = 'gl_Position = projectionMatrix * mvPosition;';
  THREE.ShaderChunk.project_vertex = THREE.ShaderChunk.project_vertex.replace(fin, CURVA);
  THREE.ShaderLib.sprite.vertexShader = THREE.ShaderLib.sprite.vertexShader.replace(fin, CURVA); // los nombres flotantes también
}
const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true });
R.setPixelRatio(Math.min(devicePixelRatio, MOVIL ? 1.6 : 2));
R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
const S = new THREE.Scene();
S.background = new THREE.Color('#03060b');
S.fog = new THREE.FogExp2('#03060b', .0115);
S.environment = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), .04).texture;
S.add(new THREE.HemisphereLight('#3a5a80', '#05070a', .6));
const hemi = S.children[S.children.length - 1];
const luna = new THREE.DirectionalLight('#9cc8ff', .7); luna.position.set(-60, 120, -40); S.add(luna);
// sol, luna y estrellas (se mueven con la cámara, siempre al fondo)
const solM = new THREE.Mesh(new THREE.SphereGeometry(16, 24, 16), new THREE.MeshBasicMaterial({ color: '#fff3d6', fog: false })); solM.material.defines = { SIN_CURVA: '' };
const lunaM = new THREE.Mesh(new THREE.SphereGeometry(9, 24, 16), new THREE.MeshBasicMaterial({ color: '#cfe3ff', fog: false })); lunaM.material.defines = { SIN_CURVA: '' };
S.add(solM, lunaM);
const estG = new THREE.BufferGeometry(); { const a = []; for (let i = 0; i < 1500; i++) { const u = Math.random() * 2 - 1, f = Math.random() * 6.283, y = Math.abs(u); const rr = Math.sqrt(1 - u * u); a.push(Math.cos(f) * rr * 480, y * 480 + 10, Math.sin(f) * rr * 480); } estG.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); }
const estrellas = new THREE.Points(estG, new THREE.PointsMaterial({ color: '#dfefff', size: 1.6, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false })); estrellas.material.defines = { SIN_CURVA: '' };
S.add(estrellas);

const cam = new THREE.PerspectiveCamera(58, 1, .1, 600);
const comp = new EffectComposer(R);
comp.addPass(new RenderPass(S, cam));
const bloom = new UnrealBloomPass(new THREE.Vector2(MOVIL ? 256 : 512, MOVIL ? 256 : 512), .75, .5, .72); comp.addPass(bloom);
comp.addPass(new OutputPass());
// el bloom dibuja en una imagen aparte y ahí se perdía el suavizado de bordes: SMAA lo devuelve (MSAA en el composer dejaba un cuadro negro)
const smaa = new SMAAPass(innerWidth * R.getPixelRatio(), innerHeight * R.getPixelRatio()); comp.addPass(smaa);

const ciudad = crearCiudad(S, { ligero: MOVIL });
const sonido = crearSonido();
const drones = crearDrones(S, sonido, ciudad);
let escondido = false, refVisto = null, ultPita = 0, lentoT = 0, emb = false, embCarga = 0, reboteT = 0, avisoDuroT = 0;
const hEmb = document.getElementById('embestida'), hEmbB = document.getElementById('embB'), hEmbT = document.getElementById('embT');
ciudad.vida.pitar = (x, z) => { const ahora = performance.now(); if (ahora - ultPita > 700 && Math.hypot(x - P.x, z - P.z) < 30) { ultPita = ahora; sonido.efecto?.('claxon'); } };
const boom = crearExplosiones(S, ciudad.fx);
const poder = crearPoder(S, cam, ciudad, sonido, {
  aviso: txt => aviso(txt),
  estorba: o => Math.abs(P.x - o.x) < o.w / 2 + .6 && Math.abs(P.z - o.z) < o.d / 2 + .6,
  TELETRANSPORTE: (p, t) => teletransportar(p, t),
  GIGANTE: () => alternarGigante(),
  gasta: c => gastar(c),
  extras: () => drones.lista.map(d => d.obj),
  derribar: d => drones.derribar(d),
  DUPLICAR: () => alternarClones(),
  alReconstruir: n => { juego.evento('reconst', n, P); if (n) bit.decir('reconstruir'); },
  accion: () => construir.accion(),
  alDescomponer: (tipo, o) => { construir.gana(tipo, o); bit.decir('apr_' + tipo); },
  construir: t => { const ok = construir.construir(t); if (!ok && construir.plano && !Object.entries(construir.plano.costo).every(([k, n]) => construir.inv[k] >= n)) bit.decir('sin_material'); return ok; },
  infoConstruir: tecla => construir.info(tecla),
});
// capa de juego: puntos, combos, misiones, progreso, resultados, tutorial y pistas
const juego = crearJuego({ S, cam, ciudad, sonido, aviso: txt => aviso(txt), MOVIL, MODOS, alDesbloquear: () => refrescaBloqueos() });
const calidad = crearCalidad({ R, comp, smaa, bloom, fx: ciudad.fx, MOVIL, alCambiar: n => ciudad.calidad(n) });
// botón ⚙ junto a INVITAR (se arma cuando ya existe el multijugador)
function armarAjustes() {
  const panel = document.getElementById('ajustes'), sR = document.getElementById('sensR'), sV = document.getElementById('sensV');
  const inv = document.getElementById('invitar'), fila = document.createElement('div'); fila.id = 'botonesM';
  inv.parentNode.insertBefore(fila, inv); fila.appendChild(inv);
  const b = document.createElement('button'); b.id = 'ajustesB'; b.textContent = '⚙'; b.title = 'Ajustes (O)'; fila.appendChild(b);
  const ops = document.getElementById('calOps'), fpsB = document.getElementById('fpsB');
  const pinta = () => {
    sR.value = SENS; sV.textContent = SENS.toFixed(1) + '×';
    [...ops.children].forEach(o => o.classList.toggle('on', (o.dataset.n === 'auto' ? null : +o.dataset.n) === calidad.fija));
    fpsB.classList.toggle('on', calidad.verFps); fpsB.textContent = calidad.verFps ? 'OCULTAR' : 'MOSTRAR';
  };
  ['auto', ...calidad.NIVELES.map((_, i) => i)].forEach(n => { const o = document.createElement('button'); o.dataset.n = n; o.textContent = n === 'auto' ? 'AUTO' : calidad.NIVELES[n]; ops.appendChild(o); });
  ops.addEventListener('click', e => { const n = e.target.dataset?.n; if (n === undefined) return; calidad.fijar(n === 'auto' ? null : +n); pinta(); });
  sR.addEventListener('input', () => { SENS = +sR.value; localStorage.setItem('qwerty-sens', SENS); pinta(); });
  fpsB.addEventListener('click', () => { calidad.fps(!calidad.verFps); pinta(); });
  const abrir = v => { panel.classList.toggle('ve', v); if (v) { pinta(); if (document.pointerLockElement) document.exitPointerLock(); } };
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); abrir(true); });
  document.getElementById('ajustesX').addEventListener('click', () => abrir(false));
  panel.addEventListener('pointerdown', e => { e.stopPropagation(); if (e.target === panel) abrir(false); });
  addEventListener('keydown', e => { if (e.code === 'KeyO' && !e.repeat) abrir(!panel.classList.contains('ve')); else if (e.code === 'Escape' && panel.classList.contains('ve')) abrir(false); });
}
let hitStop = 0, nPrev = 0, ePrev = 0; // hit-stop: el mundo se congela un instante al derribar o romper algo grande
drones.alDerribar = d => { juego.evento('derriba', d, P); construir.gana('DRON', null); hitStop = Math.max(hitStop, .06); bit.decir(d.tipo === 'VIGILANTE' ? 'derriba_vig' : d.tipo === 'ROBOT' ? 'derriba_robot' : 'derriba'); };
// BIT, la mascota oficial, flota a tu lado: da misiones y comenta lo que haces
const bit = crearBit({ S, cam, sonido, MOVIL });
juego.dice = (g, x) => bit.decir(g, x);
// CONSTRUIR: planos, materiales (los da DESCOMPONER) y armado pieza por pieza con BIT nombrando cada pieza
let portalVisto = false;
const construir = crearConstruir({ S, cam, ciudad, sonido, jugador: () => P, libre: (x, z) => !choca(x, z),
  alUsar: (o, sale) => { if (o) { poder.cancelar(); if (escMeta > 1) alternarGigante(); aviso(o.tipo === 'AUTO' ? '🚗 MANEJANDO' : '🏗 OPERANDO LA GRÚA'); bit.decirTexto(o.tipo === 'AUTO' ? '¡Tu auto! Acelera con cuidado.' : 'Baja el gancho y agarra lo que construiste.', 'feliz'); } else if (sale) { P.set(sale.x, sale.y, sale.z); vy = 0; enPiso = true; velAct = 0; } }, aviso: txt => aviso(txt), flota: (...a) => juego.flota(...a), MOVIL,
  alPortal: (p, r) => { const v = t - tPortal < .5 ? Math.min(vy, vyPortal) : vy; teletransportar(p, 'portal'); if (r != null) { rumbo = r; camYaw = r + Math.PI; } if (p.caida) { vy = Math.min(v, -4); enPiso = false; altMax = P.y; } /* sigues cayendo */ if (!portalVisto) { portalVisto = true; bit.decirTexto('¡Cruzaste el portal! Entras aquí y sales allá.', 'emocionado'); } },
  alPortalSolo: () => setTimeout(() => bit.decirTexto('Pon otro portal y quedan conectados.', 'idea'), 2600),
  alPieza: (nombre, i, n) => bit.decirTexto(`${nombre}… (${i + 1}/${n})`, 'explicando'),
  alConstruir: spec => multi.construyo(spec),
  alConstruido: (pl, o) => { juego.evento('construye', { id: pl.id, h: pl.h, o }, P); setTimeout(() => bit.decir('construido', pl.n.toLowerCase(), true), 300); } });
let ka = 0; // 0 = cámara normal · 1 = apuntando (sobre el hombro)

// ---------- ciclo de día y noche (un día completo = 6 min; T adelanta una hora) ----------
const SEG_HORA = 15;
const MOM = [
  { h: 0,    bg: '#03060b', hs: '#3a5a80', hg: '#05070a', hi: .6,  sc: '#9cc8ff', si: .7,  ex: 1.05, bl: .75, n: 1,   d: .0115 },
  { h: 5,    bg: '#03060b', hs: '#3a5a80', hg: '#05070a', hi: .6,  sc: '#9cc8ff', si: .7,  ex: 1.05, bl: .75, n: 1,   d: .0115 },
  { h: 6.2,  bg: '#e8834a', hs: '#ffb07a', hg: '#2a1a20', hi: .9,  sc: '#ffa060', si: 1.6, ex: .95,  bl: .45, n: .45, d: .008 },
  { h: 8,    bg: '#9cc4e8', hs: '#cfe6ff', hg: '#39404a', hi: 1.3, sc: '#fff1dc', si: 2.4, ex: .9,   bl: .25, n: .05, d: .0055 },
  { h: 12,   bg: '#79aee3', hs: '#d8ecff', hg: '#3a434d', hi: 1.4, sc: '#ffffff', si: 2.8, ex: .9,   bl: .22, n: 0,   d: .005 },
  { h: 16.5, bg: '#79aee3', hs: '#d8ecff', hg: '#3a434d', hi: 1.4, sc: '#ffffff', si: 2.8, ex: .9,   bl: .22, n: 0,   d: .005 },
  { h: 18.5, bg: '#e0704a', hs: '#ff9a7a', hg: '#2a1626', hi: 1.0, sc: '#ff8a50', si: 1.7, ex: .95,  bl: .45, n: .55, d: .0075 },
  { h: 20,   bg: '#2a1846', hs: '#6a4aa0', hg: '#0a0710', hi: .7,  sc: '#b08cff', si: .6,  ex: 1.0,  bl: .65, n: .9,  d: .01 },
  { h: 21.5, bg: '#03060b', hs: '#3a5a80', hg: '#05070a', hi: .6,  sc: '#9cc8ff', si: .7,  ex: 1.05, bl: .75, n: 1,   d: .0115 },
  { h: 24,   bg: '#03060b', hs: '#3a5a80', hg: '#05070a', hi: .6,  sc: '#9cc8ff', si: .7,  ex: 1.05, bl: .75, n: 1,   d: .0115 },
];
for (const m of MOM) for (const k of ['bg', 'hs', 'hg', 'sc']) m[k] = new THREE.Color(m[k]);
let hora = 21, densBase = .0115;
const hFlash = document.getElementById('flash'), hPot = document.getElementById('potencia'), hAviso = document.getElementById('aviso');
let avisoT = 0;
// ---------- poderes nuevos ----------
const bCambiaEl = document.getElementById('bCambia');
const hPoder = document.getElementById('poderTxt'), bPoder = document.getElementById('bPoder'), selPoder = document.getElementById('selPoder'); let selT = 0;
// botón ⟳ junto a PODER (celular): un toque = siguiente poder
// botón ⟳ (celular): toque = siguiente poder · mantener o arrastrar = RUEDA DE PODERES en cámara lenta:
// arrastra el dedo hacia el poder que quieres y suelta
const bCambia = document.getElementById('bCambia'), hRueda = document.getElementById('rueda'), RADIO_R = 128;
let ruedaAbierta = false, ruedaDedo = null, ruedaSel = -1;
// los poderes se abren en abanico alrededor del botón ⟳: de arriba-derecha a abajo-izquierda
// abanico simétrico: 48° entre cada uno
const ANG_R = [-20, -60, -100, -140, -180, -220].map(g => g * Math.PI / 180);
const opsRueda = MODOS.map((m, i) => {
  const el = document.createElement('div');
  el.className = 'op'; el.style.color = m.c; el.innerHTML = `${m.corto}<small>${i + 1}</small>`;
  hRueda.appendChild(el); return { el, a: ANG_R[i] };
});
const hCentroR = hRueda.querySelector('.centro');
// computadora: rueda completa al centro de la pantalla (mantén TAB y mueve el mouse)
const ANG_PC = [-90, -30, 30, 90, 150, 210].map(g => g * Math.PI / 180);
let ruedaPC = null;
function abreRueda(pc) {
  ruedaAbierta = true; ruedaSel = -1; poder.cancelar(); hRueda.classList.remove('ve'); void hRueda.offsetWidth; hRueda.classList.add('ve'); bCambia.classList.add('hub');
  const r = bCambia.getBoundingClientRect(), MR = RADIO_R + 51;
  let cx = Math.min(r.left + r.width / 2, innerWidth - 163), cy = Math.max(r.top + r.height / 2, MR); // la rueda siempre cabe en pantalla
  if (pc) { cx = innerWidth / 2; cy = innerHeight / 2; }
  opsRueda.forEach((o, i) => { o.a = (pc ? ANG_PC : ANG_R)[i]; });
  hCentroR.textContent = pc ? 'MUEVE EL MOUSE · SUELTA TAB' : 'ARRASTRA Y SUELTA';
  hRueda.style.setProperty('--cx', cx + 'px'); hRueda.style.setProperty('--cy', cy + 'px');
  const actual = MODOS.indexOf(poder.modo);
  opsRueda.forEach((o, i) => {
    const dx = Math.cos(o.a) * RADIO_R, dy = Math.sin(o.a) * RADIO_R;
    o.el.style.left = (cx + dx) + 'px'; o.el.style.top = (cy + dy) + 'px';
    o.el.style.setProperty('--dx', -dx + 'px'); o.el.style.setProperty('--dy', -dy + 'px'); o.el.style.animationDelay = (i * 35) + 'ms'; // salen del botón uno tras otro
    o.el.classList.toggle('actual', i === actual); o.el.classList.remove('on');
  });
  hCentroR.style.left = (cx + (pc ? 0 : 6)) + 'px'; hCentroR.style.top = (cy + (pc ? -6 : 30)) + 'px';
  sonido.mira?.(true);
}
function cierraRueda(elegir) {
  if (!ruedaAbierta) return; ruedaAbierta = false; hRueda.classList.remove('ve'); bCambia.classList.remove('hub');
  if (elegir && ruedaSel >= 0) cambiaPoder(ruedaSel, true);
}
bCambia.addEventListener('pointerdown', e => {
  e.preventDefault(); if (!jugando) return;
  ruedaDedo = { id: e.pointerId, x: e.clientX, y: e.clientY, t: setTimeout(abreRueda, 200) };
  try { bCambia.setPointerCapture(e.pointerId); } catch (_) {}
});
bCambia.addEventListener('pointermove', e => {
  if (!ruedaDedo || e.pointerId !== ruedaDedo.id) return;
  const dx = e.clientX - ruedaDedo.x, dy = e.clientY - ruedaDedo.y, L = Math.hypot(dx, dy);
  if (!ruedaAbierta && L > 14) { clearTimeout(ruedaDedo.t); abreRueda(); }
  if (!ruedaAbierta) return;
  let sel = -1;
  if (L > 22) { const a = Math.atan2(dy, dx); let mejor = 9; opsRueda.forEach((o, i) => { const d = Math.abs(Math.atan2(Math.sin(a - o.a), Math.cos(a - o.a))); if (d < mejor) { mejor = d; sel = i; } }); }
  if (sel !== ruedaSel) { ruedaSel = sel; opsRueda.forEach((o, i) => o.el.classList.toggle('on', i === sel)); if (sel >= 0 && navigator.vibrate) navigator.vibrate(8); }
});
const sueltaRueda = (e, ok) => {
  if (!ruedaDedo || e.pointerId !== ruedaDedo.id) return;
  clearTimeout(ruedaDedo.t); ruedaDedo = null;
  if (ruedaAbierta) cierraRueda(ok); else if (ok && jugando) { poder.cancelar(); cambiaPoder(null); } // toque rápido
};
bCambia.addEventListener('pointerup', e => sueltaRueda(e, true));
bCambia.addEventListener('pointercancel', e => sueltaRueda(e, false));
const slotsPC = document.getElementById('slots'), hPunto = document.getElementById('punto'), hMiraG = document.getElementById('mira');
slotsPC.innerHTML = MODOS.map((m, i) => `<div class="s" style="--c:${m.c}"><i>${i + 1}</i><b></b>${m.corto}</div>`).join('');
const slotEls = [...slotsPC.children];
function marcaSlot(M) { slotEls.forEach((el, i) => { const on = MODOS[i] === M; if (on && !el.classList.contains('on')) { el.classList.remove('nuevo'); void el.offsetWidth; el.classList.add('nuevo'); } el.classList.toggle('on', on); }); }
// poderes que todavía no ganas: candado en la barra y en la rueda
function refrescaBloqueos() {
  slotEls.forEach((el, i) => el.classList.toggle('bloq', !juego.libre(i)));
  opsRueda.forEach((o, i) => o.el.classList.toggle('bloq', !juego.libre(i)));
}
refrescaBloqueos();
marcaSlot(poder.modo); hPunto.style.setProperty('--c', poder.modo.c);
function cambiaPoder(i, sinLista) {
  if (i === null) { let k = MODOS.indexOf(poder.modo); for (let n = 0; n < MODOS.length; n++) { k = (k + 1) % MODOS.length; if (juego.libre(k)) break; } i = k; }
  if (!juego.libre(i)) { aviso(`🔒 ${MODOS[i].id} · SE GANA CON ${DESBLOQUEO[i]} ${DESBLOQUEO[i] === 1 ? 'MISIÓN' : 'MISIONES'}`); sonido.efecto?.('bip'); return; }
  const M = poder.elegir(i);
  hPoder.textContent = M.id; hPoder.style.color = M.c;
  bMira.innerHTML = `${M.corto}<small>${MODOS.indexOf(M) + 1}/${MODOS.length}</small>`; bMira.style.borderColor = M.c;
  bCambiaEl.style.setProperty('--c', M.c); // el botón ⟳ toma el color del poder elegido
  hPunto.style.setProperty('--c', M.c);
  marcaSlot(M);
  // celular: lista de poderes junto al botón, con el elegido resaltado (se esconde sola)
  selPoder.innerHTML = MODOS.map(m => `<b class="${m === M ? 'on' : ''}" style="${m === M ? 'color:' + m.c : ''}">${m.id}</b>`).join('');
  if (sinLista) { selPoder.classList.remove('ve'); return; } // elegido en la rueda: no hace falta la lista
  selPoder.classList.add('ve'); clearTimeout(selT); selT = setTimeout(() => selPoder.classList.remove('ve'), 1600);
  bPoder.style.borderColor = M.c; bPoder.innerHTML = `PODER<small>${MODOS.indexOf(M) + 1}/${MODOS.length}</small>`;
  if (!MOVIL && !sinLista) aviso(`PODER · ${M.id}`); // en celular ya lo dice la lista junto al botón
}
// TELETRANSPORTE: te deshaces en luz aquí y apareces donde apuntaste
function teletransportar(p, como) {
  const ox = P.x, oz = P.z, dist = Math.hypot(p.x - P.x, p.z - P.z);
  for (let k = 0; k < 60; k++) { ciudad.fx.lanzar(P.x + (Math.random() - .5), P.y + Math.random() * 1.9 * esc, P.z + (Math.random() - .5), 0, 0, 0, false, false); }
  P.copy(p); vy = 0; altMax = P.y; enPiso = P.y <= ciudad.pisoEn(P.x, P.z) + .05;
  for (let k = 0; k < 80; k++) { ciudad.fx.lanzar(P.x + (Math.random() - .5) * 1.4, P.y + Math.random() * 2 * esc, P.z + (Math.random() - .5) * 1.4, 0, 0, 0, false, false); }
  aparece = como === 'portal' ? .9 : .25; camSalta = true; bit.decir(como === 'portal' ? 'portal' : 'teleport'); // el portal es casi instantáneo
  if (drones.despistar(ox, oz, dist)) aviso('👁 TE PERDIERON LA PISTA');
  for (const c of clones) if (c.meta) { c.x = P.x + c.ox; c.z = P.z + c.oz; }
}
// GIGANTE: creces 7 veces; pisas y rompes todo, caminas más rápido y la cámara se aleja
let esc = 1, escMeta = 1;
function alternarGigante() {
  if (escMeta === 1 && energia < 15) { aviso('⚡ SIN ENERGÍA'); return; }
  escMeta = escMeta > 1 ? 1 : 7; sonido.efecto?.(escMeta > 1 ? 'gigante' : 'chico');
  aviso(escMeta > 1 ? '▲ MODO GIGANTE' : '▼ TAMAÑO NORMAL');
}
// DUPLICAR: aparecen (o se van) tres clones
function alternarClones() {
  const on = !clones[0].meta;
  if (on && energia < 15) { aviso('⚡ SIN ENERGÍA'); return; }
  for (const c of clones) {
    c.meta = on ? 1 : 0;
    if (on && c === clones[0]) bit.decir('clones');
    if (on) { const s = Math.sin(rumbo), co = Math.cos(rumbo); c.x = P.x + c.ox * co + c.oz * s; c.z = P.z - c.ox * s + c.oz * co; c.rumbo = rumbo; c.h.raiz.visible = true; c.modo = null; c.tFin = 0; }
  }
  sonido.efecto?.('duplicar'); aviso(on ? '✦ DUPLICADO ×3' : 'CLONES FUERA');
}
// Los clones tienen vida propia pero con «correa»: pasean, buscan algo cerca para romperlo y brincan;
// si te alejas más de la correa, corren de regreso a tu lado.
const CORREA = 18, CHICOS = new Set(['AUTO', 'PERSONA', 'POSTE', 'ÁRBOL']);
function decide(c, t) {
  const lim = CORREA * esc;
  if (drones.lista.length && Math.random() < .6) { // hay drones: van por el más cercano
    let mejor = null, dm = 1e9;
    for (const d of drones.lista) { if (d.tipo === 'VIGILANTE') continue; const k = Math.hypot(d.x - c.x, d.z - c.z); if (k < dm && Math.hypot(d.x - P.x, d.z - P.z) < lim * 1.2) { dm = k; mejor = d; } }
    if (mejor) { c.modo = 'dron'; c.dron = mejor; c.tFin = t + 8; return; }
  }
  if (Math.random() < .6) { // buscar algo que romper cerca de ti (gigantes: también edificios)
    let mejor = null, dm = 1e9;
    for (const o of ciudad.objetos) {
      if (o.roto || o.u < .6 || o.apartado || (esc < 2 && !CHICOS.has(o.tipo))) continue;
      if (Math.hypot(o.x - P.x, o.z - P.z) > lim) continue;
      const d = Math.hypot(o.x - c.x, o.z - c.z) + Math.random() * 6; if (d < dm) { dm = d; mejor = o; }
    }
    if (mejor) { c.modo = 'ataca'; c.obj = mejor; mejor.apartado = c; c.tFin = t + 7; return; }
  }
  // pasear a un punto libre cerca de ti
  for (let k = 0; k < 8; k++) {
    const a = Math.random() * 6.283, r = (.3 + Math.random() * .7) * lim, x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r;
    if (ciudad.pisoEn(x, z) <= ciudad.piso(x, z) + .3 && Math.abs(x) < ciudad.limite && Math.abs(z) < ciudad.limite) { c.modo = 'pasea'; c.tx = x; c.tz = z; c.tFin = t + 2 + Math.random() * 3; return; }
  }
  c.modo = 'vuelve'; c.tFin = t + 2;
}
function soltarObj(c) { if (c.obj && c.obj.apartado === c) c.obj.apartado = null; c.obj = null; }
function actualizaClones(t, dt, corre, sal) {
  const s = Math.sin(rumbo), co = Math.cos(rumbo), lim = CORREA * esc;
  for (const c of clones) {
    if (!c.meta && c.u <= 0) { c.h.raiz.visible = false; soltarObj(c); continue; }
    const antes = c.u; c.u = Math.max(0, Math.min(1, c.u + (c.meta ? 1 : -1) * dt / .9));
    if (c.meta && antes < 1) for (let k = 0; k < 4; k++) ciudad.fx.lanzar(c.x + (Math.random() - .5) * .6 * esc, c.y + Math.random() * 1.9 * esc, c.z + (Math.random() - .5) * .6 * esc, 0, 0, 0, false, false);
    // ¿qué hace ahora?
    const dP = Math.hypot(c.x - P.x, c.z - P.z);
    if (dP > lim * 1.3 && c.modo !== 'vuelve') { soltarObj(c); c.modo = 'vuelve'; }
    if (c.modo === 'vuelve' && dP < lim * .45) c.modo = null;
    if (c.modo === 'ataca' && (!c.obj || c.obj.roto || t > c.tFin)) { soltarObj(c); c.modo = null; }
    if (c.modo === 'dron' && (!c.dron.vivo || t > c.tFin)) c.modo = null;
    if (!c.modo || (c.modo === 'pasea' && t > c.tFin)) decide(c, t);
    // hacia dónde va
    let tx, tz, vMax;
    if (c.modo === 'vuelve') { tx = P.x + (c.ox * co + c.oz * s) * esc; tz = P.z + (-c.ox * s + c.oz * co) * esc; vMax = 26; }
    else if (c.modo === 'ataca') { tx = c.obj.x; tz = c.obj.z; vMax = 16; }
    else if (c.modo === 'dron') { tx = c.dron.x; tz = c.dron.z; vMax = 18; }
    else { tx = c.tx; tz = c.tz; vMax = 4.2; }
    vMax *= 1 + (esc - 1) * .25;
    const dx = tx - c.x, dz = tz - c.z, d = Math.hypot(dx, dz);
    const llega = c.modo === 'ataca' ? (Math.max(c.obj.w, c.obj.d) / 2 + .8 * esc) : .4;
    const v = d > llega ? vMax : 0; c.vel += (v - c.vel) * Math.min(1, dt * 6);
    if (d > .05) { c.x += dx / d * Math.min(d, c.vel * dt); c.z += dz / d * Math.min(d, c.vel * dt); }
    if (dP > 60 * esc) { c.x = P.x + (c.ox * co + c.oz * s) * esc; c.z = P.z + (-c.ox * s + c.oz * co) * esc; } // te alcanza de un salto si te teletransportas
    let dr = (c.vel > .4 ? Math.atan2(dx, dz) : c.modo === 'ataca' ? Math.atan2(dx, dz) : c.rumbo) - c.rumbo; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); c.rumbo += dr * Math.min(1, dt * 8);
    // llegó a su objetivo: lo golpea y lo rompe
    if (c.modo === 'ataca' && d <= llega + .3 && c.u > .9) {
      if (ciudad.romper(c.obj.x, c.obj.z, c.y, Math.max(c.obj.w, c.obj.d) / 2 + .3, t, 1.8 * esc + c.obj.h, esc > 2 ? 4 : 2)) { sonido.destruye(.35); temblor = Math.max(temblor, .2); }
      c.vyC = 5; soltarObj(c); c.modo = null;
    }
    // contra un dron: se para debajo, brinca alto y lo derriba de un golpe
    if (c.modo === 'dron' && c.u > .9) {
      const hd = Math.hypot(c.dron.x - c.x, c.dron.z - c.z);
      if (hd < 2.2 * esc && c.alto <= 0) c.vyC = 11;
      if (hd < 2 * esc && Math.abs(c.dron.y - (c.y + 1.6 * esc)) < 2.2 * esc) { drones.derribar(c.dron); c.modo = null; }
    }
    // brincos: a veces solos, y siempre al romper algo
    if (!c.vyC && c.alto <= 0 && c.vel > 3 && Math.random() < dt * .25) c.vyC = 6.5;
    if (c.vyC || c.alto > 0) { c.alto = Math.max(0, c.alto + c.vyC * dt); c.vyC -= 22 * dt; if (c.alto <= 0) { c.alto = 0; c.vyC = 0; } }
    // si tú vas volando, ellos vuelan contigo
    const alto = sal.alto > 3 ? sal.alto : c.alto * esc;
    c.y = ciudad.pisoEn(c.x, c.z) + alto;
    c.h.raiz.position.set(c.x, c.y, c.z); c.h.raiz.rotation.y = c.rumbo; c.h.raiz.scale.setScalar(esc);
    c.h.aparecer(c.u);
    c.h.update(t, dt, c.vel / esc, c.vel > 8, { turbo: c.vel > 14, aire: alto > .05, vy: c.vyC, alto, aterriza: 0, planea: false });
    // corriendo rápido también rompen lo que se atraviesa
    if (c.u > .9 && c.vel > 12 && ciudad.romper(c.x + Math.sin(c.rumbo) * .9 * esc, c.z + Math.cos(c.rumbo) * .9 * esc, c.y, 1.1 * esc, t, 1.8 * esc, esc > 2 ? 3 : 1)) sonido.destruye(.3);
  }
}

// ---------- energía, vida y búsqueda ----------
let energia = 100, tGasto = -9, vida = 100, tGolpe = -9;
const hEnergia = document.getElementById('energiaB'), hVida = document.getElementById('vidaB'), hBusca = document.getElementById('buscaTxt'), hBuscaEst = document.getElementById('buscaEst'), hEstrellas = document.getElementById('estrellas'), hDano = document.getElementById('dano');
function gastar(c) { if (energia < c) { aviso('⚡ SIN ENERGÍA'); return false; } energia -= c; tGasto = t; return true; }
const fdEls = [...document.querySelectorAll('#danoDir i')]; let fdK = 0;
function flechaDano(sx, sz) { // flecha roja en la orilla: de dónde vino el disparo (arriba = enfrente de la cámara)
  const fx = Math.sin(camYaw + Math.PI), fz = Math.cos(camYaw + Math.PI), vx = sx - P.x, vz = sz - P.z;
  const a = Math.atan2(vx * -fz + vz * fx, vx * fx + vz * fz);
  const el = fdEls[fdK = (fdK + 1) % fdEls.length]; el.style.setProperty('--a', a + 'rad'); el.classList.remove('ve'); void el.offsetWidth; el.classList.add('ve');
}
function golpe(d, sx, sz) {
  if (juego.pausa) return;
  if (sx !== undefined) flechaDano(sx, sz);
  if (window.QW_INMORTAL) return; // solo para pruebas
  if (vida < 30) bit.decir('vida_baja'); else bit.decir('golpe');
  vida -= d * (esc > 2 ? .5 : 1); tGolpe = t; temblor = Math.max(temblor, .4); hDano.style.opacity = 1; sonido.efecto?.('golpe');
  if (vida <= 0) atrapado();
}
function atrapado() { juego.fin({ t }); } // pantalla de resultados; «Otra vez» llama a reaparecer()
function reaparecer() {
  carga = 0; vida = 100; energia = 100; drones.reiniciar();
  if (escMeta > 1) alternarGigante(); if (clones[0].meta) alternarClones();
  aparece = .001; // te vuelves a materializar
}
juego.alOtraVez = reaparecer;
let estAnt = 0;
function actualizaBarras() {
  hEnergia.style.width = energia + '%'; hEnergia.style.background = energia < 15 ? '#ff5a5a' : '#ffd23f';
  hVida.style.width = vida + '%'; hVida.style.background = vida < 30 ? '#ff2a2a' : '#4dffa0';
  const e = drones.estrellas;
  // estrellas grandes en rojo al 60 %; parpadean si estás escondido (nadie te ve)
  hBusca.textContent = '★'.repeat(e) + '☆'.repeat(3 - e);
  hEstrellas.classList.toggle('ve', e > 0 || drones.lista.length > 0);
  hEstrellas.classList.toggle('oculto', drones.perdido);
  hBuscaEst.textContent = drones.perdido ? 'EL ANTIVIRUS TE PERDIÓ' : 'ANTIVIRUS';
  if (e > estAnt) aviso(`🚨 ANTIVIRUS ${'★'.repeat(e)} · ${['', 'DRONES RASTREADORES', 'ROBOTS DEPURADORES', '¡EL VIGILANTE!'][e]}`); estAnt = e;
}

// ---------- sin zoom en el celular ----------
// Safari de iPhone ignora user-scalable=no: se bloquea el pellizco y el doble toque a mano
for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, e => e.preventDefault(), { passive: false });
document.addEventListener('touchmove', e => { if (e.touches.length > 1 || e.scale > 1) e.preventDefault(); }, { passive: false });
let ultToque = 0;
document.addEventListener('touchend', e => { const ahora = performance.now(); if (ahora - ultToque < 350 && !e.target.closest('#jugar')) e.preventDefault(); ultToque = ahora; }, { passive: false });
document.addEventListener('dblclick', e => e.preventDefault(), { passive: false });

// ---------- nivel de destrucción y BOMBA ----------
// Rompe cosas para subir de nivel; con el botón BOMBA (o la tecla R) explotas según tu nivel. El nivel 5 es ATÓMICO.
const NIVELES = [
  { n: 'SIN CARGA', pts: 0, c: '#5fd4ff' },
  { n: 'CHISPA', pts: 6, c: '#4dffa0', R: 8, D: .6, f: .15 },
  { n: 'GRANADA', pts: 18, c: '#ffe14d', R: 16, D: .9, f: .35 },
  { n: 'BOMBA', pts: 40, c: '#ff8a2b', R: 28, D: 1.3, f: .6 },
  { n: 'MEGABOMBA', pts: 70, c: '#ff2a2a', R: 45, D: 1.8, f: .9 },
  { n: '☢ ATÓMICO', pts: 110, c: '#c6ff1a' },
];
const TOPE = NIVELES[NIVELES.length - 1].pts;
let carga = 0, ptsPrev = 0, bloqueo = 0, nivelAnt = 0;
const nivelDe = c => { let i = 0; for (let k = 1; k < NIVELES.length; k++) if (c >= NIVELES[k].pts) i = k; return i; };
const colNivel = new THREE.Color(), colSig = new THREE.Color();
function actualizaNivel(t) {
  const i = nivelDe(carga), N = NIVELES[i], sig = NIVELES[i + 1];
  // el color avanza poco a poco hacia el del siguiente nivel; en ATÓMICO late
  const p = sig ? (carga - N.pts) / (sig.pts - N.pts) : 1;
  colNivel.set(N.c); if (sig) colNivel.lerp(colSig.set(sig.c), p * .5);
  const late = i === 5 ? .5 + .5 * Math.sin(t * 10) : 0;
  if (i === 5) colNivel.lerp(colSig.set('#ffffff'), late * .35);
  if (escondido) colNivel.lerp(colSig.set('#0b2a1e'), .7); // escondido: casi apagado
  if (lentoT > 0) colNivel.lerp(colSig.set('#ffc23d'), Math.min(1, lentoT / .9) * .85); // dorado mientras estás ralentizado
  yo.tono(colNivel, i * .12 + late * .6); for (const c of clones) if (c.u > 0) c.h.tono(colNivel, i * .12 + late * .6);
  if (i !== nivelAnt) { if (i > nivelAnt && i > 0) { aviso(`NIVEL ${i} · ${N.n}`); sonido.mira?.(true); } nivelAnt = i; }
  hNivelN.textContent = i ? `${i} · ${N.n}` : N.n; hNivelN.style.color = N.c;
  hNivelB.style.width = `${(carga / TOPE) * 100}%`; hNivelB.style.background = N.c;
  bBomba.style.borderColor = N.c; bBomba.style.background = i ? N.c + '40' : 'rgba(95,212,255,.12)';
  bBomba.classList.toggle('atom', i === 5); bBomba.innerHTML = i === 5 ? '☢' : `BOMBA<small>${i ? 'NIVEL ' + i : 'SIN CARGA'}</small>`; document.getElementById('bombaPC').textContent = i === 5 ? '☢ NUCLEAR' : i ? 'NIVEL ' + i : 'SIN CARGA';
}
function detonar() {
  if (!jugando || juego.pausa) return;
  const i = nivelDe(carga), N = NIVELES[i], y = ciudad.piso(P.x, P.z);
  if (i) { juego.evento('bomba', i, P); bit.decir(i === 5 ? 'atomico' : 'bomba'); }
  if (!i) { aviso('ROMPE COSAS PARA CARGAR LA BOMBA'); return; }
  if (i === 5) {
    const D = 3.4, r = ciudad.onda(P.x, P.z, y, 0, t, D, 0, .75);
    boom.nuclear(P.x, y, P.z, r.R, D); sonido.nuclear(); drones.onda(P.x, P.z, 1e9); ciudad.asustar(P.x, P.z, 1e9, t); temblor = 2.6; camBoom = 150; bloqueo = D + 2;
    aviso(`☢ EXPLOSIÓN ATÓMICA · ${r.n} DESTRUIDOS`);
  } else {
    const r = ciudad.onda(P.x, P.z, Math.min(P.y, y + 2) - 1.5, N.R, t, N.D, 6 + i * 6, 0, [9, 2, 3, 4, 5, 9][i]); // cada nivel rompe cosas más duras
    boom.explotar(P.x, y, P.z, N.R, N.D, N.f); sonido.explosion(N.f); drones.onda(P.x, P.z, N.R * 1.3); ciudad.asustar(P.x, P.z, N.R * 2.2, t); temblor = Math.max(temblor, .5 + N.f * 1.2);
    camBoom = Math.max(camBoom, N.f * N.f * 40); bloqueo = N.D + 1;
    aviso(`💥 ${N.n} · ${r.n} DESTRUIDO${r.n === 1 ? '' : 'S'}`);
  }
  carga = 0;
}
function aviso(txt) { hAviso.textContent = txt; hAviso.classList.add('ve'); avisoT = MOVIL ? 1.6 : 2.6; }
const cTmp = new THREE.Color(), dirSol = new THREE.Vector3(), DIR_LUNA = new THREE.Vector3(.45, .55, -.7).normalize().multiplyScalar(470);
function cielo(dt) {
  hora = (hora + dt / SEG_HORA) % 24;
  let i = 0; while (MOM[i + 1].h <= hora) i++;
  const a = MOM[i], b = MOM[i + 1], k = (hora - a.h) / (b.h - a.h), L = (x, y) => x + (y - x) * k;
  S.background.copy(a.bg).lerp(b.bg, k); S.fog.color.copy(S.background);
  hemi.color.copy(a.hs).lerp(b.hs, k); hemi.groundColor.copy(a.hg).lerp(b.hg, k); hemi.intensity = L(a.hi, b.hi);
  luna.color.copy(a.sc).lerp(b.sc, k); luna.intensity = L(a.si, b.si);
  R.toneMappingExposure = L(a.ex, b.ex); bloom.strength = L(a.bl, b.bl); densBase = L(a.d, b.d);
  const ti = boom.estado.tinte;
  if (ti > 0) { S.background.lerp(cTmp.set('#ff6a20'), ti * .75); S.fog.color.copy(S.background); R.toneMappingExposure += ti * .5; bloom.strength += ti * 1.2; }
  hFlash.style.opacity = Math.min(1, boom.estado.flash);
  const noche = L(a.n, b.n); ciudad.luz(noche);
  // el sol sale a las 6 por el este y se mete a las 18 por el oeste
  const ang = (hora - 6) / 12 * Math.PI, elev = Math.sin(ang);
  dirSol.set(-Math.cos(ang), Math.max(-.3, elev), .35).normalize();
  if (elev > 0) luna.position.copy(dirSol).multiplyScalar(150); else luna.position.set(-60, 120, -40);
  solM.visible = elev > -.08; solM.position.copy(cam.position).addScaledVector(dirSol, 470);
  solM.material.color.copy(a.sc).lerp(b.sc, k).lerp(cTmp.set('#fff6e0'), Math.max(0, elev));
  lunaM.visible = noche > .6; lunaM.position.copy(cam.position).add(DIR_LUNA);
  estrellas.position.copy(cam.position); estrellas.material.opacity = Math.max(0, noche - .3) / .7;
}
const yo = crearHolograma(S);
const multi = crearMulti({ S, aviso, alConstruir: (spec, quien, ya) => construir.remoto(spec, quien, ya), alRomper: k => ciudad.romperRemoto(k, t), mias: () => construir.mias(), ciudad }); // multijugador: salas por enlace (?sala=…)
ciudad.alRomper = k => multi.rompio(k); armarAjustes(); window.QWM = multi;
// DUPLICAR: tres clones del holograma (sin luz propia) que te siguen en formación
const clones = [[-2.4, -1.6], [2.4, -1.6], [0, -3.4]].map(([ox, oz]) => {
  const h = crearHolograma(S, { sinLuz: true }); h.raiz.visible = false; h.aparecer(0);
  return { h, ox, oz, x: 0, z: 0, y: 0, rumbo: 0, u: 0, meta: 0, vel: 0, modo: null, obj: null, tx: 0, tz: 0, tFin: 0, alto: 0, vyC: 0 };
});
// arranca en un cruce de calles cerca del centro
const P = new THREE.Vector3(-MITAD + 4 * PASO, 0, -MITAD + 4 * PASO);
let rumbo = Math.PI; // hacia dónde mira el holograma
let camYaw = Math.PI, camPitch = .32, camDist = 7.5, camBoom = 0; // camBoom: la cámara se aleja tras una explosión grande

function resize() { const w = innerWidth, h = innerHeight; R.setSize(w, h, false); comp.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

// ---------- controles ----------
const K = {};
const teclasPC = [...document.querySelectorAll('#teclasPC .t')];
const luzTecla = (code, on) => { for (const el of teclasPC) if (el.dataset.k.split(' ').includes(code)) el.classList.toggle('on', on); };
let quietoPCt = 0;
const despiertaPC = () => { quietoPCt = performance.now(); document.body.classList.remove('quietoPC'); };
setInterval(() => { if (!MOVIL && performance.now() - quietoPCt > 4000) document.body.classList.add('quietoPC'); }, 500);
addEventListener('keydown', e => {
  K[e.code] = true; if (e.code.startsWith('Arrow') || e.code === 'Space' || e.code === 'Tab') e.preventDefault();
  luzTecla(e.code, true); despiertaPC();
  if (e.code === 'Tab' && !e.repeat && jugando && !juego.pausa && !MOVIL && !ruedaAbierta) { ruedaPC = { x: 0, y: 0 }; abreRueda(true); }
  if (e.code === 'KeyH' && !e.repeat) document.body.classList.toggle('ayudaOn');
  if (e.repeat || !jugando || juego.pausa) return;
  if (e.code === 'KeyM') document.getElementById('sonido').textContent = sonido.alternar() ? 'SONIDO NO' : 'SONIDO SÍ';
  if (e.code === 'KeyB') modoBit();
  if (e.code === 'KeyT') hora = (hora + 1) % 24;
  if (e.code === 'KeyE') poder.boton(t);
  if ((e.code === 'Escape' || e.code === 'Backspace') && poder.activa) { poder.cancelar(true); aviso('✖ CANCELADO'); }
  if (e.code === 'KeyR') detonar();
  if (e.code === 'KeyG') construir.usar();
  if (/^Digit[1-6]$/.test(e.code)) cambiaPoder(+e.code[5] - 1);
  if (poder.modo.id === 'CONSTRUIR' && (e.code === 'KeyZ' || e.code === 'KeyX')) construir[e.code === 'KeyZ' ? 'anterior' : 'siguiente']();
  if (poder.modo.id === 'CONSTRUIR' && e.code === 'KeyC') construir.girar();
  if (poder.modo.id === 'CONSTRUIR' && e.code === 'KeyV') construir.acostar();
  if (e.code === 'KeyF') cambiaPoder(null);
});
addEventListener('keyup', e => { K[e.code] = false; luzTecla(e.code, false); if (e.code === 'Tab' && ruedaPC) { ruedaPC = null; cierraRueda(true); } });
addEventListener('mousedown', e => { if (!MOVIL) { luzTecla('Mouse' + e.button, true); despiertaPC(); } });
addEventListener('mouseup', e => { if (!MOVIL) luzTecla('Mouse' + e.button, false); });
addEventListener('blur', () => { for (const k in K) K[k] = false; for (const el of teclasPC) el.classList.remove('on'); if (ruedaPC) { ruedaPC = null; cierraRueda(false); } });

// cámara con el mouse SIN hacer clic: el mouse queda «atrapado» en el juego (como en los juegos de PC).
// Esc lo suelta; un clic en la pantalla lo vuelve a atrapar.
let raton = false, sinCandado = !cv.requestPointerLock;
// ⚙ AJUSTES: sensibilidad de la cámara (mouse, dedo y palanca), calidad y medidor de cuadros por segundo
let SENS = +(localStorage.getItem('qwerty-sens') || 1) || 1;
const atrapar = () => {
  if (MOVIL || !jugando || sinCandado || document.pointerLockElement === cv) return;
  try { const p = cv.requestPointerLock(); if (p && p.catch) p.catch(() => { sinCandado = true; }); } catch (e) { sinCandado = true; }
};
document.addEventListener('pointerlockerror', () => { sinCandado = true; });
cv.addEventListener('click', atrapar);
addEventListener('mousemove', e => {
  // con el mouse atrapado se mira libre; si el navegador no deja atraparlo, se mira moviendo el mouse normal
  if (MOVIL || !jugando || (!sinCandado && document.pointerLockElement !== cv)) return;
  raton = true; despiertaPC();
  if (ruedaPC) {
    ruedaPC.x += e.movementX; ruedaPC.y += e.movementY; const L = Math.hypot(ruedaPC.x, ruedaPC.y);
    if (L > 90) { ruedaPC.x *= 90 / L; ruedaPC.y *= 90 / L; }
    let sel = -1;
    if (L > 18) { const a = Math.atan2(ruedaPC.y, ruedaPC.x); let mejor = 9; opsRueda.forEach((o, i) => { const d = Math.abs(Math.atan2(Math.sin(a - o.a), Math.cos(a - o.a))); if (d < mejor) { mejor = d; sel = i; } }); }
    if (sel !== ruedaSel) { ruedaSel = sel; opsRueda.forEach((o, i) => o.el.classList.toggle('on', i === sel)); }
    return;
  }
  camYaw -= e.movementX * .0028 * SENS;
  camPitch = THREE.MathUtils.clamp(camPitch + e.movementY * .0022 * SENS, -1.55, 1.55); // de mirar el cielo a mirar el piso
});
const hRaton = document.getElementById('raton');
document.addEventListener('pointerlockchange', () => { hRaton.style.opacity = jugando && document.pointerLockElement !== cv ? 1 : 0;
  // ESC suelta el ratón (lo hace el navegador): si estabas apuntando un poder, también lo cancela
  if (document.pointerLockElement !== cv && poder.activa && !MOVIL) { poder.cancelar(true); aviso('✖ CANCELADO'); } });
// celular: botón ✖ para cancelar el disparo mientras apuntas
const bCancela = document.createElement('button'); bCancela.id = 'cancelaPoder'; bCancela.textContent = '✖ CANCELAR'; document.body.appendChild(bCancela);
bCancela.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (poder.activa) { poder.cancelar(true); aviso('✖ CANCELADO'); } });

// en celular: arrastrar con el dedo
let arr = null;
// mover la cámara con otro dedo funciona aunque estés usando el joystick (corriendo) o apuntando con la mira
cv.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' && (!arr || !arr.vivo)) arr = { x: e.clientX, y: e.clientY, id: e.pointerId, vivo: true }; });
addEventListener('pointermove', e => { if (!arr || e.pointerId !== arr.id) return; camYaw -= (e.clientX - arr.x) * .005 * SENS; camPitch = THREE.MathUtils.clamp(camPitch + (e.clientY - arr.y) * .004 * SENS, -1.55, 1.55); arr.x = e.clientX; arr.y = e.clientY; });
for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, e => { if (arr && e.pointerId === arr.id) arr = null; });
cv.addEventListener('wheel', e => { camDist = THREE.MathUtils.clamp(camDist + e.deltaY * .01, 3, 22); }, { passive: true });

// joystick de CÁMARA (celular): mantenlo inclinado y la cámara gira sola hacia ese lado
const camJoy = { activo: false, x: 0, y: 0, id: null };
const jc = document.getElementById('joyCam'), jcK = document.getElementById('joyCamK');
const mueveJoyCam = e => {
  const r = jc.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2);
  const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; }
  camJoy.x = x; camJoy.y = y; jcK.style.transform = `translate(calc(-50% + ${x * jc.offsetWidth * .32}px), calc(-50% + ${y * jc.offsetHeight * .32}px))`;
};
jc.addEventListener('pointerdown', e => { e.preventDefault(); camJoy.activo = true; camJoy.id = e.pointerId; jc.classList.add('activo'); try { jc.setPointerCapture(e.pointerId); } catch (_) {} mueveJoyCam(e); });
jc.addEventListener('pointermove', e => { if (camJoy.activo && e.pointerId === camJoy.id) mueveJoyCam(e); });
const sueltaJoyCam = e => { if (e.pointerId !== camJoy.id) return; camJoy.activo = false; camJoy.x = camJoy.y = 0; jc.classList.remove('activo'); jcK.style.transform = 'translate(-50%,-50%)'; };
jc.addEventListener('pointerup', sueltaJoyCam); jc.addEventListener('pointercancel', sueltaJoyCam);

// ERGONOMÍA MÓVIL: tamaño de los controles según la pantalla, respuesta al tocar y botones que se aclaran si no los usas
const ajustaK = () => document.documentElement.style.setProperty('--k', Math.min(1.3, Math.max(.9, Math.min(innerHeight / 340, innerWidth / 740))).toFixed(3));
ajustaK(); addEventListener('resize', ajustaK);
let ultDedoErg = 0;
addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') return; ultDedoErg = performance.now(); document.body.classList.remove('quieto');
  const b = e.target.closest?.('#brinco, .tb, #bCambia'); if (b) { b.classList.add('pulsado'); navigator.vibrate?.(6); } }, true);
const sueltaPulsado = e => { if (e.pointerType !== 'touch') return; for (const b of document.querySelectorAll('.pulsado')) b.classList.remove('pulsado'); };
addEventListener('pointerup', sueltaPulsado, true); addEventListener('pointercancel', sueltaPulsado, true);
setInterval(() => { if (MOVIL && performance.now() - ultDedoErg > 3000) document.body.classList.add('quieto'); }, 500);

// joystick táctil
const joy = { activo: false, x: 0, y: 0, id: null };
const jb = document.getElementById('joy'), jk = document.getElementById('joyk');
// joystick flotante (estándar de juegos móviles): toca en cualquier parte de la zona izquierda
// y la base aparece debajo de tu pulgar; al soltar regresa a su lugar de descanso.
const zj = document.getElementById('zonaJoy');
zj.addEventListener('pointerdown', e => {
  e.preventDefault(); if (joy.activo) return;
  const R = jb.offsetWidth / 2;
  jb.style.left = `${Math.min(Math.max(e.clientX - R, 4), innerWidth - 2 * R - 4)}px`;
  jb.style.top = `${Math.min(Math.max(e.clientY - R, 4), innerHeight - 2 * R - 4)}px`;
  jb.style.bottom = 'auto'; jb.classList.add('activo');
  joy.activo = true; joy.id = e.pointerId; try { zj.setPointerCapture(e.pointerId); } catch (_) {}
  mueveJoy(e);
});
zj.addEventListener('pointermove', e => { if (joy.activo && e.pointerId === joy.id) mueveJoy(e); });
const sueltaJoy = e => {
  if (e && e.pointerId !== joy.id) return;
  joy.activo = false; joy.x = joy.y = 0; jk.style.transform = 'translate(-50%,-50%)';
  jb.style.left = jb.style.top = jb.style.bottom = ''; jb.classList.remove('activo');
};
zj.addEventListener('pointerup', sueltaJoy); zj.addEventListener('pointercancel', sueltaJoy);
function mueveJoy(e) { const r = jb.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2); const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } joy.x = x; joy.y = y; jk.style.transform = `translate(calc(-50% + ${x * 38}px), calc(-50% + ${y * 38}px))`; }

// botones táctiles que funcionan como teclas mientras los mantienes presionados
for (const [id, tecla] of [['caer', 'KeyQ']]) {
  const b = document.getElementById(id);
  b.addEventListener('pointerdown', e => { e.preventDefault(); K[tecla] = true; b.classList.add('on'); (() => { try { b.setPointerCapture(e.pointerId); } catch (_) {} })(); });
  for (const ev of ['pointerup', 'pointercancel']) b.addEventListener(ev, () => { K[tecla] = false; b.classList.remove('on'); });
}
// botón MIRA: cada toque hace lo mismo que la tecla E (poner la mira / disparar).
// Si dejas el dedo presionado y lo deslizas, la cámara se mueve igual que arrastrando en la pantalla.
const bMira = document.getElementById('bMira');
let miraDedo = null;
// botón PODER (celular): tocar = usar · mantener = apuntar (arrastra para mover la cámara y suelta para usar)
// · deslizar rápido hacia arriba o abajo = cambiar de poder
bMira.addEventListener('pointerdown', e => {
  e.preventDefault(); if (!jugando) return;
  miraDedo = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t0: performance.now(), cambio: false };
  if (poder.modo.mira && !poder.activa) poder.boton(t); // pone la mira
  try { bMira.setPointerCapture(e.pointerId); } catch (_) {}
});
bMira.addEventListener('pointermove', e => {
  if (!miraDedo || e.pointerId !== miraDedo.id) return;
  const dy = e.clientY - miraDedo.y0;
  if (!miraDedo.cambio && performance.now() - miraDedo.t0 < 350 && Math.abs(dy) > 38 && Math.abs(dy) > Math.abs(e.clientX - miraDedo.x0) * 1.5) {
    miraDedo.cambio = true; poder.cancelar(); cambiaPoder(dy < 0 ? null : (MODOS.indexOf(poder.modo) + MODOS.length - 1) % MODOS.length); return;
  }
  if (miraDedo.cambio) return;
  camYaw -= (e.clientX - miraDedo.x) * .005 * SENS; camPitch = THREE.MathUtils.clamp(camPitch + (e.clientY - miraDedo.y) * .004 * SENS, -1.55, 1.55);
  miraDedo.x = e.clientX; miraDedo.y = e.clientY;
});
bMira.addEventListener('pointerup', e => {
  if (!miraDedo || e.pointerId !== miraDedo.id) return;
  const d = miraDedo; miraDedo = null; if (!jugando || d.cambio) return;
  if (!poder.modo.mira) { poder.boton(t); return; } // gigante / duplicar: al instante
  if (poder.activa) usarPoder(performance.now() - d.t0 < 250); // toque rápido: usa lo que esté al centro
});
bMira.addEventListener('pointercancel', e => { if (miraDedo && e.pointerId === miraDedo.id) { miraDedo = null; poder.cancelar(); } });
// usar el poder con mira: si la acabas de poner, espera un cuadro para que encuentre el objetivo
function usarPoder(recien) { if (recien) requestAnimationFrame(() => requestAnimationFrame(() => { if (poder.activa) poder.boton(t); })); else poder.boton(t); }
// computadora: clic izquierdo = usar poder · clic derecho (mantener) = apuntar
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('mousedown', e => {
  if (MOVIL || !jugando || juego.pausa || (!sinCandado && document.pointerLockElement !== cv)) return; // el primer clic solo atrapa el mouse
  if (e.button === 2) { if (poder.modo.mira && !poder.activa) poder.boton(t); }
  else if (e.button === 0) { hPunto.classList.remove('dispara'); void hPunto.offsetWidth; hPunto.classList.add('dispara'); setTimeout(() => hPunto.classList.remove('dispara'), 140); if (!poder.modo.mira) poder.boton(t); else if (poder.activa) poder.boton(t); else { poder.boton(t); usarPoder(true); } }
});
cv.addEventListener('mouseup', e => { if (e.button === 2 && poder.activa && !MOVIL) poder.cancelar(); });
document.getElementById('bHora').addEventListener('click', () => { hora = (hora + 1) % 24; });
document.getElementById('bSonido').addEventListener('click', e => { e.currentTarget.textContent = sonido.alternar() ? '🔇' : '🔊'; });

// pantalla completa y horizontal (Android y tabletas; en iPhone: «Agregar a pantalla de inicio»)
function pantallaCompleta() {
  const d = document.documentElement, pide = d.requestFullscreen || d.webkitRequestFullscreen;
  if (!pide || document.fullscreenElement || document.webkitFullscreenElement) return;
  try { const p = pide.call(d, { navigationUI: 'hide' }); if (p && p.then) p.then(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => {}); } catch (e) {}
}
// botón ⛶: entra o sale de pantalla completa. En iPhone el navegador no lo permite (solo desde
// «Agregar a pantalla de inicio») y ya instalado como app no hace falta: ahí el botón se oculta.
const bPant = document.getElementById('bPantalla');
const puedeCompleta = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
const comoApp = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
if (!puedeCompleta || comoApp) { bPant.remove(); document.body.classList.add('sinPant'); }
else bPant.addEventListener('click', () => {
  if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
  else pantallaCompleta();
});

// botón SALTAR en celular (dejarlo presionado = salto más alto)
const bb = document.getElementById('brinco');
bb.addEventListener('pointerdown', e => { e.preventDefault(); K.Space = true; (() => { try { bb.setPointerCapture(e.pointerId); } catch (_) {} })(); });
for (const ev of ['pointerup', 'pointercancel']) bb.addEventListener(ev, () => { K.Space = false; });

// mundo sin orillas: al dar la vuelta se recorre todo lo que va contigo (cámara, clones, drones, lo que manejas)
function desplazar(dx, dz) {
  P.x += dx; P.z += dz; camPos.x += dx; camPos.z += dz; cam.position.x += dx; cam.position.z += dz;
  for (const c of clones) { c.x += dx; c.z += dz; if (c.tx !== undefined) { c.tx += dx; c.tz += dz; } }
  drones.desplazar(dx, dz); construir.desplazar(dx, dz);
}
// ---------- colisiones ----------
function choca(x, z) {
  // un edificio solo estorba si vas más abajo que su azotea
  // gigante también choca con lo que no pudo romper (antes se subía a las azoteas)
  const m = .45 + (esc > 1.2 ? esc * .3 : 0);
  for (const c of ciudad.cajas) if (!c.off && P.y < c.techo - .05 && !(c.base && P.y + 1.7 * esc < c.base) && Math.abs(envD(x - c.x)) < c.hw + m && Math.abs(envD(z - c.z)) < c.hd + m && !(esc < 2 && ciudad.enTunel(c, x, z, .4))) return true;
  return Math.abs(x) > ciudad.limite || Math.abs(z) > ciudad.limite;
}

// ---------- minimapa tipo radar ----------
// Centrado en ti y girando con la cámara: ARRIBA del mapa = hacia donde miras. Flecha roja = hacia donde camina el holograma.
// Las letras N / E / S / O se mueven por la orilla para que siempre sepas la dirección.
const mm = document.getElementById('mapa'), mx = mm.getContext('2d'), hRumbo = document.getElementById('rumboTxt');
const dirCam = new THREE.Vector3();
const VISTA = 120; // metros desde el centro hasta la orilla del mapa
const CM = { distrito: '56,189,248', centro: '170,225,255', industrial: '52,211,153', obra: '255,70,70' };
const PUNTOS = ['NORTE', 'NORESTE', 'ESTE', 'SURESTE', 'SUR', 'SUROESTE', 'OESTE', 'NOROESTE'];
function minimapa() {
  const W = mm.width, C = W / 2, R = C - 4, esc = R / VISTA;
  cam.getWorldDirection(dirCam);                        // hacia donde mira la cámara de verdad
  const giro = -Math.PI / 2 - Math.atan2(dirCam.z, dirCam.x);
  const cg = Math.cos(giro), sg = Math.sin(giro);
  const aPant = (dx, dz) => [C + (dx * cg - dz * sg) * esc, C + (dx * sg + dz * cg) * esc];
  mx.clearRect(0, 0, W, W);
  mx.save(); mx.beginPath(); mx.arc(C, C, R, 0, 7); mx.clip();
  mx.fillStyle = 'rgba(5,8,13,.9)'; mx.fillRect(0, 0, W, W);
  mx.save(); mx.translate(C, C); mx.rotate(giro); mx.scale(esc, esc); mx.translate(-P.x, -P.z);
  // mundo sin orillas: la ciudad sigue en todas direcciones (cada cosa se dibuja en su copia más cercana a ti)
  mx.fillStyle = 'rgba(14,22,32,.95)'; mx.fillRect(P.x - 400, P.z - 400, 800, 800);
  for (const z of ciudad.manzanas) if (z.zona === 'parque') { const x = cerca(z.cx, P.x), y = cerca(z.cz, P.z); mx.fillStyle = 'rgba(52,211,153,.3)'; mx.fillRect(x - 13, y - 13, 26, 26); }
  for (const b of ciudad.edificios) {
    const x = cerca(b.x, P.x), y = cerca(b.z, P.z);
    if (Math.abs(x - P.x) > VISTA * 1.5 || Math.abs(y - P.z) > VISTA * 1.5) continue;
    mx.fillStyle = b.roto ? 'rgba(255,120,60,.25)' : `rgba(${CM[b.zona]},${.3 + b.u * .5})`;
    mx.fillRect(x - b.w / 2, y - b.d / 2, b.w, b.d);
  }
  for (const f of ciudad.refugios) { // refugios: puertas verdes
    const x = cerca(f.x, P.x), y = cerca(f.z, P.z);
    if (f.b.obj.roto) continue; if (Math.abs(x - P.x) > VISTA * 1.4 || Math.abs(y - P.z) > VISTA * 1.4) continue;
    mx.fillStyle = '#4dffa0'; mx.fillRect(x - 3, y - 3, 6, 6);
  }
  mx.restore();
  // cono de visión (lo que ve la cámara)
  const cono = mx.createRadialGradient(C, C, 4, C, C, R * .9); cono.addColorStop(0, 'rgba(127,220,255,.35)'); cono.addColorStop(1, 'rgba(127,220,255,0)');
  mx.fillStyle = cono; mx.beginPath(); mx.moveTo(C, C); mx.arc(C, C, R * .9, -Math.PI / 2 - .55, -Math.PI / 2 + .55); mx.closePath(); mx.fill();
  mx.restore();
  // portales: anillo del color de su pareja (gris si está solo); si está lejos, una marca en la orilla que apunta hacia él
  for (const o of construir.hechos) {
    if (o.tipo !== 'PORTAL' || o.roto) continue;
    let [x, y] = aPant(envD(o.x - P.x), envD(o.z - P.z)); const dx = x - C, dy = y - C, dist = Math.hypot(dx, dy), col = o.pareja ? o.color : '#8C96A3';
    mx.save(); mx.shadowColor = col; mx.shadowBlur = 10;
    if (dist < R - 22) {
      mx.fillStyle = 'rgba(5,8,13,.9)'; mx.beginPath(); mx.arc(x, y, 19, 0, 7); mx.fill();
      mx.strokeStyle = col; mx.lineWidth = 7; mx.beginPath(); mx.arc(x, y, 14, 0, 7); mx.stroke();
      mx.fillStyle = col; mx.globalAlpha = .55; mx.beginPath(); mx.arc(x, y, 9, 0, 7); mx.fill();
    } else {
      const k = (R - 22) / dist; x = C + dx * k; y = C + dy * k;
      mx.translate(x, y); mx.rotate(Math.atan2(dy, dx));
      mx.fillStyle = col; mx.strokeStyle = '#fff'; mx.lineWidth = 3;
      mx.beginPath(); mx.moveTo(18, 0); mx.lineTo(-10, 14); mx.lineTo(-10, -14); mx.closePath(); mx.fill(); mx.stroke();
    }
    mx.restore();
  }
  // los demás jugadores de la sala: punto de su color con su inicial y una flechita hacia donde van; lejos, flecha en la orilla
  for (const o of multi.otrosPos) {
    let [x, y] = aPant(envD(o.x - P.x), envD(o.z - P.z)); const dx = x - C, dy = y - C, dist = Math.hypot(dx, dy);
    mx.save(); mx.shadowColor = o.col; mx.shadowBlur = 12;
    if (dist < R - 24) {
      const [qx, qy] = aPant(envD(o.x - P.x) + Math.sin(o.r) * 3, envD(o.z - P.z) + Math.cos(o.r) * 3);
      mx.save(); mx.translate(x, y); mx.rotate(Math.atan2(qy - y, qx - x));
      mx.fillStyle = o.col; mx.beginPath(); mx.moveTo(25, 0); mx.lineTo(13, 8); mx.lineTo(13, -8); mx.closePath(); mx.fill(); mx.restore();
      mx.fillStyle = o.col; mx.strokeStyle = '#fff'; mx.lineWidth = 3; mx.beginPath(); mx.arc(x, y, 13, 0, 7); mx.fill(); mx.stroke();
      mx.shadowBlur = 0; mx.fillStyle = '#05080d'; mx.font = '900 15px Montserrat'; mx.textAlign = 'center'; mx.textBaseline = 'middle'; mx.fillText((o.n || 'J')[0], x, y + 1);
    } else {
      const k = (R - 24) / dist; x = C + dx * k; y = C + dy * k;
      mx.translate(x, y); mx.rotate(Math.atan2(dy, dx));
      mx.fillStyle = o.col; mx.strokeStyle = '#fff'; mx.lineWidth = 3;
      mx.beginPath(); mx.arc(-4, 0, 11, 0, 7); mx.fill(); mx.stroke();
      mx.beginPath(); mx.moveTo(18, 0); mx.lineTo(6, 8); mx.lineTo(6, -8); mx.closePath(); mx.fill();
    }
    mx.restore();
  }
  // aro y puntos cardinales (norte = -z)
  mx.strokeStyle = 'rgba(127,220,255,.7)'; mx.lineWidth = 3; mx.beginPath(); mx.arc(C, C, R, 0, 7); mx.stroke();
  for (const [l, dx, dz, col] of [['N', 0, -1, '#FF4A4A'], ['E', 1, 0, '#E7E8EA'], ['S', 0, 1, '#E7E8EA'], ['O', -1, 0, '#E7E8EA']]) {
    const x = C + (dx * cg - dz * sg) * (R - 20), y = C + (dx * sg + dz * cg) * (R - 20);
    mx.fillStyle = 'rgba(5,8,13,.85)'; mx.beginPath(); mx.arc(x, y, 17, 0, 7); mx.fill();
    mx.strokeStyle = col; mx.lineWidth = 2; mx.stroke();
    mx.fillStyle = col; mx.font = '900 20px Montserrat'; mx.textAlign = 'center'; mx.textBaseline = 'middle'; mx.fillText(l, x, y + 1);
  }
  // tú: flecha grande hacia donde camina el holograma
  const [px, py] = aPant(Math.sin(rumbo), Math.cos(rumbo)), ang = Math.atan2(py - C, px - C);
  mx.save(); mx.translate(C, C); mx.rotate(ang + Math.PI / 2);
  mx.shadowColor = '#FF3A3A'; mx.shadowBlur = 14; mx.fillStyle = '#FF3A3A'; mx.strokeStyle = '#fff'; mx.lineWidth = 2.5;
  mx.beginPath(); mx.moveTo(0, -20); mx.lineTo(14, 14); mx.lineTo(0, 6); mx.lineTo(-14, 14); mx.closePath(); mx.fill(); mx.stroke(); mx.restore();
  // texto: hacia dónde vas
  const grados = ((Math.atan2(Math.sin(rumbo), -Math.cos(rumbo)) * 180 / Math.PI) + 360) % 360; // 0 = norte, 90 = este
  hRumbo.textContent = 'VAS AL ' + PUNTOS[Math.round(grados / 45) % 8];
}

// ---------- HUD ----------
const hNivelN = document.getElementById('nivelN'), hNivelB = document.getElementById('nivelB'), bBomba = document.getElementById('bBomba');
bBomba.addEventListener('pointerdown', e => { e.preventDefault(); detonar(); });
document.getElementById('bPoder').addEventListener('pointerdown', e => { e.preventDefault(); if (jugando) cambiaPoder(null); });
const hHora = document.getElementById('hora'), hDist = document.getElementById('dist'), hZona = document.getElementById('zona'), hVel = document.getElementById('vel');
let recorrido = 0;

// ---------- ciclo ----------
let jugando = false, t = 0, last = performance.now(), velAct = 0;
// salto: mientras más tiempo dejes presionado ESPACIO, más alto saltas
// presionado = sigues subiendo sin límite (va acelerando hasta 18 m/s); al soltar, caes
const SALTO = { v0: 9.5, g: 30, empuje: 34, subeMax: 26, caeMax: 55, caida: 26, techo: 160 }; // salto ágil; caída con gravedad real (antes flotaba despacio)
let vyPortal = 0, tPortal = -9, impulso = 0; // impulso: lo que ganas corriendo sin parar (sin tope)
let vy = 0, enPiso = true, sostenido = 0, espacioAntes = false, aterriza = 0, altMax = 0, ultimoSalto = 0;
const PLANEO = 3.2; // al soltar Espacio en el aire bajas flotando a esta velocidad (Q = bajar rápido)
let temblor = 0, pasoF = 0;
// estela de luz al correr (como la pared de luz de una moto): roja, al 70 %, con pared + banda ancha
const EST = { max: 160, vida: 1.4, pts: [] };
const estelaG = new THREE.BufferGeometry();
estelaG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(EST.max * 2 * 3), 3));
estelaG.setAttribute('color', new THREE.BufferAttribute(new Float32Array(EST.max * 2 * 4), 4));
{ const idx = []; for (let i = 0; i < EST.max - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } estelaG.setIndex(idx); }
const estela = new THREE.Mesh(estelaG, new THREE.MeshBasicMaterial({ color: '#ff2a2a', vertexColors: true, transparent: true, opacity: .7, side: THREE.DoubleSide, depthWrite: false }));
estela.frustumCulled = false; S.add(estela);
const bandaG = new THREE.BufferGeometry();
bandaG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(EST.max * 2 * 3), 3));
bandaG.setAttribute('color', new THREE.BufferAttribute(new Float32Array(EST.max * 2 * 4), 4));
bandaG.setIndex(estelaG.getIndex());
const banda = new THREE.Mesh(bandaG, estela.material); banda.frustumCulled = false; S.add(banda);
function actualizaEstela(corriendo) {
  const pts = EST.pts, ult = pts[0];
  if (corriendo && (!ult || Math.hypot(P.x - ult.x, P.z - ult.z, P.y - ult.y) > .35)) { pts.unshift({ x: P.x, y: P.y, z: P.z, t }); if (pts.length > EST.max) pts.pop(); }
  while (pts.length && t - pts[pts.length - 1].t > EST.vida) pts.pop();
  const pos = estelaG.attributes.position.array, col = estelaG.attributes.color.array, n = pts.length;
  const bp = bandaG.attributes.position.array, bc = bandaG.attributes.color.array, AN = .32; // media anchura de la banda
  for (let i = 0; i < n; i++) {
    const q = i === 0 ? { x: P.x, y: P.y, z: P.z, t } : pts[i];
    const a = Math.max(0, 1 - (t - pts[i].t) / EST.vida) * (1 - i / EST.max);
    pos.set([q.x, q.y + .1, q.z, q.x, q.y + 1.25, q.z], i * 6);
    col.set([1, 1, 1, a, 1, 1, 1, a * .45], i * 8);
    // dirección del camino en este punto → perpendicular para la banda
    const o = pts[Math.min(n - 1, i + 1)], dx = q.x - o.x, dz = q.z - o.z, L = Math.hypot(dx, dz) || 1, px = -dz / L * AN, pz = dx / L * AN;
    bp.set([q.x + px, q.y + .7, q.z + pz, q.x - px, q.y + .7, q.z - pz], i * 6);
    bc.set([1, 1, 1, a * .8, 1, 1, 1, a * .8], i * 8);
  }
  estelaG.attributes.position.needsUpdate = estelaG.attributes.color.needsUpdate = true;
  bandaG.attributes.position.needsUpdate = bandaG.attributes.color.needsUpdate = true;
  estelaG.setDrawRange(0, Math.max(0, n - 1) * 6); bandaG.setDrawRange(0, Math.max(0, n - 1) * 6);
}
const hSalto = document.getElementById('salto');
const camPos = new THREE.Vector3(), mira = new THREE.Vector3(), apunta = new THREE.Vector3(); let camY = 0, inclina = 0, ddS = 7.5, tapanAntes = new Set(), camSalta = false, kaHold = 0, activaAntes = false;
let aparece = 0, lento = 1; // lento: velocidad del mundo (1 = normal) // el holograma también se materializa con partículas al empezar
// la historia (intro de ~20 s) sale la primera vez; después, con el botón HISTORIA de la portada
const intro = crearIntro({ sonido });
function empezar() { document.body.classList.add('jugando'); jugando = true; aparece = .001; atrapar(); setTimeout(() => bit.decir(juego.progreso.partidas ? 'regreso' : 'inicio', null, true), 1200); }
document.getElementById('jugar').onclick = () => {
  if (MOVIL) pantallaCompleta(); sonido.iniciar(); document.getElementById('inicio').classList.add('fuera');
  if (intro.vista) empezar(); else intro.mostrar(empezar);
};
document.getElementById('historia').onclick = () => { if (MOVIL) pantallaCompleta(); sonido.iniciar(); document.getElementById('inicio').classList.add('fuera'); intro.mostrar(empezar); };

function loop(now) {
  // con la mira puesta todo va en cámara lenta (20 %) hasta que disparas; la cámara y la mira siguen a velocidad normal
  const dtR = Math.min(.05, (now - last) / 1000); last = now;
  lento += ((ruedaAbierta ? .08 : poder.activa ? .2 : 1) - lento) * Math.min(1, dtR * 8); // la rueda de poderes casi congela el mundo
  document.body.classList.toggle('lento', lento < .7);
  if (hitStop > 0) hitStop -= dtR;
  const dt = (juego.pausa || hitStop > 0) ? 0 : dtR * lento; t += dt;
  // entrada
  let ix = 0, iz = 0;
  if (jugando && !juego.pausa) {
    if (K.KeyW || K.ArrowUp) iz += 1; if (K.KeyS || K.ArrowDown) iz -= 1;
    if (K.KeyA || K.ArrowLeft) ix -= 1; if (K.KeyD || K.ArrowRight) ix += 1;
    if (joy.activo) { ix += joy.x; iz -= joy.y; }
  }
  // manejando el auto o en la grúa: el joystick y las teclas mueven el vehículo, no al holograma
  const asiento = jugando && !juego.pausa ? construir.control(dt, t, Math.max(-1, Math.min(1, ix)), Math.max(-1, Math.min(1, iz)), !!K.Space, !!K.KeyQ, !!(K.ShiftLeft || K.ShiftRight || (joy.activo && Math.hypot(joy.x, joy.y) > .9))) : null;
  if (construir.usando) { ix = 0; iz = 0; }
  const m = Math.min(1, Math.hypot(ix, iz));
  // tres velocidades: caminar · correr (Shift) · TURBO (Command, mucho más rápido)
  // dos velocidades: caminar · correr con Shift (empieza en 86 km/h y sigue acelerando mientras no pares: sin tope)
  const corre = jugando && (K.ShiftLeft || K.ShiftRight || (joy.activo && Math.hypot(joy.x, joy.y) > .9));
  const turbo = corre;
  if (lentoT > 0) lentoT -= dtR;
  // láser dorado: te frena de golpe al 35 % y en ~2 s se te pasa poco a poco
  const freno = 1 - .65 * Math.min(1, Math.max(0, lentoT) / .9);
  if (jugando && corre && m > .5 && velAct > 20) impulso += dtR * 6; // +21 km/h cada segundo que sigues corriendo
  else impulso = Math.max(0, impulso - dtR * 40);                    // si sueltas o paras, lo pierdes rápido
  const velMeta = m * (corre ? 24 + impulso : 4.2) * (1 + (esc - 1) * .25) * freno; // gigante: pasos más largos
  velAct += (velMeta - velAct) * Math.min(1, dt * (corre ? 4 : 8));
  // EMBESTIDA: corre 2 s a toda velocidad sin parar y se carga (fuerza 3); se pierde si te detienes o chocas con algo más duro
  if (jugando && corre && velAct > 18 && enPiso) {
    if (!emb) { embCarga = Math.min(1, embCarga + dtR / 2); if (embCarga >= 1) { emb = true; aviso('⚡ EMBESTIDA'); bit.decir('embestida'); sonido.efecto?.('gigante'); temblor = Math.max(temblor, .3); } }
  } else if (!(emb && !enPiso)) { emb = false; embCarga = Math.max(0, embCarga - dtR * 1.5); }
  // barra grande y explicada: aparece en cuanto corres
  hEmb.classList.toggle('ve', jugando && (embCarga > .02 || (corre && velAct > 8))); hEmb.classList.toggle('lista', emb); hEmbB.style.width = (embCarga * 100).toFixed(0) + '%';
  const txtEmb = MOVIL ? (emb ? '⚡ EMBESTIDA LISTA' : embCarga > .02 ? 'NO PARES · ' + Math.round(embCarga * 100) + ' %' : 'CORRE SIN PARAR = EMBESTIDA')
    : emb ? '⚡ EMBESTIDA LISTA · ROMPE EDIFICIOS BAJOS' : embCarga > .02 ? 'NO PARES… CARGANDO EMBESTIDA ' + Math.round(embCarga * 100) + ' %' : 'CORRE SIN PARAR PARA CARGAR LA EMBESTIDA';
  if (hEmbT.textContent !== txtEmb) hEmbT.textContent = txtEmb;
  // cámara: se abre el ángulo y sube un poco con la velocidad (sensación de rapidez)
  const fovMeta = Math.min(105, 58 + Math.max(0, velAct - 8.5) * .9);
  const enObra = poder.modo.id === 'CONSTRUIR' && poder.activa;
  if (activaAntes && !poder.activa) kaHold = .5; activaAntes = poder.activa; if (kaHold > 0) kaHold -= dtR;
  const kaMeta = poder.activa ? (enObra ? .45 : 1) : kaHold > 0 ? ka : 0;
  ka += (kaMeta - ka) * Math.min(1, dtR * (kaMeta > ka ? 8 : 3.2));
  const fovMeta2 = fovMeta - 14 * ka;
  if (Math.abs(cam.fov - fovMeta2) > .05) { cam.fov += (fovMeta2 - cam.fov) * Math.min(1, dtR * 6); cam.updateProjectionMatrix(); }
  if (m > .05) {
    // dirección relativa a la cámara
    const ang = Math.atan2(-ix, iz) + camYaw + Math.PI;
    let d = ang - rumbo; d = Math.atan2(Math.sin(d), Math.cos(d)); rumbo += d * Math.min(1, dt * 10);
  }
  if (velAct > .01) {
    const dx = Math.sin(rumbo) * velAct * dt, dz = Math.cos(rumbo) * velAct * dt;
    // DUREZA vs IMPACTO: solo rompes lo que tu fuerza supera
    //   correr 1 · correr a tope 2 · EMBESTIDA 3 · gigante +2
    const fuerza = (emb ? 3 : corre && velAct > 12 ? (velAct > 18 ? 2 : 1) : 0) + (esc > 2 ? 2 : 0);
    if (fuerza > 0 && (velAct > 12 || esc > 2)) {
      const g = esc > 2, fx = P.x + Math.sin(rumbo) * (g ? esc * .35 : .9), fz = P.z + Math.cos(rumbo) * (g ? esc * .35 : .9);
      if (ciudad.romper(fx, fz, P.y, g ? esc * .5 : 1.1, t, g ? esc * 1.9 : 1.8, fuerza)) { sonido.destruye(g || emb ? .6 : .45); temblor = Math.max(temblor, g || emb ? .5 : .35); }
      const duro = ciudad.romper.duro;
      // chocaste con algo demasiado duro: rebotas
      // algo apenas más duro (un auto sin ir a tope): solo te frena, sin rebote
      if (duro && velAct > 12 && ciudad.dureza(duro) <= 2) { velAct += (6 - velAct) * Math.min(1, dt * 3); } // un auto: te frena suave
      else if (duro && velAct > 12 && t > reboteT) {
        reboteT = t + .6; emb = false; embCarga = 0; impulso = 0; // sin empujón ni frenazo: solo chispas leves (lo otro mareaba)
        for (let k = 0; k < 7; k++) ciudad.fx.lanzar(fx + (Math.random() - .5) * 1.5, P.y + .5 + Math.random() * 1.8, fz + (Math.random() - .5) * 1.5, 0, 0, 0, false, true);
        const d = ciudad.dureza(duro), nec = d - (esc > 2 ? 2 : 0); sonido.choque?.(d);
        if (performance.now() - avisoDuroT > 2500) { avisoDuroT = performance.now(); bit.decir(d >= 5 ? 'duro5' : 'duro', d); aviso(`🛡 ${duro.tipo} · DUREZA ${d} — ${nec <= 2 ? 'CORRE A TODA VELOCIDAD' : nec <= 3 ? 'CARGA LA EMBESTIDA' : nec <= 4 ? 'CAE DESDE MUY ALTO O HAZTE GIGANTE' : 'HAZTE GIGANTE O USA LA BOMBA'}`); }
      }
    }
    // a mucha velocidad avanza en pasos cortos para no atravesar paredes
    const pasos = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 1.2)); let bx = false, bz = false;
    for (let k = 0; k < pasos; k++) {
      bx = choca(P.x + dx / pasos, P.z); bz = choca(P.x, P.z + dz / pasos);
      if (!bx) P.x += dx / pasos; if (!bz) P.z += dz / pasos;
      if (bx && bz) break;
    }
    if (bx && bz) { velAct += (0 - velAct) * Math.min(1, dt * 3); impulso = 0; } // contra una pared: frena suave, sin saltos
    recorrido += Math.hypot(dx, dz);
  }
  // la cámara se va colocando detrás del holograma cuando caminas
  if (camJoy.activo) { // joystick de cámara: velocidad según qué tanto lo inclinas (suave al centro, rápido en la orilla)
    const k = v => Math.sign(v) * Math.max(0, Math.abs(v) - .12) ** 1.5;
    camYaw -= k(camJoy.x) * 3.2 * SENS * dtR; camPitch = THREE.MathUtils.clamp(camPitch + k(camJoy.y) * 1.8 * SENS * dtR, -1.55, 1.55);
  }
  if (m > .05 && !arr && !miraDedo && !raton && !camJoy.activo) { let d = rumbo + Math.PI - camYaw; d = Math.atan2(Math.sin(d), Math.cos(d)); camYaw += d * dt * 1.2; }
  if (!jugando) camYaw += dt * .15;

  // MUNDO SIN ORILLAS: si cruzas la orilla apareces del otro lado (todo lo que va contigo se recorre igual)
  { const dx = envC(P.x) - P.x, dz = envC(P.z) - P.z; if (dx || dz) desplazar(dx, dz); }
  const suelo = ciudad.pisoEn(P.x, P.z, P.y + .5);
  const espacio = jugando && !!K.Space && !construir.usando;
  if (espacio && !espacioAntes && enPiso) { vy = SALTO.v0; enPiso = false; sostenido = 0; altMax = P.y; sonido.salto(); }
  const espacioSuelto = !espacio && espacioAntes; espacioAntes = espacio;
  if (!construir.usando && enPiso && suelo < P.y - .35) { enPiso = false; vy = 0; altMax = P.y; } // caminaste fuera de una azotea
  const rapido = jugando && K.KeyQ && !construir.usando; let planea = false;
  if (asiento) {
    P.set(asiento.x, asiento.y, asiento.z); vy = 0; enPiso = true; altMax = P.y; velAct = Math.abs(asiento.vel);
    let d = asiento.rumbo - rumbo; d = Math.atan2(Math.sin(d), Math.cos(d)); rumbo += d * Math.min(1, dtR * 8);
    if (!camJoy.activo && !arr && (Math.abs(asiento.vel) > 2 || asiento.lejos > 10)) { let e = rumbo + Math.PI - camYaw; e = Math.atan2(Math.sin(e), Math.cos(e)); camYaw += e * Math.min(1, dtR * (asiento.lejos > 10 ? 1.5 : 2.2)); }
  } else if (construir.usando) { vy = 0; } else if (!enPiso) {
    if (espacio) vy = Math.min(SALTO.subeMax, Math.max(vy, 0) + SALTO.empuje * dt);
    else {
      // soltar Espacio corta la subida (salto corto si apenas tocas); luego cae con gravedad y más rápido al bajar
      if (vy > 4 && espacioSuelto) vy *= .55;
      // sin tope de velocidad al caer: mientras más caes, más rápido vas (los portales no la frenan)
      if (rapido) vy = vy - SALTO.g * 2.4 * dt;   // Q: en picada
      else vy = vy - SALTO.g * (vy < 0 ? 1.35 : 1) * dt;
      planea = !rapido && vy < -6;
    }
    P.y = Math.min(SALTO.techo, P.y + vy * dt); altMax = Math.max(altMax, P.y);
    if (P.y <= suelo && vy <= 0 && construir.portalEn(P.x, P.z, suelo)) {
      // caíste en un portal acostado: no es un aterrizaje, guardas tu velocidad para salir por el otro
      vyPortal = vy; tPortal = t; P.y = suelo; vy = 0; enPiso = true; altMax = P.y;
    } else if (P.y <= suelo && vy <= 0) {
      const caida = altMax - suelo, fuerza = Math.min(1, Math.max(caida / 45, -vy / 30));
      aterriza = Math.min(1, .3 + Math.min(-vy, 30) * .025); P.y = suelo; vy = 0; enPiso = true; ultimoSalto = altMax;
      if (caida > 2.5 && rapido) {
        // caída con Q: un golpe al aterrizar, siempre pequeño (la destrucción grande ahora es la BOMBA)
        const f = Math.min(.2, caida / 120), R = Math.min(10, 4 + caida * .3), D = .5;
        const fC = (caida < 15 ? 2 : caida < 40 ? 3 : 4) + (esc > 2 ? 2 : 0); // más alto = más fuerza
        const r = ciudad.onda(P.x, P.z, suelo - 1.5, R, t, D, 3, 0, fC);
        if (caida >= 40) { temblor = Math.max(temblor, .9); }
        boom.explotar(P.x, suelo, P.z, R, D, f); sonido.explosion(f); temblor = Math.max(temblor, .45 + f);
        if (r.n) aviso(`💥 ${r.n} DESTRUIDO${r.n > 1 ? 'S' : ''}`);
      } else if (caida > 2.5) { boom.impacto(P.x, suelo, P.z, fuerza); sonido.aterriza(fuerza); temblor = Math.max(temblor, fuerza * .25); }
    }
  } else P.y += (suelo - P.y) * Math.min(1, dt * 14);
  S.fog.density = densBase / (1 + P.y / 35); // desde arriba se ve más lejos
  // RENDIMIENTO: no se dibuja lo que la niebla ya tapa por completo (antes se dibujaba hasta 600 m)
  { const lejos = Math.min(600, Math.max(170, 2.6 / S.fog.density + Math.hypot(camPos.x - P.x, camPos.z - P.z, camPos.y - P.y) * .6));
    if (Math.abs(lejos - cam.far) > 4) { cam.far = lejos; cam.updateProjectionMatrix(); } }
  boom.update(dt);
  poder.update(t, dtR);
  // apuntando: el holograma voltea hacia donde apunta la mira
  if (poder.activa) { let d = camYaw + Math.PI - rumbo; d = Math.atan2(Math.sin(d), Math.cos(d)); rumbo += d * Math.min(1, dtR * 8); }
  // nivel de destrucción: lo que rompes carga la BOMBA (lo que rompe la propia bomba no cuenta)
  const dp = ciudad.stats.pts - ptsPrev; ptsPrev = ciudad.stats.pts;
  const dn = ciudad.stats.n - nPrev, de = ciudad.stats.edif - ePrev; nPrev = ciudad.stats.n; ePrev = ciudad.stats.edif;
  if (dp > 0 && jugando) { juego.evento('rompe', { pts: dp, n: dn, e: de }, P); if (de > 0 && bloqueo <= 0) hitStop = Math.max(hitStop, .05); }
  if (bloqueo > 0) bloqueo -= dt; else if (dp > 0 && jugando) carga = Math.min(TOPE, carga + dp);
  if (jugando) drones.calor(dp);
  // ¿estás en un refugio? (metido en el cuarto escondido de un edificio)
  const refAntes = escondido; escondido = false;
  let adentro = null;
  if (jugando && esc < 2) for (const f of ciudad.refugios) if (f.vivo && ciudad.enTunel(f.caja, P.x, P.z) && ciudad.fondoTunel(f.tunel, P.x, P.z) > -.2) { adentro = f; escondido = ciudad.fondoTunel(f.tunel, P.x, P.z) > .9; break; }
  // el edificio donde estás se vuelve transparente para que veas a tu personaje adentro
  if (adentro !== refVisto) {
    if (refVisto) { const m = refVisto.b.mat; m.transparent = false; m.opacity = 1; m.depthWrite = true; m.needsUpdate = true; refVisto.hueco.visible = true; }
    if (adentro) { const m = adentro.b.mat; m.transparent = true; m.opacity = .22; m.depthWrite = false; m.needsUpdate = true; adentro.hueco.visible = false; }
    refVisto = adentro;
  }
  if (escondido && !refAntes) aviso(drones.lista.length ? '🚪 ESCONDIDO · NO TE VEN' : '🚪 REFUGIO · AQUÍ NO TE VEN');
  drones.update(t, dt, { P, esc, camYaw, jugando: jugando && aparece >= 1, escondido, alGolpe: golpe, ralentiza: s => { if (!window.QW_INMORTAL) { if (lentoT <= 0) { aviso('⚠ RALENTIZADO'); bit.decir('dorado'); } lentoT = Math.max(lentoT, 2.2); velAct *= .4; } }, sacude: v => { temblor = Math.max(temblor, v); } });
  // energía: gigante y clones la gastan; se recarga sola cuando no usas ninguno
  const gasto = (escMeta > 1 ? 8 : 0) + (clones[0].meta ? 6 : 0);
  if (gasto) { energia -= gasto * dt; tGasto = t; if (energia <= 0) { energia = 0; if (escMeta > 1) alternarGigante(); if (clones[0].meta) alternarClones(); aviso('⚡ SIN ENERGÍA'); } }
  else if (t - tGasto > 1.5) energia = Math.min(100, energia + 7 * dt);
  if (t - tGolpe > 5) vida = Math.min(100, vida + 4 * dt);
  hDano.style.opacity = Math.max(0, +hDano.style.opacity - dtR * 2.5);
  actualizaBarras();
  actualizaNivel(t);
  if (avisoT > 0 && (avisoT -= dtR) <= 0) hAviso.classList.remove('ve');
  // pasos digitales (al ritmo de las piernas del holograma) y viento al correr
  if (enPiso && velAct > .6) { const antes = Math.floor(pasoF / Math.PI); pasoF += dt * (corre ? 17 : 7.5); if (Math.floor(pasoF / Math.PI) !== antes) { if (esc > 3) { sonido.efecto('pisada'); temblor = Math.max(temblor, .45); } else sonido.paso(corre); } }
  actualizaEstela(corre && velAct > 8);
  sonido.velocidad(velAct + (enPiso ? 0 : Math.abs(vy) * .6), !enPiso);
  aterriza = Math.max(0, aterriza - dt * 4);
  esc += (escMeta - esc) * Math.min(1, dtR * 3); if (Math.abs(escMeta - esc) < .01) esc = escMeta;
  yo.raiz.visible = !construir.usando;
  yo.raiz.position.copy(P); yo.raiz.rotation.y = rumbo; yo.raiz.scale.setScalar(esc);
  if (aparece > 0 && aparece < 1) {
    aparece = Math.min(1, aparece + dt / 1.3);
    for (let k = 0; k < 6; k++) { const h = Math.random() * 1.9; ciudad.fx.lanzar(P.x + (Math.random() - .5) * .5, P.y + h, P.z + (Math.random() - .5) * .3, 0, 0, 0, false, false); }
  }
  yo.aparecer(jugando ? aparece : 0);
  const sal = { turbo, aire: !enPiso, vy, alto: P.y - suelo, aterriza, planea };
  yo.update(t, dt, velAct / esc, corre, sal);
  multi.update(t, dt, { jugando, x: P.x, y: P.y, z: P.z, r: rumbo, v: velAct, c: corre, a: !enPiso, vy, al: P.y - suelo, e: esc, h: poder.apunte() });
  actualizaClones(t, dt, corre, sal);
  // ciudad viva: dónde estás, cuánto miedo das (tu nivel de destrucción o ser gigante) y qué estorba a los autos
  const V = ciudad.vida; V.x = P.x; V.z = P.z; V.obst.length = 0;
  V.miedoR = !jugando ? 0 : esc > 2 ? 38 : [0, 0, 8, 14, 20, 30][nivelDe(carga)];
  if (jugando) {
    V.obst.push({ x: P.x, z: P.z, r: .5 * esc, tu: true });
    for (const c of clones) if (c.u > .5) V.obst.push({ x: c.x, z: c.z, r: .5 * esc, tu: true });
    for (const d of drones.lista) if (d.tipo === 'ROBOT') V.obst.push({ x: d.x, z: d.z, r: .8, tu: false });
    for (const q of multi.otrosPos) V.obst.push({ x: q.x, z: q.z, r: .5 * q.e, tu: false }); // los autos también frenan por los demás jugadores
  }
  ciudad.update(t, dt, P, jugando ? (o, d) => sonido.construye(o.h, d) : null);
  cielo(dt);

  // cámara en tercera persona, sin atravesar edificios
  const altCam = Math.max(0, P.y - ciudad.piso(P.x, P.z) - 5); // los saltos chicos no mueven el zoom ni la inclinación
  // desde arriba la cámara se inclina hacia abajo. Antes se prendía de golpe al cruzar el horizonte (salto);
  // ahora entra poco a poco según hacia dónde miras y se suaviza en el tiempo
  const mezcla = THREE.MathUtils.smoothstep(camPitch, -.35, .45);
  inclina += (Math.min(.75, altCam / 70) * mezcla - inclina) * Math.min(1, dtR * 3);
  const pitchTot = Math.min(1.55, camPitch + inclina);
  // si miras hacia arriba, la cámara no se mete bajo el piso: se queda a ras y levanta la vista
  const kb = Math.min(1, camBoom / 60); // tras la nuclear la cámara se aleja y mira el hongo
  const pitch = THREE.MathUtils.lerp(Math.max(-.08, pitchTot), .1, kb), alzar = Math.max(0, -.08 - pitchTot);
  // tras una explosión grande la cámara se aleja; en cuanto te mueves (flechas, WASD o joystick) regresa rápido a la vista normal
  if (camBoom > 0) camBoom = (m > .05 || K.Space) ? Math.max(0, camBoom - camBoom * Math.min(1, dtR * 4) - dtR * 15) : Math.max(0, camBoom - dtR * (camBoom > 60 ? 4 : 9));
  const dist = THREE.MathUtils.lerp((jugando ? camDist : 14) + Math.min(14, altCam * .12), 5, ka) + camBoom + (esc - 1) * 3.4 + (asiento ? asiento.lejos : 0) + (enObra ? Math.min(22, construir.plano.h * .45 + construir.plano.w * .4) : 0); // construyendo: se ve el plano completo
  // en un salto chico la cámara sube solo la mitad (el horizonte no brinca); al volar alto sigue al personaje
  const sobre = Math.max(0, P.y - suelo), yMeta = suelo + (sobre < 5 ? sobre * .45 : sobre - 2.75 * Math.max(0, 1 - (sobre - 5) / 5));
  camY += (yMeta - camY) * Math.min(1, dtR * (sobre < 5 ? 7 : 5));
  mira.set(P.x, 1.5 * esc + camY + kb * 55 + (MOVIL ? 0 : 1.2 * esc * (1 - ka)), P.z);
  let dd = dist;
  for (let k = 1; k <= 12; k++) { const f = k / 12 * dist; const x = P.x - Math.sin(camYaw + Math.PI) * Math.cos(pitch) * f, z = P.z - Math.cos(camYaw + Math.PI) * Math.cos(pitch) * f; const y = 1.5 * esc + camY + Math.sin(pitch) * f;
    if (esc < 2 && y < 80 && ciudad.cajas.some(c => !c.off && !(refVisto && c === refVisto.caja) && Math.abs(envD(x - c.x)) < c.w - .2 && Math.abs(envD(z - c.z)) < c.d - .2 && y < c.techo + .3 && (c.hw > 1.5 || c.hd > 1.5) && !(c.base && y < c.base) && !(c.dueno && c.dueno.corte != null))) { dd = Math.max(1.6, f - .8); break; } }
  ddS += (dd - ddS) * Math.min(1, dtR * (dd < ddS ? 10 : 2.5)); dd = ddS;
  const objetivo = new THREE.Vector3(P.x - Math.sin(camYaw + Math.PI) * Math.cos(pitch) * dd, 1.5 * esc + camY + Math.sin(pitch) * dd, P.z - Math.cos(camYaw + Math.PI) * Math.cos(pitch) * dd);
  objetivo.y = Math.max(objetivo.y, ciudad.piso(objetivo.x, objetivo.z) + .35);
  if (ka > .001) { objetivo.x += Math.cos(camYaw + Math.PI) * 1.5 * ka; objetivo.z -= Math.sin(camYaw + Math.PI) * 1.5 * ka; } // sobre el hombro derecho
  // al teletransportarte la cámara salta contigo (antes cruzaba la ciudad atravesando edificios)
  if (camSalta) { camSalta = false; camY = yMeta; camPos.copy(objetivo); }
  camPos.lerp(objetivo, t < .1 ? 1 : Math.min(1, dtR * 6)); cam.position.copy(camPos);
  // de gigante, los edificios que quedan entre la cámara y tú se vuelven transparentes (si no, te tapan)
  const tapan = new Set(); // los que tapan ahora; tapanAntes = los que se están desvaneciendo o volviendo
  if (esc > 2 && jugando) for (const b of ciudad.edificios) {
    if (b.roto || b.u < .5 || (refVisto && refVisto.b === b) || Math.abs(envD(b.x - P.x)) > 80 || Math.abs(envD(b.z - P.z)) > 80) continue;
    for (let k = 1; k <= 10; k++) { const f = k / 11, x = camPos.x + (P.x - camPos.x) * f, z = camPos.z + (P.z - camPos.z) * f, y = camPos.y + (P.y + 4 * esc - camPos.y) * f;
      if (y < b.h && Math.abs(envD(x - b.x)) < b.w / 2 && Math.abs(envD(z - b.z)) < b.d / 2) { tapan.add(b); break; } }
  }
  for (const b of tapan) tapanAntes.add(b);
  for (const b of tapanAntes) { b.velo = Math.max(0, Math.min(1, (b.velo || 0) + (tapan.has(b) ? dtR * 4 : -dtR * 2.5))); if (!b.velo) tapanAntes.delete(b); }
  if (alzar > 0) {
    const dx = mira.x - camPos.x, dz = mira.z - camPos.z, h = Math.hypot(dx, dz) || 1;
    const el = Math.min(1.55, Math.atan2(mira.y - camPos.y, h) + alzar);
    cam.lookAt(camPos.x + dx / h * Math.cos(el), camPos.y + Math.sin(el), camPos.z + dz / h * Math.cos(el));
  } else cam.lookAt(mira);
  if (ka > .001) {
    // apuntando: la cámara mira hacia el frente (el mouse sube y baja la mira) y el centro de la pantalla es la mira
    const el = THREE.MathUtils.clamp(.22 - camPitch * 1.1, -1.2, 1.2), f = camYaw + Math.PI;
    apunta.set(camPos.x + Math.sin(f) * Math.cos(el) * 60, camPos.y + Math.sin(el) * 60, camPos.z + Math.cos(f) * Math.cos(el) * 60);
    cam.lookAt(mira.clone().lerp(apunta, ka));
  }
  if (temblor > .001) { const a = Math.min(1, temblor) ** 2 * .22; cam.position.x += (Math.random() - .5) * a; cam.position.y += (Math.random() - .5) * a; cam.rotation.z += (Math.random() - .5) * a * .02; temblor = Math.max(0, temblor - dtR * (temblor > 1 ? .55 : 1.6)); }

  // HUD
  hDist.textContent = recorrido.toFixed(0).padStart(4, '0') + ' m';
  hSalto.textContent = P.y.toFixed(1) + ' m';
  hVel.textContent = (Math.hypot(velAct, enPiso ? 0 : vy) * 3.6).toFixed(0).padStart(2, '0') + ' km/h'; // cayendo cuenta también la caída
  const cx = Math.floor((P.x + MITAD) / PASO), cz = Math.floor((P.z + MITAD) / PASO);
  hZona.textContent = `SECTOR ${String.fromCharCode(65 + cx)}-${cz + 1} · ${NOMBRE_ZONA[ciudad.zonaEn(P.x, P.z)]}`;
  hHora.textContent = String(Math.floor(hora)).padStart(2, '0') + ':' + String(Math.floor(hora % 1 * 60)).padStart(2, '0');
  minimapa();
  juego.update(t, dtR, { P, t, jugando, estrellas: drones.estrellas, escondido, recorrido, vel: velAct, poder: MODOS.indexOf(poder.modo),
    usoPoder: poder.activa || escMeta > 1 || !!clones[0].meta, nivel: nivelDe(carga), vida, energia, gigante: esc > 2 });
  sonido.ritmo?.(jugando && !juego.pausa ? drones.estrellas : 0);
  calidad.update(dtR);
  const enConstruir = jugando && !juego.pausa && poder.modo.id === 'CONSTRUIR';
  if (document.body.classList.contains('obra') !== enConstruir) document.body.classList.toggle('obra', enConstruir);
  if (document.body.classList.contains('usando') !== !!construir.usando) document.body.classList.toggle('usando', !!construir.usando); // en celular los materiales solo se ven al construir
  construir.mostrar(enConstruir && !construir.usando); construir.apunta(enConstruir && poder.activa && !construir.usando);
  construir.update(dtR, P, jugando && !juego.pausa && aparece >= 1);
  const veCancela = MOVIL && jugando && poder.activa; if (bCancela.classList.contains('ve') !== veCancela) bCancela.classList.toggle('ve', veCancela);
  bit.update(dtR, { P, esc, jugando: jugando && aparece >= 1, pausa: juego.pausa, estrellas: drones.estrellas, escondido, gigante: esc > 2, vel: velAct, apuntando: ka > .3 || poder.activa, calidad: calidad.nivel, rumbo });
  hPunto.classList.toggle('oculto', ruedaAbierta || hMiraG.classList.contains('ve')); // con la mira grande o la rueda, el punto se esconde
  comp.render();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// para pruebas desde la consola
// BIT platicador o callado (solo misiones y avisos importantes): tecla B, o el botón en resultados
function modoBit() { const on = bit.alternar(); document.querySelectorAll('.bitModo').forEach(b => b.textContent = on ? 'BIT: COMENTA TODO' : 'BIT: SOLO LO IMPORTANTE'); aviso(on ? '🤖 BIT COMENTA TODO' : '🤖 BIT SOLO HABLA LO IMPORTANTE'); }
document.querySelectorAll('.bitModo').forEach(b => { b.textContent = bit.platicador ? 'BIT: COMENTA TODO' : 'BIT: SOLO LO IMPORTANTE'; b.addEventListener('click', modoBit); });
window.QW = { P, bit, construir, ciudad, R, S, comp, cam, clones, drones, juego, calidad, poder, get t() { return t; }, set hora(v) { hora = v; }, get camBoom() { return camBoom; }, get rumbo() { return rumbo; }, set camPitch(v) { camPitch = v; }, descomponer(o) { poder.forzar(o, t); }, set camBoom(v) { camBoom = v; } };
