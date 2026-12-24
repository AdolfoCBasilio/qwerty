import test from 'node:test';
import assert from 'node:assert/strict';
import {crearBanco} from '../src/central/banco.js';
import {crearVehiculo} from '../src/central/vehiculo.js';

test('El vehículo acelera, gira y frena sobre el suelo',()=>{
  const b=crearBanco(),a=crearVehiculo(b.mundo,{x:0,z:0},0);
  function avanzar(n,gas,giro,freno=false){
    for(let i=0;i<n;i++) b.paso(1/60,dt=>a.paso(dt,gas,giro,freno));
  }
  avanzar(90,1,0);
  assert.ok(a.cuerpo.translation().z>4);
  avanzar(45,1,.5);
  assert.ok(Math.abs(a.cuerpo.translation().x)>.2);
  avanzar(120,0,0,true);
  const v=a.cuerpo.linvel();
  assert.ok(Math.hypot(v.x,v.z)<1);
  a.quitar();
  assert.equal(b.mundo.bodies.len(),0);
  b.mundo.free();
});

test('Tomar un cubo articulado libera el eje y la junta',()=>{
  const b=crearBanco(),a=b.crear(0,{x:0,y:2,z:0});
  b.bisagra(a);
  for(let i=0;i<60;i++) b.paso(1/60,()=>{});
  assert.ok(Math.abs(a.cuerpo.translation().y-2)<.02);
  assert.ok(Math.abs(a.cuerpo.rotation().y)>.01);
  b.tomar(a);
  assert.equal(b.mundo.impulseJoints.len(),0);
  assert.equal(b.mundo.bodies.len(),1);
  b.mundo.free();
});
