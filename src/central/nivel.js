import * as T from 'three';
import { crearHolograma } from '../holograma.js';
import { cargarModelo } from '../bit/guia.js';
import { crearCalidad } from '../calidad.js';
import { ejes } from '../controles.js';
import { avanzar } from '../movimiento.js';
import { central } from './escena.js';
import { crearMision, accion, usar, transitable } from './mision.js';

const css=document.createElement('link');
css.rel='stylesheet';
css.href=new URL('./nivel.css',import.meta.url);
document.head.append(css);
const root=document.createElement('main');
root.id='central';
root.innerHTML=`
  <canvas id="gl"></canvas>
  <header><strong>QWERTY</strong><span>CENTRAL 01</span></header>
  <nav><select aria-label="Calidad gráfica">
    <option value="">Auto</option><option value="0">Alta</option>
    <option value="1">Media</option><option value="2">Baja</option><option value="3">Mínima</option>
  </select><a href="?">Menú</a></nav>
  <section><b></b><p></p><progress max="3" value="0"></progress></section>
  <aside id="fps"></aside>
  <div id="palanca"><i></i></div>
  <footer><small>WASD / Flechas · Shift para correr</small><button id="usarCentral"></button></footer>`;
document.body.replaceChildren(root);
const buscar=s=>root.querySelector(s);
const scene=new T.Scene();
const cam=new T.PerspectiveCamera(55,1,.1,145);
const tactil=matchMedia('(pointer:coarse)').matches;
const r=new T.WebGLRenderer({canvas:buscar('canvas'),antialias:!tactil});
r.shadowMap.type=T.PCFSoftShadowMap;
const mundo=central(scene);
const jugador=crearHolograma(scene,{opacidad:.58});
jugador.aparecer(1);
scene.add(jugador.raiz);
const p=jugador.raiz.position;
p.set(0,0,7);
const bit=(await cargarModelo())({emocion:'curioso'});
bit.scale.setScalar(.36);
scene.add(bit);
const m=crearMision();
const selector=buscar('select');
const calidad=crearCalidad({R:r,MOVIL:tactil,bloom:{},fx:{},alCambiar(n){
  mundo.detalle.visible=n<2;
  r.shadowMap.enabled=n<2;
  mundo.sol.castShadow=n<2;
}});
selector.value=calidad.fija??'';
selector.onchange=()=>{
  calidad.fijar(selector.value===''?null:Number(selector.value));
  selector.blur();
};
function ajustar(){
  cam.aspect=innerWidth/innerHeight;
  cam.updateProjectionMatrix();
  r.setSize(innerWidth,innerHeight,false);
}
ajustar();
addEventListener('resize',ajustar);

const teclas={}, joy={activo:false,x:0,y:0};
const boton=buscar('#usarCentral');
let t=0, desmontaje=-5, audio;
function tocar(hz){
  if(!window.AudioContext) return;
  audio??=new AudioContext();
  const o=audio.createOscillator(), g=audio.createGain();
  o.frequency.value=hz;
  o.frequency.exponentialRampToValueAtTime(hz*1.5,audio.currentTime+.2);
  g.gain.value=.08;
  g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.35);
  o.connect(g).connect(audio.destination);
  o.start(); o.stop(audio.currentTime+.36);
}
function interactuar(){
  if(!usar(m,p.x,p.z)) return;
  if(m.tanque) {
    p.set(0,0,7);
    desmontaje=-5;
    for(const {real} of mundo.tramos) real.position.y=-1;
  } else if(!m.tramos) desmontaje=t;
  tocar(260+80*m.tramos);
}
boton.onclick=()=>{ boton.blur(); interactuar(); };
addEventListener('keydown',e=>{
  if(e.target===selector || e.target.tagName==='A') return;
  teclas[e.code]=true;
  if(e.code==='KeyE' || e.code==='Space'){
    e.preventDefault();
    if(!e.repeat) interactuar();
  }
});
addEventListener('keyup',e=>teclas[e.code]=false);
const pad=buscar('#palanca');
let dedo=null;
function mover(e){
  if(e.pointerId!==dedo) return;
  const b=pad.getBoundingClientRect();
  const x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2;
  const d=Math.max(b.width*.32,Math.hypot(x,y));
  joy.x=x/d; joy.y=y/d;
  pad.firstChild.style.transform=`translate(${joy.x*32}px,${joy.y*32}px)`;
}
function soltar(){
  dedo=null; joy.activo=false;
  pad.firstChild.style.transform='';
}
pad.onpointerdown=e=>{
  dedo=e.pointerId; joy.activo=true;
  pad.setPointerCapture(dedo); mover(e);
};
pad.onpointermove=mover;
pad.onlostpointercapture=soltar;
addEventListener('blur',()=>{
  for(const k in teclas) teclas[k]=false;
  soltar();
});

let anterior=performance.now(), ultimo='';
function cuadro(now){
  const intervalo=(now-anterior)/1000;
  anterior=now;
  const dt=Math.min(.08,intervalo);
  t+=dt;
  const {ix,iz}=ejes(teclas,joy,!m.fin);
  const corre=teclas.ShiftLeft||teclas.ShiftRight;
  const paso=(corre?7:4)*dt/Math.max(1,Math.hypot(ix,iz));
  const x=p.x,z=p.z;
  avanzar(p,ix*paso,-iz*paso,(a,b)=>!transitable(m,a,b));
  const velocidad=Math.hypot(p.x-x,p.z-z)/(dt||1);
  if(velocidad>.01) jugador.raiz.rotation.y=Math.atan2(ix,-iz);
  jugador.update(t,dt,velocidad,corre);
  bit.position.set(p.x+1.12,1.65+.12*Math.sin(t*2),p.z+.18);
  bit.userData.set(m.fin?'feliz':'curioso',t);
  if(m.tramos===3) m.apertura=Math.min(1,m.apertura+dt*.7);
  if(!m.fin && p.z<-16) {m.fin=true; tocar(840);}
  mundo.puerta.position.y=2+2.75*m.apertura;
  mundo.puerta.scale.y=Math.max(.01,1-m.apertura);
  mundo.puerta.visible=m.apertura<1;
  mundo.foco.color.setHex(m.tramos===3?0x62ff55:0xff3021);
  const u=m.tanque?0:Math.min(1,(t-desmontaje)*1.5);
  mundo.tanque.visible=u<1;
  mundo.tanque.scale.set(1-u,1-u,1-u);
  mundo.tanque.position.y=u*2;
  mundo.tanque.children.forEach((pieza,i)=>{
    pieza.position.x=Math.sin(i*2.4)*Math.sin(Math.PI*u)*.95;
    pieza.position.y=pieza.userData.altura+i*.2*Math.sin(Math.PI*u);
  });
  mundo.tanque.rotation.y=u*5;
  mundo.tramos.forEach(({real,guia},i)=>{
    real.visible=i<m.tramos;
    real.position.y=real.visible?Math.min(0,real.position.y+dt*4):-1;
    guia.visible=!m.tanque && i===m.tramos;
  });
  const orden=accion(m,p.x,p.z);
  const estado=orden+m.tramos;
  if(estado!==ultimo){
    ultimo=estado;
    buscar('section b').textContent=m.fin?'Central activada':m.tanque?'Recupera el acero':m.tramos===3?'Cruza la compuerta':'Construye el puente';
    buscar('p').textContent=m.fin?'BIT · Ruta restablecida':m.tanque?'BIT · Usa el tanque de la izquierda':m.tramos===3?'BIT · Sigue hasta el otro lado':`Acero × ${3-m.tramos}   ·   Tramos ${m.tramos}/3`;
    buscar('progress').value=m.tramos;
    boton.disabled=!['Repetir','Descomponer','Construir'].includes(orden);
    boton.textContent=(boton.disabled||tactil?'':'E  ·  ')+orden;
  }
  const distancia=Math.max(8,7.6/cam.aspect);
  cam.position.set(p.x*.73,4.2,p.z+distancia);
  cam.lookAt(p.x*.73,1.45,p.z-4);
  calidad.update(dt,intervalo);
  const nombre='Auto · '+calidad.NIVELES[calidad.nivel];
  if(selector.options[0].text!==nombre) selector.options[0].text=nombre;
  mundo.agua(r,cam,t,calidad.nivel);
  r.render(scene,cam);
  requestAnimationFrame(cuadro);
}
requestAnimationFrame(cuadro);
