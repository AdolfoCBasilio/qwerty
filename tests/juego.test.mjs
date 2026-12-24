import test from 'node:test';
import assert from 'node:assert/strict';
import { ejes } from '../src/controles.js';
import { velocidad, avanzar } from '../src/movimiento.js';
import { crearMedidor } from '../src/calidad.js';

test('combina flechas, WASD y joystick sin duplicar adelante', () => {
  const teclas = { KeyW: true, ArrowUp: true, KeyA: true };
  const joy = { activo: true, x: .5, y: .25 };
  assert.deepEqual(ejes(teclas, joy, true), { ix: -.5, iz: .75 });
  assert.deepEqual(ejes(teclas, joy, false), { ix: 0, iz: 0 });
});

const paso = { jugando: true, m: 1, corre: true, velAct: 21, impulso: 0, dt: .05, dtR: .05, esc: 1, lentoT: 0 };
test('correr acumula impulso y soltarlo lo reduce sin hacerlo negativo', () => {
  const carrera = velocidad(paso);
  assert.ok(carrera.velAct > 21 && carrera.impulso > 0);
  assert.equal(velocidad({ ...paso, ...carrera, corre: false }).impulso, 0);
});
test('el láser frena y el tiempo de simulación detenido conserva la velocidad', () => {
  assert.ok(velocidad({ ...paso, lentoT: 2 }).velAct < 21);
  assert.equal(velocidad({ ...paso, dt: 0 }).velAct, 21);
});
test('a alta velocidad se desliza por la pared sin atravesarla', () => {
  const p = { x: 0, z: 0 };
  assert.equal(avanzar(p, 12, 5, x => x >= 3 && x <= 5), false);
  assert.ok(p.x < 3 && Math.abs(p.z - 5) < 1e-9);
});
test('una esquina bloquea ambos ejes', () => {
  const p = { x: 0, z: 0 };
  assert.equal(avanzar(p, 1, 1, (x,z) => x > 0 || z > 0), true);
  assert.deepEqual(p, { x: 0, z: 0 });
});
test('el diagnóstico registra picos reales y reinicia la muestra', () => {
  const medir = crearMedidor();
  medir(.4);
  medir(0);
  assert.equal(medir(.2), null);
  assert.deepEqual(medir(.3), { fps: 4, maxMs: 300 });
  assert.equal(medir(.1), null);
});
