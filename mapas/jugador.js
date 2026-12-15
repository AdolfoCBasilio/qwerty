// QWERTY · Mapas — modo JUGAR: MARTÍN DE LA TORRE, otro QWERTY (mismo holograma por ahora), caminando por Martínez de la Torre.
// Misma física y controles que el juego (src/main.js): caminar, correr con Shift (acelera sin tope), salto que sube mientras
// dejes Espacio, Q = caer en picada con impacto, cámara en tercera persona con el mouse, rueda = zoom, estela roja al correr,
// joystick flotante + SALTAR/CAER en celular y minimapa radar. Poderes, drones y bomba: después.
import * as THREE from 'three';
import { crearHolograma } from '../src/holograma.js';
import { crearSonido } from '../src/sonido.js';
import { crearParticulas } from '../src/materializar.js';
import { crearExplosiones } from '../src/explosion.js';

export function crearJugador(V) {
  const { S, C, R, D } = V;
  const $ = (id) => document.getElementById(id);
  const MOVIL = matchMedia('(pointer: coarse)').matches;
  const cv = R.domElement;

  // ---------- obstáculos: casas (cajas giradas) y edificios reales (polígonos) en una rejilla ----------
  const CEL = 25, rej = new Map(), key = (i, j) => i * 100003 + j;
  const mete = (o, x0, z0, x1, z1) => { for (let i = Math.floor(x0 / CEL); i <= Math.floor(x1 / CEL); i++) for (let j = Math.floor(z0 / CEL); j <= Math.floor(z1 / CEL); j++) { const k = key(i, j); if (!rej.has(k)) rej.set(k, []); rej.get(k).push(o); } };
  for (let i = 0; i < D.casas.length; i += 6) {
    const [x, z, w, d, a, h] = D.casas.slice(i, i + 6), r = Math.hypot(w, d) / 2;
    mete({ c: 1, x, z, hw: w / 2, hd: d / 2, ux: Math.cos(a), uz: Math.sin(a), h }, x - r, z - r, x + r, z + r);
  }
  for (const b of [...D.edificios, ...(D.extraCol || [])]) { const xs = b.p.map((q) => q[0]), zs = b.p.map((q) => q[1]);
    mete({ c: 0, p: b.p, h: b.h, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) }, Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)); }
  const dentroP = (x, z, p) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, zi] = p[i], [xj, zj] = p[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) r = !r; } return r; };
  const toca = (o, x, z, m) => { if (o.c) { const dx = x - o.x, dz = z - o.z; return Math.abs(dx * o.ux + dz * o.uz) < o.hw + m && Math.abs(-dx * o.uz + dz * o.ux) < o.hd + m; }
    return x > o.x0 - m && x < o.x1 + m && z > o.z0 - m && z < o.z1 + m && dentroP(x, z, o.p); };
  const cerca = (x, z) => rej.get(key(Math.floor(x / CEL), Math.floor(z / CEL))) || [];
  const pisoEn = (x, z, y) => { let s = 0; for (const o of cerca(x, z)) if (o.h <= y + .6 && o.h > s && toca(o, x, z, 0)) s = o.h; return s; };
  const choca = (x, z, y) => { for (const o of cerca(x, z)) if (y < o.h - .05 && toca(o, x, z, .45)) return true; return false; };

  // ---------- personaje, sonido y efectos (los mismos del juego) ----------
  const holo = crearHolograma(S); holo.raiz.visible = false;
  const sonido = crearSonido();
  const fx = crearParticulas(S, 2500);
  const boom = crearExplosiones(S, fx);

  // estela roja al correr (como en el juego)
  const EST = { max: 160, vida: 1.4, pts: [] };
  const mkG = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(EST.max * 6), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(EST.max * 8), 4)); return g; };
  const estG = mkG(), banG = mkG(); { const idx = []; for (let i = 0; i < EST.max - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } estG.setIndex(idx); banG.setIndex(idx); }
  const estM = new THREE.MeshBasicMaterial({ color: '#ff2a2a', vertexColors: true, transparent: true, opacity: .7, side: THREE.DoubleSide, depthWrite: false });
  const estela = new THREE.Mesh(estG, estM), banda = new THREE.Mesh(banG, estM); estela.frustumCulled = banda.frustumCulled = false; S.add(estela, banda);

  // ---------- estado ----------
  const P = new THREE.Vector3(); const K = {};
  let activo = false, t = 0, rumbo = 0, velAct = 0, impulso = 0, vy = 0, enPiso = true, altMax = 0, aterriza = 0, espacioAntes = false;
  let camYaw = Math.PI, camPitch = .32, camDist = 7.5, camY = 0, inclina = 0, temblor = 0, recorrido = 0, pasoF = 0, aparece = 0;
  const camPos = new THREE.Vector3(), mira = new THREE.Vector3();
  const SALTO = { v0: 9.5, g: 30, empuje: 34, subeMax: 26, techo: 400 };
  const SENS = +(localStorage.getItem('qwerty-sens') || 1) || 1;

  // ---------- entrada ----------
  addEventListener('keydown', (e) => { if (!activo) return; K[e.code] = true; if (e.code === 'Space') e.preventDefault(); if (e.code === 'Escape' && !document.pointerLockElement) V.salir(); });
  addEventListener('keyup', (e) => { K[e.code] = false; });
  addEventListener('blur', () => { for (const k in K) K[k] = false; });
  const atrapar = () => { if (!activo || MOVIL || document.pointerLockElement === cv) return; try { const p = cv.requestPointerLock(); p?.catch?.(() => {}); } catch (e) {} };
  cv.addEventListener('click', atrapar);
  addEventListener('mousemove', (e) => { if (!activo || MOVIL || document.pointerLockElement !== cv) return;
    camYaw -= e.movementX * .0028 * SENS; camPitch = THREE.MathUtils.clamp(camPitch + e.movementY * .0022 * SENS, -1.55, 1.55); });
  cv.addEventListener('wheel', (e) => { if (activo) camDist = THREE.MathUtils.clamp(camDist + e.deltaY * .02, 3, 60); }, { passive: true });
  document.addEventListener('pointerlockchange', () => { $('jAyuda').style.opacity = activo && !MOVIL && document.pointerLockElement !== cv ? 1 : 0; });
  // celular: joystick flotante (zona izquierda), arrastrar a la derecha = cámara, botones SALTAR y CAER
  const joy = { activo: false, x: 0, y: 0, id: null, cx: 0, cy: 0 }; let arr = null;
  const zj = $('jZona'), jb = $('jJoy'), jk = $('jJoyK');
  zj.addEventListener('pointerdown', (e) => { e.preventDefault(); if (joy.activo) return; joy.activo = true; joy.id = e.pointerId; joy.cx = e.clientX; joy.cy = e.clientY;
    jb.style.left = e.clientX + 'px'; jb.style.top = e.clientY + 'px'; jb.classList.add('ve'); try { zj.setPointerCapture(e.pointerId); } catch (_) {} });
  zj.addEventListener('pointermove', (e) => { if (!joy.activo || e.pointerId !== joy.id) return; let x = (e.clientX - joy.cx) / 55, y = (e.clientY - joy.cy) / 55; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; }
    joy.x = x; joy.y = y; jk.style.transform = `translate(calc(-50% + ${x * 38}px), calc(-50% + ${y * 38}px))`; });
  const suelta = (e) => { if (e.pointerId !== joy.id) return; joy.activo = false; joy.x = joy.y = 0; jk.style.transform = 'translate(-50%,-50%)'; jb.classList.remove('ve'); };
  zj.addEventListener('pointerup', suelta); zj.addEventListener('pointercancel', suelta);
  cv.addEventListener('pointerdown', (e) => { if (activo && e.pointerType !== 'mouse') arr = { x: e.clientX, y: e.clientY, id: e.pointerId }; });
  addEventListener('pointermove', (e) => { if (!arr || e.pointerId !== arr.id) return; camYaw -= (e.clientX - arr.x) * .005 * SENS; camPitch = THREE.MathUtils.clamp(camPitch + (e.clientY - arr.y) * .004 * SENS, -1.55, 1.55); arr.x = e.clientX; arr.y = e.clientY; });
  for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, (e) => { if (arr && e.pointerId === arr.id) arr = null; });
  const boton = (id, tecla) => { const b = $(id); b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); K[tecla] = true; b.classList.add('on'); });
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, () => { K[tecla] = false; b.classList.remove('on'); }); };
  boton('jSaltar', 'Space'); boton('jCaer', 'KeyQ');

  // ---------- minimapa radar (calles cerca de ti, gira con la cámara) ----------
  const mm = $('jMapa'), mx = mm.getContext('2d'); const VISTA = 160;
  const segs = []; for (const c of D.calles) for (let i = 0; i < c.p.length - 1; i++) segs.push([c.p[i][0], c.p[i][1], c.p[i + 1][0], c.p[i + 1][1], /primary|secondary/.test(c.c) ? 2 : 1]);
  const rejS = new Map(); segs.forEach((s, i) => { for (let a = Math.floor(Math.min(s[0], s[2]) / 100); a <= Math.floor(Math.max(s[0], s[2]) / 100); a++) for (let b = Math.floor(Math.min(s[1], s[3]) / 100); b <= Math.floor(Math.max(s[1], s[3]) / 100); b++) { const k = key(a, b); if (!rejS.has(k)) rejS.set(k, []); rejS.get(k).push(i); } });
  function radar() {
    const W = mm.width, H = mm.height, k = W / 2 / VISTA, rot = -(camYaw + Math.PI);
    mx.clearRect(0, 0, W, H); mx.save(); mx.beginPath(); mx.arc(W / 2, H / 2, W / 2 - 2, 0, 7); mx.clip();
    mx.fillStyle = 'rgba(20,22,24,.85)'; mx.fill(); mx.translate(W / 2, H / 2); mx.rotate(rot);
    const vistos = new Set();
    for (let a = Math.floor((P.x - VISTA) / 100); a <= Math.floor((P.x + VISTA) / 100); a++) for (let b = Math.floor((P.z - VISTA) / 100); b <= Math.floor((P.z + VISTA) / 100); b++) for (const i of rejS.get(key(a, b)) || []) vistos.add(i);
    for (const i of vistos) { const s = segs[i]; mx.strokeStyle = s[4] > 1 ? '#A9AFB6' : '#5E636A'; mx.lineWidth = s[4] > 1 ? 4 : 2.5;
      mx.beginPath(); mx.moveTo((s[0] - P.x) * k, (s[1] - P.z) * k); mx.lineTo((s[2] - P.x) * k, (s[3] - P.z) * k); mx.stroke(); }
    for (const p of D.pines) { const x = (p.x - P.x) * k, z = (p.z - P.z) * k; const m = Math.hypot(x, z), lim = W / 2 - 10; const f = m > lim ? lim / m : 1;
      mx.fillStyle = '#B8E884'; mx.beginPath(); mx.arc(x * f, z * f, 5, 0, 7); mx.fill(); }
    mx.restore();
    // tú (flecha hacia donde caminas) y N/E/S/O en la orilla
    mx.save(); mx.translate(W / 2, H / 2); mx.rotate(rot + Math.PI - rumbo); mx.fillStyle = '#ff3b3b'; mx.beginPath(); mx.moveTo(0, -9); mx.lineTo(6, 7); mx.lineTo(0, 3); mx.lineTo(-6, 7); mx.fill(); mx.restore();
    mx.font = '700 12px Montserrat'; mx.textAlign = 'center'; mx.textBaseline = 'middle';
    [['N', 0, -1], ['E', 1, 0], ['S', 0, 1], ['O', -1, 0]].forEach(([l, x, z]) => { const a = Math.atan2(z, x) + rot, r = W / 2 - 11; mx.fillStyle = l === 'N' ? '#B8E884' : '#E6E9EC'; mx.fillText(l, W / 2 + Math.cos(a) * r, H / 2 + Math.sin(a) * r); });
  }
  const barrios = D.lugares.filter((l) => ['town', 'village', 'hamlet', 'suburb', 'neighbourhood'].includes(l.t));
  const dondeEstas = () => { let b = null, dm = 1e9; for (const l of barrios) { const d = Math.hypot(l.x - P.x, l.z - P.z); if (d < dm) { dm = d; b = l; } } return b ? b.n : ''; };

  // ---------- empezar / salir ----------
  function empezar(x, z, r = null) {
    if (r !== null) { rumbo = r; camYaw = r + Math.PI; }
    P.set(x, 0, z); while (choca(P.x, P.z, .5)) P.x += 3; P.y = pisoEn(P.x, P.z, 1);
    activo = true; aparece = .001; vy = 0; enPiso = true; velAct = impulso = 0; holo.raiz.visible = true; camY = P.y;
    camPos.set(P.x - Math.sin(rumbo) * 40, P.y + 40, P.z - Math.cos(rumbo) * 40); C.near = .1; C.far = 6000; C.fov = 58; C.updateProjectionMatrix();
    sonido.iniciar(); document.body.classList.add('jugando'); atrapar();
  }
  function salir() { activo = false; holo.raiz.visible = false; EST.pts.length = 0; estG.setDrawRange(0, 0); banG.setDrawRange(0, 0);
    if (document.pointerLockElement) document.exitPointerLock(); document.body.classList.remove('jugando'); C.near = 2; C.far = 40000; C.fov = 45; C.updateProjectionMatrix();
    return P.clone(); }

  // ---------- cada cuadro (igual que el bucle del juego, sin poderes) ----------
  function paso(dtR) {
    if (!activo) return; const dt = Math.min(.05, dtR); t += dt;
    if (aparece < 1) { aparece = Math.min(1, aparece + dt / 1.2); holo.aparecer(aparece); }
    let ix = 0, iz = 0;
    if (K.KeyW || K.ArrowUp) iz += 1; if (K.KeyS || K.ArrowDown) iz -= 1; if (K.KeyA || K.ArrowLeft) ix -= 1; if (K.KeyD || K.ArrowRight) ix += 1;
    if (joy.activo) { ix += joy.x; iz -= joy.y; }
    const m = Math.min(1, Math.hypot(ix, iz));
    const corre = K.ShiftLeft || K.ShiftRight || (joy.activo && Math.hypot(joy.x, joy.y) > .9);
    if (corre && m > .5 && velAct > 20) impulso += dt * 6; else impulso = Math.max(0, impulso - dt * 40);
    const velMeta = m * (corre ? 24 + impulso : 4.2);
    velAct += (velMeta - velAct) * Math.min(1, dt * (corre ? 4 : 8));
    const fovMeta = Math.min(105, 58 + Math.max(0, velAct - 8.5) * .9); if (Math.abs(C.fov - fovMeta) > .05) { C.fov += (fovMeta - C.fov) * Math.min(1, dt * 6); C.updateProjectionMatrix(); }
    if (m > .05) { const ang = Math.atan2(-ix, iz) + camYaw + Math.PI; let d = ang - rumbo; d = Math.atan2(Math.sin(d), Math.cos(d)); rumbo += d * Math.min(1, dt * 10); }
    if (velAct > .01) {
      const dx = Math.sin(rumbo) * velAct * dt, dz = Math.cos(rumbo) * velAct * dt, pasos = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 1.2)); let bx = false, bz = false;
      for (let k = 0; k < pasos; k++) { bx = choca(P.x + dx / pasos, P.z, P.y); bz = choca(P.x, P.z + dz / pasos, P.y); if (!bx) P.x += dx / pasos; if (!bz) P.z += dz / pasos; if (bx && bz) break; }
      if (bx && bz) { velAct += (0 - velAct) * Math.min(1, dt * 3); impulso = 0; }
      recorrido += Math.hypot(dx, dz);
    }
    if (m > .05 && !arr && !(document.pointerLockElement === cv)) { let d = rumbo + Math.PI - camYaw; d = Math.atan2(Math.sin(d), Math.cos(d)); camYaw += d * dt * 1.2; }
    // salto, caída y aterrizaje
    const suelo = pisoEn(P.x, P.z, P.y + .5), espacio = !!K.Space;
    if (espacio && !espacioAntes && enPiso) { vy = SALTO.v0; enPiso = false; altMax = P.y; sonido.salto(); }
    const espacioSuelto = !espacio && espacioAntes; espacioAntes = espacio;
    if (enPiso && suelo < P.y - .35) { enPiso = false; vy = 0; altMax = P.y; }
    const rapido = !!K.KeyQ; let planea = false;
    if (!enPiso) {
      if (espacio) vy = Math.min(SALTO.subeMax, Math.max(vy, 0) + SALTO.empuje * dt);
      else { if (vy > 4 && espacioSuelto) vy *= .55; vy -= SALTO.g * (rapido ? 2.4 : vy < 0 ? 1.35 : 1) * dt; planea = !rapido && vy < -6; }
      P.y = Math.min(SALTO.techo, P.y + vy * dt); altMax = Math.max(altMax, P.y);
      if (P.y <= suelo && vy <= 0) {
        const caida = altMax - suelo, f = Math.min(1, Math.max(caida / 45, -vy / 30));
        aterriza = Math.min(1, .3 + Math.min(-vy, 30) * .025); P.y = suelo; vy = 0; enPiso = true;
        if (caida > 2.5 && rapido) { const ff = Math.min(.2, caida / 120), Rr = Math.min(10, 4 + caida * .3); boom.explotar(P.x, suelo, P.z, Rr, .5, ff); sonido.explosion(ff); temblor = Math.max(temblor, .45 + ff); }
        else if (caida > 2.5) { boom.impacto(P.x, suelo, P.z, f); sonido.aterriza(f); temblor = Math.max(temblor, f * .25); }
      }
    } else P.y += (suelo - P.y) * Math.min(1, dt * 14);
    aterriza = Math.max(0, aterriza - dt * 3);
    if (enPiso && velAct > .6) { const antes = Math.floor(pasoF / Math.PI); pasoF += dt * (corre ? 17 : 7.5); if (Math.floor(pasoF / Math.PI) !== antes) sonido.paso(corre); }
    boom.update(dt); fx.update(t);
    // personaje
    holo.raiz.position.copy(P); holo.raiz.rotation.y = rumbo;
    holo.update(t, dt, velAct, corre, { turbo: corre && velAct > 18, aire: !enPiso, vy, planea, aterriza, alto: Math.max(0, P.y - pisoEn(P.x, P.z, P.y + .5)) });
    estelaPaso(corre && velAct > 8);
    { const v = new THREE.Vector3(P.x, P.y + 2.35, P.z).project(C), e = $('jNombre'); e.style.opacity = v.z < 1 ? 1 : 0;
      e.style.transform = `translate(${(v.x * .5 + .5) * innerWidth}px, ${(-v.y * .5 + .5) * innerHeight}px) translate(-50%, -100%)`; }
    // cámara en tercera persona (como el juego)
    const sobre = Math.max(0, P.y - suelo), altCam = Math.max(0, sobre - 5);
    const mezcla = THREE.MathUtils.smoothstep(camPitch, -.35, .45); inclina += (Math.min(.75, altCam / 70) * mezcla - inclina) * Math.min(1, dt * 3);
    const pitch = Math.max(-.08, Math.min(1.55, camPitch + inclina)), dist = camDist + Math.min(40, altCam * .12);
    const yMeta = suelo + (sobre < 5 ? sobre * .45 : sobre - 2.75 * Math.max(0, 1 - (sobre - 5) / 5)); camY += (yMeta - camY) * Math.min(1, dt * (sobre < 5 ? 7 : 5));
    mira.set(P.x, 1.5 + camY + (MOVIL ? 0 : 1.2), P.z);
    const obj = new THREE.Vector3(P.x - Math.sin(camYaw + Math.PI) * Math.cos(pitch) * dist, 1.5 + camY + Math.sin(pitch) * dist, P.z - Math.cos(camYaw + Math.PI) * Math.cos(pitch) * dist);
    obj.y = Math.max(obj.y, pisoEn(obj.x, obj.z, 999) + .6);
    camPos.lerp(obj, Math.min(1, dt * 6)); C.position.copy(camPos); C.lookAt(mira);
    if (temblor > .001) { const a = Math.min(1, temblor) ** 2 * .22; C.position.x += (Math.random() - .5) * a; C.position.y += (Math.random() - .5) * a; temblor = Math.max(0, temblor - dt * 1.6); }
    // HUD
    $('jVel').textContent = (Math.hypot(velAct, enPiso ? 0 : vy) * 3.6).toFixed(0) + ' km/h';
    $('jAlt').textContent = P.y.toFixed(1) + ' m'; $('jRec').textContent = recorrido >= 1000 ? (recorrido / 1000).toFixed(2) + ' km' : recorrido.toFixed(0) + ' m';
    if ((t * 4 | 0) !== ((t - dt) * 4 | 0)) { $('jDonde').textContent = dondeEstas(); radar(); }
  }
  function estelaPaso(corriendo) {
    const pts = EST.pts, ult = pts[0];
    if (corriendo && (!ult || Math.hypot(P.x - ult.x, P.z - ult.z, P.y - ult.y) > .35)) { pts.unshift({ x: P.x, y: P.y, z: P.z, t }); if (pts.length > EST.max) pts.pop(); }
    while (pts.length && t - pts[pts.length - 1].t > EST.vida) pts.pop();
    const pos = estG.attributes.position.array, col = estG.attributes.color.array, bp = banG.attributes.position.array, bc = banG.attributes.color.array, n = pts.length;
    for (let i = 0; i < n; i++) { const q = i === 0 ? { x: P.x, y: P.y, z: P.z } : pts[i], a = Math.max(0, 1 - (t - pts[i].t) / EST.vida) * (1 - i / EST.max);
      pos.set([q.x, q.y + .1, q.z, q.x, q.y + 1.25, q.z], i * 6); col.set([1, 1, 1, a, 1, 1, 1, a * .45], i * 8);
      const o = pts[Math.min(n - 1, i + 1)], dx = q.x - o.x, dz = q.z - o.z, L = Math.hypot(dx, dz) || 1, px = -dz / L * .32, pz = dx / L * .32;
      bp.set([q.x + px, q.y + .7, q.z + pz, q.x - px, q.y + .7, q.z - pz], i * 6); bc.set([1, 1, 1, a * .8, 1, 1, 1, a * .8], i * 8); }
    for (const g of [estG, banG]) { g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; g.setDrawRange(0, Math.max(0, n - 1) * 6); }
  }
  return { empezar, salir, paso, get activo() { return activo; }, P, MOVIL };
}
