// El puente tiene tres tramos de cuatro metros. El tanque rinde tres unidades de acero.
export function crearMision() {
  return { tanque: true, tramos: 0, apertura: 0, fin: false };
}

export function accion(m, x, z) {
  if (m.fin) return 'Repetir';
  if (m.tanque) return Math.hypot(x + 3.6, z - 5) <= 5 ? 'Descomponer' : 'Acércate al tanque';
  if (m.tramos === 3) return 'Cruza la compuerta';
  if (Math.abs(x) > 1.8 || z > 4.5 - m.tramos * 4) return 'Ve al borde iluminado';
  return 'Construir';
}

export function usar(m, x, z) {
  const orden = accion(m, x, z);
  if (orden === 'Descomponer') m.tanque = false;
  else if (orden === 'Construir') m.tramos++;
  else if (orden === 'Repetir') Object.assign(m, crearMision());
  else return false;
  return true;
}

export function transitable(m, x, z) {
  if (Math.abs(x) > 7 || z > 9 || z < -18) return false;
  if (m.tanque && Math.hypot(x + 3.6, z - 5) < 1.65) return false;
  if (z >= 2.25) return true;
  if (Math.abs(x) > 1.56) return false;
  if (m.tramos < 3) return z >= 2.25 - m.tramos * 4;
  return z >= -13 || m.apertura >= 1;
}
