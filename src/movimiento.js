// dtR mide tiempo real y dt incluye pausa y cámara lenta.
export function velocidad({ lentoT, jugando, corre, m, velAct, impulso, dtR, dt, esc }) {
  if (lentoT > 0) lentoT -= dtR;
  // láser dorado: te frena de golpe al 35 % y en ~2 s se te pasa poco a poco
  const freno = 1 - .65 * Math.min(1, Math.max(0, lentoT) / .9);
  if (jugando && corre && m > .5 && velAct > 20) impulso += dtR * 6; // +21 km/h cada segundo que sigues corriendo
  else impulso = Math.max(0, impulso - dtR * 40);                    // si sueltas o paras, lo pierdes rápido
  const velMeta = m * (corre ? 24 + impulso : 4.2) * (1 + (esc - 1) * .25) * freno; // gigante: pasos más largos
  velAct += (velMeta - velAct) * Math.min(1, dt * (corre ? 4 : 8));
  return { lentoT, impulso, velAct };
}

export function avanzar(P, dx, dz, choca) {
  // a mucha velocidad avanza en pasos cortos para no atravesar paredes
  const pasos = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 1.2)); let bx = false, bz = false;
  for (let k = 0; k < pasos; k++) {
    bx = choca(P.x + dx / pasos, P.z); bz = choca(P.x, P.z + dz / pasos);
    if (!bx) P.x += dx / pasos; if (!bz) P.z += dz / pasos;
    if (bx && bz) break;
  }
  return bx && bz;
}
