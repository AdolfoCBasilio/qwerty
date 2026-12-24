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

import {agua,enMirador,lugares,limite,suelo,terreno} from '../src/magia/terreno.js';

test('los destinos tienen suelo transitable dentro del mapa',()=>{
  assert.equal(new Set(lugares.map(([nombre])=>nombre)).size,lugares.length);
  for(const [nombre,x,z] of lugares){
    assert.ok(Math.max(Math.abs(x),Math.abs(z))<limite,nombre);
    assert.ok(suelo(x,z)>agua+.1,nombre);
  }
});
test('los puentes conectan las orillas por encima del agua',()=>{
  assert.ok(terreno(0,38)<agua);
  assert.ok(terreno(33,16)<agua);
  for(let z=24;z<=52;z+=.25)assert.equal(Math.abs(suelo(0,z)),0);
  for(let x=23;x<=43;x+=.25)assert.equal(Math.abs(suelo(x,16)),0);
  assert.ok(suelo(-49,12)>agua);
});
test('el mirador eleva el suelo únicamente en el nivel superior',()=>{
  assert.equal(suelo(-19,-17,32),32);
  assert.ok(enMirador(-19,-17,32));
  assert.equal(enMirador(-19,-9,32),false);
  assert.ok(suelo(-19,-9,0)<1);
});
