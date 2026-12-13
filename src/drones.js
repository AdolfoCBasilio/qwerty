// Policía de la ciudad. Mientras más destruyes, más te buscan:
//   ★     drones que vuelan a tu alrededor y disparan láser
//   ★★    drones + ROBOTS terrestres de dos ruedas que te persiguen por la calle
//   ★★★   drones + robots + un VIGILANTE: nave gigante que flota sobre la ciudad y lanza un rayo desde el cielo
// Todos avisan antes de disparar (línea roja o círculo en el piso): si te mueves, fallan.
// Se derrotan tocándolos, con tus clones, con DESCOMPONER o con la BOMBA (el vigilante aguanta 3 golpes).
// Si te teletransportas lejos, te pierden la pista un rato.
import * as THREE from 'three';

const NIVEL = [0, 20, 60, 120], MAXC = 170;            // calor necesario para ★, ★★, ★★★
const CUANTOS = { DRON: [0, 3, 4, 5], ROBOT: [0, 0, 2, 3], VIGILANTE: [0, 0, 0, 1] };

export function crearDrones(S, sonido, ciudad) {
  const fx = ciudad.fx, lista = [];
  let calor = 0, sinRomper = 0, spawnT = 0;
  // visión compartida: si alguno te ve, todos saben dónde estás. Si nadie te ve, buscan donde te vieron por última vez
  let vistoT = -99, gx = 0, gz = 0;

  // ---------- obstáculos: edificios, árboles, chimeneas… (las «cajas» de la ciudad) ----------
  const dentro = (x, y, z, m) => { for (const c of ciudad.cajas) if (!c.off && y < c.techo + m && Math.abs(x - c.x) < c.hw + m && Math.abs(z - c.z) < c.hd + m) return c; return null; };
  // ¿hay algo entre a y b? (devuelve lo que estorba)
  function tapa(ax, ay, az, bx, by, bz) {
    const x0 = Math.min(ax, bx), x1 = Math.max(ax, bx), z0 = Math.min(az, bz), z1 = Math.max(az, bz), yMin = Math.min(ay, by);
    const cand = ciudad.cajas.filter(c => !c.off && c.techo > yMin && c.x + c.hw > x0 && c.x - c.hw < x1 && c.z + c.hd > z0 && c.z - c.hd < z1);
    if (!cand.length) return null;
    const n = Math.ceil(Math.hypot(bx - ax, by - ay, bz - az) / 1.5);
    for (let i = 1; i < n; i++) {
      const u = i / n, x = ax + (bx - ax) * u, y = ay + (by - ay) * u, z = az + (bz - az) * u;
      for (const c of cand) if (y < c.techo - .1 && Math.abs(x - c.x) < c.hw && Math.abs(z - c.z) < c.hd) return c;
    }
    return null;
  }
  // mover volando sin atravesar nada: si choca de frente, se desliza por un lado; si no puede, sube para pasar por arriba
  function vuela(d, nx, ny, nz, dt) {
    if (!dentro(nx, ny, nz, 1)) { d.x = nx; d.y = ny; d.z = nz; return; }
    if (!dentro(nx, d.y, d.z, 1)) d.x = nx; else if (!dentro(d.x, d.y, nz, 1)) d.z = nz; else d.y += 9 * dt;
    if (dentro(d.x, d.y, d.z, .3)) d.y += 9 * dt;
  }

  // ---------- materiales compartidos (sin luces propias: en celular cada luz cuesta mucho) ----------
  const mGrafito = new THREE.MeshStandardMaterial({ color: '#161b24', emissive: '#0a0f18', roughness: .45, metalness: .65 });
  const mNegro = new THREE.MeshStandardMaterial({ color: '#07090d', roughness: .8, metalness: .2 });
  const mBorde = new THREE.LineBasicMaterial({ color: '#9fb4d0', transparent: true, opacity: .7 });
  const mRojo = new THREE.MeshBasicMaterial({ color: '#ff2a2a' }), mAzul = new THREE.MeshBasicMaterial({ color: '#2a6bff' });
  const mCian = new THREE.MeshBasicMaterial({ color: '#5fe8ff' });
  const conBorde = (geo, mat, op) => { const m = new THREE.Mesh(geo, mat); const l = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 25), op ? new THREE.LineBasicMaterial({ color: op, transparent: true, opacity: .9 }) : mBorde); m.add(l); return m; };

  // ---------- DRON ----------
  const gCuerpo = new THREE.BoxGeometry(.9, .28, .9), gBrazo = new THREE.BoxGeometry(1.7, .06, .1), gHelice = new THREE.RingGeometry(.22, .36, 20), gFoco = new THREE.SphereGeometry(.09, 8, 6);
  function modeloDron() {
    const g = new THREE.Group(); g.add(conBorde(gCuerpo, mGrafito));
    const b1 = new THREE.Mesh(gBrazo, mGrafito); b1.rotation.y = Math.PI / 4; const b2 = b1.clone(); b2.rotation.y = -Math.PI / 4; g.add(b1, b2);
    const helices = [];
    for (const [x, z] of [[.6, .6], [-.6, .6], [.6, -.6], [-.6, -.6]]) {
      const h = new THREE.Mesh(gHelice, new THREE.MeshBasicMaterial({ color: '#cfe6ff', transparent: true, opacity: .45, side: THREE.DoubleSide, depthWrite: false }));
      h.rotation.x = -Math.PI / 2; h.position.set(x, .18, z); g.add(h); helices.push(h);
    }
    const rojo = new THREE.Mesh(gFoco, mRojo); rojo.position.set(.25, -.18, 0);
    const azul = new THREE.Mesh(gFoco, mAzul); azul.position.set(-.25, -.18, 0);
    const ojo = new THREE.Mesh(gFoco, mRojo); ojo.position.set(0, -.12, .46); ojo.scale.setScalar(1.3);
    g.add(rojo, azul, ojo);
    return { g, helices, rojo, azul, gira: [] };
  }

  // ---------- ROBOT terrestre: cabeza blindada sobre dos piernas articuladas que terminan en ruedas ----------
  const gCabeza = new THREE.BoxGeometry(1.15, .62, .9), gFranja = new THREE.BoxGeometry(.06, .64, .92), gVisor = new THREE.BoxGeometry(.7, .07, .02);
  const gMuslo = new THREE.BoxGeometry(.2, .78, .24), gEspinilla = new THREE.BoxGeometry(.16, .78, .2), gMotor = new THREE.CylinderGeometry(.24, .24, .26, 16);
  const gLlanta = new THREE.TorusGeometry(.32, .1, 8, 20), gRin = new THREE.CylinderGeometry(.24, .24, .12, 10);
  function modeloRobot() {
    const g = new THREE.Group();
    const cuerpo = new THREE.Group(); cuerpo.position.y = 1.75; g.add(cuerpo);
    const cab = conBorde(gCabeza, mGrafito); cuerpo.add(cab);
    const f1 = new THREE.Mesh(gFranja, mRojo); f1.position.x = .33; cuerpo.add(f1);
    const visor = new THREE.Mesh(gVisor, mCian); visor.position.set(0, .12, .46); cuerpo.add(visor);
    const rojo = new THREE.Mesh(gFoco, mRojo); rojo.position.set(.3, .36, -.2); const azul = new THREE.Mesh(gFoco, mAzul); azul.position.set(-.3, .36, -.2); cuerpo.add(rojo, azul);
    const gira = [];
    for (const lado of [-1, 1]) {
      const cadera = new THREE.Group(); cadera.position.set(lado * .5, -.32, 0); cuerpo.add(cadera);
      const m = new THREE.Mesh(gMotor, mNegro); m.rotation.z = Math.PI / 2; cadera.add(m);
      const muslo = conBorde(gMuslo, mGrafito); muslo.position.set(lado * .08, -.36, .12); muslo.rotation.x = -.35; cadera.add(muslo);
      const fr = new THREE.Mesh(new THREE.BoxGeometry(.03, .6, .03), mRojo); fr.position.set(lado * .11, 0, .1); muslo.add(fr);
      const rodilla = new THREE.Group(); rodilla.position.set(lado * .08, -.7, .25); cadera.add(rodilla);
      const esp = conBorde(gEspinilla, mGrafito); esp.position.set(0, -.34, -.12); esp.rotation.x = .38; rodilla.add(esp);
      const rueda = new THREE.Group(); rueda.position.set(lado * .06, -.7, -.2); rodilla.add(rueda);
      const ll = new THREE.Mesh(gLlanta, mNegro); ll.rotation.y = Math.PI / 2; rueda.add(ll);
      const rin = conBorde(gRin, mGrafito, '#ff4a4a'); rin.rotation.z = Math.PI / 2; rueda.add(rin);
      gira.push(rueda);
    }
    return { g, helices: [], rojo, azul, gira, cuerpo };
  }

  // ---------- VIGILANTE: nave de guerra blindada que flota sobre tres pilares colgantes (trípode) ----------
  // Casco largo en forma de flecha, líneas de energía naranja, un escáner rojo colgando al centro y propulsores azules
  // al pie de cada pilar. Diseño original del juego (oscuro, imponente, con luz en las orillas).
  const mGlow = new THREE.MeshBasicMaterial({ color: '#ff6a1f' }), mGlowL = new THREE.LineBasicMaterial({ color: '#ff8a3d', transparent: true, opacity: .95 });
  function tira(w, h, d, x, y, z, padre) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mGlow); m.position.set(x, y, z); padre.add(m); return m; }
  function modeloVigilante() {
    const g = new THREE.Group();
    // casco: silueta de flecha vista desde arriba, extruida y biselada
    const f = new THREE.Shape();
    f.moveTo(0, 17); f.lineTo(6, 9); f.lineTo(7.5, -6); f.lineTo(4, -13); f.lineTo(-4, -13); f.lineTo(-7.5, -6); f.lineTo(-6, 9); f.closePath();
    const gc = new THREE.ExtrudeGeometry(f, { depth: 3.2, bevelEnabled: true, bevelThickness: .6, bevelSize: .6, bevelSegments: 1 });
    gc.rotateX(Math.PI / 2); gc.translate(0, 1.6, 0);
    const casco = new THREE.Mesh(gc, mGrafito); casco.add(new THREE.LineSegments(new THREE.EdgesGeometry(gc, 20), mGlowL)); g.add(casco);
    // cabina elevada y placas de blindaje
    const gk = new THREE.BoxGeometry(5, 1.8, 9); const cab = conBorde(gk, mGrafito, '#ff8a3d'); cab.position.set(0, 2.4, 2); g.add(cab);
    const vent = tira(3.6, .25, .2, 0, 2.6, 6.55, g); vent.material = mCian;
    for (const s of [-1, 1]) { tira(.2, .2, 18, s * 6.9, .2, 0, g); tira(.2, .2, 7, s * 3.2, 1.75, -9, g); }
    tira(9, .2, .2, 0, -1.2, -12.6, g);
    // tres pilares colgantes con propulsores
    const pilares = [];
    for (const [x, z] of [[0, 12], [-5.2, -9], [5.2, -9]]) {
      const pg = new THREE.Group(); pg.position.set(x, -1.6, z); g.add(pg);
      const gp = new THREE.CylinderGeometry(1.5, 1.9, 10, 6); const pil = conBorde(gp, mGrafito, '#ff8a3d'); pil.position.y = -5; pg.add(pil);
      tira(.18, 8, .18, 1.55, -4.6, 0, pg); tira(.18, 8, .18, -1.55, -4.6, 0, pg);
      const pie = conBorde(new THREE.BoxGeometry(3.6, 1.6, 4.2), mGrafito, '#ff8a3d'); pie.position.y = -10.6; pg.add(pie);
      tira(3.7, .18, .18, 0, -10.2, 2.15, pg);
      const llama = new THREE.Mesh(new THREE.ConeGeometry(1.2, 4, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#4aa8ff', transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      llama.rotation.x = Math.PI; llama.position.y = -13.4; pg.add(llama); pilares.push(llama);
    }
    // escáner rojo colgando al centro
    const ojo = new THREE.Mesh(new THREE.SphereGeometry(1.8, 20, 14), new THREE.MeshBasicMaterial({ color: '#ff2020' })); ojo.position.set(0, -2.4, 1); g.add(ojo);
    const aro = new THREE.Mesh(new THREE.TorusGeometry(2.4, .2, 6, 24), mGlow); aro.rotation.x = Math.PI / 2; aro.position.set(0, -2.4, 1); g.add(aro);
    const rojo = new THREE.Mesh(gFoco, mRojo), azul = new THREE.Mesh(gFoco, mAzul); rojo.scale.setScalar(7); azul.scale.setScalar(7);
    rojo.position.set(7, 1, -6); azul.position.set(-7, 1, -6); g.add(rojo, azul);
    // reflector rojo que te sigue
    const cono = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#ff5050', transparent: true, opacity: .1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    cono.frustumCulled = false; S.add(cono);
    const foco = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ color: '#ff3030', transparent: true, opacity: .28, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    foco.rotation.x = -Math.PI / 2; foco.renderOrder = 11; S.add(foco);
    return { g, helices: [], rojo, azul, gira: [], cono, foco, pilares, ojo };
  }
  // aviso del rayo: círculo rojo en el piso que se cierra; luego columna de luz
  const gAviso = new THREE.RingGeometry(.88, 1, 48), gColumna = new THREE.CylinderGeometry(1, 1, 1, 24, 1, true);

  // ---------- utilidades ----------
  // láser con grosor: un tubo brillante + un halo más ancho (las líneas de 1 px no se veían)
  const geoTubo = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true); geoTubo.translate(0, .5, 0); geoTubo.rotateX(Math.PI / 2);
  function linea(color, op, grueso = op > .8 ? .13 : .07) {
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending });
    const l = new THREE.Mesh(geoTubo, mat); l.userData.g = grueso;
    const halo = new THREE.Mesh(geoTubo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op * .3, depthWrite: false, blending: THREE.AdditiveBlending }));
    halo.scale.set(3, 3, 1); halo.onBeforeRender = () => { halo.material.opacity = l.material.opacity * .3; }; l.add(halo);
    l.frustumCulled = halo.frustumCulled = false; l.visible = false; S.add(l); return l;
  }
  const setLinea = (l, a, b) => { const L = a.distanceTo(b); l.position.copy(a); l.lookAt(b); l.scale.set(l.userData.g, l.userData.g, Math.max(.01, L)); };
  const libre = (x, z) => !ciudad.cajas.some(c => !c.off && Math.abs(x - c.x) < c.hw + .9 && Math.abs(z - c.z) < c.hd + .9) && Math.abs(x) < ciudad.limite && Math.abs(z) < ciudad.limite;

  function crear(tipo, P) {
    const a = Math.random() * 6.283;
    let m, x = P.x + Math.cos(a) * 70, z = P.z + Math.sin(a) * 70, y = 28, obj;
    if (tipo === 'DRON') { m = modeloDron(); obj = { w: 1.6, d: 1.6, h: .6 }; }
    else if (tipo === 'ROBOT') {
      m = modeloRobot(); obj = { w: 1.4, d: 1.4, h: 2.2 };
      for (let k = 0; k < 12; k++) { const b = Math.random() * 6.283, r = 45 + Math.random() * 15; x = P.x + Math.cos(b) * r; z = P.z + Math.sin(b) * r; if (libre(x, z)) break; }
      y = ciudad.piso(x, z);
    } else { m = modeloVigilante(); x = P.x + Math.cos(a) * 140; z = P.z + Math.sin(a) * 140; y = 60; obj = { w: 22, d: 32, h: 20 }; }
    const d = { ...m, tipo, x, z, y, ang: a, R: tipo === 'ROBOT' ? 7 + Math.random() * 4 : 5 + Math.random() * 4, alt: 3 + Math.random() * 2,
      modo: 'llega', tDisp: 2 + Math.random() * 2, apunta: 0, tx: 0, ty: 0, tz: 0, baja: 0, vivo: true, vel: 0, hp: tipo === 'VIGILANTE' ? 3 : 1,
      mira: linea(tipo === 'ROBOT' ? '#ffc23d' : '#ff3030', .55), laser: linea(tipo === 'ROBOT' ? '#ffd76a' : '#ff6060', 1), laserT: 0, cx: P.x, cz: P.z,
      obj: { tipo, base: 0, u: 1, x, z, ...obj } };
    if (tipo === 'VIGILANTE') {
      d.aviso = new THREE.Mesh(gAviso, new THREE.MeshBasicMaterial({ color: '#ff3030', transparent: true, opacity: .9, depthTest: false, side: THREE.DoubleSide }));
      d.aviso.rotation.x = -Math.PI / 2; d.aviso.renderOrder = 12; d.aviso.visible = false; S.add(d.aviso);
      d.columna = new THREE.Mesh(gColumna, new THREE.MeshBasicMaterial({ color: '#ff5a5a', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      d.columna.visible = false; S.add(d.columna); d.tDisp = 3;
      sonido.efecto?.('vigilante');
    }
    d.obj.dron = d; d.g.position.set(x, y, z); S.add(d.g); lista.push(d);
  }
  function quitar(d) {
    for (const o of [d.g, d.mira, d.laser, d.cono, d.foco, d.aviso, d.columna, d.destello]) if (o) S.remove(o);
    d.vivo = false; const i = lista.indexOf(d); if (i >= 0) lista.splice(i, 1);
  }
  // un golpe: los drones y robots caen con uno; el vigilante aguanta 3
  let cbDerribar = null;
  function derribar(d, dano = 1) {
    if (!d.vivo) return false;
    d.hp -= dano;
    const big = d.tipo === 'VIGILANTE', n = big ? 90 : 40, s = big ? 14 : 1;
    for (let k = 0; k < n; k++) fx.lanzar(d.x + (Math.random() - .5) * s, d.y + (Math.random() - .5) * (big ? 4 : .8) + (d.tipo === 'ROBOT' ? 1 : 0), d.z + (Math.random() - .5) * s, 0, 0, 0, Math.random() < .6, true);
    if (d.hp > 0) { sonido.efecto?.('golpe'); d.golpeT = .25; return false; }
    ciudad.asustar(d.x, d.z, big ? 60 : 14);
    if (big) { for (let k = 0; k < 200; k++) fx.lanzar(d.x + (Math.random() - .5) * 26, d.y + (Math.random() - .5) * 6, d.z + (Math.random() - .5) * 26, 0, 0, 0, true, true); sonido.explosion?.(.8); }
    else sonido.efecto?.('dron');
    quitar(d); cbDerribar?.(d); return true;
  }

  const estrellas = () => calor >= NIVEL[3] ? 3 : calor >= NIVEL[2] ? 2 : calor >= NIVEL[1] ? 1 : 0;
  const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();

  // apunta y dispara un láser (drones y robots): 0.7 s de línea roja al lugar donde estabas; si te moviste, falla
  const gDest = new THREE.SphereGeometry(.35, 12, 10);
  function destello(d, ox, oy, oz, t) {
    if (!d.destello) { d.destello = new THREE.Mesh(gDest, new THREE.MeshBasicMaterial({ color: d.tipo === 'ROBOT' ? '#ffd76a' : '#ff3a3a', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); S.add(d.destello); }
    const dur = d.tipo === 'ROBOT' ? .3 : .55, k = 1 - Math.max(0, d.apunta) / dur;
    d.destello.visible = true; d.destello.position.set(ox, oy, oz); d.destello.scale.setScalar(.6 + k * 2.2); d.destello.material.opacity = .45 + .45 * Math.abs(Math.sin(t * 28));
  }
  function disparo(d, t, dt, ctx, ox, oy, oz) {
    const { P, esc } = ctx;
    if (d.destello) d.destello.visible = false;
    if (d.apunta > 0) {
      d.apunta -= dt; destello(d, ox, oy, oz, t); // aviso: el arma brilla cada vez más justo antes de disparar
      tmpA.set(ox, oy, oz); tmpB.set(d.tx, d.ty, d.tz); setLinea(d.mira, tmpA, tmpB); d.mira.visible = true; d.mira.material.opacity = .3 + Math.sin(t * 40) * .25;
      if (d.apunta <= 0) {
        d.mira.visible = false; setLinea(d.laser, tmpA, tmpB); d.laser.visible = true; d.laserT = .15; sonido.efecto?.('laser'); ciudad.asustar(d.tx, d.tz, 9);
        if (Math.hypot(P.x - d.tx, P.z - d.tz) < (d.tipo === 'ROBOT' ? 1.5 : 1.3) * esc && Math.abs(P.y + esc - d.ty) < 1.6 * esc) { ctx.alGolpe(d.tipo === 'ROBOT' ? 6 : 5, d.x, d.z); if (d.tipo === 'ROBOT') ctx.ralentiza?.(2.5); }
        d.tDisp = (d.tipo === 'ROBOT' ? .45 : 1) + Math.random() * (d.tipo === 'ROBOT' ? .35 : .9);
      }
    } else if ((d.tDisp -= dt) <= 0) { d.apunta = d.tipo === 'ROBOT' ? .3 : .55; d.tx = P.x; d.ty = P.y + esc; d.tz = P.z;
      if (d.tipo === 'ROBOT') { const k = .17 + Math.random() * .15; /* calibrado: ~35 % de aciertos si corres recto, ~10 % en zigzag */ d.tx += vjx * k; d.tz += vjz * k; } } // los robots apuntan a donde vas a estar
  }

  // el vigilante desintegra un edificio con su rayo (no cuenta para tu bomba ni tu búsqueda)
  function abrirPaso(d, c, t, ctx) {
    const antes = ciudad.stats.pts, antesN = ciudad.stats.n, antesE = ciudad.stats.edif;
    const o = ciudad.objetos.find(o => o.caja === c && !o.roto);
    if (o) ciudad.desintegrar(o, t); c.off = true;
    // el rayo es ancho: se lleva también lo que esté pegado (abre un hueco de una vez)
    for (const c2 of ciudad.cajas) if (!c2.off && c2.techo > 6 && Math.hypot(c2.x - c.x, c2.z - c.z) < Math.max(c.hw, c.hd) + 10) {
      const o2 = ciudad.objetos.find(q => q.caja === c2 && !q.roto); if (o2) ciudad.desintegrar(o2, t); c2.off = true;
    }
    ciudad.stats.pts = antes; ciudad.stats.n = antesN; ciudad.stats.edif = antesE;
    const r = Math.max(c.hw, c.hd) + 1, alto = d.y - 2.4;
    d.columna.visible = true; d.columna.position.set(c.x, alto / 2, c.z); d.columna.scale.set(r, alto, r); d.columnaT = .9; d.radio = r;
    tmpA.set(d.x, d.y - 2.4, d.z); tmpB.set(c.x, c.techo, c.z); setLinea(d.laser, tmpA, tmpB); d.laser.visible = true; d.laserT = .5;
    for (let q = 0; q < 120; q++) fx.lanzar(c.x + (Math.random() - .5) * r * 2, Math.random() * c.techo, c.z + (Math.random() - .5) * r * 2, 0, 0, 0, true, true);
    sonido.efecto?.('rayo'); ctx.sacude?.(1); ciudad.asustar(c.x, c.z, 45);
  }

  // ctx: { P, esc, jugando, alGolpe(daño) }
  const posJ = { x: 0, z: 0 }; let vjx = 0, vjz = 0;
  let tAhora = 0; const LUZT = () => tAhora;
  function update(t, dt, ctx) {
    const { P, esc } = ctx; tAhora = t;
    if (dt > 0) { vjx += ((P.x - posJ.x) / dt - vjx) * Math.min(1, dt * 8); vjz += ((P.z - posJ.z) / dt - vjz) * Math.min(1, dt * 8); if (Math.hypot(vjx, vjz) > 80) vjx = vjz = 0; }
    posJ.x = P.x; posJ.z = P.z;
    sinRomper += dt;
    const sinVer = t - vistoT;
    if (lista.some(d => d.modo !== 'llega') && sinVer > (ctx.escondido ? 2 : 5)) calor = Math.max(0, calor - (ctx.escondido ? 12 : 7) * dt); // escondido: te dejan de buscar
    else if (sinRomper > 5) calor = Math.max(0, calor - 1.5 * dt);
    const n = estrellas();
    // llegan (de uno en uno) los que faltan; si baja la búsqueda, los que sobran se van
    if (t > spawnT) for (const tipo of ['DRON', 'ROBOT', 'VIGILANTE']) {
      const quiere = ctx.jugando ? CUANTOS[tipo][n] : 0, act = lista.filter(d => d.tipo === tipo && d.modo !== 'seva');
      if (act.length < quiere) { const nadie = !lista.length; crear(tipo, P); spawnT = t + 1.2; if (nadie) { sonido.efecto?.('sirena'); vistoT = t; gx = P.x; gz = P.z; } break; }
      if (act.length > quiere) act[act.length - 1].modo = 'seva';
    }

    for (const d of [...lista]) {
      // ¿te ve? (se revisa 4 veces por segundo)
      if (!(t < d.vT)) {
        d.vT = t + .22 + Math.random() * .1;
        const alcance = d.tipo === 'VIGILANTE' ? 150 : 95, ojoY = d.tipo === 'ROBOT' ? d.y + .8 : d.tipo === 'VIGILANTE' ? d.y - 2.4 : d.y;
        if (ctx.escondido) { d.ve = false; d.tapaC = null; } // en un refugio: no te ven
        else d.ve = d.modo !== 'seva' && Math.hypot(P.x - d.x, P.z - d.z) < alcance && !(d.tapaC = tapa(d.x, ojoY, d.z, P.x, P.y + esc, P.z));
        if (d.ve && ctx.jugando) { vistoT = t; gx = P.x; gz = P.z; }
      }
      const conoce = t - vistoT < 1;
      const cx = conoce ? P.x : gx, cz = conoce ? P.z : gz;
      const parp = Math.sin(t * 14) > 0; d.rojo.visible = parp; d.azul.visible = !parp;
      for (const h of d.helices) h.rotation.z += dt * 40;
      if (d.laserT > 0) { d.laserT -= dt; d.laser.material.opacity = Math.max(0, d.laserT / .15); if (d.laserT <= 0) d.laser.visible = false; }
      const ataca = d.modo !== 'seva' && d.modo !== 'llega' && d.ve && ctx.jugando;

      if (d.tipo === 'DRON') {
        d.ang += dt * (.9 + Math.sin(t * .7 + d.R) * .4); // zumban a tu alrededor, cambiando de ritmo
        d.baja = Math.max(0, d.baja - dt); if (!d.baja && Math.random() < dt * .4) d.baja = 1.6; // se te echan encima seguido
        let tx = cx + Math.cos(d.ang) * d.R * Math.max(1, esc * .6), tz = cz + Math.sin(d.ang) * d.R * Math.max(1, esc * .6), ty = P.y + (d.baja ? 1.6 : d.alt) * Math.max(1, esc * .5);
        if (d.baja) { tx = cx + Math.cos(d.ang) * 2.5; tz = cz + Math.sin(d.ang) * 2.5; } // te pasan rozando
        if (d.modo === 'seva') { tx = d.x + Math.cos(d.ang) * 40; tz = d.z + Math.sin(d.ang) * 40; ty = 60; }
        const k = Math.min(1, dt * (d.modo === 'llega' ? 1.6 : 3.2));
        let mx = (tx - d.x) * k, my = (ty - d.y) * k, mz = (tz - d.z) * k; const m = Math.hypot(mx, mz), tope = 28 * Math.max(1, esc * .6) * dt; // drones: tope 28 m/s
        if (m > tope) { mx *= tope / m; mz *= tope / m; }
        vuela(d, d.x + mx, d.y + my, d.z + mz, dt);
        if (d.modo === 'llega' && Math.hypot(d.x - tx, d.z - tz) < 6) d.modo = 'orbita';
        if (d.modo === 'seva' && d.y > 55) { quitar(d); continue; }
        d.g.position.set(d.x, d.y + Math.sin(t * 3 + d.R) * .15, d.z); d.g.lookAt(P.x, d.y, P.z); d.g.rotation.z = Math.sin(t * 2 + d.R) * .08;
        Object.assign(d.obj, { x: d.x, z: d.z, base: d.y - .3 });
        if (ataca) disparo(d, t, dt, ctx, d.x, d.y - .1, d.z); else { d.mira.visible = false; d.apunta = 0; if (d.destello) d.destello.visible = false; }
      }

      else if (d.tipo === 'ROBOT') {
        // rueda por la calle hasta un punto a tu alrededor y se detiene a disparar
        d.ang += dt * .25;
        let tx = cx + Math.cos(d.ang) * d.R * Math.max(1, esc * .5), tz = cz + Math.sin(d.ang) * d.R * Math.max(1, esc * .5);
        if (d.modo === 'seva') { tx = d.x + Math.cos(d.ang) * 50; tz = d.z + Math.sin(d.ang) * 50; }
        const dx = tx - d.x, dz = tz - d.z, dist = Math.hypot(dx, dz);
        const vMeta = dist > 1.2 ? Math.min(38 * Math.max(1, esc * .6), dist * 3) : 0; d.vel += (vMeta - d.vel) * Math.min(1, dt * 6); // más rápidos que los drones (y que tú corriendo)
        if (dist > .05) {
          const sx = dx / dist * d.vel * dt, sz = dz / dist * d.vel * dt;
          if (libre(d.x + sx, d.z)) d.x += sx; else d.ang += dt * 2; // si un edificio le estorba, rodea
          if (libre(d.x, d.z + sz)) d.z += sz; else d.ang += dt * 2;
        }
        if (d.modo === 'llega' && dist < 8) d.modo = 'cerca';
        if (d.modo === 'seva' && Math.hypot(d.x - P.x, d.z - P.z) > 90) { quitar(d); continue; }
        d.y = ciudad.piso(d.x, d.z);
        const mira = d.vel > 2 ? Math.atan2(dx, dz) : Math.atan2(P.x - d.x, P.z - d.z);
        let dr = mira - (d.rot || 0); dr = Math.atan2(Math.sin(dr), Math.cos(dr)); d.rot = (d.rot || 0) + dr * Math.min(1, dt * 6);
        d.g.position.set(d.x, d.y, d.z); d.g.rotation.y = d.rot;
        d.cuerpo.position.y = 1.75 + Math.sin(t * 9) * .03 * Math.min(1, d.vel / 4) - (d.apunta > 0 ? .12 : 0); // se agacha para apuntar
        d.cuerpo.rotation.x = Math.min(.25, d.vel * .015);
        for (const r of d.gira) r.rotation.x -= d.vel * dt / .38;
        Object.assign(d.obj, { x: d.x, z: d.z, base: d.y });
        d.y += 1.1; // para los golpes: el centro del robot
        if (ataca && Math.hypot(d.x - P.x, d.z - P.z) < 34 * Math.max(1, esc * .5)) disparo(d, t, dt, ctx, d.x, d.y + .75, d.z); else { d.mira.visible = false; d.apunta = 0; if (d.destello) d.destello.visible = false; }
      }

      else { // VIGILANTE: se pone frente a ti, a la vista, bajo e imponente; te sigue con el reflector y te caza
        const fx0 = Math.sin(ctx.camYaw + Math.PI), fz0 = Math.cos(ctx.camYaw + Math.PI);
        d.ang += dt * .35;
        // delante de la cámara (así siempre lo ves), buscando un hueco entre edificios para bajar
        if (!d.hueco || t > d.huecoT) {
          const E = Math.max(1, esc * .5), lx = Math.cos(ctx.camYaw), lz = -Math.sin(ctx.camYaw);
          let mejor = null;
          for (const dist of [52, 44, 60, 36, 68]) for (const lat of [0, 10, -10, 20, -20]) {
            const x = cx + fx0 * dist * E + lx * lat, z = cz + fz0 * dist * E + lz * lat;
            let techo = ciudad.piso(x, z);
            for (const c of ciudad.cajas) if (!c.off && Math.abs(x - c.x) < c.hw + 5 && Math.abs(z - c.z) < c.hd + 5) techo = Math.max(techo, c.techo);
            if (!mejor || techo < mejor.techo - .5) mejor = { x, z, techo };
            if (techo < P.y + 3) break;
          }
          d.hueco = mejor; d.huecoT = t + .8;
        }
        let tx = d.hueco.x + Math.cos(d.ang) * 3, tz = d.hueco.z + Math.sin(d.ang) * 3;
        // bajo e imponente: los pies de los pilares quedan unos 3 m arriba de lo que tenga debajo
        let ty = Math.max(P.y + 14, d.hueco.techo + 15) - (d.apunta > 0 ? 2.5 : 0);
        if (d.modo === 'seva') { tx = d.x + Math.cos(d.ang) * 80; tz = d.z + Math.sin(d.ang) * 80; ty = 110; }
        // velocidad: un poco más rápido que tú corriendo (24 m/s): si no corres, te alcanza; si está lejos, acelera para volver
        const dist = Math.hypot(tx - d.x, tz - d.z), lejos = Math.hypot(P.x - d.x, P.z - d.z);
        const vMax = (lejos > 90 ? 55 : 27) * Math.max(1, esc * .8), paso = Math.min(dist, Math.max(dist * Math.min(1, dt * 2.2), 0), vMax * dt);
        const nx = d.x + (dist > .01 ? (tx - d.x) / dist * paso : 0), nz = d.z + (dist > .01 ? (tz - d.z) / dist * paso : 0);
        d.y += (ty - d.y) * Math.min(1, dt * 1.2);
        const pies = d.y - 12.5;
        let tope = null; for (const c of ciudad.cajas) if (!c.off && c.techo > pies && Math.abs(nx - c.x) < c.hw + 8 && Math.abs(nz - c.z) < c.hd + 8) { tope = c; break; }
        if (!tope) { d.x = nx; d.z = nz; }
        else { const sx = d.x + (nx - d.x), libreX = !ciudad.cajas.some(c => !c.off && c.techo > pies && Math.abs(sx - c.x) < c.hw + 8 && Math.abs(d.z - c.z) < c.hd + 8); if (libreX) d.x = sx; }
        // abrirse paso: destruye lo que le estorba o lo que te tapa, con un rayo (cada 4 s)
        const estorbo = tope || (d.modo === 'vigila' && !d.ve && Math.hypot(P.x - d.x, P.z - d.z) < 110 ? d.tapaC : null);
        if (estorbo && estorbo.techo > 6 && !(t < d.pasoT) && d.modo !== 'seva' && ctx.jugando) { d.pasoT = t + (tope ? .25 : 1.2); abrirPaso(d, estorbo, t, ctx); }
        if (d.modo === 'llega' && Math.hypot(d.x - tx, d.z - tz) < 25) { d.modo = 'vigila'; ctx.sacude?.(.6); }
        if (d.modo === 'seva' && d.y > 100) { quitar(d); continue; }
        // siempre te da la cara, con una inclinación hacia adelante cuando avanza
        const rumboV = Math.atan2(P.x - d.x, P.z - d.z); let dr = rumboV - (d.rot || 0); dr = Math.atan2(Math.sin(dr), Math.cos(dr)); d.rot = (d.rot || 0) + dr * Math.min(1, dt * 2.5);
        d.g.position.set(d.x, d.y + Math.sin(t * .9) * .5, d.z); d.g.rotation.set(Math.min(.12, Math.hypot(tx - d.x, tz - d.z) * .004), d.rot, Math.sin(t * .6) * .03);
        if (d.golpeT > 0) { d.golpeT -= dt; d.g.position.x += (Math.random() - .5) * .9; }
        for (const l of d.pilares) { l.scale.y = .8 + Math.random() * .4; l.material.opacity = .45 + Math.random() * .2; }
        d.ojo.scale.setScalar(1 + (d.apunta > 0 ? Math.sin(t * 30) * .15 : 0));
        Object.assign(d.obj, { x: d.x, z: d.z, base: d.y - 13 });
        // reflector: te sigue con muy poco retraso
        d.cx += (cx - d.cx) * Math.min(1, dt * 3); d.cz += (cz - d.cz) * Math.min(1, dt * 3);
        const piso = ciudad.pisoEn(d.cx, d.cz), ox = d.x + Math.sin(d.rot) * 1, oz = d.z + Math.cos(d.rot) * 1, oy = d.y - 2.4;
        tmpA.set(d.cx - ox, piso - oy, d.cz - oz); const L = tmpA.length();
        d.cono.position.set((ox + d.cx) / 2, (oy + piso) / 2, (oz + d.cz) / 2); d.cono.scale.set(3.2, L, 3.2);
        d.cono.quaternion.setFromUnitVectors(tmpB.set(0, 1, 0), tmpA.normalize().negate());
        d.foco.position.set(d.cx, piso + .06, d.cz); d.foco.scale.setScalar(3.2);
        const ve = d.modo !== 'seva'; d.cono.visible = d.foco.visible = ve;
        // ataque en 3 tiempos:
        //  1) RASTREO 0.8 s: el círculo rojo te persigue (pitido que se acelera)
        //  2) BLOQUEO 0.35 s: el círculo se congela y parpadea — ¡muévete!
        //  3) RAYO: columna de energía. Si sigues dentro, es letal
        if (ataca) {
          if (d.apunta > 0) {
            const antes = d.apunta; d.apunta -= dt;
            const rastreo = d.apunta > .35;
            if (rastreo) { d.tx = P.x; d.tz = P.z; d.ty = ciudad.pisoEn(P.x, P.z); }
            const bip = rastreo ? .2 : .07;
            if (Math.floor(antes / bip) !== Math.floor(d.apunta / bip)) sonido.efecto?.(rastreo ? 'bip' : 'bip2');
            d.aviso.visible = true; d.aviso.position.set(d.tx, d.ty + .1, d.tz);
            d.aviso.scale.setScalar(d.radio * (rastreo ? 1.25 + Math.sin(t * 12) * .1 : 1));
            d.aviso.material.color.set(rastreo ? '#ff3030' : '#ffffff'); d.aviso.material.opacity = rastreo ? .8 : (Math.sin(t * 50) > 0 ? 1 : .2);
            if (!rastreo) { d.cono.material.opacity = .25; d.cx = d.tx; d.cz = d.tz; }
            if (d.apunta <= 0) {
              d.aviso.visible = false; d.columnaT = .7; sonido.efecto?.('rayo'); ciudad.asustar(d.tx, d.tz, 30); ctx.sacude?.(.9); d.cono.material.opacity = .1;
              const alto = d.y - 2.4 - d.ty;
              d.columna.visible = true; d.columna.position.set(d.tx, d.ty + alto / 2, d.tz); d.columna.scale.set(d.radio, alto, d.radio);
              for (let q = 0; q < 70; q++) fx.lanzar(d.tx + (Math.random() - .5) * d.radio * 2, d.ty + Math.random() * 2, d.tz + (Math.random() - .5) * d.radio * 2, 0, 0, 0, true, true);
              if (Math.hypot(P.x - d.tx, P.z - d.tz) < d.radio + .4 * esc) ctx.alGolpe(240, d.x, d.z); // letal
              d.tDisp = 1.2 + Math.random() * .8;
            }
          } else if ((d.tDisp -= dt) <= 0) { d.apunta = 1.15; d.radio = 4 * Math.max(1, esc * .45); }
        } else { d.aviso.visible = false; d.apunta = 0; }
        if (d.columnaT > 0) { d.columnaT -= dt; d.columna.material.opacity = Math.max(0, d.columnaT / .7) * .9; d.columna.scale.x = d.columna.scale.z = d.radio * (1 + (.7 - d.columnaT) * .6); if (d.columnaT <= 0) d.columna.visible = false; }
      }

      // si lo tocas (corriendo encima, saltando o siendo gigante), lo derribas
      if (d.tipo !== 'VIGILANTE') {
        const alcance = .9 + esc * .7;
        if (Math.hypot(P.x - d.x, P.z - d.z) < alcance && d.y > P.y - .5 && d.y < P.y + 1.9 * esc + .6) derribar(d);
      }
    }
  }

  return {
    // mundo sin orillas: cuando das la vuelta, los drones se recorren contigo
    desplazar(dx, dz) {
      gx += dx; gz += dz; posJ.x += dx; posJ.z += dz;
      for (const d of lista) {
        d.x += dx; d.z += dz; d.tx += dx; d.tz += dz; d.cx += dx; d.cz += dz; d.obj.x += dx; d.obj.z += dz;
        d.g.position.x += dx; d.g.position.z += dz; d.mira.visible = d.laser.visible = false;
        for (const o of [d.aviso, d.columna]) if (o) { o.position.x += dx; o.position.z += dz; }
      }
    },
    update, derribar, lista, crear, set alDerribar(f) { cbDerribar = f; },
    calor(pts) { if (pts > 0) { calor = Math.min(MAXC, calor + pts); sinRomper = 0; vistoT = Math.max(vistoT, tAhora - 1); gx = posJ.x; gz = posJ.z; } }, // la gente te reporta
    despistar(x, z, dist) { if (dist > 35 && lista.length) { vistoT = -99; gx = x; gz = z; calor *= .6; for (const d of lista) { d.ve = false; d.vT = LUZT() + 1.5; } return true; } return false; },
    // la bomba: drones y robots en el radio caen; el vigilante recibe 2 golpes (la atómica lo tumba)
    onda(x, z, R) { let n = 0; for (const d of [...lista]) if (Math.hypot(d.x - x, d.z - z) < R) { derribar(d, d.tipo === 'VIGILANTE' ? (R > 1e5 ? 9 : 2) : 1); n++; } return n; },
    reiniciar() { calor = 0; for (const d of [...lista]) d.modo = 'seva'; },
    get estrellas() { return estrellas(); }, get perdido() { return lista.length > 0 && tAhora - vistoT > 1.5; }, get calorV() { return calor; },
  };
}
