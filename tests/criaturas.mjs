import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as B from '../src/magia/bestiario.js';
import {opciones,validarAspecto,alAzar} from '../src/magia/aspecto.js';
import {limite} from '../src/magia/terreno.js';

test('una partida dañada o antigua no rompe a las criaturas',()=>{
  for(const d of [null,undefined,'x',{vinculo:9,cartas:-1,secretos:'3'}])assert.deepEqual(B.validarCriaturas(d),B.inicial());
  assert.equal(B.validarCriaturas({secretos:2}).pistas,2);
});
test('las cartas llegan una a una y todas se pueden cumplir',()=>{
  const e=B.inicial(),fin={vinculo:2,pistas:B.todos,secretos:B.todos,centauro:1,aranas:3};
  for(let i=0;i<B.cartas.length;i++){
    assert.ok(B.esperaCarta({...e,cartas:i,...(i?fin:{})}));
    const m=B.misionActiva({...e,cartas:i+1});
    assert.equal(m,B.cartas[i]);assert.ok(m.lista({...e,...fin}));
  }
  assert.equal(B.esperaCarta({...e,...fin,cartas:B.cartas.length}),false);
});
test('Céfiro huye si corres y confía paso a paso',()=>{
  assert.equal(B.acercarse(0,5,6),'huye');assert.equal(B.acercarse(2,5,6),'atento');
  assert.deepEqual([0,1,2].map(v=>B.acercarse(v,3,0)),['saludar','acariciar','montar']);
});
test('un cofre solo se abre con su pista y una sola vez',()=>{
  const s=B.secretos[1],p={x:s.x,y:0,z:s.z};
  assert.equal(B.cofreCercano({pistas:0,secretos:0},p),-1);
  assert.equal(B.cofreCercano({pistas:2,secretos:0},p),1);
  assert.equal(B.cofreCercano({pistas:2,secretos:2},p),-1);
});
test('las arañas no persiguen a quien vuela y huyen con un hechizo',()=>{
  assert.equal(B.conductaArana(5,{vuelo:true,altura:0,susto:0}),'ronda');
  assert.equal(B.conductaArana(5,{vuelo:false,altura:0,susto:0}),'caza');
  assert.equal(B.conductaArana(1,{vuelo:false,altura:0,susto:3}),'huida');
});
test('el dragón cruza alto sobre las torres y defiende zonas alcanzables',()=>{
  for(let a=0;a<6.28;a+=.4)for(let u=0;u<=1;u+=.02){
    const r=B.pasada(u,{x:0,y:0,z:0},a);
    assert.ok(Number.isFinite(r.y)&&r.y>25);
    if(Math.hypot(r.x,r.z+8)<25)assert.ok(r.y>50);
  }
  assert.ok(B.territorio<limite);
  assert.ok(B.invade({x:0,y:30,z:-85}));assert.ok(!B.invade({x:0,y:30,z:0}));
});
test('el aspecto guardado siempre es válido',()=>{
  assert.deepEqual(validarAspecto({piel:99,pelo:2}),{...validarAspecto(),pelo:2});
  for(let i=0;i<50;i++){const a=alAzar();assert.deepEqual(validarAspecto(a),a);assert.notEqual(a.varita,5);}
  assert.equal(opciones.varita.nombres.length,opciones.varita.brillos.length);
});
test('los modelos están completos y son ligeros',()=>{
  let total=0;
  for(const n of ['heroe','dragon','hipogrifo','centauro','arana','mandragora','lechuza','fogoncillo','ciervo',...['alumno','bruno','alumna','lia','maestro','maestra','dama','caballero'].map(n=>'gente/'+n)]){
    const b=readFileSync(new URL(`../assets/magia/personajes/${n}.glb`,import.meta.url));total+=b.length;
    assert.equal(b.toString('ascii',0,4),'glTF');
    const j=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));
    assert.ok(j.skins?.length&&j.meshes.length,n);
  }
  assert.ok(total<17.6e6);
});
