import {bloquearZoom} from './gestos.js';
import {suelo,agua,enMirador} from './terreno.js';
import {crearMapa} from './mapa.js';
import {controlesTactiles} from './tactil.js';
import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {crearPiloto} from '../central/piloto.js';
import {crearCaptura} from '../central/entradas.js';
import {crearMago} from './mago.js';
import {sonidoMago} from './sonido.js';
import {castillo} from './castillo.js';
import {validar,clave,conjuros,tareas,lanzar,ocupado} from './reglas.js';

const canvas=document.querySelector('#gl'),hud=document.createElement('div');
document.body.replaceChildren(canvas,hud);
bloquearZoom(document);
hud.id='magia';
hud.innerHTML=`<style>
#magia{position:fixed;inset:0;pointer-events:none;color:#fff6dc;text-align:center;font:600 clamp(12px,1.05vw,16px)/1.6 system-ui}
#magia section,#magia footer{position:absolute;left:50%;transform:translateX(-50%);border:1px solid #dec09188;background:#171128eb;box-shadow:0 10px 30px #10062145;border-radius:14px;width:max-content;max-width:94vw;padding:12px 22px}
#magia section{top:4%}
#magia footer{bottom:3%}
#magia header{font:normal 19px Georgia;letter-spacing:3px;color:#ffda94;margin-bottom:4px}
#magia button,#magia a{font:inherit;pointer-events:auto;cursor:pointer;display:inline-block;background:#41344e;color:inherit;border:1px solid #ffdc9966;text-decoration:none;border-radius:8px;padding:6px 12px;margin:4px}
#magia button[aria-pressed=true],#magia nav button{background:#ffda94;color:#251730}
#magia output{display:block;color:#ffe1a6}
#magia nav[hidden]{display:none}
</style>
<section><header>✦ MUNDO MÁGICO ✦</header><div></div></section>
<footer><output></output><div>${conjuros.map((c,i)=>'<button>'+ (i+1)+'　'+c+'</button>').join('')}</div>
<span></span>
<nav><button>Entrar al patio</button><a href="./">Menú principal</a></nav></footer>`;
const [objetivo,aviso,guia,menu,entrar]=['section div','output','span','nav','nav button'].map(q=>hud.querySelector(q));
const botones=hud.querySelectorAll('footer div button');
let fase=0,guardado=true;
try{fase=validar(Number(localStorage.getItem(clave)));}catch{guardado=false;}
const movil=matchMedia('(pointer: coarse)').matches||navigator.maxTouchPoints>0&&!matchMedia('(any-hover: hover)').matches;
if(movil)botones.forEach((b,i)=>b.textContent=conjuros[i]);
const escena=new T.Scene(),cam=new T.PerspectiveCamera(65,1,.06,480);
const render=new T.WebGLRenderer({canvas,antialias:!movil});
const pmrem=new T.PMREMGenerator(render),entorno=new RoomEnvironment();
escena.environment=pmrem.fromScene(entorno,.06).texture;
escena.environmentIntensity=.5;
entorno.dispose();pmrem.dispose();
function ajustar(){
  render.setPixelRatio(Math.min(movil?1.35:1.6,devicePixelRatio));
  render.setSize(innerWidth,innerHeight,false);
  cam.aspect=innerWidth/innerHeight;
  if(movil){
    const margen=innerWidth>innerHeight?.115:.085;
    cam.setViewOffset(innerWidth,innerHeight,0,innerHeight*margen,innerWidth,innerHeight);
  }
  cam.updateProjectionMatrix();
}
ajustar();addEventListener('resize',ajustar);
const mundo=castillo(escena),mago=crearMago(),piloto=crearPiloto(true),audio=sonidoMago();
const porton={x:0,z:0,w:3,d:.23,alto:7.6,base:0};
const paredes=[...mundo.muros,porton];
const p=mago.raiz.position;
escena.add(mago.raiz);
piloto.estado.orientado=true;
const palo=(r,R,h,c)=>new T.Mesh(new T.CylinderGeometry(r,R,h,10),new T.MeshStandardMaterial({color:c}));
const varita=palo(.018,.006,.54,'#834624');
varita.position.y=-.205;
mago.mano.add(varita);
const brillo=new T.PointLight('#ffe4a0',0,12);
brillo.position.y=-.28;varita.add(brillo);
const chispa=new T.Mesh(new T.SphereGeometry(.036),new T.MeshBasicMaterial({color:'#fff5b2'}));
brillo.add(chispa);
const escoba=palo(.034,.034,2.55,'#895027');
escoba.rotation.x=Math.PI/2;escoba.position.y=.795;
const cerdas=palo(.06,.215,.85,'#d69947');
cerdas.position.y=-1.23;escoba.add(cerdas);mago.raiz.add(escoba);
const sombra=new T.Mesh(new T.CircleGeometry(.48,32),new T.MeshBasicMaterial({color:0x120d26,transparent:true,opacity:.42}));
sombra.rotation.x=-Math.PI/2;escena.add(sombra);
let portada=true,vuelo=false,seleccion=Math.min(fase,2),iluminado=fase>0,hasta=0,texto='';
function informar(t){texto=t;hasta=performance.now()+2200;}
function inicio(){
  vuelo=false;piloto.dejarVuelo();piloto.limpiar();piloto.orientar(0,.075);
  p.set(0,0,19);
}
inicio();
function elegir(i){
  seleccion=i;
  botones.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
}
elegir(seleccion);
function cambiar(activo){
  if(activo)portada=false;
  piloto.limpiar();menu.hidden=activo;entrar.textContent='Continuar';
}
const captura=movil
  ?controlesTactiles({canvas,hud,piloto,cambiar,conjurar,montar,inicio})
  :crearCaptura(canvas,cambiar,informar);
function pausar(){if(movil)captura.pausar();else document.exitPointerLock();}
function jugar(){audio.iniciar();captura.solicitar();}
entrar.onclick=jugar;
let reanudar=false;
const rumbo=crearMapa(hud,p,piloto,()=>{
  reanudar=captura.activa();
  if(reanudar)pausar();
},()=>{if(reanudar)jugar();});
botones.forEach((b,i)=>b.onclick=()=>{elegir(i);if(!captura.activa())jugar();});
function conjurar(){
  const seleccionAnterior=seleccion;
  mago.lanzar();
  const a=lanzar(fase,seleccion,p);
  if(a.luz)iluminado=!iluminado;
  if(a.mensaje)informar(a.mensaje);
  if(a.fase>fase){
    fase=a.fase;
    try{localStorage.setItem(clave,String(fase));}catch{guardado=false;}
    if(fase<3)elegir(fase);
  }
  audio.encantar(seleccionAnterior);
}
const acceso=document.createElement('button');
acceso.style.cssText='position:absolute;top:24%;left:50%;transform:translateX(-50%);background:#633c20';
acceso.hidden=true;
hud.append(acceso);
function usarMirador(){
  if(acceso.hidden)return;
  const bajar=enMirador(p.x,p.z,p.y);
  piloto.limpiar();
  if(bajar)p.set(-19,0,-9);
  else p.set(-19,32,-17);
  piloto.orientar(Math.PI,.27);
  audio.encantar(2);
}
acceso.onclick=usarMirador;
function montar(){
  if(fase<3)return informar('Restaura la torre para desbloquear la escoba');
  vuelo=!vuelo;
  if(vuelo){piloto.activarVuelo();p.y+=.25;audio.encantar(3);}
  else piloto.dejarVuelo();
}
if(!movil)canvas.onmousedown=e=>{
  if(e.button!==0)return;
  if(captura.activa())conjurar();else jugar();
};
canvas.oncontextmenu=e=>e.preventDefault();
if(!movil)document.addEventListener('mousemove',e=>{if(captura.activa())piloto.mirar(e.movementX,e.movementY);});
addEventListener('keydown',e=>{
  if(!captura.activa()||e.repeat)return;
  const k=e.code;
  if(k==='Escape'||k==='KeyF')return pausar();
  if(k==='KeyE')return usarMirador();
  if(k==='KeyR')return inicio();
  if(/^Digit[123]$/.test(k))return elegir(Number(k.at(-1))-1);
  if(k==='KeyB')return montar();
  if(k==='Space'&&!vuelo)piloto.saltar();
  if(k==='KeyW')piloto.pulsarW(performance.now());
  if(k!=='KeyV')piloto.teclas[k]=true;
});
addEventListener('keyup',e=>{
  piloto.teclas[e.code]=false;
  if(e.code==='Space')piloto.soltarSalto();
});
addEventListener('blur',()=>{if(captura.activa())pausar();});
const firme=p.clone();
const antes=new T.Vector3(),dir=new T.Vector3(),sonda=new T.Vector3();
let previo=0;
function cuadro(ms){
  const dt=Math.min(.05,(ms-previo)/1000),t=ms/1000;
  previo=ms;
  const limites=fase<2?paredes:mundo.muros;
  let vel=0;
  if(captura.activa()){
    antes.copy(p);
    const piso=suelo(p.x,p.z,p.y);
    if(!vuelo&&piso>agua+1&&Math.abs(p.y-piso)<.14)firme.copy(p);
    vel=piloto.actualizar(dt,p,mago.raiz.rotation,piso);
    p.y=Math.min(72,p.y);
    if(ocupado(p,limites)){
      const destino=p.clone();p.copy(antes);
      for(const eje of ['y','x','z']){
        p[eje]=destino[eje];
        if(ocupado(p,limites))p[eje]=antes[eje];
      }
    }
    if(vuelo&&!piloto.estado.vuelo)vuelo=false;
    if(p.y<agua+.1){
      p.copy(firme);piloto.limpiar();piloto.dejarVuelo();vuelo=false;
      informar('De vuelta en tierra firme');
    }
    audio.caminar(dt,vel,piloto.estado.aire||vuelo);
  }
  const arriba=enMirador(p.x,p.z,p.y);
  acceso.hidden=!captura.activa()||vuelo||(!arriba&&(p.y>2||Math.hypot(p.x+19,p.z+9)>2.6));
  if(!acceso.hidden)acceso.textContent=(movil?'':'E · ')+(arriba?'Bajar al patio':'Subir al mirador');
  escoba.visible=vuelo;
  brillo.intensity=iluminado?16:0;chispa.visible=iluminado;
  // Al pausar, mostrar el rostro sin alterar la orientación de la cámara.
  mago.raiz.rotation.y=piloto.vista.giro+(captura.activa()?Math.PI:-.32);
  mago.animar(t,dt,vel,piloto.estado.aire,vuelo);
  sombra.position.set(p.x,Math.max(agua,suelo(p.x,p.z,p.y))+.05,p.z);
  mundo.actualizar(fase,t);
  cam.rotation.set(-piloto.vista.elevacion,piloto.vista.giro,0,'YXZ');
  cam.getWorldDirection(dir);
  cam.position.copy(p);cam.position.y+=2;
  let d=.1;
  for(;d<4.8;d+=.16){
    sonda.copy(cam.position).addScaledVector(dir,-d);
    sonda.y-=.5;
    if(sonda.y<Math.max(agua,suelo(sonda.x,sonda.z))||ocupado(sonda,limites))break;
  }
  cam.position.addScaledVector(dir,-Math.max(0,d-.16));
  mago.raiz.visible=d>1;
  const tarea=movil&&fase===3?'Torre restaurada':tareas[fase];
  objetivo.textContent=(rumbo()||tarea)+(guardado?'':' · Sin guardar');
  if(movil){
    captura.actualizar(fase,vuelo);
    const pista=vuelo?'Mantén Subir o Bajar':fase===3?'Toca Escoba para volar':
      fase===2?'Busca el cristal azul':fase===1?'Acércate al portón y toca Lanzar':'Toca Lanzar para encender la varita';
    aviso.textContent=ms<hasta?texto:pista;
    guia.textContent='Palanca para moverte · Desliza para mirar';
  }else{
  aviso.textContent=ms<hasta?texto:vuelo?'Espacio · Subir　Shift · Bajar　B · Desmontar':
    'Clic · '+conjuros[seleccion]+(fase===2?'　✦　Busca el cristal azul':'');
  guia.textContent='M · Mapa　WASD · Moverse　Espacio · Saltar　R · Patio　Esc · Menú';
  }
  if(portada){
    cam.position.set(49,49,79);
    cam.lookAt(0,movil?27:17,-3);
  }
  render.render(escena,cam);
  requestAnimationFrame(cuadro);
}
requestAnimationFrame(cuadro);
