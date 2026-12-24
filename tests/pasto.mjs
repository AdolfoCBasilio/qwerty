import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {senda} from '../src/magia/terreno.js';

const fuente=readFileSync(new URL('../src/magia/pasto.js',import.meta.url),'utf8');
const cuerpo=fuente.slice(fuente.indexOf('const casas='),fuente.indexOf('// Mismos tintes'))
  .replace('export function','function');
const {terreno,agua}=await import('../src/magia/terreno.js');
const suave=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
const densidad=new Function('terreno','senda','agua','suave',cuerpo+';return densidad;')(terreno,senda,agua,suave);

test('El pasto cubre prados, bosque y campo de juego',()=>{
  for(const [x,z] of [[48,60],[26,-40],[12,-45],[74,-55]])assert.ok(densidad(x,z)>.9,x+','+z);
});
test('No crece pasto en piedra, puentes, agua, casas ni senderos',()=>{
  for(const [x,z] of [[0,12],[0,38],[33,16],[33,11],[-60,0],[61,-36],[43,-8],[56,-31],[0,60]])
    assert.equal(densidad(x,z),0,x+','+z);
});
