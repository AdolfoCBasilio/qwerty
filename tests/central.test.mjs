import test from 'node:test';
import assert from 'node:assert/strict';
import { crearMision, accion, usar, transitable } from '../src/central/mision.js';

test('el tanque bloquea el paso y solo da acero una vez',()=>{
  const m=crearMision();
  assert.equal(usar(m,7,8),false);
  assert.equal(transitable(m,-3.6,5),false);
  assert.equal(usar(m,0,7),true);
  assert.equal(transitable(m,-3.6,5),true);
  assert.equal(usar(m,0,7),false);
  assert.equal(m.tramos,0);
});
test('cada tramo permite avanzar cuatro metros y exige llegar al siguiente borde',()=>{
  const m=crearMision();
  usar(m,0,7);
  for(let i=0;i<3;i++){
    const z=3-4*i;
    assert.equal(transitable(m,0,z-4),false);
    assert.equal(usar(m,0,z),true);
    assert.equal(transitable(m,0,z-4),true);
    assert.equal(transitable(m,2,z-4),false);
    assert.equal(usar(m,0,z),false);
  }
  assert.equal(transitable(m,0,-15),false);
  m.apertura=1;
  assert.equal(transitable(m,0,-15),true);
  m.fin=true;
  assert.equal(accion(m,0,-17),'Repetir');
  usar(m,0,-17);
  assert.deepEqual(m,crearMision());
});
