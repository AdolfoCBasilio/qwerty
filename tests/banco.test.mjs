import test from 'node:test';
import assert from 'node:assert/strict';
import {crearBanco} from '../src/central/banco.js';
import {crearPiloto} from '../src/central/piloto.js';

const pos={x:0,y:.5,z:0},rot={x:0,y:0,z:0,w:1},mitad={x:.5,y:.5,z:.5};
test('el plano encaja por una cara libre y evita al jugador',()=>{
  const banco=crearBanco();
  const cubo=banco.crear(0,pos);
  Object.assign(cubo,{centro:pos,mitad});
  banco.colocar(cubo,pos,rot,true);
  const meta={x:1,y:.5,z:0};
  assert.deepEqual(banco.encaje(meta,mitad,{x:4,y:0,z:0}),meta);
  assert.notDeepEqual(banco.encaje(meta,mitad,meta),meta);
  banco.mundo.free();
});
test('la pinza retira la colisión, el lanzamiento devuelve la gravedad y el reciclaje elimina el cuerpo',()=>{
  const b=crearBanco(),a=b.crear(0,pos);
  b.tomar(a);
  assert.equal(a.cuerpo.isEnabled(),false);
  b.colocar(a,{x:0,y:1,z:0},rot,false,{x:4,y:2,z:0});
  for(let i=0;i<120;i++) b.paso(1/60);
  assert.ok(a.cuerpo.translation().x>1);
  assert.ok(Math.abs(a.cuerpo.translation().y-.5)<.04);
  b.quitar(a);
  assert.equal(b.piezas.length,0);
  assert.equal(b.mundo.bodies.len(),0);
  b.mundo.free();
});
test('el vuelo gasta energía y el aterrizaje permite recargar',()=>{
  const a=crearPiloto(),p={x:0,y:0,z:0},r={y:0};
  const paso=n=>{for(let i=0;i<n;i++) a.actualizar(1/60,p,r);};
  a.teclas.KeyV=true;paso(60);
  assert.ok(p.y>1 && a.estado.energia<80);
  a.teclas.KeyV=false;paso(150);
  assert.equal(p.y,0);assert.equal(a.estado.energia,100);
  a.estado.mejoras.bateria=true;paso(150);
  assert.equal(a.estado.energia,150);
});
test('la esquiva respeta el tiempo de recarga y la dirección',()=>{
  const a=crearPiloto(),p={x:0,y:0,z:0},r={y:0};
  a.teclas.KeyA=true;
  a.esquivar();a.esquivar();
  assert.equal(a.estado.energia,85);
  for(let i=0;i<12;i++) a.actualizar(1/60,p,r);
  assert.ok(p.x<-1.5);
});

test('la colocación manual acepta caras contiguas y rechaza solapes, suelo y robot',()=>{
  const b=crearBanco(),a=b.crear(0,pos),robot={x:3,y:0,z:0};
  Object.assign(a,{centro:pos,mitad});
  b.colocar(a,pos,rot,true);
  assert.equal(b.libre({x:0,y:1.5,z:0},mitad,robot),true);
  assert.equal(b.libre({x:1,y:.5,z:0},mitad,robot),true);
  assert.equal(b.libre({x:.75,y:.5,z:0},mitad,robot),false);
  assert.equal(b.libre({x:3,y:.5,z:0},mitad,robot),false);
  assert.equal(b.libre({x:1,y:.25,z:0},mitad,robot),false);
  b.mundo.free();
});

test('un paso de dos cubos deja espacio para el robot y uno de un cubo no',()=>{
  const b=crearBanco(),robot={x:0,y:0,z:0};
  assert.equal(b.libre({x:0,y:2.5,z:0},mitad,robot),true);
  assert.equal(b.libre({x:0,y:1.5,z:0},mitad,robot),false);
  b.mundo.free();
});

test('explica qué impide colocar una pieza y permite girarla sobre sí misma',()=>{
  const b=crearBanco(),a=b.crear(0,pos),robot={x:4,y:0,z:0};
  Object.assign(a,{centro:pos,mitad});
  assert.match(b.obstruccion(pos,mitad,robot),/Otra pieza/);
  assert.ok(b.libre(pos,mitad,robot,a));
  assert.match(b.obstruccion({...pos,y:0},mitad,robot),/suelo/);
  assert.match(b.obstruccion({...pos,x:4},mitad,robot),/robot/);
  b.mundo.free();
});
