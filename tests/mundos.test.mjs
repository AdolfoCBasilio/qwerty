import test from 'node:test';
import assert from 'node:assert/strict';
import {crearMundos} from '../src/central/mundos.js';

function partida(){
  const datos=new Map();
  const almacen={getItem:k=>datos.get(k)??null,setItem:(k,v)=>datos.set(k,v)};
  let escena;
  const iniciar=()=>crearMundos(()=>escena,d=>{escena=d},()=>{},almacen);
  const mundos=iniciar();
  escena=mundos.vacio();
  return {mundos,almacen,datos,iniciar,get escena(){return escena}};
}

test('los tres mundos conservan las piezas y la copia manual por separado',()=>{
  const p=partida();
  p.datos.set('qwerty-laboratorio-v1','anterior');
  assert.ok(p.mundos.iniciar());
  for(let i=1;i<=3;i++){
    assert.ok(p.mundos.abrir(i));
    assert.equal(p.escena.piezas.length,0);
    p.escena.piezas.push({tipo:i+5,pos:[0,1,0],rot:[0,0,0,1],modo:'fija'});
  }
  assert.ok(p.mundos.guardar());
  const carga=p.iniciar();
  assert.ok(carga.iniciar());
  assert.equal(carga.actual,3);
  for(let i=3;i>=1;i--){
    assert.ok(carga.abrir(i));
    assert.equal(p.escena.piezas[0].tipo,i+5);
  }
  assert.equal(p.datos.get('qwerty-laboratorio-v1'),'anterior');
});

test('un mundo dañado no se sobrescribe al iniciar',()=>{
  const p=partida();
  p.datos.set('qwerty-creativo-v1-1','{');
  assert.equal(p.mundos.iniciar(),false);
  assert.equal(p.mundos.guardar(),false);
  assert.equal(p.mundos.abrir(2),false);
  assert.equal(p.datos.get('qwerty-creativo-v1-1'),'{');
});

test('si falla la escritura se conserva la escena activa y se puede reintentar',()=>{
  const p=partida();
  p.mundos.iniciar();
  p.mundos.guardar();
  const escribir=p.almacen.setItem;
  p.almacen.setItem=()=>{throw Error('cuota')};
  p.escena.aciertos=7;
  assert.equal(p.mundos.abrir(2),false);
  assert.equal(p.mundos.error,true);
  p.almacen.setItem=escribir;
  assert.ok(p.mundos.guardar());
  assert.equal(p.mundos.error,false);
  p.almacen.setItem=()=>{throw Error('cuota')};
  assert.equal(p.mundos.abrir(2),false);
  assert.equal(p.mundos.actual,1);
  assert.equal(p.escena.aciertos,7);
});
