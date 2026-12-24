import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('La biblioteca de ribera es un GLB autónomo con once mallas y color por vértice',()=>{
  const glb=readFileSync(new URL('../assets/magia/ribera.glb',import.meta.url));
  assert.equal(glb.toString('ascii',0,4),'glTF');
  assert.equal(glb.readUInt32LE(4),2);
  assert.equal(glb.readUInt32LE(8),glb.length);
  const fin=20+glb.readUInt32LE(12);
  const datos=JSON.parse(glb.toString('utf8',20,fin));
  assert.equal(datos.buffers.length,1);
  assert.equal(datos.buffers[0].uri,undefined);
  assert.equal(glb.readUInt32LE(fin+4),0x004e4942);
  assert.equal(glb.readUInt32LE(fin)+fin+8,glb.length);
  for(const nombre of ['Roble','CopaRoble','CopaAbedul','Roca','Hierba','Dedalera','Helecho','Abedul','Raiz','Hojarasca','Margarita']){
    const nodo=datos.nodes.find(n=>n.name===nombre);
    assert.ok(nodo,nombre);
    const malla=datos.meshes[nodo.mesh];
    assert.equal(malla.primitives.length,1);
    const {POSITION,COLOR_0,TEXCOORD_0}=malla.primitives[0].attributes;
    if(nombre.startsWith('Copa')){
      assert.equal(datos.accessors[TEXCOORD_0].count,datos.accessors[POSITION].count);
    }
    assert.ok(datos.accessors[POSITION].count>0);
    assert.equal(datos.accessors[POSITION].count,datos.accessors[COLOR_0].count);
  }
});

import {terreno,suelo} from '../src/magia/terreno.js';

test('Las lomas dejan libres el puente, el sendero del sauce y la senda del bosque',()=>{
  for(let x=42;x<=54;x+=.25)assert.equal(terreno(x,16+.26*(x-42)),0);
  for(let x=24;x<=42;x+=.25)assert.equal(suelo(x,16),0);
  for(let z=-62;z<-41;z+=.25)assert.equal(terreno(56-(z+31)*6/31,z),0);
  let maximo=0;
  for(let x=49;x<79;x++)for(let z=-76;z<-46;z++){
    const y=terreno(x,z);
    assert.ok(y>=0&&y<=1.36);
    assert.equal(y,suelo(x,z));
    maximo=Math.max(maximo,y);
  }
  assert.ok(maximo>1);
});
