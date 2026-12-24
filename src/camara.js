import * as THREE from 'three';

export function crearCamara({ cam, ciudad, envD, MOVIL, P }) {
  const camPos = new THREE.Vector3(), mira = new THREE.Vector3(), apunta = new THREE.Vector3();
  const tapanAntes = new Set();
  let camY = 0, inclina = 0, ddS = 7.5;

  function actualizar({ camPitch, camYaw, camDist, camBoom, camSalta, dtR, m, espacio,
    jugando, ka, esc, asiento, plano, suelo, refVisto, t, temblor }) {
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
    if (camBoom > 0) camBoom = (m > .05 || espacio) ? Math.max(0, camBoom - camBoom * Math.min(1, dtR * 4) - dtR * 15) : Math.max(0, camBoom - dtR * (camBoom > 60 ? 4 : 9));
    const dist = THREE.MathUtils.lerp((jugando ? camDist : 14) + Math.min(14, altCam * .12), 5, ka) + camBoom + (esc - 1) * 3.4 + (asiento ? asiento.lejos : 0) + (plano ? Math.min(22, plano.h * .45 + plano.w * .4) : 0); // construyendo: se ve el plano completo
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
    if (camSalta) { camY = yMeta; camPos.copy(objetivo); }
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
    return { camBoom, temblor };
  }
  return { camPos, actualizar };
}
