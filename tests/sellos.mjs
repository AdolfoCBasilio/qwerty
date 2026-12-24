import test from 'node:test';
import assert from 'node:assert/strict';
import {sellos,activarSello,validarSellos,orientacion,completos} from '../src/magia/sellos.js';

test('se respeta la misión inicial y la distancia a los sellos',()=>{
  for(const s of sellos){
    const p={x:s.x,y:0,z:s.z};
    assert.equal(activarSello(2,0,p,s.hechizo),null);
    assert.equal(activarSello(3,0,{...p,y:9},s.hechizo),null);
    assert.equal(activarSello(3,0,{...p,z:p.z+4},s.hechizo),null);
    assert.equal(activarSello(3,0,p,(s.hechizo+1)%3).estado,0);
    assert.equal(orientacion(0,p,0).hechizo,s.hechizo);
  }
  assert.equal(activarSello(3,0,{x:46.3,y:0,z:-7},2),null);
});
test('se pueden activar en distinto orden sin repetir recompensas al recargar',()=>{
  let estado=0;
  for(const i of [2,0,1]){
    const s=sellos[i],p={x:s.x,y:0,z:s.z};
    const a=activarSello(3,estado,p,s.hechizo);
    estado=validarSellos(Number(String(a.estado)));
    assert.equal(activarSello(3,estado,p,s.hechizo),null);
  }
  assert.equal(estado,completos);
  assert.equal(orientacion(estado,{x:0,z:0,y:0},0),null);
  for(const dato of [NaN,-1,8,1.5])assert.equal(validarSellos(dato),0);
});
