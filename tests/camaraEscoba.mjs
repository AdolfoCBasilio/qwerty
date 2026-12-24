import test from 'node:test';
import assert from 'node:assert/strict';
import {crearPiloto} from '../src/central/piloto.js';
import {inclinacionEscoba} from '../src/magia/camara.js';

test('Giro de vuelo progresivo, sin perder recorrido al dar una vuelta completa',()=>{
  for(const fps of [20,60,120]){
    const piloto=crearPiloto(true),p={x:0,y:4,z:0};
    piloto.estado.orientado=true;
    piloto.orientar(0,0);
    piloto.activarVuelo();
    piloto.mirar(-2400*100/piloto.config.sensibilidad,0);
    let previo=0;
    for(let i=0;i<fps;i++){
      piloto.actualizar(1/fps,p,{},0,true);
      assert.ok(piloto.vista.giro>previo&&piloto.vista.giro<2*Math.PI);
      previo=piloto.vista.giro;
    }
    assert.ok(Math.abs(previo-2*Math.PI)<1e-6);
  }
});
test('Mirar desde una escoba quieta no ladea al mago y volando se limita la inclinación',()=>{
  assert.equal(inclinacionEscoba(0,.02,1,0,0,0),0);
  let angulo=0;
  for(let i=0;i<100;i++)angulo=inclinacionEscoba(angulo,.02,1,0,-.25,0);
  assert.ok(angulo>0&&angulo<=.23);
});

import {seguimiento,dinamicaVuelo} from '../src/magia/camara.js';
import {misiones} from '../src/magia/exploracion.js';
test('La cámara evita el tronco y recupera su distancia gradualmente',()=>{
  const seguir=seguimiento(),p={x:0,y:0,z:0},paso=1/60;
  const tronco={x:0,z:3,w:.32,d:.32,base:0,alto:8};
  const cerca=seguir(p,0,0,[tronco],paso);
  assert.ok(cerca.radio<2.6&&cerca.angulo!==0);
  const libre=seguir(p,0,0,[],paso);
  assert.ok(libre.radio>cerca.radio&&libre.radio<4.8);
  assert.ok(Math.abs(libre.angulo)<Math.abs(cerca.angulo));
});
test('La escoba frena y amortigua el contacto con el suelo',()=>{
  const paso=dinamicaVuelo();
  for(let i=0;i<60;i++)paso(true,15,1/60);
  assert.ok(paso(true,0,1/60).freno>.9);
  assert.ok(paso(false,0,1/60).impacto>.8);
  for(let i=0;i<60;i++)paso(false,0,1/60);
  assert.ok(paso(false,0,1/60).impacto<.01);
});
test('El minimapa descarta sellos completados y muestra las clases',()=>{
  assert.equal(misiones(3,1,0).length,2);
  assert.deepEqual(misiones(3,7,0),[[4,10]]);
  assert.deepEqual(misiones(3,7,4),[]);
});
