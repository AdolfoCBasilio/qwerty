import test from 'node:test';
import assert from 'node:assert/strict';
import {bloquearZoom,instalarMira} from '../src/magia/gestos.js';

function emitir(destino,tipo,datos={}){
  const e=Object.assign(new Event(tipo,{cancelable:true}),datos);
  destino.dispatchEvent(e);
  return e.defaultPrevented;
}

test('suprime el zoom del navegador y conserva desplazamiento y clic sencillo',()=>{
  const doc=new EventTarget();
  bloquearZoom(doc);
  for(const gesto of ['gesturestart','gesturechange','gestureend','dblclick'])
    assert.ok(emitir(doc,gesto));
  assert.ok(emitir(doc,'wheel',{ctrlKey:true}));
  assert.ok(emitir(doc,'touchmove',{touches:[{},{}]}));
  assert.equal(emitir(doc,'touchmove',{touches:[{}]}),false);
  assert.equal(emitir(doc,'wheel',{ctrlKey:false}),false);
  assert.equal(emitir(doc,'click'),false);
});

test('tocar y hacer pinza no mueve la cámara; el siguiente arrastre sí',()=>{
  const pantalla=new EventTarget(),giros=[];
  pantalla.setPointerCapture=()=>{};
  const limpiar=instalarMira(pantalla,()=>true,(...delta)=>giros.push(delta));
  const dedo=(tipo,id,x)=>emitir(pantalla,'pointer'+tipo,{pointerId:id,clientX:x,clientY:10});
  dedo('down',1,20);dedo('move',1,22);
  dedo('down',2,60);dedo('move',1,5);dedo('move',2,90);
  dedo('up',2,90);dedo('move',1,95);dedo('up',1,95);
  assert.deepEqual(giros,[]);
  dedo('down',3,30);dedo('move',3,40);dedo('cancel',3,40);
  dedo('move',3,70);
  dedo('down',4,40);limpiar();dedo('move',4,80);
  assert.deepEqual(giros,[[10,0,true]]);
});
