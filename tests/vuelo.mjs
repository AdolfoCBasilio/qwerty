import test from 'node:test';
import assert from 'node:assert/strict';
import {ruta,cruza,aterriza,porteria,guardia,gol,marca} from '../src/magia/deporte.js';

test('El torso atraviesa cada aro en ambas direcciones incluso con impulso',()=>{
  for(const aro of ruta){
    const [x,y,z]=aro,a={x,y:y-1,z:z+1},b={...a,z:z-1};
    assert.ok(cruza(a,b,aro)&&cruza(b,a,aro));
    assert.ok(!cruza(a,a,aro)&&!cruza({...a,x:x+5},b,aro));
  }
});
test('La meta exige tocar tierra dentro del círculo',()=>{
  assert.ok(aterriza({x:54,y:0,z:40}));
  assert.ok(!aterriza({x:54,y:.5,z:40}));
  assert.ok(!aterriza({x:51,y:0,z:40}));
});
test('Los tiros apuntan a los tres aros y se resuelven al llegar',()=>{
  assert.deepEqual([39,48,58].map(porteria),[[44,6,39],[48,8,39],[52,6,39]]);
  assert.equal(guardia(0),48);
  assert.equal(gol(48,0),false);
  assert.equal(gol(48,1),true);
  assert.equal(gol(52,1),false);
});
test('Los récords conservan el tiempo menor y el puntaje mayor',()=>{
  const datos=new Map();
  globalThis.localStorage={getItem:k=>datos.get(k),setItem:(k,v)=>datos.set(k,v)};
  try{
    for(const n of [12,9,11]){marca(true,n);marca(false,n);}
    assert.equal(marca(true,10),9);
    assert.equal(marca(false,10),12);
  }finally{delete globalThis.localStorage;}
});
