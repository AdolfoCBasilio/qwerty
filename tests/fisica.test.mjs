import test from 'node:test';
import assert from 'node:assert/strict';
import {crearFisica} from '../src/central/fisica.js';

function simular(f,n=240){
  for(let i=0;i<n;i++) f.paso(1/60);
}

test('Rapier permite apilar dos cajas en la orilla',()=>{
  const f=crearFisica();
  const a=f.crear(0,0,1,8), b=f.crear(0,0,3,8);
  simular(f);
  assert.ok(Math.abs(a.cuerpo.translation().y-.85)<.03);
  assert.ok(Math.abs(b.cuerpo.translation().y-2.05)<.04);
  f.mundo.free();
});

test('la boya flota y la viga de acero se hunde',()=>{
  const f=crearFisica();
  const a=f.crear(3,0,1,0), b=f.crear(2,4,1,0);
  simular(f);
  assert.ok(a.cuerpo.translation().y>.2 && a.cuerpo.translation().y<.65);
  assert.ok(b.cuerpo.translation().y < -1);
  f.mundo.free();
});

test('se puede fijar un tablón, retomarlo y lanzarlo',()=>{
  const f=crearFisica();
  const a=f.crear(1,0,4,0);
  f.modo(a,'mano');
  f.modo(a,'fija');
  simular(f,30);
  assert.equal(a.cuerpo.translation().y,4);
  f.modo(a,'mano');
  f.modo(a,'libre');
  a.cuerpo.setLinvel({x:5,y:0,z:0},true);
  simular(f,30);
  assert.ok(a.cuerpo.translation().x>2 && a.cuerpo.translation().y<4);
  f.mundo.free();
});
