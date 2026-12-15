// QWERTY · Mapas — visor 3D de Martínez de la Torre (datos/martinez.json, en metros)
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { crearJugador } from './jugador.js';
import { crearChedraui } from './modelos/chedraui.js';
import { crearBulevar } from './modelos/bulevar.js';

// Paleta provisional «Grafito y luz». Después se pasa a la identidad QWERTY.
const PAL = { fondo: '#26282B', suelo: '#2E3033', bordeC: '#5E636A', calle: '#45494E', bordeA: '#A9AFB6', aven: '#52575D',
  casas: ['#C9CDD2', '#BEC3C9', '#D4D7DB', '#B5BAC1'], techo: '#FFFFFF', techoO: .18, osm: '#CDD1D5', borde: '#E6E9EC',
  verde: '#3A4A3C', cancha: '#44564A', campo: '#353D36', agua: '#2C3B47', aguaB: '#3E5566', arb: ['#5D7F57', '#688A60', '#54764F', '#729467'],
  grid: '#4A4E54', lima: '#B8E884', cielo: '#EEF1F4', tierra: '#1C1E20' };
const LAT0 = 20.073197843131297, LON0 = -97.0645655687855, KX = 111320 * Math.cos(LAT0 * Math.PI / 180), KZ = 110574;
const $ = (id) => document.getElementById(id);
const io = (x) => { x = Math.min(1, Math.max(0, x)); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const ob = (x) => { x = Math.min(1, Math.max(0, x)); const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
let semilla = 11; const rnd = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;

const D = await (await fetch('datos/martinez.json')).json();
window.MAPA = D;

// ---------- escena ----------
const R = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: true, preserveDrawingBuffer: true });
R.setPixelRatio(Math.min(2, devicePixelRatio)); R.setSize(innerWidth, innerHeight);
const S = new THREE.Scene(); S.background = new THREE.Color(PAL.fondo); S.fog = new THREE.FogExp2(PAL.fondo, .00011);
const C = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 2, 40000);
S.add(new THREE.HemisphereLight(PAL.cielo, PAL.tierra, 1.9));
const sol = new THREE.DirectionalLight('#F6F8FA', 1.6); sol.position.set(-1, 2.2, 1.3); S.add(sol);
const lam = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide, ...o });
const basic = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, ...o });
// capas del suelo casi a ras (para que el personaje no se hunda); el orden lo da polygonOffset, no la altura
const capa = (m, n) => { m.polygonOffset = true; m.polygonOffsetFactor = 0; m.polygonOffsetUnits = -n * 6; return m; };

// centro del límite
const lim = D.limite; const cx = lim.reduce((a, p) => a + p[0], 0) / lim.length, cz = lim.reduce((a, p) => a + p[1], 0) / lim.length;
const CEN = new THREE.Vector3(cx, 0, cz);

// polígono plano (x,z) → geometría en el suelo a la altura y
const plano = (pts, y) => { const sh = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z))); const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); return g; };
const junta = (gs) => gs.length ? mergeGeometries(gs.map((g) => g.index ? g.toNonIndexed() : g)) : new THREE.BufferGeometry();

// suelo: afuera oscuro, dentro del límite un poco más claro
const piso = new THREE.Mesh(new THREE.PlaneGeometry(60000, 60000).rotateX(-Math.PI / 2), basic(PAL.fondo)); piso.position.y = -.5; S.add(piso);
const zona = new THREE.Mesh(plano(lim, 0), lam(PAL.suelo)); S.add(zona);
const borde = new THREE.Line(new THREE.BufferGeometry().setFromPoints(lim.map(([x, z]) => new THREE.Vector3(x, 1, z))), new THREE.LineBasicMaterial({ color: PAL.lima, transparent: true, opacity: .55 }));
S.add(borde);
const grid = new THREE.GridHelper(16000, 160, PAL.grid, PAL.grid); grid.position.set(cx, .025, cz); grid.material.transparent = true; grid.material.opacity = .22; S.add(grid);

// ---------- cintas (calles y ríos) ----------
function cinta(lista, y) { // lista: [{p, w}] → triángulos con juntas redondas
  const v = [];
  for (const { p, w } of lista) {
    const h = w / 2;
    for (let i = 0; i < p.length - 1; i++) {
      const [x1, z1] = p[i], [x2, z2] = p[i + 1], dx = x2 - x1, dz = z2 - z1, L = Math.hypot(dx, dz) || 1, nx = -dz / L * h, nz = dx / L * h;
      v.push(x1 + nx, y, z1 + nz, x1 - nx, y, z1 - nz, x2 + nx, y, z2 + nz, x2 + nx, y, z2 + nz, x1 - nx, y, z1 - nz, x2 - nx, y, z2 - nz);
    }
    for (const [x, z] of p) for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, b = (k + 1) / 8 * Math.PI * 2;
      v.push(x, y, z, x + Math.cos(b) * h, y, z + Math.sin(b) * h, x + Math.cos(a) * h, y, z + Math.sin(a) * h); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  const nr = new Float32Array(v.length); for (let i = 1; i < nr.length; i += 3) nr[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(nr, 3)); return g;
}
const ANCHO = { primary: 14, primary_link: 9, secondary: 12, tertiary: 10, tertiary_link: 8, unclassified: 8, residential: 7.5, living_street: 6,
  service: 5, pedestrian: 5, track: 4, footway: 2.2, path: 2, steps: 2, corridor: 2, bridleway: 2.5 };
const PRIN = { primary: 1, primary_link: 1, secondary: 1 };
const capas = {};
{
  const nor = D.calles.filter((c) => !PRIN[c.c]), pri = D.calles.filter((c) => PRIN[c.c]);
  const g = new THREE.Group();
  g.add(new THREE.Mesh(cinta(nor.map((c) => ({ p: c.p, w: ANCHO[c.c] + 2.4 })), .012), capa(basic(PAL.bordeC), 5)));
  g.add(new THREE.Mesh(cinta(nor.map((c) => ({ p: c.p, w: ANCHO[c.c] })), .014), capa(basic(PAL.calle), 6)));
  g.add(new THREE.Mesh(cinta(pri.map((c) => ({ p: c.p, w: ANCHO[c.c] + 3 })), .016), capa(basic(PAL.bordeA), 7)));
  g.add(new THREE.Mesh(cinta(pri.map((c) => ({ p: c.p, w: ANCHO[c.c] })), .018), capa(basic(PAL.aven), 8)));
  S.add(g); capas.calles = g;
}
// agua y ríos
{
  const g = new THREE.Group();
  if (D.agua.length) g.add(new THREE.Mesh(junta(D.agua.map((a) => plano(a.p, .008))), capa(lam(PAL.agua), 3)));
  g.add(new THREE.Mesh(cinta(D.rios.map((r) => ({ p: r.p, w: r.w + 3 })), .006), capa(basic(PAL.aguaB), 3)));
  g.add(new THREE.Mesh(cinta(D.rios.map((r) => ({ p: r.p, w: r.w })), .009), capa(basic(PAL.agua), 4)));
  S.add(g); capas.agua = g;
}
// áreas verdes
const TONO_V = { cancha: PAL.cancha, campo: PAL.campo, panteon: PAL.campo, huerta: PAL.campo };
{
  const por = {}; for (const v of D.verdes) { const c = TONO_V[v.t] || PAL.verde; (por[c] ||= []).push(plano(v.p, .004 + (v.t === 'cancha' ? .002 : 0))); }
  const g = new THREE.Group(); for (const c in por) g.add(new THREE.Mesh(junta(por[c]), capa(lam(c), c === PAL.cancha ? 2 : 1))); S.add(g); capas.verdes = g;
}

// ---------- edificios reales de OSM (extruidos) ----------
const osmG = new THREE.Group();
{
  const gs = []; for (const b of D.edificios) { try { const sh = new THREE.Shape(b.p.map(([x, z]) => new THREE.Vector2(x, -z)));
    const g = new THREE.ExtrudeGeometry(sh, { depth: b.h, bevelEnabled: false }); g.rotateX(-Math.PI / 2); gs.push(g); } catch (e) {} }
  const m = new THREE.Mesh(junta(gs), lam(PAL.osm)); osmG.add(m);
  const ed = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, 30), new THREE.LineBasicMaterial({ color: PAL.borde, transparent: true, opacity: .5 })); osmG.add(ed);
  S.add(osmG);
}

// ---------- casas generadas (instancias) ----------
const NC = D.casas.length / 6;
const caja = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0);
const casas = new THREE.InstancedMesh(caja, lam('#ffffff', { side: THREE.FrontSide }), NC);
const marco = (() => { const o = new THREE.Shape([[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]].map(([a, b]) => new THREE.Vector2(a, b)));
  o.holes.push(new THREE.Path([[-.42, -.42], [-.42, .42], [.42, .42], [.42, -.42]].map(([a, b]) => new THREE.Vector2(a, b))));
  const g = new THREE.ShapeGeometry(o); g.rotateX(-Math.PI / 2); return g; })();
const techos = new THREE.InstancedMesh(marco, basic(PAL.techo, { transparent: true, opacity: PAL.techoO, depthWrite: false }), NC);
const t0C = new Float32Array(NC); const maxD = Math.max(...lim.map(([x, z]) => Math.hypot(x - cx, z - cz)));
const col = new THREE.Color();
for (let i = 0; i < NC; i++) { const x = D.casas[i * 6], z = D.casas[i * 6 + 1]; t0C[i] = Math.hypot(x - cx, z - cz) / maxD * 2.6 + rnd() * .5 + .4;
  casas.setColorAt(i, col.set(PAL.casas[i % 4])); }
S.add(casas, techos); capas.casas = [casas, techos];
const dm = new THREE.Object3D();
function ponCasas(t) {
  for (let i = 0; i < NC; i++) { const k = Math.max(.001, ob((t - t0C[i]) / .5)), o = i * 6, h = D.casas[o + 5];
    dm.position.set(D.casas[o], 0, D.casas[o + 1]); dm.rotation.set(0, -D.casas[o + 4], 0); dm.scale.set(D.casas[o + 2], h * k, D.casas[o + 3]); dm.updateMatrix(); casas.setMatrixAt(i, dm.matrix);
    dm.position.y = h * k + .06; dm.scale.set(D.casas[o + 2], 1, D.casas[o + 3]); dm.updateMatrix(); techos.setMatrixAt(i, dm.matrix); }
  casas.instanceMatrix.needsUpdate = techos.instanceMatrix.needsUpdate = true;
}

// ---------- árboles solo en áreas verdes reales ----------
const DENS = { parque: .006, jardin: .006, bosque: .012, huerta: .009, pasto: .0015, panteon: .003, campo: .0004, cancha: 0 };
const arbP = [];
const area = (p) => Math.abs(p.reduce((a, q, i) => { const r = p[(i + 1) % p.length]; return a + q[0] * r[1] - r[0] * q[1]; }, 0) / 2);
const dentro = (x, z, p) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, zi] = p[i], [xj, zj] = p[j];
  if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) r = !r; } return r; };
for (const v of D.verdes) { const n = Math.min(1500, Math.round(area(v.p) * (DENS[v.t] ?? .002))); if (!n) continue;
  const xs = v.p.map((q) => q[0]), zs = v.p.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
  for (let k = 0, t = 0; k < n && t < n * 6; t++) { const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0); if (dentro(x, z, v.p)) { arbP.push(x, z, 2.2 + rnd() * 2.6); k++; } } }
const NA = arbP.length / 3;
const arboles = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), lam('#ffffff', { flatShading: true, side: THREE.FrontSide }), NA);
const t0A = new Float32Array(NA);
for (let i = 0; i < NA; i++) { arboles.setColorAt(i, col.set(PAL.arb[i % 4])); t0A[i] = Math.hypot(arbP[i * 3] - cx, arbP[i * 3 + 1] - cz) / maxD * 2.6 + .9 + rnd() * .4; }
S.add(arboles); capas.arboles = arboles;
function ponArboles(t) { for (let i = 0; i < NA; i++) { const k = Math.max(.001, ob((t - t0A[i]) / .45)), r = arbP[i * 3 + 2];
  dm.position.set(arbP[i * 3], r * .95 * k, arbP[i * 3 + 1]); dm.rotation.set(0, i, 0); dm.scale.set(r * k, r * 1.2 * k, r * k); dm.updateMatrix(); arboles.setMatrixAt(i, dm.matrix); }
  arboles.instanceMatrix.needsUpdate = true; }

// ---------- pines del usuario (KML) ----------
const pinM = basic(PAL.lima);
for (const p of D.pines) { const g = new THREE.Group(); g.position.set(p.x, 0, p.z);
  const poste = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 60, 12).translate(0, 30, 0), basic(PAL.lima, { transparent: true, opacity: .55 }));
  const aro = new THREE.Mesh(new THREE.RingGeometry(14, 19, 48).rotateX(-Math.PI / 2).translate(0, .05, 0), pinM);
  g.add(poste, aro); S.add(g); p.obj = g; }

// onda de escaneo al cargar (como el video)
const scan = new THREE.Mesh(new THREE.RingGeometry(.96, 1, 128).rotateX(-Math.PI / 2), basic(PAL.lima, { transparent: true, opacity: 0, depthWrite: false }));
scan.position.set(cx, 2, cz); S.add(scan);

// ---------- nombres ----------
const etiquetas = [];
const capaNom = $('nombres');
const mkEt = (txt, x, z, cls, y = 8) => { const e = document.createElement('div'); e.className = 'et ' + cls; e.textContent = txt; capaNom.appendChild(e); etiquetas.push({ e, v: new THREE.Vector3(x, y, z), cls }); };
for (const p of D.pines) mkEt(p.n, p.x, p.z, 'pin', 64);
for (const l of D.lugares) mkEt(l.n, l.x, l.z, ['town', 'village', 'hamlet', 'suburb', 'neighbourhood'].includes(l.t) ? 'barrio' : 'poi');
const vtmp = new THREE.Vector3();
function ponNombres() {
  const vis = $('tNom').classList.contains('on');
  const usados = [];
  for (const et of etiquetas) { vtmp.copy(et.v).project(C); const d = C.position.distanceTo(et.v);
    const lejos = et.cls === 'poi' ? 2600 : et.cls === 'barrio' ? 9000 : 40000;
    let ok = vis && vtmp.z < 1 && Math.abs(vtmp.x) < 1.05 && Math.abs(vtmp.y) < 1.05 && d < lejos;
    const x = (vtmp.x * .5 + .5) * innerWidth, y = (-vtmp.y * .5 + .5) * innerHeight;
    if (ok) { et.w ||= et.e.offsetWidth; const r = [x - et.w / 2 - 4, y - 26, x + et.w / 2 + 4, y + 2];
      if (usados.some((u) => r[0] < u[2] && r[2] > u[0] && r[1] < u[3] && r[3] > u[1])) ok = false; else usados.push(r); }
    et.e.style.opacity = ok ? 1 : 0; if (ok) et.e.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`; }
}

// ---------- cámara y controles ----------
const ctl = new OrbitControls(C, R.domElement); ctl.enableDamping = true; ctl.dampingFactor = .1; ctl.screenSpacePanning = false;
ctl.maxPolarAngle = Math.PI / 2 - .04; ctl.minDistance = 25; ctl.maxDistance = 16000; ctl.zoomToCursor = true;
const VISTAS = { general: () => [CEN, new THREE.Vector3(1600, 5200, 5400)], arriba: () => [CEN, new THREE.Vector3(0, 9000, 1)] };
for (const p of D.pines) VISTAS[p.n] = () => [new THREE.Vector3(p.x, 0, p.z), new THREE.Vector3(260, 330, 420)];
VISTAS.centro = () => { const c = D.lugares.find((l) => l.t === 'town') || D.pines[0]; return [new THREE.Vector3(c.x, 0, c.z), new THREE.Vector3(500, 700, 900)]; };
let vuelo = null;
const ir = (nom, inst = false) => { const [tg, off] = VISTAS[nom](); const de = { p: C.position.clone(), t: ctl.target.clone() }, a = { p: tg.clone().add(off), t: tg.clone() };
  if (inst) { C.position.copy(a.p); ctl.target.copy(a.t); ctl.update(); return; } vuelo = { de, a, t0: performance.now() }; };
ir('general', true); C.position.add(new THREE.Vector3(800, 2600, 2700));
vuelo = { de: { p: C.position.clone(), t: ctl.target.clone() }, a: { p: CEN.clone().add(VISTAS.general()[1]), t: CEN.clone() }, t0: performance.now() + 300, dur: 4200 };

// ---------- interfaz ----------
const vb = $('vistas');
for (const [k, txt] of [['general', 'General'], ['arriba', 'Desde arriba'], ['centro', 'Centro'], ...D.pines.map((p) => [p.n, p.n])]) {
  const b = document.createElement('button'); b.textContent = txt; b.onclick = () => ir(k); vb.appendChild(b); }
const tog = (id, f) => { $(id).onclick = function () { this.classList.toggle('on'); f(this.classList.contains('on')); }; };
tog('tCasas', (v) => { casas.visible = techos.visible = v; }); tog('tArb', (v) => { arboles.visible = v; }); tog('tNom', () => {});
tog('tGrid', (v) => { grid.visible = v; }); tog('tOsm', (v) => { osmG.visible = v; });
let T0 = performance.now(); $('rehacer').onclick = () => { T0 = performance.now(); };
$('foto').onclick = () => { const a = document.createElement('a'); a.href = R.domElement.toDataURL('image/png'); a.download = 'qwerty-mapa-martinez.png'; a.click(); };
const c = D.meta.conteo; const fmt = (n) => n.toLocaleString('es-MX');
document.querySelectorAll('[data-c]').forEach((e) => e.textContent = fmt(c[e.dataset.c] ?? (e.dataset.c === 'arboles' ? NA : 0)));
$('fecha').textContent = D.meta.generado;

// clic (sin arrastrar) → coordenada
let p0 = null; const mark = new THREE.Mesh(new THREE.RingGeometry(6, 9, 40).rotateX(-Math.PI / 2), basic('#ffffff', { transparent: true, depthTest: false })); mark.visible = false; mark.renderOrder = 9; S.add(mark);
R.domElement.addEventListener('pointerdown', (e) => p0 = [e.clientX, e.clientY]);
R.domElement.addEventListener('pointerup', (e) => { if (jug.activo || !p0 || e.button !== 0 || Math.hypot(e.clientX - p0[0], e.clientY - p0[1]) > 4) return;
  const rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, -e.clientY / innerHeight * 2 + 1), C);
  const h = new THREE.Vector3(); if (!rc.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), h)) return;
  mark.position.set(h.x, 2, h.z); mark.visible = true; const lon = LON0 + h.x / KX, lat = LAT0 - h.z / KZ, ll = `${lat.toFixed(6)}, ${lon.toFixed(6)}`;
  $('coord').innerHTML = `<b>Punto</b> x ${h.x.toFixed(0)} m · z ${h.z.toFixed(0)} m<br><b>Lat, lon</b> ${ll} <button id="cp">Copiar</button> <a target="_blank" href="https://www.google.com/maps?q=${ll}">Google Maps</a>`;
  $('cp').onclick = () => navigator.clipboard.writeText(ll); });
addEventListener('resize', () => { R.setSize(innerWidth, innerHeight); C.aspect = innerWidth / innerHeight; C.updateProjectionMatrix(); });
$('info').onclick = () => $('acerca').classList.add('abierto'); $('cerrar').onclick = () => $('acerca').classList.remove('abierto');

// ---------- bucle ----------
let listoC = false, listoA = false;
// ---------- modo JUGAR (QWERTY caminando por la ciudad) ----------
// lugares modelados a mano (modelos/*.js): suman sus choques a los del jugador
const ched = await crearChedraui(S, D); const bul = crearBulevar(S, D); D.extraCol = [...(ched.colisiones || []), ...(bul.colisiones || [])];
for (const p of D.pines) if (/chedraui/i.test(p.n)) p.modelo = true; // su anuncio real ocupa el lugar de la columna
const jug = crearJugador({ S, C, R, D, salir: () => salirJuego() });
let msAnt = 0;
// Martín aparece SIEMPRE frente a Chedraui (es lo que estamos modelando), mirando hacia la entrada
// punto elegido por el usuario: sobre el bulevar, a un lado del anuncio alto de Chedraui, mirando a la tienda
const aparecerBulevar = (() => { const e = D.modelos?.bulevar?.eje, pin = D.pines.find((p) => /chedraui/i.test(p.n)); if (!e || !pin || !ched.aparecer) return null;
  let best = null; for (let i = 0; i < e.length - 1; i++) { const [x1, z1] = e[i], [x2, z2] = e[i + 1], dx = x2 - x1, dz = z2 - z1, l2 = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((pin.x - x1) * dx + (pin.z - z1) * dz) / l2));
    const qx = x1 + dx * t, qz = z1 + dz * t, d = Math.hypot(pin.x - qx, pin.z - qz); if (!best || d < best.d) best = { d, qx, qz, ux: dx / Math.sqrt(l2), uz: dz / Math.sqrt(l2) }; }
  const { qx, qz, ux, uz } = best, nx = -uz, nz = ux, lado = Math.sign((pin.x - qx) * nx + (pin.z - qz) * nz) || 1;
  return { x: qx + ux * 16 + nx * lado * 2.5, z: qz + uz * 16 + nz * lado * 2.5, r: ched.aparecer.r - .35 }; })();
$('jugar').onclick = () => { const a = aparecerBulevar || ched.aparecer || { x: cx, z: cz, r: 0 };
  vuelo = null; mark.visible = false; ctl.enabled = false; jug.empezar(a.x, a.z, a.r); };
function salirJuego() { const p = jug.salir(); ctl.enabled = true; ctl.target.set(p.x, 0, p.z); C.position.set(p.x + 120, 160, p.z + 200); ctl.update(); }
$('jSalir').onclick = () => salirJuego();
window.QWM = { jug, C, S, D, ctl }; // para depurar desde la consola

function loop(ms) {
  const dtR = Math.min(.1, (ms - msAnt) / 1000); msAnt = ms;
  const t = (ms - T0) / 1000;
  if (t < 4.2 || !listoC) { ponCasas(t); listoC = t >= 4.2; }
  if (t < 4.2 || !listoA) { ponArboles(t); listoA = t >= 4.2; }
  osmG.scale.y = Math.max(.001, ob((t - 1.2) / .8));
  const d = Math.max(.01, t / 2.6) * maxD * 1.05; scan.scale.setScalar(d); scan.material.opacity = t < 3 ? .9 * (1 - Math.min(1, t / 3)) : 0;
  if (vuelo) { const k = io((ms - vuelo.t0) / (vuelo.dur || 1400)); if (k > 0) { C.position.lerpVectors(vuelo.de.p, vuelo.a.p, k); ctl.target.lerpVectors(vuelo.de.t, vuelo.a.t, k); } if (k >= 1) vuelo = null; }
  bul.anima(ms); // semáforos del cruce
  for (const p of D.pines) { p.obj.visible = !jug.activo && !p.modelo; p.obj.children[1].scale.setScalar(1 + .12 * Math.sin(ms / 300)); } // al jugar se ocultan (la columna tapaba la cámara)
  if (jug.activo) jug.paso(dtR); else ctl.update();
  R.render(S, C); ponNombres();
  requestAnimationFrame(loop);
}
$('cargando').remove(); requestAnimationFrame(loop);
