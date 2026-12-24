import test from 'node:test';
import assert from 'node:assert/strict';
import {objetivoMagico,estadoSombra,despejado} from '../src/magia/magiaActiva.js';
const p={x:0,y:0,z:0};
test('Wingardium elige delante y no atraviesa paredes',()=>{
  const caja={position:{...p,z:-4}},otra={position:{...p,z:1}};
  assert.equal(objetivoMagico(p,0,[otra,caja]),caja);
  assert.equal(objetivoMagico(p,Math.PI,[otra,caja]),otra);
  assert.equal(objetivoMagico(p,0,[{position:{...p,z:-6}}]),null);
  assert.ok(!despejado(p,caja.position,[{x:0,z:-2,w:1,d:.1,base:0,alto:3}]));
});
test('Solo la escoba activa la persecución, que termina con Patronus',()=>{
  assert.equal(estadoSombra(false,false,3,false),'rondar');
  assert.equal(estadoSombra(false,true,14,false),'rondar');
  assert.equal(estadoSombra(false,true,8,false),'seguir');
  assert.equal(estadoSombra(true,false,40,false),'seguir');
  assert.equal(estadoSombra(true,false,40,true),'disolver');
});

import {conjuros,ritmoEscoba} from '../src/magia/reglas.js';
test('Patronus ocupa la cuarta posición y Revelio la quinta',()=>{
  assert.deepEqual(conjuros.slice(3),['Patronus','Revelio']);
});
test('La escoba acelera al avanzar y conserva el impulso manual en el campo',()=>{
  for(const corre of [true,false]){
    let ritmo=0;
    const paso=(avance,deporte=false,impulso=0)=>ritmo=ritmoEscoba(ritmo,1/60,avance,corre,deporte,impulso);
    const inicial=paso(1);
    for(let i=0;i<120;i++)paso(1);
    assert.ok(ritmo>inicial&&ritmo>2.2);
    for(let i=0;i<60;i++)paso(0);
    assert.ok(Math.abs(ritmo-1.45)<.01);
    assert.ok(paso(1,true)<1.46);
    assert.ok(paso(1,true,3)>1.5);
  }
});

test('Apuntar distingue objetos por altura y descarta los ocultos',()=>{
  const bajo={position:{x:0,y:.35,z:-3}},alto={position:{x:0,y:2.6,z:-3}};
  assert.equal(objetivoMagico(p,0,[bajo,alto],-.43),alto);
  assert.equal(objetivoMagico(p,0,[bajo,alto],.28),bajo);
  assert.equal(objetivoMagico(p,0,[bajo],.28,[{x:0,z:-2,base:0,alto:3,w:1,d:.1}]),null);
});
