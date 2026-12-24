import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
const leer=n=>readFileSync(new URL('../'+n,import.meta.url));
test('la portada de espera es ligera y sus ventanas caben en el castillo',()=>{
  let peso=0;for(const n of ['castillo.webp','ventanas.webp','ventanas.json'])peso+=statSync(new URL('../assets/magia/espera/'+n,import.meta.url)).size;
  assert.ok(peso<160000);
  const v=JSON.parse(leer('assets/magia/espera/ventanas.json'));
  assert.ok(v.length>60);
  for(const [x,y,w,h] of v)assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=1200&&y+h<=1261);
});
test('la espera se retira si el juego falla y se abre cuando está listo',()=>{
  const h=leer('index.html').toString();
  assert.match(h,/espera\?\.abrir\(\)/);assert.match(h,/catch \(error\) \{\s*window\.espera\?\.quitar\(\)/);
});
