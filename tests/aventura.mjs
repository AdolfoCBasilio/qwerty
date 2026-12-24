import test from 'node:test';
import assert from 'node:assert/strict';
import {inicio,accion,cargar,piso,silicio,refugio,puedeRetirar} from '../src/aventura/sector.js';

test('Bosque de datos se puede completar y reanudar en cada etapa',()=>{
  let s=inicio();
  function usar(x,z,clic=false){
    const a=accion(s,{x,z});
    assert.ok(a);
    assert.equal(!!a.clic,clic);
    Object.assign(s,a.cambio);
    const copia=cargar(JSON.parse(JSON.stringify(s)));
    assert.deepEqual(copia,s);
    s=copia;
    assert.ok(piso(s,0,refugio(s)));
  }
  assert.equal(accion(s,{x:0,z:-20}),null);
  usar(-2,9);
  assert.equal(accion(s,{x:-2,z:9}),null);
  usar(2,8);
  usar(0,5);
  for(const z of [3,-1,-5]){
    assert.equal(piso(s,0,z-2),false);
    usar(0,z,true);
    assert.ok(piso(s,0,z-2));
    assert.ok(puedeRetirar(s,{x:0,z}));
    assert.equal(puedeRetirar(s,{x:0,z:z-2}),false);
    assert.equal(piso(s,2,z-2),false);
  }
  assert.equal(silicio(s),0);
  usar(-3,-14);
  assert.equal(accion(s,{x:0,z:-20}),null);
  usar(3,-14);
  usar(0,-19);
  assert.ok(s.fin);
});
test('se descartan partidas imposibles',()=>{
  assert.deepEqual(cargar({...inicio(),tramos:1}),inicio());
  assert.deepEqual(cargar({...inicio(),circuitos:3}),inicio());
});

import {depositos,saldo,fabricar,modulos} from '../src/aventura/recursos.js';

test('una partida anterior conserva el puente sin regalar equipo',()=>{
  const s=cargar({recogidos:7,tramos:2,circuitos:0,fin:false});
  assert.equal(s.tramos,2);
  assert.equal(s.botin,0);
  assert.equal(fabricar(s,0),false);
  assert.equal(s.equipo,0);
});

test('los depósitos bastan para las cuatro recetas y no se duplican al recargar',()=>{
  const s={...inicio(),recogidos:7,tramos:3};
  depositos.forEach(([x,z,tipo],i)=>{
    const a=accion(s,{x,z},tipo);
    assert.equal(a.tipo,tipo);
    Object.assign(s,a.cambio);
    assert.ok(s.botin&1<<i);
  });
  for(const i of [3,1,2,0]){
    assert.equal(fabricar(s,i),true);
    assert.equal(fabricar(s,i),false);
    assert.deepEqual(cargar(JSON.parse(JSON.stringify(s))),s);
  }
  assert.ok(Object.values(modulos(s)).every(Boolean));
  assert.deepEqual(saldo(s),[0,0,0,0,0]);
  assert.equal(accion(s,{x:-4,z:6}),null);
});
test('prioridad de recolección y alcance del colector',()=>{
  const s=inicio();
  assert.equal(accion(s,{x:3,z:6.5},3).tipo,3);
  assert.equal(accion(s,{x:3,z:6.5},0).tipo,0);
  assert.equal(accion(s,{x:0,z:12}),null);
  s.botin=2;
  fabricar(s,1);
  assert.equal(accion(s,{x:0,z:12}).tipo,0);
});
