import test from 'node:test';
import assert from 'node:assert/strict';
import {validarClase,profesor,revelar,mezclar,horario,distanciaCamara} from '../src/magia/academia.js';
import {suelo} from '../src/magia/terreno.js';
import {ocupado} from '../src/magia/reglas.js';

test('Iria enseña Revelio y se requiere la práctica antes de abrir el paso',()=>{
  const patio={x:4,y:0,z:11},libros={x:19,y:0,z:11};
  assert.equal(profesor(patio),0);
  assert.equal(profesor({...patio,y:10}),-1);
  assert.equal(revelar(0,patio).etapa,0);
  assert.equal(revelar(1,libros).etapa,1);
  assert.equal(revelar(1,patio).etapa,2);
  assert.equal(revelar(2,{...libros,x:22}).etapa,2);
  assert.equal(revelar(2,libros).etapa,3);
  assert.equal(revelar(4,libros).etapa,4);
  for(const valor of [-2,8,NaN,1.4])assert.equal(validarClase(valor),0);
});
test('paso sobre el arroyo y cierre móvil',()=>{
  for(let x=20;x<=43;x+=.2)assert.ok(suelo(x,11)===0);
  const puerta={x:21,z:11,base:0,alto:5,w:.44,d:2.9};
  const p={x:21,y:0,z:11};
  assert.ok(ocupado(p,[puerta]));
  puerta.base=5;
  assert.ok(!ocupado(p,[puerta]));
});
test('la poción se reinicia al mezclar mal y acepta los tres ingredientes',()=>{
  assert.equal(profesor({x:43,y:0,z:-3}),1);
  assert.equal(mezclar(1,'Agua'),0);
  assert.equal(['Agua','Pétalos','Luz'].reduce(mezclar,0),3);
});
test('las rutinas cambian con la hora y la cámara recupera distancia gradualmente',()=>{
  assert.deepEqual([7,10,17,20,23,0].map(horario),['Desayuno','Clases','Paseo','Cena','Noche','Noche']);
  assert.equal(distanciaCamara(4,1,.016),1);
  const d=distanciaCamara(1,4,.016);
  assert.ok(d>1&&d<1.5);
});
