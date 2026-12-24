import test from 'node:test';
import assert from 'node:assert/strict';
import {crearAprendizaje} from '../src/central/aprendizaje.js';
import {atajoJugador} from '../src/central/entradas.js';

test('inventario, pausa e interacción usan las mismas teclas durante la partida',()=>{
  for(const [code,orden] of Object.entries({Tab:'KeyN',KeyN:'KeyN',KeyG:'KeyG',Escape:'KeyG',KeyE:'KeyE',KeyF:'Mira'})){
    assert.equal(atajoJugador({code}),orden);
    assert.equal(atajoJugador({code,metaKey:true}),null);
  }
});

test('el curso avanza por acciones cumplidas y se puede reiniciar y omitir',()=>{
  const curso=crearAprendizaje();
  let datos={x:10,z:10,giro:1,total:100};
  assert.equal(curso.avanzar(datos),null);
  curso.iniciar();
  const paso=cambios=>curso.avanzar(datos={...datos,...cambios});
  assert.equal(paso({}).numero,1);
  assert.equal(paso({giro:1.5}).numero,2);
  assert.equal(paso({x:11}).numero,2);
  assert.equal(paso({x:12}).numero,3);
  assert.equal(paso({aire:true}).numero,4);
  assert.equal(paso({vuelo:true}).numero,5);
  assert.equal(paso({equipado:true}).numero,6);
  assert.equal(paso({total:101}).numero,7);
  assert.equal(paso({piso:true}).numero,7);
  assert.equal(paso({pared:true,piso:false}).numero,8);
  assert.equal(paso({piso:true}).fin,true);
  assert.equal(curso.activo,false);
  curso.iniciar();assert.equal(paso({}).numero,1);
  curso.omitir();assert.equal(paso({}),null);
});
