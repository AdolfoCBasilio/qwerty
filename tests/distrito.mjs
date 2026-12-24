import test from 'node:test';
import assert from 'node:assert/strict';
import {mision} from '../src/aventura/distrito.js';
import {inicio,cargar} from '../src/aventura/sector.js';
import {saldo,fabricar,modulos} from '../src/aventura/recursos.js';

test('la red requiere dos fusibles y la base entrega una sola aleación',()=>{
  let s=inicio();
  const usar=(x,z,clic=false)=>{
    const a=mision(s,{x,z,y:.25}).accion;
    assert.equal(a.clic,clic);
    Object.assign(s,a.cambio);
    const leido=cargar(JSON.parse(JSON.stringify(s)));
    assert.deepEqual(leido,s);
    s=leido;
  };
  assert.equal(mision(s,{x:8,z:-7,y:.25}).accion,null);
  usar(3,4);
  assert.equal(mision(s,{x:3,z:4,y:.25}).accion,null);
  usar(-3,6);
  usar(0,-1.8);
  assert.equal(s.ciudad,7);
  usar(8,-5,true);
  usar(8,-5);
  assert.equal(saldo(s)[2],1);
  assert.equal(fabricar(s,0),true);
  usar(8,-5);
  assert.ok(modulos(s).piernas);
  assert.equal(saldo(s)[2],0);
});
test('un bosque completado permite empezar la ciudad y conserva sus recursos',()=>{
  const s=cargar({...inicio(),recogidos:7,tramos:3,circuitos:3,fin:true,botin:7,ciudad:6});
  assert.equal(s.ciudad,0);
  assert.ok(mision(s,{x:-3,z:6,y:.25}).accion);
  assert.equal(s.botin,7);
  assert.ok(s.fin);
});
