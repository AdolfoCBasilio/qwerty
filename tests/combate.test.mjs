import test from 'node:test';
import assert from 'node:assert/strict';
import {crearCombate} from '../src/central/combate.js';

function simular(){
  const datos=new Map();
  const almacen={getItem:k=>datos.get(k),setItem:(k,v)=>datos.set(k,v)};
  const juego=crearCombate(almacen);
  juego.ronda(1);
  return {...juego,almacen};
}
test('un fallo consume energía y la recarga limita el disparo continuo',()=>{
  const {c,atacar,avanzar}=simular();
  assert.ok(atacar(false,false));
  assert.equal(c.enemigo,60);
  assert.equal(c.energia,90);
  assert.equal(atacar(false,true),false);
  avanzar(.27,false);atacar(false,true);
  assert.equal(c.enemigo,45);
});
test('la esquiva y el escudo evitan el daño, la reparación consume energía',()=>{
  const {c,avanzar,resolver,reparar,atacar}=simular();
  avanzar(3,true);assert.equal(resolver(true,false),'bloqueado');
  assert.equal(atacar(true,true),false);
  avanzar(3.2,false);assert.equal(resolver(true,true),'evadido');
  avanzar(3.2,false);assert.equal(resolver(false,false),'evadido');
  avanzar(3.2,false);assert.equal(resolver(true,false),'daño');
  assert.equal(c.estabilidad,76);assert.ok(c.vida<100);
  assert.ok(reparar());assert.equal(c.energia,60);
  assert.equal(c.vida,100);assert.equal(c.estabilidad,100);
});
test('el núcleo solo se recoge de cerca y concede una mejora persistente por ronda',()=>{
  const {c,atacar,avanzar,recoger,mejorar,almacen}=simular();
  assert.equal(recoger(0),false);
  atacar(true,true);avanzar(.6,false);atacar(true,true);
  assert.equal(c.fase,'recoger');
  assert.equal(recoger(2),false);assert.ok(recoger(1));
  assert.ok(mejorar(1));assert.equal(mejorar(0),false);
  const siguiente=crearCombate(almacen);
  assert.deepEqual(siguiente.c.niveles,[0,1,0]);
  siguiente.ronda(1);siguiente.atacar(false,true);
  assert.equal(siguiente.c.enemigo,39);
});
test('la pérdida de estabilidad termina el combate y no permite atacar ni reparar',()=>{
  const {c,avanzar,resolver,atacar,reparar}=simular();
  for(let i=0;i<5;i++){avanzar(4,false);resolver(true,false);}
  assert.equal(c.fase,'derrota');assert.equal(c.estabilidad,0);
  assert.equal(atacar(false,true),false);assert.equal(reparar(),false);
});
test('el escudo se agota, exige soltarlo y se puede volver a activar',()=>{
  const {c,avanzar}=simular();
  avanzar(4,true);assert.equal(c.energia,0);assert.equal(c.escudo,false);
  avanzar(.5,true);assert.equal(c.escudo,false);
  avanzar(.5,false);avanzar(.1,true);assert.equal(c.escudo,true);
});
test('las tres rondas respetan el límite de módulos y se pueden repetir',()=>{
  const {c,ronda,avanzar,atacar,recoger,mejorar}=simular();
  for(let n=1;n<=3;n++){
    ronda(n);
    for(let i=0;i<12&&c.enemigo;i++){atacar(true,true);avanzar(.6,false);}
    assert.ok(recoger(1));
    assert.equal(mejorar(0),n<3);
    if(n===3)assert.ok(mejorar(2));
    assert.equal(c.fase,'completo');
  }
  ronda(1);assert.deepEqual(c.niveles,[2,0,1]);assert.equal(c.vida,100);
});
