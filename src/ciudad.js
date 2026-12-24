// Ciudad digital estilo El Ingeniero Basilio: noche, retícula CAD azul, edificios que se materializan al acercarte.
import * as THREE from 'three';
import { crearParticulas, materializable, animar, disolvente } from './materializar.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const BLOQUE = 26;      // tamaño de cada manzana
export const CALLE = 10;       // ancho de calle
export const N = 9;            // manzanas por lado
export const PASO = BLOQUE + CALLE;
export const MITAD = (N * PASO) / 2;
// MUNDO SIN ORILLAS: la ciudad se repite cada VUELTA metros (la orilla cae a media calle, así que empata sola).
// La lógica vive en coordenadas «canónicas» (-MITAD…MITAD); lo que se dibuja se pone en la copia más cercana a ti.
export const VUELTA = N * PASO;
export const envD = d => d - VUELTA * Math.round(d / VUELTA); // diferencia más corta dando la vuelta al mundo
export const envC = x => envD(x);                              // posición canónica
export const cerca = (x, ref) => ref + envD(x - ref);          // la copia de x más cercana a ref

function rnd(seed) { let s = seed % 2147483647; if (s <= 0) s += 2147483646; return () => (s = s * 16807 % 2147483647) / 2147483647; }

function texVentanas(color) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const r = rnd({ r: 7, a: 3, c: 11, i: 5 }[color]);
  x.fillStyle = '#000'; x.fillRect(0, 0, 128, 128);
  const rgb = { r: '255,70,70', a: '120,200,255', c: '170,225,255', i: '90,240,170' }[color];
  if (color === 'i') { // industrial: franjas de luz verdes
    for (let j = 0; j < 8; j++) if (r() < .45) { x.fillStyle = `rgba(${rgb},${.3 + r() * .6})`; x.fillRect(0, j * 16 + 6, 128, 3); }
  } else for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
    const on = r() < (color === 'c' ? .55 : .38); if (!on) continue;
    const v = .35 + r() * .65; x.fillStyle = `rgba(${rgb},${v})`;
    if (color === 'c') x.fillRect(i * 16 + 1, j * 16 + 2, 14, 12); else x.fillRect(i * 16 + 3, j * 16 + 4, 10, 8);
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.anisotropy = 8; return t; // anisotropía: ventanas nítidas aunque las veas de lado
}

function texSuelo() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#05080d'; x.fillRect(0, 0, 256, 256);
  x.strokeStyle = 'rgba(56,189,248,.22)'; x.lineWidth = 1;
  for (let i = 0; i <= 256; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 256); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(256, i); x.stroke(); }
  x.strokeStyle = 'rgba(56,189,248,.5)'; x.lineWidth = 2; x.strokeRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3 * N * PASO / 18, 3 * N * PASO / 18); t.anisotropy = 8; return t; // celdas de 18 m: empatan con la vuelta del mundo
}

// Escala las UV de una caja para que las ventanas tengan tamaño real (una ventana ≈ 0.5 m)
function uvCaja(geo, w, h, d) {
  const uv = geo.attributes.uv; const k = 1 / 3;
  const caras = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) {
    const i = f * 4 + v;
    if (f === 2 || f === 3) uv.setXY(i, .005, .005); // azotea y base lisas: sin ventanas
    else uv.setXY(i, uv.getX(i) * caras[f][0] * k, uv.getY(i) * caras[f][1] * k);
  }
}

// barrios: cada manzana (i, j) de la retícula 9×9 pertenece a uno
export function zonaDe(i, j) {
  if (i <= 2 && j >= 6) return 'parque';
  if (i >= 6 && j <= 2) return 'industrial';
  if (i >= 6 && j >= 6) return 'obra';
  if (Math.max(Math.abs(i - 4), Math.abs(j - 4)) <= 1) return 'centro';
  return 'distrito';
}
export const NOMBRE_ZONA = { parque: 'PARQUE DIGITAL', industrial: 'ZONA INDUSTRIAL', obra: 'EN CONSTRUCCIÓN', centro: 'RASCACIELOS', distrito: 'DISTRITO DIGITAL' };

export function crearCiudad(scene, { ligero = false, laboratorio = false } = {}) {
  const r = rnd(42);
  const grupo = new THREE.Group(); scene.add(grupo);
  const edificios = []; const cajas = [];

  // suelo con retícula CAD
  const suelo = new THREE.Mesh(new THREE.PlaneGeometry(3 * N * PASO, 3 * N * PASO, ligero ? 81 : 108, ligero ? 81 : 108), /* cuadritos de 9-12 m: así se curva parejo con el horizonte de planeta */
    new THREE.MeshStandardMaterial({ color: '#0a0f16', roughness: .7, metalness: .2, map: texSuelo(), envMapIntensity: .25 }));
  suelo.rotation.x = -Math.PI / 2; grupo.add(suelo);

  // banquetas (manzanas) y líneas de calle
  const banq = new THREE.MeshStandardMaterial({ color: '#121822', roughness: .8, metalness: .2 });
  const pasto = new THREE.MeshStandardMaterial({ color: '#0a1a12', roughness: .9, metalness: 0, emissive: '#0d3b24', emissiveIntensity: .5 });
  const bordeV = new THREE.LineBasicMaterial({ color: '#34d399', transparent: true, opacity: .6 });
  const bordeR = new THREE.LineBasicMaterial({ color: '#ff3a3a', transparent: true, opacity: .6 });
  const manzanas = []; const arboles = []; const chimeneas = []; const tanques = []; const gruas = [];
  const borde = new THREE.LineBasicMaterial({ color: '#38bdf8', transparent: true, opacity: .55 });
  const linea = new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: .5 });
  const lineaR = new THREE.MeshBasicMaterial({ color: '#ff3a3a', transparent: true, opacity: .7 });
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const cx = -MITAD + PASO / 2 + i * PASO, cz = -MITAD + PASO / 2 + j * PASO;
    const zona = zonaDe(i, j); manzanas.push({ cx, cz, zona });
    if (laboratorio && !cx && !cz) continue;
    const b = new THREE.Mesh(new THREE.BoxGeometry(BLOQUE, .25, BLOQUE), zona === 'parque' ? pasto : banq); b.position.set(cx, .125, cz); grupo.add(b);
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(b.geometry), zona === 'parque' || zona === 'industrial' ? bordeV : zona === 'obra' ? bordeR : borde); e.position.copy(b.position); grupo.add(e);
    if (zona === 'parque') {
      // parque digital: árboles holográficos (sin edificios)
      for (let k = 0; k < 9; k++) { const x = cx + (r() - .5) * (BLOQUE - 4), z = cz + (r() - .5) * (BLOQUE - 4); arboles.push({ x, z, h: 4 + r() * 4, rc: 1.4 + r() * 1.2, tono: r() }); }
      continue;
    }
    if (zona === 'industrial') {
      // naves bajas y anchas, chimeneas y tanques
      for (let a = 0; a < 2; a++) {
        const x = cx - BLOQUE / 4 + a * BLOQUE / 2;
        if (r() < .3) { tanques.push({ x, z: cz - 6, r: 2.4, h: 5.5 }); tanques.push({ x, z: cz + 6, r: 2.4, h: 5.5 }); continue; }
        edificios.push({ x, z: cz, w: 10.5 + r() * 1.5, d: 22 + r() * 2, h: 6 + r() * 6, zona, tono: r() });
        if (r() < .7) chimeneas.push({ x: x + (r() - .5) * 6, z: cz + (r() < .5 ? -1 : 1) * 8, h: 18 + r() * 12, tono: r() });
      }
      continue;
    }
    // edificios: 2×2 lotes por manzana (algunos lotes vacíos = plazas)
    for (let a = 0; a < 2; a++) for (let c = 0; c < 2; c++) {
      if (r() < (zona === 'centro' ? .03 : .12)) continue;
      const x = cx - BLOQUE / 4 + a * BLOQUE / 2, z = cz - BLOQUE / 4 + c * BLOQUE / 2;
      if (zona === 'obra' && a === 1 && c === 1 && r() < .7) { gruas.push({ x, z, h: 46 + r() * 20, fase: r() * 6 }); continue; }
      const w = 8 + r() * 3.5, d = 8 + r() * 3.5;
      const centro = Math.hypot(cx, cz) / MITAD;
      let h = 6 + Math.pow(r(), 1.6) * 70 * (1.15 - centro * .7);
      if (zona === 'centro') h = 55 + r() * 60;
      if (zona === 'obra') h = 18 + r() * 45;
      edificios.push({ x, z, w, d, h, zona, rojo: zona === 'obra', obra: zona === 'obra' ? .22 + r() * .4 : 1, tono: r() });
    }
  }
  // calles: líneas centrales punteadas. RENDIMIENTO: antes eran ~1,000 piezas sueltas; ahora se juntan en una pieza
  // por sector y color (así cada sector se sigue acomodando en la copia más cercana del mundo sin orillas).
  // La línea k = N es la misma que k = 0 al dar la vuelta, así que no se repite.
  {
    const cubetas = new Map(), sector = v => Math.max(0, Math.min(N - 1, Math.floor((v + MITAD) / PASO)));
    const pon = (rojo, x, z, w, d) => {
      const i = sector(x), j = sector(z), cx = -MITAD + PASO / 2 + i * PASO, cz = -MITAD + PASO / 2 + j * PASO, k = `${rojo}|${i}|${j}`;
      const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); g.translate(x - cx, .02, z - cz);
      if (!cubetas.has(k)) cubetas.set(k, { rojo, cx, cz, geos: [] }); cubetas.get(k).geos.push(g);
    };
    for (let k = 0; k < N; k++) {
      const p = -MITAD + k * PASO;
      for (let s = -MITAD; s < MITAD; s += 6) { pon(k % 3 === 0, p, s + 3, .25, 3); pon(k % 3 === 0, s + 3, p, 3, .25); }
    }
    for (const c of cubetas.values()) {
      const m = new THREE.Mesh(mergeGeometries(c.geos), c.rojo ? lineaR : linea); m.position.set(c.cx, 0, c.cz); grupo.add(m);
      for (const g of c.geos) g.dispose();
    }
  }

  // materiales de edificio
  const texA = texVentanas('a'), texR = texVentanas('r'), texC = texVentanas('c'), texI = texVentanas('i');
  const matA = new THREE.MeshStandardMaterial({ color: '#0c1119', roughness: .35, metalness: .7, emissive: '#ffffff', emissiveMap: texA, emissiveIntensity: .9, envMapIntensity: .5 });
  const matR = new THREE.MeshStandardMaterial({ color: '#120b0d', roughness: .35, metalness: .7, emissive: '#ffffff', emissiveMap: texR, emissiveIntensity: .9 });
  const linA = new THREE.LineBasicMaterial({ color: '#38bdf8', transparent: true, opacity: .55 });
  const linR = new THREE.LineBasicMaterial({ color: '#ff3a3a', transparent: true, opacity: .7 });
  const matC = new THREE.MeshStandardMaterial({ color: '#0d1522', roughness: .15, metalness: .9, emissive: '#ffffff', emissiveMap: texC, emissiveIntensity: .9, envMapIntensity: .9 });
  const matI = new THREE.MeshStandardMaterial({ color: '#10161a', roughness: .6, metalness: .5, emissive: '#ffffff', emissiveMap: texI, emissiveIntensity: .9 });
  const linC = new THREE.LineBasicMaterial({ color: '#9fe4ff', transparent: true, opacity: .6 });
  const linV = new THREE.LineBasicMaterial({ color: '#34d399', transparent: true, opacity: .6 });
  const MAT = { distrito: [matA, linA, '#7fdcff'], centro: [matC, linC, '#bff0ff'], industrial: [matI, linV, '#6ff5b8'], obra: [matR, linR, '#ff5a5a'] };
  const faroM = new THREE.MeshBasicMaterial({ color: '#ff3030' });
  const faros = [];

  const fx = crearParticulas(scene);
  const yoRef = { x: 0, z: 0 }; fx.cerca = (v, eje) => cerca(v, yoRef[eje]); // las partículas salen donde las ves
  const LUZ = { noche: 1, neon: 1, t: 0 }; // lo controla el ciclo de día y noche
  const objetos = []; // todo lo que se materializa
  const sm = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  for (const b of edificios) {
    const geo = new THREE.BoxGeometry(b.w, b.h, b.d); geo.translate(0, b.h / 2, 0); uvCaja(geo, b.w, b.h, b.d);
    const [mb, lb, cb] = MAT[b.zona];
    const mm = disolvente(mb, cb); b.mat = mm;
    const m = new THREE.Mesh(geo, mm); m.position.set(b.x, .25, b.z); grupo.add(m);
    const lm = lb.clone(); const base = lm.opacity;
    const ed = new THREE.LineSegments(new THREE.EdgesGeometry(geo), lm); ed.position.copy(m.position); grupo.add(ed);
    b.mesh = m; b.edges = ed; b.u = 0;
    let faro = null;
    if (b.h > 35 && b.zona !== 'obra') { faro = new THREE.Mesh(new THREE.SphereGeometry(.35, 10, 10), faroM); faro.position.set(b.x, b.h + .6, b.z); grupo.add(faro); faros.push({ f: faro, fase: b.tono * 6, b }); }
    b.obj = materializable({ x: b.x, z: b.z, base: .25, w: b.w, d: b.d, h: b.h, rojo: b.rojo, sonar: true, crecer: (u) => {
      b.u = u;
      // primero el contorno de líneas tenue, luego los cubitos digitales al azar por todo el edificio
      ed.visible = u > .001; lm.opacity = base * Math.min(1, u * 3) * (u < 1 ? 1.3 : 1) * LUZ.neon;
      let uc = Math.min(1, Math.max(0, (u - .12) / .88));
      // en construcción: se queda a medias y sigue «armándose» (cubitos que parpadean en la orilla)
      if (b.obra < 1) uc = Math.min(uc, b.obra + Math.sin(LUZ.t * .7 + b.tono * 9) * .04);
      if (b.velo) uc *= 1 - .88 * b.velo; // te tapa (de gigante): se queda casi solo el contorno
      mm.userData.uProg.value = uc < 1 ? uc * 1.02 : 1.02;
      m.visible = uc > .001;
      // las ventanas se prenden una por una al anochecer
      const on = Math.min(1, Math.max(0, (LUZ.noche - b.tono * .55) / .2));
      mm.emissiveIntensity = .06 + .84 * on;
    } });
    objetos.push(b.obj); b.obj.tipo = 'EDIFICIO';
    cajas.push({ x: b.x, z: b.z, w: b.w / 2 + .45, d: b.d / 2 + .45, hw: b.w / 2, hd: b.d / 2, techo: b.h + .25 }); objetos[objetos.length - 1].caja = cajas[cajas.length - 1];
  }

  // REFUGIOS: algunos edificios tienen una entrada que lleva a un cuarto escondido adentro (como una cueva).
  // Dentro, la policía no te ve; el edificio se vuelve transparente para que veas a tu personaje.
  const refugios = [];
  {
    const marcoM = new THREE.MeshBasicMaterial({ color: '#4dffa0', transparent: true, opacity: .9 });
    const huecoM = new THREE.MeshBasicMaterial({ color: '#02060a' });
    const pisoM = new THREE.MeshBasicMaterial({ color: '#4dffa0', transparent: true, opacity: .35, blending: THREE.AdditiveBlending, depthWrite: false });
    const cuartoM = new THREE.MeshStandardMaterial({ color: '#06140f', emissive: '#0b3a26', emissiveIntensity: .6, side: THREE.BackSide, roughness: .9 });
    const lineaM = new THREE.LineBasicMaterial({ color: '#4dffa0', transparent: true, opacity: .8 });
    const libreEn = (x, z, yo) => !cajas.some(c => c !== yo && Math.abs(x - c.x) < c.hw + 1.2 && Math.abs(z - c.z) < c.hd + 1.2);
    for (const b of edificios) {
      if (b.zona === 'obra' || b.h < 8 || Math.min(b.w, b.d) < 8 || r() > .3) continue;
      const caja = b.obj.caja, caras = [[0, 1], [0, -1], [1, 0], [-1, 0]].sort(() => r() - .5);
      for (const [nx, nz] of caras) {
        const fx = b.x + nx * b.w / 2, fz = b.z + nz * b.d / 2; // centro de la cara
        if (!libreEn(fx + nx * 3, fz + nz * 3, caja)) continue;
        const D = Math.min(6, (nx ? b.w : b.d) - 1.5), W = Math.min(3.6, (nx ? b.d : b.w) / 2 - .7), AN = W * 2, AL = 6; // fondo, medio ancho, ancho y alto de la entrada (grande para entrar corriendo)
        const g = new THREE.Group(); g.position.set(fx + nx * .03, .25, fz + nz * .03); g.rotation.y = Math.atan2(nx, nz); grupo.add(g);
        const hueco = new THREE.Mesh(new THREE.PlaneGeometry(AN, AL), huecoM); hueco.position.y = AL / 2; g.add(hueco);
        for (const [w, h, x, y] of [[.22, AL + .2, -W - .1, AL / 2 + .1], [.22, AL + .2, W + .1, AL / 2 + .1], [AN + .42, .22, 0, AL + .2]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, .1), marcoM); m.position.set(x, y, .04); g.add(m); }
        const p = new THREE.Mesh(new THREE.PlaneGeometry(AN + .4, 3), pisoM); p.rotation.x = -Math.PI / 2; p.position.set(0, .03, 1.5); g.add(p);
        // el cuarto escondido (solo se ve cuando el edificio se vuelve transparente)
        const gc = new THREE.BoxGeometry(AN, AL, D), cuarto = new THREE.Mesh(gc, cuartoM); cuarto.position.set(0, AL / 2, -D / 2); g.add(cuarto);
        const bordes = new THREE.LineSegments(new THREE.EdgesGeometry(gc), lineaM); bordes.position.copy(cuarto.position); g.add(bordes);
        // túnel en coordenadas del mundo: de 1.2 m afuera de la puerta hasta el fondo del cuarto
        const a0 = -D, a1 = 3; // a lo largo de la normal (desde la cara)
        const tunel = nx ? { x0: fx + Math.min(a0 * nx, a1 * nx), x1: fx + Math.max(a0 * nx, a1 * nx), z0: fz - W, z1: fz + W }
                         : { x0: fx - W, x1: fx + W, z0: fz + Math.min(a0 * nz, a1 * nz), z1: fz + Math.max(a0 * nz, a1 * nz) };
        Object.assign(tunel, { nx, nz, fx, fz });
        caja.tunel = tunel;
        refugios.push({ x: fx, z: fz, b, g, p, hueco, caja, tunel });
        break;
      }
    }
  }
  // ¿el punto está dentro del túnel de un refugio? (m = margen hacia adentro, para el cuerpo del jugador)
  const enTunel = (c, x, z, m = 0) => { const T = c.tunel; if (!T) return false; x = c.x + envD(x - c.x); z = c.z + envD(z - c.z); return T.nx ? (x > T.x0 && x < T.x1 && z > T.z0 + m && z < T.z1 - m) : (x > T.x0 + m && x < T.x1 - m && z > T.z0 && z < T.z1); };
  // qué tan adentro del edificio estás (metros pasando la puerta)
  const fondoTunel = (T, x, z) => -((x - T.fx) * T.nx + (z - T.fz) * T.nz);

  // postes de luz en las esquinas
  const posteM = new THREE.MeshStandardMaterial({ color: '#1a1f27', metalness: .8, roughness: .4 });
  const focoM = new THREE.MeshBasicMaterial({ color: '#cfeeff' });
  const conoM = new THREE.MeshBasicMaterial({ color: '#7fd3ff', transparent: true, opacity: .05, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
    if ((i + j) % 2) continue;
    const x = -MITAD + i * PASO - CALLE / 2 + 1.2, z = -MITAD + j * PASO - CALLE / 2 + 1.2;
    const g = new THREE.Group(); g.position.set(x, 0, z); grupo.add(g);
    const pm = disolvente(posteM); const p = new THREE.Mesh(new THREE.CylinderGeometry(.08, .1, 6, 8), pm); p.position.set(0, 3, 0); g.add(p);
    const fo = new THREE.Mesh(new THREE.SphereGeometry(.22, 10, 10), focoM); fo.position.set(0, 6.1, 0); g.add(fo);
    const co = new THREE.Mesh(new THREE.ConeGeometry(2.6, 6, 20, 1, true), conoM); co.position.set(0, 3, 0); g.add(co);
    objetos.push(materializable({ tipo: 'POSTE', x, z, w: .4, d: .4, h: 6.2, porSeg: 2.5, crecer: (u) => {
      g.visible = u > .001; pm.userData.uProg.value = u < 1 ? u * 1.02 : 1.02;
      fo.visible = co.visible = u > .85;
    } }));
  }

  extras({ scene, grupo, r, objetos, cajas, fx, LUZ, arboles, chimeneas, tanques, gruas });
  // todo lo fijo de la ciudad: cada cuadro se coloca en la copia más cercana al jugador (el suelo es grande y se queda)
  const fijos = grupo.children.filter(o => o !== suelo).map(o => ({ o, x: o.position.x, z: o.position.z }));
  const trafico = crearTrafico(grupo, objetos, r, ligero);

  // partículas de datos que suben
  const NP = ligero ? 600 : 1400; const pg = new THREE.BufferGeometry(); const pos = new Float32Array(NP * 3); const sp = [];
  for (let i = 0; i < NP; i++) { pos[i * 3] = (r() - .5) * N * PASO; pos[i * 3 + 1] = r() * 60; pos[i * 3 + 2] = (r() - .5) * N * PASO; sp.push(.6 + r() * 1.8); }
  pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const puntos = new THREE.Points(pg, new THREE.PointsMaterial({ color: '#7fdcff', size: .18, transparent: true, opacity: .7, blending: THREE.AdditiveBlending, depthWrite: false }));
  grupo.add(puntos);
  // calidad automática: en la más baja se quitan las partículas de datos que suben
  const calidad = n => { puntos.visible = n < 3; };

  const RADIO = ligero ? 70 : 90; // a esta distancia los edificios se materializan
  function update(t, dt, jugador, alConstruir) {
    LUZ.t = t;
    yoRef.x = jugador.x; yoRef.z = jugador.z;
    for (const f of fijos) { f.o.position.x = cerca(f.x, jugador.x); f.o.position.z = cerca(f.z, jugador.z); }
    for (const f of refugios) { f.vivo = !f.b.obj.roto && f.b.u > .6; f.g.visible = f.vivo; if (f.vivo) f.p.material.opacity = .25 + Math.sin(t * 3) * .1; }
    // onda expansiva en camino: cada cosa se rompe cuando el frente de la onda la alcanza
    for (let i = cola.length - 1; i >= 0; i--) if (t >= cola[i].cuando) { const c = cola[i]; destruye(c.o, t, c.parts, c.espera); cola.splice(i, 1); }
    trafico.update(t, dt, vida); for (let i = vida.sustos.length - 1; i >= 0; i--) if (t - vida.sustos[i].t > .4) vida.sustos.splice(i, 1);
    const radio = RADIO + Math.max(0, jugador.y) * 2; // desde arriba se materializa más ciudad
    for (const o of objetos) {
      const dist = Math.hypot(envD(o.x - jugador.x), envD(o.z - jugador.z)), antes = o.u;
      // lo destruido se reconstruye solo después de 20 s, cuando ya estás lejos
      if (o.roto && !o.construido && !o.titere && t - o.roto > (o.espera || 20) && dist > 35 && lejosDeOtros(o)) { o.roto = 0; o.prisa = 1; if (o.caja) o.caja.off = false; }
      animar(o, !o.roto && !o.sobra && dist < radio * (o.radio || 1) ? 1 : 0, dt, fx);
      if (antes === 0 && o.u > 0 && o.sonar && alConstruir) alConstruir(o, dist);
      if (o.vivo) o.vivo(t, dt);
    }
    fx.update(t);
    for (const { f, fase, b } of faros) f.visible = b.u > .98 && Math.sin(t * 2.4 + fase) > .2;
    const a = pg.attributes.position.array;
    for (let i = 0; i < NP; i++) { a[i * 3 + 1] += sp[i] * dt; if (a[i * 3 + 1] > 60) a[i * 3 + 1] = 0; a[i * 3] = cerca(a[i * 3], jugador.x); a[i * 3 + 2] = cerca(a[i * 3 + 2], jugador.z); }
    pg.attributes.position.needsUpdate = true;
  }

  // altura del piso: la banqueta mide 25 cm
  function piso(x, z) { const u = ((x + MITAD) % PASO + PASO) % PASO, v = ((z + MITAD) % PASO + PASO) % PASO; const m = CALLE / 2;
    return (u > m && u < PASO - m && v > m && v < PASO - m) ? .25 : 0; }
  // altura del piso contando las azoteas: sobre un edificio, el piso es su techo
  // las cajas con «base» (losas de lo que construyes) solo son piso si estás encima de ellas: adentro se camina por debajo
  function pisoEn(x, z, y = 1e9) { x = envC(x); z = envC(z); let m = -1e9; for (const c of cajas) if (!c.off && Math.abs(x - c.x) < c.hw + (c.pieza ? .45 : .3) && Math.abs(z - c.z) < c.hd + (c.pieza ? .45 : .3) && !(c.base && y < c.base - .1) && !enTunel(c, x, z)) m = Math.max(m, c.techo); return m > -1e9 ? m : piso(x, z); }
  // ---------- destrucción ----------
  // rompe lo que toque un círculo (x, z, radio) a la altura y: se deshace en cubitos y estalla en partículas
  function romper(x, z, y, radio, t, alto = 1.8, fuerza = 9) {
    let n = 0; romper.duro = null;
    for (const o of objetos) {
      if (o.roto || o.u < .3 || o.intocable || (o.hueco && o.hueco(cerca(x, o.x), cerca(z, o.z)))) continue;
      const ex = Math.max(0, Math.abs(envD(x - o.x)) - o.w / 2), ez = Math.max(0, Math.abs(envD(z - o.z)) - o.d / 2);
      if (ex * ex + ez * ez > radio * radio) continue;
      if (y > o.base + o.h - .05 || y + alto < o.base) continue;
      if (dureza(o) > fuerza) { if (!romper.duro || dureza(o) > dureza(romper.duro)) romper.duro = o; continue; }
      if (destruye(o, t, 420, 20)) n++;
    }
    return n;
  }
  // poder DESCOMPONER: el objeto se deshace rápido en cubitos (las partículas las pone poder.js) y vuelve a los 25 s
  // ciudad viva: main.js llena «vida» cada cuadro (dónde estás, cuánto miedo das, qué estorba a los autos)
  // y cualquier destrucción asusta a la gente cercana
  const vida = { x: 0, z: 0, miedoR: 0, obst: [], sustos: [], pitar: null, t: 0, otros: [] }; // otros: dónde están los demás jugadores de la sala
  // multijugador: lo roto solo se vuelve a armar cuando NINGÚN jugador está cerca (así todos lo ven igual)
  const lejosDeOtros = o => vida.otros.every(q => Math.hypot(envD(o.x - q.x), envD(o.z - q.z)) > 35);
  function asustar(x, z, R, t = LUZ.t) {
    for (const s of vida.sustos) if (Math.hypot(s.x - x, s.z - z) < 8 && t - s.t < .3) { s.R = Math.max(s.R, R); return; }
    if (vida.sustos.length < 24) vida.sustos.push({ x, z, R, t });
  }
  // puntos de destrucción: cada cosa rota suma (edificio 4, lo demás 1); main.js los convierte en el nivel de la BOMBA
  const stats = { pts: 0, n: 0, edif: 0 };
  const suma = o => { stats.pts += o.tipo === 'EDIFICIO' ? 4 : 1; stats.n++; if (o.tipo === 'EDIFICIO') stats.edif++; };
  // DUREZA: qué tanta fuerza se necesita para romper cada cosa (1 = cualquier golpe … 5 = rascacielos)
  const DUREZA = { PERSONA: 1, POSTE: 1, 'ÁRBOL': 1, AUTO: 2, CHIMENEA: 2, TANQUE: 2, 'GRÚA': 3, CASA: 3 };
  function dureza(o) {
    if (o.dureza) return o.dureza;
    return (o.dureza = o.tipo === 'EDIFICIO' ? (o.h < 14 ? 3 : o.h < 35 ? 4 : 5) : (DUREZA[o.tipo] || 1));
  }
  romper.duro = null; // lo último que no pudiste romper (para rebotar)
  function desintegrar(o, t) {
    if (o.roto) return false;
    o.roto = t; o.espera = 25; o.prisa = 9; if (o.caja) o.caja.off = true; if (o.cajas) for (const c of o.cajas) c.off = true; suma(o); avisaRoto(o); return true;
  }
  function destruye(o, t, parts, espera) {
    if (o.roto) return false;
    o.roto = t; o.espera = espera; o.prisa = 5; if (o.caja) o.caja.off = true; if (o.cajas) for (const c of o.cajas) c.off = true; suma(o); asustar(o.x, o.z, 14, t); avisaRoto(o);
    if (o.u > .3 && parts > 0) {
      const k = Math.min(parts, 40 + o.w * o.d * Math.min(o.h, 40) * .08);
      for (let i = 0; i < k; i++) fx.lanzar(o.x + (Math.random() - .5) * o.w, o.base + Math.random() * o.h, o.z + (Math.random() - .5) * o.d, 0, 0, 0, o.rojo || Math.random() < .2, true);
    }
    return true;
  }
  // onda expansiva: rompe todo en el radio R conforme llega el frente (dura D s y frena al final)
  // cuota > 0 (nuclear): rompe esa fracción de TODA la ciudad, lo más cercano primero, y el radio sale de ahí
  const cola = [];
  function onda(x, z, y, R, t, D, alto = 3, cuota = 0, fuerza = 9) {
    let lista = [];
    for (const o of objetos) {
      if (o.roto || (!cuota && o.u < .3) || dureza(o) > fuerza) continue;
      const ex = Math.max(0, Math.abs(envD(x - o.x)) - o.w / 2), ez = Math.max(0, Math.abs(envD(z - o.z)) - o.d / 2), d = Math.hypot(ex, ez);
      if (!cuota && (d > R || y > o.base + o.h - .05 || y + alto < o.base)) continue;
      lista.push([o, d]);
    }
    if (cuota) { lista.sort((a, b) => a[1] - b[1]); lista = lista.slice(0, Math.floor(objetos.length * cuota)); R = lista.length ? lista[lista.length - 1][1] + 8 : R; }
    for (const [o, d] of lista) cola.push({ o, cuando: t + D * (1 - Math.cbrt(Math.max(0, 1 - d / R))), parts: cuota ? 30 : 300, espera: cuota ? 28 + Math.random() * 16 : 20 });
    return { n: lista.length, R };
  }
  function zonaEn(x, z) { x = envC(x); z = envC(z); const i = Math.floor((x + MITAD) / PASO), j = Math.floor((z + MITAD) / PASO); return zonaDe(Math.max(0, Math.min(N - 1, i)), Math.max(0, Math.min(N - 1, j))); }
  // ciclo de día y noche: noche 0 = pleno día, 1 = noche; neon = brillo de las líneas
  function luz(noche) { LUZ.noche = noche; LUZ.neon = .55 + .45 * noche; pasto.emissiveIntensity = .2 + .4 * noche; }
  // ---------- multijugador: lo que se rompe aquí se rompe para todos ----------
  // cada cosa fija de la ciudad tiene una clave (tipo + posición); lo construido usa su id. Autos y personas no se comparten.
  let deOtro = false; const porClave = new Map();
  const clave = o => o.nid ? 'c:' + o.nid : o.mi ? o.mi : (o.tipo === 'AUTO' || o.tipo === 'PERSONA') ? null : o.tipo + '|' + Math.round(o.x * 2) + '|' + Math.round(o.z * 2) + '|' + Math.round(o.base);
  function avisaRoto(o) { if (deOtro) return; const k = clave(o); if (k) api.alRomper?.(k); }
  function romperRemoto(k, t) {
    if (!porClave.size || k.startsWith('c:')) { porClave.clear(); for (const o of objetos) { const c = clave(o); if (c) porClave.set(c, o); } }
    const o = porClave.get(k); if (!o || o.roto) return;
    deOtro = true; try { destruye(o, Math.max(t, .001), 260, 20); /* t = 0 si aún no le das JUGAR: 0 contaría como «no roto» */ } finally { deOtro = false; }
  }
  // tráfico compartido: el anfitrión de la sala manda dónde va cada auto y persona; los demás los mueven igual
  function traficoAplicar(est, t) {
    for (const [o, r] of trafico.aplicar(est, t)) {
      if (r && !o.roto) { deOtro = true; try { destruye(o, Math.max(t, .001), 120, 20); } finally { deOtro = false; } }
      else if (!r && o.roto) { o.roto = 0; o.prisa = 1; }
    }
  }
  const rotosActuales = () => objetos.filter(o => o.roto && !o.construido && !o.mi).map(clave).filter(Boolean);
  const api = { calidad, traficoEstado: () => trafico.estado(), traficoAplicar, limitarTrafico: (a, p) => trafico.limitar(a, p), rotosActuales, update, cajas, edificios, manzanas, arboles, piso, pisoEn, zonaEn, luz, romper, onda, dureza, desintegrar, objetos, refugios, enTunel, fondoTunel, fx, stats, vida, asustar, limite: 1e9 /* sin orillas */, romperRemoto, alRomper: null };
  return api;
}


// ---------------- objetos de los barrios ----------------
function extras({ grupo, r, objetos, cajas, fx, LUZ, arboles, chimeneas, tanques, gruas }) {
  // árboles holográficos del parque
  const tronco = new THREE.MeshStandardMaterial({ color: '#0f2a1e', emissive: '#1b6b45', emissiveIntensity: .5, roughness: .6 });
  const copaL = new THREE.LineBasicMaterial({ color: '#5ef0a8', transparent: true, opacity: .7 });
  for (const a of arboles) {
    const g = new THREE.Group(); g.position.set(a.x, .25, a.z); grupo.add(g);
    const mt = disolvente(tronco, '#8affc8', .3);
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(.14, .2, a.h * .55, 7), mt); tr.position.y = a.h * .275; g.add(tr);
    const mc = disolvente(new THREE.MeshStandardMaterial({ color: '#0d3b28', emissive: a.tono < .5 ? '#1fae6e' : '#22c3a0', emissiveIntensity: .6, transparent: true, opacity: .55, roughness: .4, depthWrite: false }), '#9dffd2', .35);
    const geoC = new THREE.IcosahedronGeometry(a.rc, 1); const copa = new THREE.Mesh(geoC, mc); copa.position.y = a.h * .55 + a.rc * .7; g.add(copa);
    const lc = copaL.clone(); const ln = new THREE.LineSegments(new THREE.EdgesGeometry(geoC), lc); ln.position.copy(copa.position); g.add(ln);
    objetos.push(materializable({ tipo: 'ÁRBOL', x: a.x, z: a.z, base: .25, w: a.rc * 2, d: a.rc * 2, h: a.h * .55 + a.rc * 1.7, porSeg: .5, crecer: (u) => {
      g.visible = u > .001; const v = u < 1 ? u * 1.02 : 1.02; mt.userData.uProg.value = mc.userData.uProg.value = v;
      lc.opacity = .7 * Math.min(1, u * 2) * LUZ.neon; mc.emissiveIntensity = .35 + .35 * LUZ.noche;
    }, vivo: (t) => { copa.rotation.y = t * .2 + a.tono * 5; ln.rotation.y = copa.rotation.y; } }));
    cajas.push({ x: a.x, z: a.z, w: .6, d: .6, hw: .25, hd: .25, techo: .25 + a.h * .55 + a.rc * 1.6 }); objetos[objetos.length - 1].caja = cajas[cajas.length - 1];
  }

  // chimeneas industriales (sueltan humo de partículas)
  const metal = new THREE.MeshStandardMaterial({ color: '#141b20', metalness: .8, roughness: .35, emissive: '#0d3324', emissiveIntensity: .5 });
  const aroM = new THREE.MeshBasicMaterial({ color: '#6ff5b8' });
  for (const c of chimeneas) {
    const g = new THREE.Group(); g.position.set(c.x, .25, c.z); grupo.add(g);
    const mm = disolvente(metal, '#6ff5b8', .45);
    const cil = new THREE.Mesh(new THREE.CylinderGeometry(.7, 1.05, c.h, 14), mm); cil.position.y = c.h / 2; g.add(cil);
    const aros = []; for (const y of [c.h * .35, c.h * .7, c.h - .2]) { const a = new THREE.Mesh(new THREE.TorusGeometry(.95, .07, 6, 20), aroM); a.rotation.x = Math.PI / 2; a.position.y = y; g.add(a); aros.push(a); }
    let humo = 0, listo = false;
    objetos.push(materializable({ tipo: 'CHIMENEA', x: c.x, z: c.z, base: .25, w: 2, d: 2, h: c.h, porSeg: .6, sonar: true, crecer: (u) => {
      g.visible = u > .001; mm.userData.uProg.value = u < 1 ? u * 1.02 : 1.02; for (const a of aros) a.visible = u > .9; listo = u >= 1;
    }, vivo: (t, dt) => { if (!listo) return; humo += dt * 7; while (humo >= 1) { humo -= 1; fx.lanzar(c.x + (Math.random() - .5) * .8, c.h + .4, c.z + (Math.random() - .5) * .8, 0, 0, 0, false, true); } } }));
    cajas.push({ x: c.x, z: c.z, w: 1.5, d: 1.5, hw: 1.05, hd: 1.05, techo: c.h + .25 }); objetos[objetos.length - 1].caja = cajas[cajas.length - 1];
  }
  // tanques industriales
  const tanqueL = new THREE.LineBasicMaterial({ color: '#34d399', transparent: true, opacity: .55 });
  for (const k of tanques) {
    const g = new THREE.Group(); g.position.set(k.x, .25, k.z); grupo.add(g);
    const mm = disolvente(metal, '#6ff5b8', .5);
    const geo = new THREE.CylinderGeometry(k.r, k.r, k.h, 24, 1); const cil = new THREE.Mesh(geo, mm); cil.position.y = k.h / 2; g.add(cil);
    const lt = tanqueL.clone(); const ln = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), lt); ln.position.y = k.h / 2; g.add(ln);
    objetos.push(materializable({ tipo: 'TANQUE', x: k.x, z: k.z, base: .25, w: k.r * 2, d: k.r * 2, h: k.h, porSeg: .6, sonar: true, crecer: (u) => {
      g.visible = u > .001; mm.userData.uProg.value = u < 1 ? u * 1.02 : 1.02; lt.opacity = .55 * Math.min(1, u * 3) * LUZ.neon;
    } }));
    cajas.push({ x: k.x, z: k.z, w: k.r + .45, d: k.r + .45, hw: k.r, hd: k.r, techo: k.h + .25 }); objetos[objetos.length - 1].caja = cajas[cajas.length - 1];
  }

  // grúas torre de la zona en construcción (estructura de líneas rojas, la pluma gira)
  const gruaL = new THREE.LineBasicMaterial({ color: '#ff4a4a', transparent: true, opacity: .85 });
  function celosia(largo, ancho, eje) { // armadura de líneas: 4 largueros + diagonales
    const p = [], seg = Math.max(1, Math.round(largo / ancho));
    const q = (a, b, c) => eje === 'y' ? [a, c, b] : [c, a, b]; // a,b = sección; c = a lo largo
    const s = ancho / 2, esq = [[-s, -s], [s, -s], [s, s], [-s, s]];
    for (const [a, b] of esq) p.push(...q(a, b, 0), ...q(a, b, largo));
    for (let i = 0; i < seg; i++) { const c0 = i * largo / seg, c1 = (i + 1) * largo / seg;
      for (let e = 0; e < 4; e++) { const [a0, b0] = esq[e], [a1, b1] = esq[(e + 1) % 4]; p.push(...q(a0, b0, i % 2 ? c0 : c1), ...q(a1, b1, i % 2 ? c1 : c0)); p.push(...q(a0, b0, c1), ...q(a1, b1, c1)); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return g;
  }
  for (const k of gruas) {
    const g = new THREE.Group(); g.position.set(k.x, .25, k.z); grupo.add(g);
    const lm = gruaL.clone();
    const mastil = new THREE.LineSegments(celosia(k.h, 1.6, 'y'), lm); g.add(mastil);
    const giro = new THREE.Group(); giro.position.y = k.h; g.add(giro);
    const pluma = new THREE.LineSegments(celosia(26, 1.2, 'x'), lm); pluma.position.x = -6; giro.add(pluma);
    const cabina = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.6, 1.8), new THREE.MeshBasicMaterial({ color: '#ff3030', transparent: true, opacity: .55 })); cabina.position.set(0, -1, 1.6); giro.add(cabina);
    const contra = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.6, 1.6), new THREE.MeshBasicMaterial({ color: '#5a1010' })); contra.position.set(-5, -.6, 0); giro.add(contra);
    const cable = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -k.h * .55, 0)]), lm); cable.position.x = 14; giro.add(cable);
    const gancho = new THREE.Mesh(new THREE.BoxGeometry(.8, .8, .8), new THREE.MeshBasicMaterial({ color: '#ff6060' })); gancho.position.set(14, -k.h * .55, 0); giro.add(gancho);
    const foco = new THREE.Mesh(new THREE.SphereGeometry(.4, 10, 10), new THREE.MeshBasicMaterial({ color: '#ff2020' })); foco.position.set(20, .8, 0); giro.add(foco);
    objetos.push(materializable({ tipo: 'GRÚA', x: k.x, z: k.z, base: .25, w: 2, d: 2, h: k.h, porSeg: .8, rojo: true, sonar: true, crecer: (u) => {
      g.visible = u > .001; lm.opacity = .85 * u; mastil.scale.y = Math.max(.001, Math.min(1, u * 1.3)); giro.visible = u > .75;
    }, vivo: (t) => { giro.rotation.y = Math.sin(t * .12 + k.fase) * 1.6 + k.fase; foco.visible = Math.sin(t * 3 + k.fase) > 0; } }));
    cajas.push({ x: k.x, z: k.z, w: 1.25, d: 1.25, hw: .8, hd: .8, techo: k.h + .25 }); objetos[objetos.length - 1].caja = cajas[cajas.length - 1];
  }
}

// ---------------- tráfico digital: autos de luz y personas holográficas ----------------
function crearTrafico(grupo, objetos, r, ligero) {
  const calles = []; for (let k = 1; k < N; k++) calles.push(-MITAD + k * PASO);
  const LIM = MITAD - 3;
  const lucesF = new THREE.MeshBasicMaterial({ color: '#ffffff' }), lucesT = new THREE.MeshBasicMaterial({ color: '#ff2a2a' });
  const franjaA = new THREE.MeshBasicMaterial({ color: '#38bdf8' }), franjaV = new THREE.MeshBasicMaterial({ color: '#34d399' });
  const estelaM = new THREE.MeshBasicMaterial({ color: '#ff3030', transparent: true, opacity: .35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const carro = new THREE.MeshStandardMaterial({ color: '#0d1620', metalness: .85, roughness: .25, emissive: '#0a2a40', emissiveIntensity: .4 });
  const movil = [];

  // autos: avanzan sobre su carril y dan la vuelta a la ciudad
  for (let n = 0; n < (ligero ? 24 : 44); n++) {
    const eje = n % 2 ? 'x' : 'z', calle = calles[Math.floor(r() * calles.length)], dir = r() < .5 ? 1 : -1;
    const g = new THREE.Group(); grupo.add(g);
    const mm = disolvente(carro, n % 3 ? '#7fdcff' : '#6ff5b8', .25);
    const cuerpo = new THREE.Mesh(new THREE.BoxGeometry(1.9, .62, 4.3), mm); cuerpo.position.y = .55; g.add(cuerpo);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.55, .5, 2.1), mm); cab.position.set(0, 1.1, -.25); g.add(cab);
    const fr = n % 3 ? franjaA : franjaV;
    const luces = new THREE.Group(); g.add(luces);
    for (const sx of [-1, 1]) {
      const f = new THREE.Mesh(new THREE.BoxGeometry(.05, .07, 4.1), fr); f.position.set(sx * .97, .38, 0); luces.add(f);
      const fa = new THREE.Mesh(new THREE.BoxGeometry(.45, .12, .05), lucesF); fa.position.set(sx * .6, .62, 2.16); luces.add(fa);
      const ta = new THREE.Mesh(new THREE.BoxGeometry(.5, .1, .05), lucesT); ta.position.set(sx * .6, .66, -2.16); luces.add(ta);
    }
    const estela = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 4), estelaM); estela.rotation.x = -Math.PI / 2; estela.position.set(0, .45, -4.2); luces.add(estela);
    const c = { eje, calle, dir, carril: dir * 2.4 * (eje === 'x' ? 1 : -1), s: (r() - .5) * 2 * LIM, v: 9 + r() * 8, g };
    g.rotation.y = eje === 'x' ? (dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (dir > 0 ? 0 : Math.PI);
    c.o = materializable({ tipo: 'AUTO', x: 0, z: 0, base: 0, w: 2, d: 4.3, h: 1.4, porSeg: .35, radio: .8, crecer: (u) => {
      g.visible = u > .001; mm.userData.uProg.value = u < 1 ? u * 1.02 : 1.02; luces.visible = u > .9;
    } });
    objetos.push(c.o); movil.push(c); c.o.rotY = g.rotation.y;
  }

  // personas holográficas que caminan por la orilla de las calles
  const geoT = new THREE.CapsuleGeometry(.17, .5, 3, 8), geoC = new THREE.SphereGeometry(.12, 10, 8), geoP = new THREE.CapsuleGeometry(.07, .62, 3, 6), geoB = new THREE.CapsuleGeometry(.05, .5, 3, 6);
  const tonos = ['#5fd4ff', '#6ff5b8', '#bfe9ff', '#7fdcff'];
  const cMiedo = new THREE.Color('#ff7a4a');
  for (let n = 0; n < (ligero ? 30 : 70); n++) {
    const eje = n % 2 ? 'x' : 'z', calle = calles[Math.floor(r() * calles.length)], dir = r() < .5 ? 1 : -1, lado = r() < .5 ? -1 : 1;
    const col = tonos[n % tonos.length];
    const cBase = new THREE.Color(col);
    const mm = disolvente(new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: .45, transparent: true, opacity: .5, roughness: .3, depthWrite: false }), '#ffffff', .1);
    const g = new THREE.Group(); grupo.add(g);
    const torso = new THREE.Mesh(geoT, mm); torso.position.y = 1.12; g.add(torso);
    const cabeza = new THREE.Mesh(geoC, mm); cabeza.position.y = 1.62; g.add(cabeza);
    const piernas = [], brazos = [];
    for (const sx of [-1, 1]) {
      const cad = new THREE.Group(); cad.position.set(sx * .09, .8, 0); g.add(cad);
      const p = new THREE.Mesh(geoP, mm); p.position.y = -.38; cad.add(p); piernas.push(cad);
      const hom = new THREE.Group(); hom.position.set(sx * .23, 1.38, 0); g.add(hom);
      const b = new THREE.Mesh(geoB, mm); b.position.y = -.3; hom.add(b); brazos.push(hom);
    }
    const esc = .92 + r() * .16; g.scale.setScalar(esc);
    const c = { eje, calle, dir, carril: lado * 4.3, s: (r() - .5) * 2 * LIM, v: 1.1 + r() * .6, g, fase: r() * 6, persona: true };
    g.rotation.y = eje === 'x' ? (dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (dir > 0 ? 0 : Math.PI);
    c.o = materializable({ tipo: 'PERSONA', x: 0, z: 0, base: 0, w: .5, d: .5, h: 1.8, porSeg: .18, radio: .75, crecer: (u) => {
      g.visible = u > .001; mm.userData.uProg.value = u < 1 ? u * 1.02 : 1.02;
    }, vivo: (t, dt) => {
      if (!g.visible) return;
      const va = c.vAnim ?? c.v; c.fase += dt * va * (c.asustada ? 2.6 : 4.2); const a = Math.sin(c.fase) * (c.asustada ? .9 : .5) * Math.min(1, va * 2);
      piernas[0].rotation.x = a; piernas[1].rotation.x = -a;
      if (c.asustada) { brazos[0].rotation.x = -2.7 + Math.sin(c.fase * 2) * .3; brazos[1].rotation.x = -2.7 - Math.sin(c.fase * 2) * .3; } // manos arriba
      else { brazos[0].rotation.x = -a * .8; brazos[1].rotation.x = a * .8; }
      mm.emissive.lerp(c.asustada ? cMiedo : cBase, Math.min(1, dt * 6));
      torso.position.y = 1.12 + Math.abs(Math.cos(c.fase)) * .03;
      mm.opacity = .5 + Math.sin(t * 8 + c.fase) * .05;
    } });
    objetos.push(c.o); movil.push(c); c.o.rotY = g.rotation.y;
  }

  // ---------- multijugador: índices, límite y «títeres» ----------
  const autos = movil.filter(c => !c.persona), personas = movil.filter(c => c.persona);
  autos.forEach((c, i) => { c.idx = i; c.o.mi = 'a:' + i; }); personas.forEach((c, i) => { c.idx = i; c.o.mi = 'p:' + i; });
  // en una sala todos usan la misma cantidad (la del celular) para ver exactamente lo mismo
  function limitar(nA, nP) { for (const c of autos) c.o.sobra = c.idx >= nA; for (const c of personas) c.o.sobra = c.idx >= nP; }
  const r1 = v => Math.round(v * 10) / 10;
  function estado() {
    const fila = c => [c.eje === 'x' ? 1 : 0, c.calle, r1(c.carril), c.dir, r1(c.s), r1(c.vs || 0), c.o.roto ? 1 : 0];
    return {
      a: autos.filter(c => !c.o.sobra).map(fila),
      p: personas.filter(c => !c.o.sobra).map(c => [...fila(c), c.asustada ? 1 : 0, Math.round(c.g.rotation.y * 100) / 100]),
    };
  }
  // aplica lo que manda el anfitrión; regresa [objeto, roto] para que la ciudad rompa o arme lo que toque
  function aplicar(est, t) {
    const res = [];
    const uno = (c, f) => {
      if (!c || c.o.sobra || !f) return;
      const eje = f[0] ? 'x' : 'z';
      if (eje !== c.eje || f[1] !== c.calle || f[2] !== c.carril || f[3] !== c.dir) { c.eje = eje; c.calle = f[1]; c.carril = f[2]; c.dir = f[3]; c.s = f[4]; }
      c.sMeta = f[4]; c.vsRem = f[5]; c.titereT = t; res.push([c.o, f[6]]);
      if (c.persona) { c.asustada = !!f[7]; c.rotRem = f[8]; }
    };
    (est.a || []).forEach((f, i) => uno(autos[i], f));
    (est.p || []).forEach((f, i) => uno(personas[i], f));
    return res;
  }

  // ---------- ciudad viva ----------
  const filas = new Map(), PANICO = 5.5;
  const posA = (c) => c.s, lat = (c) => c.calle + c.carril;
  function update(t, dt, J) {
    // autos agrupados por carril para saber quién va adelante
    filas.clear();
    for (const c of movil) if (!c.persona && !c.o.roto) { const k = c.eje + c.calle + '|' + c.dir; if (!filas.has(k)) filas.set(k, []); filas.get(k).push(c); }
    for (const c of movil) {
      if (c.o.sobra) continue;
      if (c.o.congelado) continue; // lo están apuntando con el poder: se queda quieto
      const sAnt = c.s;
      c.o.titere = c.titereT !== undefined && t - c.titereT < 1.5 && t >= c.titereT;
      if (c.o.titere) { // lo mueve el anfitrión: sigue su posición con suavidad (y adivina entre mensaje y mensaje)
        c.sMeta += c.vsRem * dt; const d = envD(c.sMeta - c.s);
        if (Math.abs(d) > 8) c.s = envC(c.sMeta); else c.s += d * Math.min(1, dt * 5);
        const v = Math.abs(c.vsRem), dir = Math.sign(c.vsRem) || c.dir;
        if (c.persona) { c.vAnim = v; c.g.rotation.y = c.rotRem ?? c.g.rotation.y; }
        else { c.vAct = v; c.g.rotation.y = c.eje === 'x' ? (dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (dir > 0 ? 0 : Math.PI); }
      } else if (c.persona) persona(c, t, dt, J); else auto(c, t, dt, J);
      c.vs = dt > 0 && Math.abs(c.s - sAnt) < 30 ? (c.s - sAnt) / dt : 0;
      if (c.s > MITAD) c.s -= VUELTA; else if (c.s < -MITAD) c.s += VUELTA; // sin orillas: sigue de largo y sale del otro lado
      const x = c.eje === 'x' ? c.s : c.calle + c.carril, z = c.eje === 'x' ? c.calle + c.carril : c.s;
      c.g.position.set(cerca(x, J.x), 0, cerca(z, J.z)); c.o.x = x; c.o.z = z;
    }
  }
  // AUTOS: frenan si tienes algo enfrente (tú, tus clones o un robot) y respetan al de adelante: así se forma la fila
  function auto(c, t, dt, J) {
    if (c.v0 === undefined) { c.v0 = c.v; c.vAct = c.v; c.pita = 0; }
    let hueco = 1e9, porTi = false;
    for (const o of filas.get(c.eje + c.calle + '|' + c.dir) || []) {
      if (o === c) continue; const d = envD(posA(o) - c.s) * c.dir; if (d > 0 && d < hueco) hueco = d;
    }
    hueco -= 5.6; // largo del auto + espacio
    const miLat = lat(c);
    for (const ob of J.obst) {
      const a = c.eje === 'x' ? ob.x : ob.z, l = c.eje === 'x' ? ob.z : ob.x;
      if (Math.abs(envD(l - miLat)) > 1.7 + ob.r) continue;
      const d = envD(a - c.s) * c.dir - 2.4 - ob.r;
      if (d > -2 && d < hueco) { hueco = Math.max(0, d); porTi = ob.tu; }
    }
    const meta = hueco < 14 ? Math.max(0, Math.min(c.v0, hueco * 1.3)) : c.v0;
    c.vAct += (meta - c.vAct) * Math.min(1, dt * (meta < c.vAct ? 5 : 1.4));
    if (c.vAct < .05) c.vAct = 0;
    c.s += c.vAct * c.dir * dt;
    c.frena = meta < c.v0 * .6;
    // si llevas rato estorbando, te pitan
    if (porTi && c.vAct < .3) { c.pita += dt; if (c.pita > 1.4 && J.pitar) { J.pitar(c.o.x, c.o.z); c.pita = -2 - Math.random() * 3; } } else c.pita = Math.min(c.pita, 0);
  }
  // PERSONAS: caminan tranquilas; si algo explota cerca o te ven con mucha energía, corren despavoridas.
  // Si pasas junto a ellas tranquilo, a veces se detienen a verte.
  function persona(c, t, dt, J) {
    const x = c.o.x, z = c.o.z;
    for (const s of J.sustos) if (Math.hypot(envD(x - s.x), envD(z - s.z)) < s.R) { c.panico = 4 + Math.random() * 2; c.hx = s.x; c.hz = s.z; c.mira = 0; }
    const dJ = Math.hypot(envD(x - J.x), envD(z - J.z));
    if (J.miedoR > 0 && dJ < J.miedoR) { c.panico = Math.max(c.panico || 0, 2.5); c.hx = J.x; c.hz = J.z; c.mira = 0; }
    else if (!c.panico && !c.mira && dJ < 5 && Math.random() < dt * .7) c.mira = 1.2 + Math.random();
    let v = c.v, dir = c.dir, rot;
    if (c.panico > 0) {
      c.panico -= dt; v = PANICO;
      const d = c.eje === 'x' ? envD(x - c.hx) : envD(z - c.hz); dir = d === 0 ? c.dir : Math.sign(d); // corre alejándose
    } else if (c.mira > 0) { c.mira -= dt; v = 0; rot = Math.atan2(envD(J.x - x), envD(J.z - z)); } // se queda viéndote
    c.s += v * dir * dt; c.vAnim = v; c.asustada = c.panico > 0;
    c.g.rotation.y = rot !== undefined ? rot : c.eje === 'x' ? (dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (dir > 0 ? 0 : Math.PI);
  }
  return { update, estado, aplicar, limitar };
}
