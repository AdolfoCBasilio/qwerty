// QWERTY — prototipo 0.1: un holograma camina por una ciudad digital (estilo El Ingeniero Basilio).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { crearCiudad, MITAD, PASO, CALLE, NOMBRE_ZONA } from './ciudad.js';
import { crearSonido } from './sonido.js';
import { crearHolograma } from './holograma.js';

const cv = document.getElementById('gl');
// celular / tableta: pantalla táctil → controles en pantalla y calidad más ligera
const MOVIL = matchMedia('(pointer: coarse)').matches;
const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true });
R.setPixelRatio(Math.min(devicePixelRatio, MOVIL ? 1.25 : 2));
R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
const S = new THREE.Scene();
S.background = new THREE.Color('#03060b');
S.fog = new THREE.FogExp2('#03060b', .0115);
S.environment = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), .04).texture;
S.add(new THREE.HemisphereLight('#3a5a80', '#05070a', .6));
const hemi = S.children[S.children.length - 1];
const luna = new THREE.DirectionalLight('#9cc8ff', .7); luna.position.set(-60, 120, -40); S.add(luna);
// sol, luna y estrellas (se mueven con la cámara, siempre al fondo)
const solM = new THREE.Mesh(new THREE.SphereGeometry(16, 24, 16), new THREE.MeshBasicMaterial({ color: '#fff3d6', fog: false }));
const lunaM = new THREE.Mesh(new THREE.SphereGeometry(9, 24, 16), new THREE.MeshBasicMaterial({ color: '#cfe3ff', fog: false }));
S.add(solM, lunaM);
const estG = new THREE.BufferGeometry(); { const a = []; for (let i = 0; i < 1500; i++) { const u = Math.random() * 2 - 1, f = Math.random() * 6.283, y = Math.abs(u); const rr = Math.sqrt(1 - u * u); a.push(Math.cos(f) * rr * 480, y * 480 + 10, Math.sin(f) * rr * 480); } estG.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); }
const estrellas = new THREE.Points(estG, new THREE.PointsMaterial({ color: '#dfefff', size: 1.6, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false }));
S.add(estrellas);

const cam = new THREE.PerspectiveCamera(58, 1, .1, 600);
const comp = new EffectComposer(R);
comp.addPass(new RenderPass(S, cam));
const bloom = new UnrealBloomPass(new THREE.Vector2(MOVIL ? 256 : 512, MOVIL ? 256 : 512), .75, .5, .72); comp.addPass(bloom);
comp.addPass(new OutputPass());

const ciudad = crearCiudad(S, { ligero: MOVIL });
const sonido = crearSonido();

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
const cTmp = new THREE.Color(), dirSol = new THREE.Vector3(), DIR_LUNA = new THREE.Vector3(.45, .55, -.7).normalize().multiplyScalar(470);
function cielo(dt) {
  hora = (hora + dt / SEG_HORA) % 24;
  let i = 0; while (MOM[i + 1].h <= hora) i++;
  const a = MOM[i], b = MOM[i + 1], k = (hora - a.h) / (b.h - a.h), L = (x, y) => x + (y - x) * k;
  S.background.copy(a.bg).lerp(b.bg, k); S.fog.color.copy(S.background);
  hemi.color.copy(a.hs).lerp(b.hs, k); hemi.groundColor.copy(a.hg).lerp(b.hg, k); hemi.intensity = L(a.hi, b.hi);
  luna.color.copy(a.sc).lerp(b.sc, k); luna.intensity = L(a.si, b.si);
  R.toneMappingExposure = L(a.ex, b.ex); bloom.strength = L(a.bl, b.bl); densBase = L(a.d, b.d);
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
// arranca en un cruce de calles cerca del centro
const P = new THREE.Vector3(-MITAD + 4 * PASO, 0, -MITAD + 4 * PASO);
let rumbo = Math.PI; // hacia dónde mira el holograma
let camYaw = Math.PI, camPitch = .32, camDist = 7.5;

function resize() { const w = innerWidth, h = innerHeight; R.setSize(w, h, false); comp.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

// ---------- controles ----------
const K = {};
addEventListener('keydown', e => {
  K[e.code] = true; if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
  if (e.repeat || !jugando) return;
  if (e.code === 'KeyM') document.getElementById('sonido').textContent = sonido.alternar() ? 'SONIDO NO' : 'SONIDO SÍ';
  if (e.code === 'KeyT') hora = (hora + 1) % 24;
});
addEventListener('keyup', e => { K[e.code] = false; });
addEventListener('blur', () => { for (const k in K) K[k] = false; });

// cámara con el mouse SIN hacer clic: el mouse queda «atrapado» en el juego (como en los juegos de PC).
// Esc lo suelta; un clic en la pantalla lo vuelve a atrapar.
let raton = false, sinCandado = !cv.requestPointerLock;
const atrapar = () => {
  if (MOVIL || !jugando || sinCandado || document.pointerLockElement === cv) return;
  try { const p = cv.requestPointerLock(); if (p && p.catch) p.catch(() => { sinCandado = true; }); } catch (e) { sinCandado = true; }
};
document.addEventListener('pointerlockerror', () => { sinCandado = true; });
cv.addEventListener('click', atrapar);
addEventListener('mousemove', e => {
  // con el mouse atrapado se mira libre; si el navegador no deja atraparlo, se mira moviendo el mouse normal
  if (MOVIL || !jugando || (!sinCandado && document.pointerLockElement !== cv)) return;
  raton = true;
  camYaw -= e.movementX * .0028;
  camPitch = THREE.MathUtils.clamp(camPitch + e.movementY * .0022, -1.55, 1.55); // de mirar el cielo a mirar el piso
});
const hRaton = document.getElementById('raton');
document.addEventListener('pointerlockchange', () => { hRaton.style.opacity = jugando && document.pointerLockElement !== cv ? 1 : 0; });

// en celular: arrastrar con el dedo
let arr = null;
cv.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' && !joy.activo) arr = { x: e.clientX, y: e.clientY, id: e.pointerId }; });
addEventListener('pointermove', e => { if (!arr || e.pointerId !== arr.id) return; camYaw -= (e.clientX - arr.x) * .005; camPitch = THREE.MathUtils.clamp(camPitch + (e.clientY - arr.y) * .004, -1.55, 1.55); arr.x = e.clientX; arr.y = e.clientY; });
addEventListener('pointerup', e => { if (arr && e.pointerId === arr.id) arr = null; });
cv.addEventListener('wheel', e => { camDist = THREE.MathUtils.clamp(camDist + e.deltaY * .01, 3, 22); }, { passive: true });

// joystick táctil
const joy = { activo: false, x: 0, y: 0, id: null };
const jb = document.getElementById('joy'), jk = document.getElementById('joyk');
jb.addEventListener('pointerdown', e => { joy.activo = true; joy.id = e.pointerId; (() => { try { jb.setPointerCapture(e.pointerId); } catch (_) {} })(); mueveJoy(e); });
jb.addEventListener('pointermove', e => { if (joy.activo && e.pointerId === joy.id) mueveJoy(e); });
const sueltaJoy = () => { joy.activo = false; joy.x = joy.y = 0; jk.style.transform = 'translate(-50%,-50%)'; };
jb.addEventListener('pointerup', sueltaJoy); jb.addEventListener('pointercancel', sueltaJoy);
function mueveJoy(e) { const r = jb.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2); const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } joy.x = x; joy.y = y; jk.style.transform = `translate(calc(-50% + ${x * 38}px), calc(-50% + ${y * 38}px))`; }

// botones táctiles que funcionan como teclas mientras los mantienes presionados
for (const [id, tecla] of [['correr', 'ShiftLeft'], ['caer', 'KeyQ']]) {
  const b = document.getElementById(id);
  b.addEventListener('pointerdown', e => { e.preventDefault(); K[tecla] = true; b.classList.add('on'); (() => { try { b.setPointerCapture(e.pointerId); } catch (_) {} })(); });
  for (const ev of ['pointerup', 'pointercancel']) b.addEventListener(ev, () => { K[tecla] = false; b.classList.remove('on'); });
}
document.getElementById('bHora').addEventListener('click', () => { hora = (hora + 1) % 24; });
document.getElementById('bSonido').addEventListener('click', e => { e.currentTarget.textContent = sonido.alternar() ? '🔇' : '🔊'; });

// pantalla completa y horizontal (Android y tabletas; en iPhone: «Agregar a pantalla de inicio»)
function pantallaCompleta() {
  const d = document.documentElement, pide = d.requestFullscreen || d.webkitRequestFullscreen;
  if (!pide || document.fullscreenElement || document.webkitFullscreenElement) return;
  try { const p = pide.call(d, { navigationUI: 'hide' }); if (p && p.then) p.then(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => {}); } catch (e) {}
}
document.getElementById('bPantalla').addEventListener('click', pantallaCompleta);

// botón SALTAR en celular (dejarlo presionado = salto más alto)
const bb = document.getElementById('brinco');
bb.addEventListener('pointerdown', e => { e.preventDefault(); K.Space = true; (() => { try { bb.setPointerCapture(e.pointerId); } catch (_) {} })(); });
for (const ev of ['pointerup', 'pointercancel']) bb.addEventListener(ev, () => { K.Space = false; });

// ---------- colisiones ----------
function choca(x, z) {
  // un edificio solo estorba si vas más abajo que su azotea
  for (const c of ciudad.cajas) if (!c.off && P.y < c.techo - .05 && Math.abs(x - c.x) < c.hw + .45 && Math.abs(z - c.z) < c.hd + .45) return true;
  return Math.abs(x) > ciudad.limite || Math.abs(z) > ciudad.limite;
}

// ---------- minimapa ----------
const mm = document.getElementById('mapa'), mx = mm.getContext('2d');
function minimapa() {
  const W = mm.width, esc = W / (MITAD * 2); const a = (x) => (x + MITAD) * esc;
  mx.fillStyle = 'rgba(5,8,13,.92)'; mx.fillRect(0, 0, W, W);
  for (const z of ciudad.manzanas) if (z.zona === 'parque') { mx.fillStyle = 'rgba(52,211,153,.28)'; mx.fillRect(a(z.cx - 13), a(z.cz - 13), 26 * esc, 26 * esc); }
  const CM = { distrito: '56,189,248', centro: '170,225,255', industrial: '52,211,153', obra: '255,70,70' };
  for (const b of ciudad.edificios) { mx.fillStyle = `rgba(${CM[b.zona]},${.2 + b.u * .45})`; mx.fillRect(a(b.x - b.w / 2), a(b.z - b.d / 2), b.w * esc, b.d * esc); }
  mx.strokeStyle = 'rgba(56,189,248,.5)'; mx.lineWidth = 1; mx.beginPath(); mx.arc(a(P.x), a(P.z), 90 * esc, 0, 7); mx.stroke();
  mx.save(); mx.translate(a(P.x), a(P.z)); mx.rotate(-rumbo + Math.PI); mx.fillStyle = '#FF3A3A';
  mx.beginPath(); mx.moveTo(0, -7); mx.lineTo(5, 5); mx.lineTo(0, 2); mx.lineTo(-5, 5); mx.closePath(); mx.fill(); mx.restore();
}

// ---------- HUD ----------
const hHora = document.getElementById('hora'), hDist = document.getElementById('dist'), hZona = document.getElementById('zona'), hVel = document.getElementById('vel');
let recorrido = 0;

// ---------- ciclo ----------
let jugando = false, t = 0, last = performance.now(), velAct = 0;
// salto: mientras más tiempo dejes presionado ESPACIO, más alto saltas
// presionado = sigues subiendo sin límite (va acelerando hasta 18 m/s); al soltar, caes
const SALTO = { v0: 5.8, g: 26, empuje: 14, subeMax: 18, caeMax: 32, techo: 160 };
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
// onda de impacto al aterrizar
const ondas = [];
const ondaM = new THREE.MeshBasicMaterial({ color: '#7fdcff', transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
function onda(x, y, z, fuerza) {
  const m = new THREE.Mesh(new THREE.RingGeometry(.85, 1, 64), ondaM.clone()); m.rotation.x = -Math.PI / 2; m.position.set(x, y + .06, z); S.add(m);
  ondas.push({ m, t: 0, R: 4 + fuerza * 16 });
  const n = 30 + fuerza * 150;
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, rr = Math.random() * 1.2; ciudad.fx.lanzar(x + Math.cos(a) * rr, y + .1, z + Math.sin(a) * rr, 0, 0, 0, Math.random() < .15, true); }
}
const hSalto = document.getElementById('salto');
const camPos = new THREE.Vector3(), mira = new THREE.Vector3(); let camY = 0;
let aparece = 0; // el holograma también se materializa con partículas al empezar
document.getElementById('jugar').onclick = () => { if (MOVIL) pantallaCompleta(); document.getElementById('inicio').classList.add('fuera'); document.body.classList.add('jugando'); jugando = true; aparece = .001; atrapar(); sonido.iniciar(); };

function loop(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt;
  // entrada
  let ix = 0, iz = 0;
  if (jugando) {
    if (K.KeyW || K.ArrowUp) iz += 1; if (K.KeyS || K.ArrowDown) iz -= 1;
    if (K.KeyA || K.ArrowLeft) ix -= 1; if (K.KeyD || K.ArrowRight) ix += 1;
    if (joy.activo) { ix += joy.x; iz -= joy.y; }
  }
  const m = Math.min(1, Math.hypot(ix, iz));
  // tres velocidades: caminar · correr (Shift) · TURBO (Command, mucho más rápido)
  // dos velocidades: caminar · correr con Shift (rápido: 86 km/h)
  const corre = jugando && (K.ShiftLeft || K.ShiftRight || (joy.activo && Math.hypot(joy.x, joy.y) > .9));
  const turbo = corre;
  const velMeta = m * (corre ? 24 : 4.2);
  velAct += (velMeta - velAct) * Math.min(1, dt * (corre ? 4 : 8));
  // cámara: se abre el ángulo y sube un poco con la velocidad (sensación de rapidez)
  const fovMeta = 58 + Math.max(0, velAct - 8.5) * .9;
  if (Math.abs(cam.fov - fovMeta) > .05) { cam.fov += (fovMeta - cam.fov) * Math.min(1, dt * 4); cam.updateProjectionMatrix(); }
  if (m > .05) {
    // dirección relativa a la cámara
    const ang = Math.atan2(-ix, iz) + camYaw + Math.PI;
    let d = ang - rumbo; d = Math.atan2(Math.sin(d), Math.cos(d)); rumbo += d * Math.min(1, dt * 10);
  }
  if (velAct > .01) {
    const dx = Math.sin(rumbo) * velAct * dt, dz = Math.cos(rumbo) * velAct * dt;
    // corriendo rápido destrozas todo lo que tengas enfrente
    if (corre && velAct > 12 && ciudad.romper(P.x + Math.sin(rumbo) * .9, P.z + Math.cos(rumbo) * .9, P.y, 1.1, t)) { sonido.destruye(.45); temblor = Math.max(temblor, .35); }
    if (!choca(P.x + dx, P.z)) P.x += dx; if (!choca(P.x, P.z + dz)) P.z += dz;
    recorrido += Math.hypot(dx, dz);
  }
  // la cámara se va colocando detrás del holograma cuando caminas
  if (m > .05 && !arr && !raton) { let d = rumbo + Math.PI - camYaw; d = Math.atan2(Math.sin(d), Math.cos(d)); camYaw += d * dt * 1.2; }
  if (!jugando) camYaw += dt * .15;

  const suelo = ciudad.pisoEn(P.x, P.z);
  const espacio = jugando && !!K.Space;
  if (espacio && !espacioAntes && enPiso) { vy = SALTO.v0; enPiso = false; sostenido = 0; altMax = P.y; sonido.salto(); }
  espacioAntes = espacio;
  if (enPiso && suelo < P.y - .35) { enPiso = false; vy = 0; altMax = P.y; } // caminaste fuera de una azotea
  const rapido = jugando && K.KeyQ; let planea = false;
  if (!enPiso) {
    if (espacio) vy = Math.min(SALTO.subeMax, Math.max(vy, 0) + SALTO.empuje * dt);
    else {
      if (vy > 2.2) vy = 2.2;
      if (rapido) vy = Math.max(-SALTO.caeMax, vy - SALTO.g * 1.6 * dt);
      // planear: sin Q, la caída se frena hasta flotar despacio
      else if (vy > -PLANEO) vy = Math.max(-PLANEO, vy - SALTO.g * dt);
      else vy += (-PLANEO - vy) * Math.min(1, dt * 4);
      planea = !rapido && vy < 0;
    }
    P.y = Math.min(SALTO.techo, P.y + vy * dt); altMax = Math.max(altMax, P.y);
    if (P.y <= suelo && vy <= 0) {
      const caida = altMax - suelo, fuerza = Math.min(1, Math.max(caida / 45, -vy / 30));
      aterriza = Math.min(1, .3 + Math.min(-vy, 30) * .025); P.y = suelo; vy = 0; enPiso = true; ultimoSalto = altMax;
      if (caida > 2.5) {
        // con Q, la onda expansiva destruye todo lo que alcanza
        const f = rapido ? Math.max(.5, fuerza) : fuerza;
        onda(P.x, suelo, P.z, f); sonido.aterriza(f); temblor = Math.max(temblor, f * .9);
        if (rapido && ciudad.romper(P.x, P.z, suelo - 1.5, 4 + f * 16, t, 3)) sonido.destruye(1);
      }
    }
  } else P.y += (suelo - P.y) * Math.min(1, dt * 14);
  S.fog.density = densBase / (1 + P.y / 35); // desde arriba se ve más lejos
  // pasos digitales (al ritmo de las piernas del holograma) y viento al correr
  if (enPiso && velAct > .6) { const antes = Math.floor(pasoF / Math.PI); pasoF += dt * (corre ? 17 : 7.5); if (Math.floor(pasoF / Math.PI) !== antes) sonido.paso(corre); }
  actualizaEstela(corre && velAct > 8);
  sonido.velocidad(velAct + (enPiso ? 0 : Math.abs(vy) * .6), !enPiso);
  for (let i = ondas.length - 1; i >= 0; i--) { const o = ondas[i]; o.t += dt / .8; const e = 1 - (1 - o.t) ** 3; o.m.scale.setScalar(.2 + e * o.R); o.m.material.opacity = .9 * (1 - o.t);
    if (o.t >= 1) { S.remove(o.m); o.m.material.dispose(); o.m.geometry.dispose(); ondas.splice(i, 1); } }
  aterriza = Math.max(0, aterriza - dt * 4);
  yo.raiz.position.copy(P); yo.raiz.rotation.y = rumbo;
  if (aparece > 0 && aparece < 1) {
    aparece = Math.min(1, aparece + dt / 1.3);
    for (let k = 0; k < 6; k++) { const h = Math.random() * 1.9; ciudad.fx.lanzar(P.x + (Math.random() - .5) * .5, P.y + h, P.z + (Math.random() - .5) * .3, 0, 0, 0, false, false); }
  }
  yo.aparecer(jugando ? aparece : 0);
  yo.update(t, dt, velAct, corre, { turbo, aire: !enPiso, vy, alto: P.y - suelo, aterriza, planea });
  ciudad.update(t, dt, P, jugando ? (o, d) => sonido.construye(o.h, d) : null);
  cielo(dt);

  // cámara en tercera persona, sin atravesar edificios
  const altCam = Math.max(0, P.y - ciudad.piso(P.x, P.z));
  const pitchTot = Math.min(1.55, camPitch + (camPitch > 0 ? Math.min(.75, altCam / 70) : 0)); // desde arriba la cámara mira hacia abajo
  // si miras hacia arriba, la cámara no se mete bajo el piso: se queda a ras y levanta la vista
  const pitch = Math.max(-.08, pitchTot), alzar = Math.max(0, -.08 - pitchTot);
  const dist = (jugando ? camDist : 14) + Math.min(14, altCam * .12);
  camY += (P.y - camY) * Math.min(1, dt * 5);
  mira.set(P.x, 1.5 + camY, P.z);
  let dd = dist;
  for (let k = 1; k <= 12; k++) { const f = k / 12 * dist; const x = P.x - Math.sin(camYaw + Math.PI) * Math.cos(pitch) * f, z = P.z - Math.cos(camYaw + Math.PI) * Math.cos(pitch) * f; const y = 1.5 + camY + Math.sin(pitch) * f;
    if (y < 80 && ciudad.cajas.some(c => !c.off && Math.abs(x - c.x) < c.w - .2 && Math.abs(z - c.z) < c.d - .2 && y < (ciudad.edificios.find(b => b.x === c.x && b.z === c.z)?.h || 0) + .5)) { dd = Math.max(1.6, f - .8); break; } }
  const objetivo = new THREE.Vector3(P.x - Math.sin(camYaw + Math.PI) * Math.cos(pitch) * dd, 1.5 + camY + Math.sin(pitch) * dd, P.z - Math.cos(camYaw + Math.PI) * Math.cos(pitch) * dd);
  objetivo.y = Math.max(objetivo.y, ciudad.piso(objetivo.x, objetivo.z) + .35);
  camPos.lerp(objetivo, t < .1 ? 1 : Math.min(1, dt * 6)); cam.position.copy(camPos);
  if (alzar > 0) {
    const dx = mira.x - camPos.x, dz = mira.z - camPos.z, h = Math.hypot(dx, dz) || 1;
    const el = Math.min(1.55, Math.atan2(mira.y - camPos.y, h) + alzar);
    cam.lookAt(camPos.x + dx / h * Math.cos(el), camPos.y + Math.sin(el), camPos.z + dz / h * Math.cos(el));
  } else cam.lookAt(mira);
  if (temblor > .001) { const a = temblor * temblor * .9; cam.position.x += (Math.random() - .5) * a; cam.position.y += (Math.random() - .5) * a; cam.rotation.z += (Math.random() - .5) * a * .05; temblor = Math.max(0, temblor - dt * 1.6); }

  // HUD
  hDist.textContent = recorrido.toFixed(0).padStart(4, '0') + ' m';
  hSalto.textContent = P.y.toFixed(1) + ' m';
  hVel.textContent = (velAct * 3.6).toFixed(0).padStart(2, '0') + ' km/h';
  const cx = Math.floor((P.x + MITAD) / PASO), cz = Math.floor((P.z + MITAD) / PASO);
  hZona.textContent = `SECTOR ${String.fromCharCode(65 + cx)}-${cz + 1} · ${NOMBRE_ZONA[ciudad.zonaEn(P.x, P.z)]}`;
  hHora.textContent = String(Math.floor(hora)).padStart(2, '0') + ':' + String(Math.floor(hora % 1 * 60)).padStart(2, '0');
  minimapa();
  comp.render();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// para pruebas desde la consola
window.QW = { P, ciudad, R, S, comp, cam, set hora(v) { hora = v; } };
