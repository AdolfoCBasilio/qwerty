import test from 'node:test';
import assert from 'node:assert/strict';
import {crearPersecucion} from '../src/magia/persecucion.js';

for(const fps of [20,60]){
  test('Tres dementores se separan, giran y frenan detrás de la escoba a '+fps+' FPS',()=>{
    const mover=crearPersecucion(),p={x:0,y:8,z:0};
    const grupo=Array.from({length:3},()=>({...p,z:9}));
    for(let i=0;i<12*fps;i++){
      const antes={...p},t=i/fps;
      p.z+=(t<4?-15:t<9?15:0)/fps;
      mover(grupo,p,antes,0,1/fps,t);
      for(const [j,a] of grupo.entries()){
        for(const b of grupo.slice(j+1))assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>3.55);
        if(t>2&&t<4)assert.ok(a.z>p.z);
        if(t>7)assert.ok(a.z<p.z);
      }
    }
    assert.ok(grupo.every(a=>Math.abs(a.z-p.z)<8));
    assert.ok(Math.abs(grupo[2].x-grupo[0].x)>9);
  });
}
