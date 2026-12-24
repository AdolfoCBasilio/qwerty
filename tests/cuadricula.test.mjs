import test from 'node:test';
import assert from 'node:assert/strict';
import {celda,recorrido,ejePrincipal,rectangulo} from '../src/central/cuadricula.js';

test('las piezas contiguas comparten borde a ambos lados del origen',()=>{
  for(const ancho of [.5,.75,1,2,3]){
    assert.equal(celda(-.01,ancho),-ancho/2);
    assert.equal(celda(.01,ancho),ancho/2);
    assert.equal(celda(ancho+.01,ancho),1.5*ancho);
  }
});
test('el arrastre rápido rellena la fila sin repetir el primer bloque',()=>{
  assert.deepEqual(recorrido([0,0],[-3,0]),[[-1,0],[-2,0],[-3,0]]);
  assert.deepEqual(recorrido([2,1],[2,1]),[]);
});
test('al arrastrar en diagonal las celdas quedan conectadas por sus caras',()=>{
  let anterior=[3,-2];
  for(const actual of recorrido(anterior,[-5,4])){
    assert.equal(Math.abs(actual[0]-anterior[0])+Math.abs(actual[1]-anterior[1]),1);
    anterior=actual;
  }
  assert.deepEqual(anterior,[-5,4]);
});
test('el trazo espera a salir de la primera celda y compensa la perspectiva',()=>{
  assert.equal(ejePrincipal([0,0]),null);
  assert.equal(ejePrincipal([4,2]),0);
  assert.equal(ejePrincipal([-1,-3]),1);
});

test('el área incluye ambas esquinas al arrastrar en cualquier dirección',()=>{
  for(const x of [-4,4])for(const y of [-2,2]){
    const area=rectangulo([x,y]);
    assert.equal(area.length,15);
    assert.deepEqual(area[0],[0,0]);
    assert.deepEqual(area.at(-1),[x,y]);
    assert.equal(new Set(area.map(String)).size,15);
  }
});
test('una sola celda, filas y límites del área',()=>{
  assert.deepEqual(rectangulo([0,0]),[[0,0]]);
  assert.equal(rectangulo([0,-8]).length,9);
  assert.equal(rectangulo([15,15]).length,256);
  assert.deepEqual(rectangulo([16,15]),[]);
  assert.deepEqual(rectangulo([Infinity,0]),[]);
});
