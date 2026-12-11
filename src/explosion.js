// Explosiones de QWERTY: la caída con Q crece con la altura.
// Impacto chico (anillo + chispa) → explosión con domo, bola de fuego y luz → arriba de 120 m, explosión nuclear
// (destello, bola de fuego, hongo, anillo de condensación, onda que barre la ciudad y cielo naranja).
import * as THREE from 'three';

export const ALTURA_NUCLEAR = 120;

export function crearExplosiones(S, fx) {
  const efectos = [];
  const estado = { tinte: 0, flash: 0 }; // los lee main.js (cielo naranja y destello en pantalla)

  // geometrías compartidas (no se desechan)
  const G = {
    anillo: new THREE.RingGeometry(.93, 1, 128),
    anilloAncho: new THREE.RingGeometry(.7, 1, 128),
    esfera: new THREE.SphereGeometry(1, 32, 20),
    domo: new THREE.SphereGeometry(1, 48, 18, 0, Math.PI * 2, 0, Math.PI / 2),
    tallo: new THREE.CylinderGeometry(.6, 1, 1, 32, 1, true),
    toro: new THREE.TorusGeometry(1, .16, 12, 64),
  };
  const aditivo = (color, op = 1) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const quitar = (m) => { S.remove(m); m.traverse(o => { if (o.material) o.material.dispose(); }); };
  const sale = (u) => 1 - (1 - Math.min(1, u)) ** 3;
  function efecto(obj, dur, paso, retraso = 0) { efectos.push({ obj, dur, paso, t: -retraso }); if (retraso <= 0) S.add(obj); else obj.visible = false, S.add(obj); }

  // ---------- piezas ----------
  function anillo(x, y, z, R, D, color, op, ancho = false, retraso = 0) {
    const m = new THREE.Mesh(ancho ? G.anilloAncho : G.anillo, aditivo(color, op)); m.rotation.x = -Math.PI / 2; m.position.set(x, y + .08, z);
    efecto(m, D, (u) => { m.scale.setScalar(.3 + sale(u) * R); m.material.opacity = op * (1 - u) ** 1.2; }, retraso);
  }
  function domo(x, y, z, R, D, color, op) {
    const m = new THREE.Mesh(G.domo, aditivo(color, op)); m.position.set(x, y, z);
    efecto(m, D, (u) => { const e = sale(u) * R; m.scale.set(e, e * .55, e); m.material.opacity = op * (1 - u) ** 1.6; });
  }
  const CF = [new THREE.Color('#ffffff'), new THREE.Color('#fff1a8'), new THREE.Color('#ffa12e'), new THREE.Color('#ff4a12'), new THREE.Color('#5a1a0a')];
  function colorFuego(u, c) { const k = Math.min(.999, u) * (CF.length - 1), i = Math.floor(k); return c.copy(CF[i]).lerp(CF[i + 1], k - i); }
  function fuego(x, y, z, r, vida, sube = 0) {
    const g = new THREE.Group(); g.position.set(x, y, z);
    const nucleo = new THREE.Mesh(G.esfera, aditivo('#ffffff', 1)), halo = new THREE.Mesh(G.esfera, aditivo('#ff9a3a', .5)); g.add(nucleo, halo);
    efecto(g, vida, (u) => {
      const s = r * (.25 + .75 * Math.sqrt(Math.min(1, u * 3.5)));
      nucleo.scale.setScalar(s); halo.scale.setScalar(s * 1.35);
      colorFuego(u, nucleo.material.color); colorFuego(Math.min(1, u + .2), halo.material.color);
      nucleo.material.opacity = (1 - u) ** 1.4; halo.material.opacity = .5 * (1 - u) ** 2;
      g.position.y = y + sube * sale(u);
    });
  }
  function luz(x, y, z, I, dist, vida) {
    const l = new THREE.PointLight('#ffb060', I, dist, 1.4); l.position.set(x, y + 3, z);
    efecto(l, vida, (u) => { l.intensity = I * (1 - u) ** 2; });
  }
  function chispas(x, y, z, n, rojo = false) {
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = Math.random() * 1.5; fx.lanzar(x + Math.cos(a) * r, y + .1 + Math.random(), z + Math.sin(a) * r, 0, 0, 0, rojo || Math.random() < .35, true); }
  }

  // ---------- impacto sin Q (solo se ve, no destruye) ----------
  function impacto(x, y, z, f) {
    anillo(x, y, z, 4 + f * 10, .8, '#7fdcff', .8);
    chispas(x, y, z, 20 + f * 80);
  }

  // ---------- explosión graduada (caída con Q, menos de 120 m) ----------
  // f = 0 (caída chica) … 1 (casi 120 m)
  function explotar(x, y, z, R, D, f) {
    anillo(x, y, z, R, D, '#ffd27a', .95, true);
    anillo(x, y, z, R * 1.15, D * 1.2, '#ff5a2a', .55, false, D * .12);
    anillo(x, y, z, R * .55, D * .8, '#ffffff', .7, false, D * .05);
    if (f > .12) domo(x, y, z, R * .85, D * 1.1, '#ffb066', .32 + f * .2);
    fuego(x, y + 1 + f * 3, z, 1.6 + f * 13, .55 + f * 1.3, f * 8);
    luz(x, y, z, 30 + f * 500, R * 2.2 + 10, .5 + f * 1.2);
    chispas(x, y, z, 40 + f * 520);
    estado.flash = Math.max(estado.flash, f > .55 ? (f - .55) * 1.4 : 0);
    estado.tinte = Math.max(estado.tinte, f > .45 ? (f - .45) * .7 : 0);
  }

  // ---------- explosión nuclear ----------
  function nuclear(x, y, z, R, D) {
    estado.flash = 1.2; estado.tinte = 1;
    fuego(x, y + 12, z, 34, 3.4, 45);
    luz(x, y, z, 6000, R * 2.5, 4);
    anillo(x, y, z, R, D, '#ffffff', 1, true);
    anillo(x, y, z, R * 1.08, D * 1.15, '#ff8a3a', .8, true, .25);
    anillo(x, y, z, R * .6, D * .9, '#ffd27a', .9, false, .1);
    domo(x, y, z, R * .9, D * 1.1, '#ffc78a', .55);
    domo(x, y, z, R * .45, D * .7, '#ffffff', .5);
    chispas(x, y, z, 900);

    // hongo: tallo que sube, sombrero de nubes que rueda, polvo en la base y anillo de condensación
    const h = new THREE.Group(); h.position.set(x, y, z);
    const humo = new THREE.MeshBasicMaterial({ color: '#fff4d0', transparent: true, opacity: .95, depthWrite: false, fog: false });
    const brillo = aditivo('#ff8a2a', .9);
    const tallo = new THREE.Mesh(G.tallo, humo), talloB = new THREE.Mesh(G.tallo, brillo); h.add(tallo, talloB);
    const sombrero = new THREE.Group(); h.add(sombrero);
    const bolas = [];
    const pon = (px, py, pz, r, grupo) => { const a = new THREE.Mesh(G.esfera, humo), b = new THREE.Mesh(G.esfera, brillo); a.position.set(px, py, pz); b.position.set(px, py, pz); grupo.add(a, b); bolas.push({ a, b, r, ph: Math.random() * 6 }); };
    pon(0, 4, 0, 1.15, sombrero);
    for (let i = 0; i < 12; i++) { const an = i / 12 * 6.283; pon(Math.cos(an) * .95, Math.sin(i * 1.7) * .25, Math.sin(an) * .95, .62 + Math.random() * .2, sombrero); }
    for (let i = 0; i < 7; i++) { const an = i / 7 * 6.283 + .3; pon(Math.cos(an) * .45, .75, Math.sin(an) * .45, .55, sombrero); }
    const base = new THREE.Group(); h.add(base);
    for (let i = 0; i < 16; i++) { const an = i / 16 * 6.283; pon(Math.cos(an), 0, Math.sin(an), .3 + Math.random() * .12, base); }
    const wilson = new THREE.Mesh(G.toro, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, fog: false })); wilson.rotation.x = Math.PI / 2; h.add(wilson);
    const CH = [new THREE.Color('#fff4d0'), new THREE.Color('#ffb04a'), new THREE.Color('#d8561e'), new THREE.Color('#6e3422'), new THREE.Color('#3b3438')];
    const vida = 18;
    efecto(h, vida, (u) => {
      const s = u * vida; // segundos
      const alto = 95 * sale(s / 6);                  // el tallo sube hasta ~95 m
      const rc = 8 + 30 * sale(s / 7);                 // radio del sombrero
      tallo.scale.set(5 + s * .5, alto, 5 + s * .5); tallo.position.y = alto / 2; talloB.scale.copy(tallo.scale).multiplyScalar(.7); talloB.scale.y = alto; talloB.position.y = alto / 2;
      sombrero.position.y = alto + 6; sombrero.scale.set(rc, rc * .62, rc); sombrero.rotation.y = s * .08;
      const rb = 10 + 45 * sale(s / 5); base.scale.set(rb, 4 + s * .25, rb);
      for (const q of bolas) { const k = q.r * (1 + Math.sin(s * 1.3 + q.ph) * .05); q.a.scale.setScalar(k); q.b.scale.setScalar(k * .8); }
      const kc = Math.min(.999, s / 12) * (CH.length - 1), i = Math.floor(kc); humo.color.copy(CH[i]).lerp(CH[i + 1], kc - i);
      humo.opacity = .95 * Math.min(1, (vida - s) / 5);
      brillo.opacity = .9 * Math.max(0, 1 - s / 6.5);
      // anillo de condensación (Wilson) a media altura
      const w = Math.max(0, Math.min(1, (s - 1.4) / 2.6)); wilson.position.y = alto * .55; wilson.scale.setScalar(12 + 50 * w); wilson.material.opacity = w > 0 ? .55 * Math.sin(w * Math.PI) : 0;
      // chispas que suben con el hongo durante los primeros segundos
      if (s < 3) for (let k = 0; k < 8; k++) { const an = Math.random() * 6.283, rr = Math.random() * rc; fx.lanzar(x + Math.cos(an) * rr, y + alto + Math.random() * 10, z + Math.sin(an) * rr, 0, 0, 0, Math.random() < .5, true); }
    });
  }

  function update(dt) {
    for (let i = efectos.length - 1; i >= 0; i--) {
      const e = efectos[i]; e.t += dt;
      if (e.t < 0) continue;
      e.obj.visible = true;
      const u = Math.min(1, e.t / e.dur); e.paso(u);
      if (u >= 1) { quitar(e.obj); efectos.splice(i, 1); }
    }
    estado.flash = Math.max(0, estado.flash - dt * .9);
    estado.tinte = Math.max(0, estado.tinte - dt / 9);
  }
  return { impacto, explotar, nuclear, update, estado };
}
