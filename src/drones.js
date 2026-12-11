// Drones policía: mientras más destruyes, más te buscan (★ a ★★★). Vuelan a tu alrededor, apuntan con una línea
// roja y disparan un láser: si no te mueves, te pega. Los derribas tocándolos (salta o hazte gigante), con tus clones,
// con DESCOMPONER o con la BOMBA. Si te teletransportas lejos, te pierden la pista un rato.
import * as THREE from 'three';

const NIVEL = [0, 20, 60, 120], MAXC = 170; // calor necesario para ★, ★★, ★★★

export function crearDrones(S, sonido, fx) {
  const lista = [];
  let calor = 0, sinRomper = 0, perdido = 0, ultX = 0, ultZ = 0, spawnT = 0;

  // ---------- modelo (sin luces propias: en celular cada luz cuesta mucho) ----------
  const mCuerpo = new THREE.MeshStandardMaterial({ color: '#141a24', emissive: '#0b1220', roughness: .4, metalness: .6 });
  const mBorde = new THREE.LineBasicMaterial({ color: '#9fb4d0', transparent: true, opacity: .8 });
  const gCuerpo = new THREE.BoxGeometry(.9, .28, .9), gBrazo = new THREE.BoxGeometry(1.7, .06, .1), gHelice = new THREE.RingGeometry(.22, .36, 20);
  const gFoco = new THREE.SphereGeometry(.09, 8, 6);
  function modelo() {
    const g = new THREE.Group();
    const c = new THREE.Mesh(gCuerpo, mCuerpo); c.add(new THREE.LineSegments(new THREE.EdgesGeometry(gCuerpo), mBorde)); g.add(c);
    const b1 = new THREE.Mesh(gBrazo, mCuerpo); b1.rotation.y = Math.PI / 4; const b2 = b1.clone(); b2.rotation.y = -Math.PI / 4; g.add(b1, b2);
    const helices = [];
    for (const [x, z] of [[.6, .6], [-.6, .6], [.6, -.6], [-.6, -.6]]) {
      const h = new THREE.Mesh(gHelice, new THREE.MeshBasicMaterial({ color: '#cfe6ff', transparent: true, opacity: .45, side: THREE.DoubleSide, depthWrite: false }));
      h.rotation.x = -Math.PI / 2; h.position.set(x, .18, z); g.add(h); helices.push(h);
    }
    const rojo = new THREE.Mesh(gFoco, new THREE.MeshBasicMaterial({ color: '#ff2a2a' })); rojo.position.set(.25, -.18, 0);
    const azul = new THREE.Mesh(gFoco, new THREE.MeshBasicMaterial({ color: '#2a6bff' })); azul.position.set(-.25, -.18, 0);
    const ojo = new THREE.Mesh(gFoco, new THREE.MeshBasicMaterial({ color: '#ff5050' })); ojo.position.set(0, -.12, .46); ojo.scale.setScalar(1.3);
    g.add(rojo, azul, ojo);
    return { g, helices, rojo, azul, ojo };
  }

  // línea de mira (roja delgada) y láser (grueso, se apaga rápido)
  function linea(color, op) {
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
    const l = new THREE.Line(geo, new THREE.LineBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending }));
    l.frustumCulled = false; l.visible = false; S.add(l); return l;
  }
  const setLinea = (l, a, b) => { const p = l.geometry.attributes.position.array; p[0] = a.x; p[1] = a.y; p[2] = a.z; p[3] = b.x; p[4] = b.y; p[5] = b.z; l.geometry.attributes.position.needsUpdate = true; };

  function crear(P) {
    const a = Math.random() * 6.283, m = modelo();
    const d = { ...m, x: P.x + Math.cos(a) * 70, z: P.z + Math.sin(a) * 70, y: 28, ang: a, R: 9 + Math.random() * 5, alt: 4.5 + Math.random() * 2,
      modo: 'llega', tDisp: 2 + Math.random() * 2, apunta: 0, tx: 0, ty: 0, tz: 0, baja: 0, vivo: true,
      mira: linea('#ff3030', .55), laser: linea('#ff6060', 1), laserT: 0, obj: { tipo: 'DRON', x: 0, z: 0, base: 0, w: 1.6, d: 1.6, h: .6, u: 1 } };
    d.obj.dron = d; d.g.position.set(d.x, d.y, d.z); S.add(d.g); lista.push(d);
  }
  function quitar(d) { S.remove(d.g); S.remove(d.mira); S.remove(d.laser); d.vivo = false; const i = lista.indexOf(d); if (i >= 0) lista.splice(i, 1); }
  // derribado: explota en chispas rojas y azules
  function derribar(d) {
    if (!d.vivo) return;
    for (let k = 0; k < 40; k++) fx.lanzar(d.x + (Math.random() - .5), d.y + (Math.random() - .5) * .6, d.z + (Math.random() - .5), 0, 0, 0, Math.random() < .6, true);
    sonido.efecto?.('dron'); quitar(d);
  }

  const estrellas = () => calor >= NIVEL[3] ? 3 : calor >= NIVEL[2] ? 2 : calor >= NIVEL[1] ? 1 : 0;
  const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();

  // ctx: { P, esc, jugando, clones, alGolpe(daño) }
  function update(t, dt, ctx) {
    const { P, esc } = ctx;
    // el calor baja si dejas de destruir (y mucho más rápido si te perdieron la pista)
    sinRomper += dt;
    if (perdido > 0) { perdido -= dt; calor = Math.max(0, calor - 10 * dt); }
    else if (sinRomper > 5) calor = Math.max(0, calor - 1.5 * dt);
    const n = estrellas(), quiere = ctx.jugando ? n * 2 : 0;
    const activos = lista.filter(d => d.modo !== 'seva');
    if (activos.length < quiere && t > spawnT) { crear(P); spawnT = t + 1.2; if (activos.length === 0) sonido.efecto?.('sirena'); }
    if (activos.length > quiere) activos[activos.length - 1].modo = 'seva';

    for (const d of [...lista]) {
      // a dónde va: llega volando, luego te rodea; a veces baja en picada (ahí lo alcanzas)
      d.ang += dt * (.45 + d.R * .01);
      const cx = perdido > 0 ? ultX : P.x, cz = perdido > 0 ? ultZ : P.z;
      d.baja = Math.max(0, d.baja - dt); if (!d.baja && Math.random() < dt * .12) d.baja = 2.2;
      let tx = cx + Math.cos(d.ang) * d.R * Math.max(1, esc * .6), tz = cz + Math.sin(d.ang) * d.R * Math.max(1, esc * .6);
      let ty = P.y + (d.baja ? 2.2 : d.alt) * Math.max(1, esc * .5);
      if (d.modo === 'seva') { tx = d.x + Math.cos(d.ang) * 40; tz = d.z + Math.sin(d.ang) * 40; ty = 60; }
      const k = Math.min(1, dt * (d.modo === 'llega' ? 1.2 : 2.2));
      d.x += (tx - d.x) * k; d.z += (tz - d.z) * k; d.y += (ty - d.y) * k;
      if (d.modo === 'llega' && Math.hypot(d.x - tx, d.z - tz) < 6) d.modo = 'orbita';
      if (d.modo === 'seva' && d.y > 55) { quitar(d); continue; }
      d.g.position.set(d.x, d.y + Math.sin(t * 3 + d.R) * .15, d.z);
      d.g.lookAt(P.x, d.y, P.z); d.g.rotation.z = Math.sin(t * 2 + d.R) * .08;
      for (const h of d.helices) h.rotation.z += dt * 40;
      const parp = Math.sin(t * 14) > 0; d.rojo.visible = parp; d.azul.visible = !parp;
      Object.assign(d.obj, { x: d.x, z: d.z, base: d.y - .3 });

      // disparo: 0.7 s apuntando (línea roja al lugar donde estabas) → láser. Si te moviste, falla.
      if (d.modo === 'orbita' && perdido <= 0 && ctx.jugando) {
        if (d.apunta > 0) {
          d.apunta -= dt;
          tmpA.set(d.x, d.y - .1, d.z); tmpB.set(d.tx, d.ty, d.tz); setLinea(d.mira, tmpA, tmpB); d.mira.visible = true; d.mira.material.opacity = .3 + Math.sin(t * 40) * .25;
          if (d.apunta <= 0) {
            d.mira.visible = false; setLinea(d.laser, tmpA, tmpB); d.laser.visible = true; d.laserT = .15; sonido.efecto?.('laser');
            const r = 1.3 * esc;
            if (Math.hypot(P.x - d.tx, P.z - d.tz) < r && Math.abs(P.y + esc - d.ty) < 1.6 * esc) ctx.alGolpe(7);
            d.tDisp = 1.8 + Math.random() * 1.6;
          }
        } else if ((d.tDisp -= dt) <= 0) { d.apunta = .7; d.tx = P.x; d.ty = P.y + esc; d.tz = P.z; }
      } else { d.mira.visible = false; d.apunta = 0; }
      if (d.laserT > 0) { d.laserT -= dt; d.laser.material.opacity = Math.max(0, d.laserT / .15); if (d.laserT <= 0) d.laser.visible = false; }

      // si lo tocas (saltando o siendo gigante), lo derribas
      const alcance = .9 + esc * .7;
      if (Math.hypot(P.x - d.x, P.z - d.z) < alcance && d.y > P.y - .5 && d.y < P.y + 1.9 * esc + .6) derribar(d);
    }
  }

  return {
    update, derribar, lista,
    // lo que rompes sube el calor (★)
    calor(pts) { if (pts > 0) { calor = Math.min(MAXC, calor + pts); sinRomper = 0; } },
    // teletransporte lejos: te pierden la pista 5 s y baja el calor
    despistar(x, z, dist) { if (dist > 35 && lista.length) { perdido = 5; ultX = x; ultZ = z; calor *= .6; return true; } return false; },
    // la bomba derriba los drones que alcance
    onda(x, z, R) { let n = 0; for (const d of [...lista]) if (Math.hypot(d.x - x, d.z - z) < R) { derribar(d); n++; } return n; },
    reiniciar() { calor = 0; for (const d of [...lista]) d.modo = 'seva'; },
    get estrellas() { return estrellas(); }, get perdido() { return perdido > 0; }, get calorV() { return calor; },
  };
}
