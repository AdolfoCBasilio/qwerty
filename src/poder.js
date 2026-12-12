// Poder de QWERTY: DESCOMPONER. E pone la mira; E otra vez descompone lo que apuntas (una persona, un auto, un
// árbol o un edificio entero) en las PIEZAS con las que está construido, como una vista explotada de CAD:
// carga (se congela, vibra y brilla) → las piezas se separan y flotan → cada pieza se deshace en polvo de luz.
// El objeto se reconstruye solo más tarde.
import * as THREE from 'three';

const CARGA = .6;
const TACTIL = matchMedia('(pointer: coarse)').matches; // segundos de carga antes de descomponer

// Los poderes de QWERTY: los tres primeros se apuntan con la mira; GIGANTE y DUPLICAR se activan al instante.
export const MODOS = [
  { id: 'DESCOMPONER', corto: 'DESCOMP.', c: '#ff4a4a', mira: true },
  { id: 'RECONSTRUIR', corto: 'RECONST.', c: '#4dffa0', mira: true },
  { id: 'TELETRANSPORTE', corto: 'TELEPORT', c: '#b98cff', mira: true },
  { id: 'GIGANTE', corto: 'GIGANTE', c: '#ffb02e', mira: false },
  { id: 'DUPLICAR', corto: 'DUPLICAR', c: '#5fd4ff', mira: false },
  { id: 'CONSTRUIR', corto: 'CONSTR.', c: '#ffd60a', mira: true },
];

export function crearPoder(S, cam, ciudad, sonido, acc = {}) {
  // ---------- polvo de luz propio (más denso que las partículas de construcción) ----------
  const MAX = 9000;
  const pos = new Float32Array(MAX * 3).fill(-9999), col = new Float32Array(MAX * 3), vel = new Float32Array(MAX * 3);
  const vida = new Float32Array(MAX), dur = new Float32Array(MAX), base = new Float32Array(MAX * 3), tgt = new Float32Array(MAX * 3), entra = new Uint8Array(MAX);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, '#fff'); gr.addColorStop(.3, 'rgba(255,255,255,.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const polvo = new THREE.Points(geo, new THREE.PointsMaterial({ size: .75, map: new THREE.CanvasTexture(cv), vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  polvo.frustumCulled = false; S.add(polvo);
  let k = 0, vivas = 0;
  const C1 = new THREE.Color('#ffffff'), C2 = new THREE.Color('#7fdcff'), C3 = new THREE.Color('#2f6bff'), tmp = new THREE.Color();

  function soltar(o, n) {
    const cx = o.x, cy = o.base + o.h / 2, cz = o.z;
    for (let i = 0; i < n; i++) {
      const j = k; k = (k + 1) % MAX; entra[j] = 0;
      // la mitad en la superficie (se ve la forma deshaciéndose) y la otra mitad por dentro
      let x = (Math.random() - .5) * o.w, y = Math.random() * o.h, z = (Math.random() - .5) * o.d;
      if (Math.random() < .5) { const c = Math.floor(Math.random() * 4); if (c === 0) x = o.w / 2; else if (c === 1) x = -o.w / 2; else if (c === 2) z = o.d / 2; else z = -o.d / 2; }
      x += cx; y += o.base; z += cz;
      pos.set([x, y, z], j * 3); base.set([x, y, z], j * 3);
      const dx = x - cx, dy = y - cy, dz = z - cz, L = Math.hypot(dx, dy, dz) || 1;
      const fuerza = (1.5 + Math.random() * 4.5) * (1 + Math.min(o.h, 60) / 25);
      // hacia afuera, un poco hacia arriba y con un giro (remolino)
      vel.set([dx / L * fuerza - dz / L * 1.2, dy / L * fuerza * .6 + 1 + Math.random() * 2.5, dz / L * fuerza + dx / L * 1.2], j * 3);
      dur[j] = 1.4 + Math.random() * 1.8 + Math.min(o.h, 60) / 40; vida[j] = -Math.random() * .25 * (y - o.base) / Math.max(1, o.h); // de arriba hacia abajo, casi al mismo tiempo
    }
    vivas = MAX;
  }

  // RECONSTRUIR: el polvo de luz llega de todos lados y se junta en la forma del objeto
  function juntar(o, n) {
    for (let i = 0; i < n; i++) {
      const j = k; k = (k + 1) % MAX; entra[j] = 1;
      let x = (Math.random() - .5) * o.w, y = Math.random() * o.h, z = (Math.random() - .5) * o.d;
      if (Math.random() < .6) { const c = Math.floor(Math.random() * 4); if (c === 0) x = o.w / 2; else if (c === 1) x = -o.w / 2; else if (c === 2) z = o.d / 2; else z = -o.d / 2; }
      x += o.x; y += o.base; z += o.z;
      const a = Math.random() * 6.283, b = Math.random() * 1.2 - .2, L = 4 + Math.min(o.h, 50) * .35 + Math.random() * 7;
      tgt.set([x, y, z], j * 3); base.set([x + Math.cos(a) * Math.cos(b) * L, y + Math.sin(b) * L, z + Math.sin(a) * Math.cos(b) * L], j * 3);
      pos.set(base.subarray(j * 3, j * 3 + 3), j * 3);
      dur[j] = .7 + Math.random() * .6; vida[j] = -Math.random() * .35;
    }
    vivas = MAX;
  }

  // ---------- piezas: cada objeto se desarma en las partes con las que está construido ----------
  // Cada pieza: geometría, posición armada (local, desde el centro de la base) y hacia dónde se separa (vista explotada).
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const caja3 = (a, b, c) => new THREE.BoxGeometry(a, b, c);
  const cil = (r1, r2, h, n = 12) => new THREE.CylinderGeometry(r1, r2, h, n);
  function piezasDe(tipo, o) {
    const L = [], w = o.w, d = o.d, h = o.h;
    const P = (geo, x, y, z, ex, ey, ez, tam) => L.push({ geo, en: V3(x, y, z), sale: V3(ex, ey, ez), tam: tam || V3(1, 1, 1) });
    if (tipo === 'EDIFICIO') {
      const n = Math.max(3, Math.min(12, Math.round(h / 5))), hp = h / n, abre = 1.5 + Math.min(w, d) * .18;
      for (let i = 0; i < n; i++) {
        const y = i * hp, sube = i * hp * .35 + i * .6;
        P(caja3(w * .98, .35, d * .98), 0, y + .17, 0, 0, sube, 0, V3(w, .35, d));                                   // losa
        P(caja3(w * .94, hp * .8, .18), 0, y + hp * .55, d / 2, 0, sube, abre + Math.random(), V3(w, hp, .2));        // fachadas
        P(caja3(w * .94, hp * .8, .18), 0, y + hp * .55, -d / 2, 0, sube, -abre - Math.random(), V3(w, hp, .2));
        P(caja3(.18, hp * .8, d * .94), w / 2, y + hp * .55, 0, abre + Math.random(), sube, 0, V3(.2, hp, d));
        P(caja3(.18, hp * .8, d * .94), -w / 2, y + hp * .55, 0, -abre - Math.random(), sube, 0, V3(.2, hp, d));
      }
      for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) P(caja3(.6, h, .6), sx * w * .46, h / 2, sz * d * .46, sx * abre * 1.6, h * .15, sz * abre * 1.6, V3(.6, h, .6)); // columnas
      P(caja3(w, .5, d), 0, h + .25, 0, 0, (n - 1) * hp * .35 + n * .6 + 3, 0, V3(w, .5, d));                        // azotea
    } else if (tipo === 'PERSONA') {
      P(new THREE.SphereGeometry(.13, 12, 10), 0, 1.62, 0, 0, .9, 0);                                              // cabeza
      P(new THREE.CapsuleGeometry(.17, .5, 4, 10), 0, 1.12, 0, 0, .35, -.25);                                       // torso
      P(new THREE.CapsuleGeometry(.05, .5, 3, 8), .24, 1.1, 0, .75, .45, 0); P(new THREE.CapsuleGeometry(.05, .5, 3, 8), -.24, 1.1, 0, -.75, .45, 0); // brazos
      P(new THREE.CapsuleGeometry(.07, .62, 3, 8), .09, .42, 0, .45, -.1, .25); P(new THREE.CapsuleGeometry(.07, .62, 3, 8), -.09, .42, 0, -.45, -.1, .25); // piernas
      P(new THREE.SphereGeometry(.05, 8, 6), .26, .78, 0, 1.1, .2, .2); P(new THREE.SphereGeometry(.05, 8, 6), -.26, .78, 0, -1.1, .2, .2); // manos
    } else if (tipo === 'AUTO') {
      P(caja3(1.9, .35, 4.3), 0, .4, 0, 0, -.05, 0, V3(1.9, .35, 4.3));                                            // chasis
      P(caja3(1.55, .5, 2.1), 0, 1.15, -.25, 0, 2.2, -.3, V3(1.6, .5, 2.1));                                       // cabina
      P(caja3(1.8, .08, 1.2), 0, .9, 1.5, 0, 1.4, 1.6, V3(1.8, .1, 1.2));                                          // cofre
      P(caja3(1.8, .08, .9), 0, .9, -1.75, 0, 1.3, -1.7, V3(1.8, .1, .9));                                         // cajuela
      P(caja3(.06, .55, 1.5), .97, .75, .1, 1.7, .4, .3, V3(.1, .55, 1.5)); P(caja3(.06, .55, 1.5), -.97, .75, .1, -1.7, .4, .3, V3(.1, .55, 1.5)); // puertas
      P(caja3(1.2, .5, .8), 0, .75, 1.4, 0, .7, 3, V3(1.2, .5, .8));                                               // motor
      for (const [sx, sz] of [[1, 1.35], [-1, 1.35], [1, -1.35], [-1, -1.35]]) { const r = cil(.36, .36, .26, 16); r.rotateZ(Math.PI / 2); P(r, sx * 1, .36, sz, sx * 2.2, .2, sz * 1.1, V3(.3, .72, .72)); } // ruedas
      P(caja3(1.6, .1, .1), 0, .65, 2.2, 0, .3, 3.6); P(caja3(1.6, .1, .1), 0, .7, -2.2, 0, .3, -3.6);            // faros
    } else if (tipo === 'ÁRBOL') {
      const tr = h * .45; P(cil(.14, .2, tr, 8), 0, tr / 2, 0, 0, -.2, 0, V3(.4, tr, .4));                           // tronco
      for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283; P(cil(.04, .07, w * .45, 6).rotateZ(1.1), Math.cos(a) * w * .15, tr * .9, Math.sin(a) * w * .15, Math.cos(a) * 1.5, .8, Math.sin(a) * 1.5); } // ramas
      for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; P(new THREE.IcosahedronGeometry(w * .22, 0), Math.cos(a) * w * .25, tr + w * .35 + (i % 2) * w * .2, Math.sin(a) * w * .25, Math.cos(a) * (2 + w * .4), 1.5 + (i % 3), Math.sin(a) * (2 + w * .4), V3(w * .4, w * .4, w * .4)); } // follaje
    } else if (tipo === 'POSTE') {
      P(cil(.08, .1, 3), 0, 1.5, 0, .4, -.1, 0, V3(.2, 3, .2)); P(cil(.07, .08, 3), 0, 4.5, 0, -.4, 1, 0, V3(.2, 3, .2));
      P(new THREE.SphereGeometry(.22, 10, 8), 0, 6.1, 0, 0, 2.5, 0); P(cil(.25, .3, .2), 0, 0.1, 0, 0, -.05, .8);
    } else if (tipo === 'CHIMENEA' || tipo === 'TANQUE') {
      const r = Math.min(w, d) / 2, n = Math.max(3, Math.min(8, Math.round(h / 3))), hs = h / n;
      for (let i = 0; i < n; i++) { const a = i * 2.4; P(cil(r, r, hs * .9, 18), 0, i * hs + hs / 2, 0, Math.cos(a) * (1 + r), i * hs * .4 + i * .5, Math.sin(a) * (1 + r), V3(r * 2, hs, r * 2)); } // anillos
      P(cil(r * 1.05, r * 1.05, .3, 18), 0, h + .15, 0, 0, n * hs * .4 + n * .5 + 2, 0, V3(r * 2, .3, r * 2));           // tapa
      if (tipo === 'TANQUE') for (const a of [0, 2.1, 4.2]) P(caja3(.25, h * .3, .25), Math.cos(a) * r, h * .15, Math.sin(a) * r, Math.cos(a) * (2 + r), -.2, Math.sin(a) * (2 + r), V3(.25, h * .3, .25));
    } else if (tipo === 'GRÚA') {
      const n = Math.max(4, Math.min(10, Math.round(h / 4))), hs = h / n;
      for (let i = 0; i < n; i++) { const a = i * 1.9; P(caja3(1.6, hs * .95, 1.6), 0, i * hs + hs / 2, 0, Math.cos(a) * 3, i * hs * .3, Math.sin(a) * 3, V3(1.6, hs, 1.6)); } // tramos del mástil
      P(caja3(26, 1.2, 1.2), 7, h + .6, 0, 4, n * hs * .3 + 4, 0, V3(26, 1.2, 1.2));                              // pluma
      P(caja3(1.8, 1.6, 1.8), 0, h - 1, 1.6, 0, n * hs * .3 + 1, 4, V3(1.8, 1.6, 1.8));                            // cabina
      P(caja3(2.2, 1.6, 1.6), -5, h - .6, 0, -5, n * hs * .3 + 2, 0, V3(2.2, 1.6, 1.6));                           // contrapeso
      P(caja3(.8, .8, .8), 14, h * .45, 0, 4, -2, 2);                                                               // gancho
    } else P(caja3(w, h, d), 0, h / 2, 0, 0, 2, 0, V3(w, h, d));
    return L;
  }

  const efectos = [];
  const SEPARA = 1.0, FLOTA = 1.8, DESHACE = .9; // segundos de cada fase
  function explotar(o, tipo, t) {
    const grupo = new THREE.Group(); grupo.position.set(o.x, o.base, o.z); grupo.rotation.y = o.rotY || 0; S.add(grupo);
    const lista = piezasDe(tipo, o), esc = 1 + Math.min(o.h, 60) / 30;
    for (const p of lista) {
      const cara = new THREE.MeshBasicMaterial({ color: '#7fdcff', transparent: true, opacity: .32, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
      const linea = new THREE.LineBasicMaterial({ color: '#e8f8ff', transparent: true, opacity: 1 });
      const m = new THREE.Mesh(p.geo, cara); const ln = new THREE.LineSegments(new THREE.EdgesGeometry(p.geo, 25), linea); m.add(ln);
      m.position.copy(p.en); grupo.add(m);
      p.m = m; p.cara = cara; p.linea = linea;
      p.giro = V3((Math.random() - .5) * .5, (Math.random() - .5) * .7, (Math.random() - .5) * .5).multiplyScalar(lista.length > 30 ? .35 : 1);
      p.sale.multiplyScalar(esc);
      p.retraso = Math.random() * .25;      // no todas se separan al mismo tiempo
      p.fin = SEPARA + FLOTA + Math.random() * .6;
      p.suelto = false;
    }
    efectos.push({ grupo, lista, t0: t, o });
  }
  const sale = (u) => 1 - Math.pow(1 - Math.min(1, Math.max(0, u)), 3);
  const wp = new THREE.Vector3();
  function actualizarPiezas(t, dt) {
    for (let e = efectos.length - 1; e >= 0; e--) {
      const ef = efectos[e], s = t - ef.t0; let quedan = 0;
      for (const p of ef.lista) {
        if (!p.m) continue;
        const u = (s - p.retraso) / SEPARA;
        // 1) se separa (vista explotada)  2) flota y gira despacio  3) se deshace en polvo
        const deriva = 1 + Math.max(0, s - SEPARA) * .08;
        p.m.position.copy(p.en).addScaledVector(p.sale, sale(u) * deriva);
        p.m.rotation.set(p.giro.x * sale(u) + p.giro.x * Math.max(0, s - SEPARA) * .3, p.giro.y * sale(u) + p.giro.y * Math.max(0, s - SEPARA) * .3, p.giro.z * sale(u));
        // brillo: destello blanco al separarse y luego cian que late
        const late = .26 + Math.sin(s * 5 + p.retraso * 20) * .06;
        p.cara.opacity = u < .3 ? .7 - u : late; p.linea.opacity = 1;
        const k = (s - p.fin) / DESHACE;
        if (k > 0) {
          if (!p.suelto) { // se deshace: polvo desde la pieza
            p.suelto = true; p.m.getWorldPosition(wp);
            const tx = Math.max(.3, p.tam.x), ty = Math.max(.3, p.tam.y), tz = Math.max(.3, p.tam.z);
            soltar({ x: wp.x, z: wp.z, base: wp.y - ty / 2, w: tx, d: tz, h: ty }, Math.round(Math.min(160, 12 + tx * ty * tz * .25)));
          }
          p.cara.opacity = late * (1 - k); p.linea.opacity = 1 - k;
          p.m.scale.setScalar(1 - k * .3);
          if (k >= 1) { ef.grupo.remove(p.m); p.geo.dispose(); p.m.children[0].geometry.dispose(); p.cara.dispose(); p.linea.dispose(); p.m = null; continue; }
        }
        quedan++;
      }
      if (!quedan) { S.remove(ef.grupo); efectos.splice(e, 1); }
    }
  }

  // ---------- mira y objetivo ----------
  const caja = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), new THREE.LineBasicMaterial({ color: '#ff4a4a', transparent: true, opacity: .9, depthTest: false }));
  caja.visible = false; caja.renderOrder = 10; S.add(caja);
  const ray = new THREE.Ray(), dir = new THREE.Vector3(), cmin = new THREE.Vector3(), cmax = new THREE.Vector3(), box = new THREE.Box3(), hit = new THREE.Vector3();
  const hMira = document.getElementById('mira'), hInfo = document.getElementById('miraInfo');
  let activa = false, blanco = null, carga = null, modo = 0, meta = null;
  const marca = new THREE.Mesh(new THREE.RingGeometry(.85, 1, 48), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .9, depthTest: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  marca.rotation.x = -Math.PI / 2; marca.renderOrder = 11; marca.visible = false; S.add(marca);
  const haz = new THREE.Mesh(new THREE.CylinderGeometry(.35, .35, 30, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .25, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  haz.visible = false; S.add(haz);
  // dónde pega la mira en el piso
  function suelo() {
    if (dir.y > -.01) return null;
    const d = (cam.position.y - .1) / -dir.y; if (d > 220) return null;
    return { p: cam.position.clone().addScaledVector(dir, d), d };
  }
  // RECONSTRUIR: lo descompuesto que apuntas y lo que está roto a su alrededor
  function buscarRoto() {
    cam.getWorldDirection(dir); ray.set(cam.position, dir);
    let mejor = null, dm = 220;
    for (const o of ciudad.objetos) {
      if (!o.roto) continue;
      box.set(cmin.set(o.x - o.w / 2, o.base, o.z - o.d / 2), cmax.set(o.x + o.w / 2, o.base + o.h, o.z + o.d / 2));
      if (!ray.intersectBox(box, hit)) continue;
      const d = hit.distanceTo(cam.position); if (d < dm && d > 1.5) { dm = d; mejor = o; }
    }
    const s = mejor ? { p: new THREE.Vector3(mejor.x, ciudad.piso(mejor.x, mejor.z), mejor.z), d: dm } : suelo();
    if (!s) return null;
    const R = mejor ? 10 : 16;
    const lista = ciudad.objetos.filter(o => o.roto && Math.hypot(o.x - s.p.x, o.z - s.p.z) < R + Math.max(o.w, o.d) / 2);
    return { p: s.p, d: s.d, R, lista };
  }
  // TELETRANSPORTE: el punto exacto a donde apuntas (piso, azotea o frente a una pared)
  function destino() {
    cam.getWorldDirection(dir); ray.set(cam.position, dir);
    let mejor = null, dm = 220, o0 = null;
    for (const o of ciudad.objetos) {
      if (o.roto || o.u < .6) continue;
      box.set(cmin.set(o.x - o.w / 2, o.base, o.z - o.d / 2), cmax.set(o.x + o.w / 2, o.base + o.h, o.z + o.d / 2));
      if (!ray.intersectBox(box, hit)) continue;
      const d = hit.distanceTo(cam.position); if (d < dm && d > 2) { dm = d; mejor = hit.clone(); o0 = o; }
    }
    const s = suelo();
    let p, d;
    if (mejor && (!s || dm < s.d)) {
      d = dm;
      if (mejor.y > o0.base + o0.h - .3) p = new THREE.Vector3(mejor.x, o0.base + o0.h, mejor.z);       // azotea
      else { const h = new THREE.Vector3(dir.x, 0, dir.z).normalize(); p = mejor.addScaledVector(h, -1.2); p.y = ciudad.piso(p.x, p.z); } // frente a la pared
    } else if (s) { p = s.p; p.y = ciudad.piso(p.x, p.z); d = s.d; }
    else { d = 70; p = cam.position.clone().addScaledVector(dir, d); p.y = Math.min(150, Math.max(ciudad.piso(p.x, p.z), p.y)); } // al cielo: apareces en el aire
    const L = ciudad.limite - 1; p.x = Math.max(-L, Math.min(L, p.x)); p.z = Math.max(-L, Math.min(L, p.z));
    return { p, d };
  }
  function reconstruir(m, t) {
    let n = 0;
    for (const o of m.lista) {
      if (acc.estorba && acc.estorba(o)) continue; // no se arma encima de ti
      juntar(o, Math.round(Math.min(700, 60 + o.w * o.d * o.h * .2)));
      o.roto = 0; o.prisa = 3; if (o.caja) o.caja.off = false; n++;
    }
    luz.color.set('#4dffa0'); luz.position.copy(m.p).setY(m.p.y + 6); luz.distance = 40; luz.intensity = 80; apagar = 1;
    sonido.efecto?.('reconst');
    acc.alReconstruir?.(n);
    acc.aviso?.(n ? `♻ ${n} RECONSTRUIDO${n > 1 ? 'S' : ''}` : 'AQUÍ NO HAY NADA DESCOMPUESTO');
  }
  const luz = new THREE.PointLight('#7fdcff', 0, 40, 1.5); S.add(luz);

  function buscar() {
    cam.getWorldDirection(dir); ray.set(cam.position, dir);
    let mejor = null, dm = 220;
    for (const o of acc.extras ? [...ciudad.objetos, ...acc.extras()] : ciudad.objetos) {
      if (o.roto || o.u < .6 || !o.tipo) continue;
      cmin.set(o.x - o.w / 2, o.base, o.z - o.d / 2); cmax.set(o.x + o.w / 2, o.base + o.h, o.z + o.d / 2);
      box.set(cmin, cmax);
      if (!ray.intersectBox(box, hit)) continue;
      const d = hit.distanceTo(cam.position);
      if (d < dm && d > 1.5) { dm = d; mejor = o; }
    }
    return mejor ? { o: mejor, d: dm } : null;
  }

  // E: primera vez pone la mira; segunda vez descompone lo que apuntas
  function boton(t) {
    if (acc.accion?.()) return; // manejando o en la grúa: E / PODER es la acción del vehículo
    if (carga) return;
    const M = MODOS[modo];
    if (!M.mira) { acc[M.id]?.(t); return; }
    if (!activa) { activa = true; hMira.classList.add('ve'); sonido.mira?.(true); return; }
    if (M.id === 'CONSTRUIR') { if (acc.construir?.(t)) { activa = false; hMira.classList.remove('ve', 'fijo'); } return; }
    if (M.id === 'RECONSTRUIR') { if (meta && (acc.gasta ? acc.gasta(15) : true)) reconstruir(meta, t); }
    else if (M.id === 'TELETRANSPORTE') { if (meta && (acc.gasta ? acc.gasta(20) : true)) { acc.TELETRANSPORTE?.(meta.p.clone(), t); sonido.efecto?.('tele'); } }
    else if (blanco && blanco.o.dron) { // un dron: se descompone al instante
      const o = blanco.o; soltar(o, o.dron.tipo === 'VIGILANTE' ? 500 : 220); if (o.dron.hp <= 1) explotar(o, 'DRON', t); acc.derribar?.(o.dron); sonido.descompone?.(.3);
    }
    else if (blanco) {
      carga = { o: blanco.o, t0: t, tipo: blanco.o.tipo };
      blanco.o.congelado = true; sonido.carga?.(Math.min(1, blanco.o.h / 40));
    }
    activa = false; hMira.classList.remove('ve', 'fijo');
  }
  function cancelar(conSonido) { if (activa && conSonido) sonido.mira?.(false); activa = false; hMira.classList.remove('ve', 'fijo'); }

  function update(t, dt) {
    // apuntando: busca el objetivo en el centro de la pantalla
    const M = MODOS[modo], tecla = TACTIL ? 'TOCA' : 'E';
    meta = null; marca.visible = haz.visible = false;
    if (activa && M.id === 'DESCOMPONER') {
      const b = buscar(); blanco = b;
      hMira.classList.toggle('fijo', !!b);
      hInfo.innerHTML = b ? `${b.o.tipo} · ${b.d.toFixed(0)} m<br><span>${tecla} = DESCOMPONER</span>` : '<span>APUNTA A ALGO</span>';
    } else if (activa && M.id === 'CONSTRUIR') {
      blanco = null; hInfo.innerHTML = acc.infoConstruir?.(tecla) || ''; hMira.classList.add('fijo');
    } else if (activa) {
      blanco = null; meta = M.id === 'RECONSTRUIR' ? buscarRoto() : destino();
      hMira.classList.toggle('fijo', !!meta);
      if (meta) {
        const R = meta.R || 1.2, late = 1 + Math.sin(t * 8) * .06;
        marca.visible = true; marca.position.copy(meta.p).setY(meta.p.y + .08); marca.scale.setScalar(R * late); marca.material.color.set(M.c);
        haz.visible = true; haz.position.copy(meta.p).setY(meta.p.y + 15); haz.scale.set(R * .6, 1, R * .6); haz.material.color.set(M.c);
      }
      hInfo.innerHTML = !meta ? '<span>APUNTA AL PISO O A UN EDIFICIO</span>' : M.id === 'RECONSTRUIR'
        ? `${meta.lista.length} DESCOMPUESTO${meta.lista.length === 1 ? '' : 'S'} · ${meta.d.toFixed(0)} m<br><span>${tecla} = RECONSTRUIR</span>`
        : `DESTINO · ${meta.d.toFixed(0)} m<br><span>${tecla} = TELETRANSPORTE</span>`;
    } else blanco = null;
    if (activa && !TACTIL) hInfo.innerHTML += '<br><span class="esc">ESC = CANCELAR</span>'; // en celular hay botón ✖

    // caja roja alrededor del objetivo (o del objeto que se está cargando)
    const o = carga ? carga.o : blanco && blanco.o;
    if (o) {
      caja.visible = true; caja.position.set(o.x, o.base + o.h / 2, o.z);
      const p = carga ? 1 + Math.sin((t - carga.t0) * 60) * .015 + (t - carga.t0) / CARGA * .04 : 1.04 + Math.sin(t * 8) * .02;
      caja.scale.set(o.w * p, o.h * p, o.d * p);
      caja.material.color.set(carga ? '#ffffff' : '#ff4a4a'); caja.material.opacity = carga ? .6 + Math.random() * .4 : .9;
    } else caja.visible = false;

    // carga: vibra y brilla; luego se descompone
    if (carga) {
      const u = (t - carga.t0) / CARGA;
      luz.position.set(carga.o.x, carga.o.base + carga.o.h / 2, carga.o.z); luz.distance = 15 + carga.o.h * 2;
      luz.intensity = u * (20 + carga.o.h * 6);
      // chispas que se juntan hacia el objeto mientras carga
      for (let i = 0; i < 3; i++) ciudad.fx.lanzar(carga.o.x + (Math.random() - .5) * carga.o.w, carga.o.base + Math.random() * carga.o.h, carga.o.z + (Math.random() - .5) * carga.o.d, 0, 0, 0, false, false);
      if (u >= 1) {
        const ob = carga.o, vol = ob.w * ob.d * ob.h;
        soltar(ob, Math.round(Math.min(1500, 80 + vol * .35)));
        explotar(ob, carga.tipo, t);
        acc.alDescomponer?.(ob.tipo, ob);
        ciudad.desintegrar(ob, t);
        sonido.descompone?.(Math.min(1, ob.h / 40));
        luz.intensity = 60 + ob.h * 12;
        carga.fin = t;
        carga = null; ob.congelado = false;
        apagar = 1;
      }
    }
    if (apagar > 0) { apagar = Math.max(0, apagar - dt * 1.2); luz.intensity *= Math.pow(.02, dt); }

    // polvo
    if (vivas > 0) {
      let quedan = 0;
      for (let i = 0; i < MAX; i++) {
        if (dur[i] <= 0) continue;
        vida[i] += dt;
        if (vida[i] < 0) { quedan++; continue; }
        const u = vida[i] / dur[i];
        if (entra[i] && u < 1) {
          quedan++; const e = u * u * (3 - 2 * u);
          for (let q = 0; q < 3; q++) pos[i * 3 + q] = base[i * 3 + q] + (tgt[i * 3 + q] - base[i * 3 + q]) * e;
          tmp.copy(C3).lerp(C1, u); const a = Math.sin(u * Math.PI) * .9;
          col[i * 3] = tmp.r * a * .6; col[i * 3 + 1] = tmp.g * a; col[i * 3 + 2] = tmp.b * a * .8;
          continue;
        }
        if (u >= 1) { dur[i] = 0; pos[i * 3 + 1] = -9999; col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = 0; continue; }
        quedan++;
        const f = Math.pow(.35, dt); // se frena
        vel[i * 3] *= f; vel[i * 3 + 1] = vel[i * 3 + 1] * f + .5 * dt; vel[i * 3 + 2] *= f;
        pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
        // blanco → cian → azul → se apaga (con mezcla aditiva, oscuro = transparente)
        if (u < .25) tmp.copy(C1).lerp(C2, u / .25); else tmp.copy(C2).lerp(C3, (u - .25) / .75);
        const a = (1 - u) * (1 - u) * (.8 + Math.random() * .2);
        col[i * 3] = tmp.r * a; col[i * 3 + 1] = tmp.g * a; col[i * 3 + 2] = tmp.b * a;
      }
      vivas = quedan;
      geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
    }

    actualizarPiezas(t, dt);
  }
  let apagar = 0;
  // para pruebas: descomponer un objeto directo
  function forzar(o, t) { carga = { o, t0: t, tipo: o.tipo }; o.congelado = true; }
  function elegir(i) { modo = (i + MODOS.length) % MODOS.length; if (activa && !MODOS[modo].mira) cancelar(); return MODOS[modo]; }
  // multijugador: a dónde apuntas (para que los demás vean tu haz de luz)
  //   columna: [color, x, y, z, R] · caja del objetivo: [color, x, base, z, w, h, d]
  function apunte() {
    const f = v => Math.round(v * 10) / 10;
    if (meta && marca.visible) return [MODOS[modo].c, f(meta.p.x), f(meta.p.y), f(meta.p.z), f(meta.R || 1.2)];
    const o = carga ? carga.o : blanco && blanco.o;
    if (o) return [carga ? '#ffffff' : '#ff4a4a', f(o.x), f(o.base), f(o.z), f(o.w), f(o.h), f(o.d)];
    return null;
  }
  return { apunte, boton, cancelar, update, forzar, elegir, siguiente: () => elegir(modo + 1), get modo() { return MODOS[modo]; }, get activa() { return activa; } };
}
