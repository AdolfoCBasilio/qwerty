import test from 'node:test';
import assert from 'node:assert/strict';
import {validar,lanzar,ocupado} from '../src/magia/reglas.js';
import {crearPiloto} from '../src/central/piloto.js';

test('los hechizos requieren la fase y la distancia correctas',()=>{
  const patio={x:0,y:0,z:19},puerta={...patio,z:3},salon={...patio,z:-9};
  assert.equal(validar(5),0);
  assert.equal(lanzar(0,1,puerta).fase,0);
  assert.equal(lanzar(0,0,patio).fase,1);
  assert.equal(lanzar(1,1,patio).fase,1);
  assert.equal(lanzar(1,1,puerta).fase,2);
  assert.equal(lanzar(2,2,puerta).fase,2);
  assert.equal(lanzar(2,2,salon).fase,3);
  assert.equal(lanzar(3,0,patio).fase,3);
});
test('la escoba sube, conserva altura y aterriza',()=>{
  const piloto=crearPiloto(true),p={x:0,y:.25,z:0},r={y:0};
  const paso=()=>{for(let i=0;i<60;i++)piloto.actualizar(1/60,p,r,0);};
  piloto.activarVuelo();
  piloto.teclas.Space=true;paso();
  assert.ok(p.y>3);
  piloto.teclas.Space=false;paso();
  assert.ok(p.y>3);
  piloto.teclas.ShiftLeft=true;paso();paso();
  assert.equal(p.y,0);
  assert.equal(piloto.estado.vuelo,false);
});
test('la bóveda permite pasar por abajo y volar por encima',()=>{
  const b=[{x:0,z:-10,w:8,d:10,base:11,alto:12}];
  for(const [y,esperado] of [[0,false],[10,true],[13,false]])
    assert.equal(ocupado({x:0,y,z:-6},b),esperado);
});
