import {mision} from './distrito.js';
import {ciudadCentral} from './ciudadCentral.js';
const ciudad=new URLSearchParams(location.search).has('ciudad');
import {inventario} from './inventario.js';
import {modulos,recursos} from './recursos.js';
import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {crearAutomata} from '../central/automata.js';
import {crearPiloto} from '../central/piloto.js';
import {crearAudioRobot} from '../central/audioRobot.js';
import {crearCaptura} from '../central/entradas.js';
import {escalaRobot} from '../central/escala.js';
import {accion,cargar,cantidad,silicio,piso,inicio,puedeRetirar,refugio,nodos} from './sector.js';
import {paisaje} from './paisaje.js';

const canvas=document.querySelector('#gl');
const hud=document.createElement('div');
document.body.replaceChildren(canvas,hud);
hud.id='bosque';
hud.innerHTML=`
<style>
#bosque{position:fixed;inset:0;pointer-events:none;color:white;font:600 clamp(12px,1.1vw,16px)/1.5 system-ui}
#bosque section,#bosque nav,#bosque aside{position:absolute;padding:12px 18px;border-radius:16px;background:#09212fed;border:1px solid #bcfff438;box-shadow:0 6px 24px #07293a22}
#bosque section{left:3%;top:5%;max-width:62%}
#bosque small{display:block;letter-spacing:2px;color:#71fadd;font-weight:800}
#bosque aside{right:3%;top:5%;color:#ffcf72}
#bosque nav{bottom:4%;left:50%;transform:translateX(-50%);width:max-content;max-width:90%;text-align:center}
#bosque strong{display:block;color:#7affde;font-size:1.15em}
#bosque a,#bosque button{pointer-events:auto;cursor:pointer;background:#75fadd;border:0;border-radius:9px;color:#062939;padding:7px 14px;font:inherit;text-decoration:none;display:inline-block;margin:6px 4px}
#bosque i{position:absolute;top:50%;left:50%;width:6px;height:6px;border-radius:50%;background:white;box-shadow:0 0 0 2px #132538aa;transform:translate(-50%,-50%)}
</style>
<section><small>01　 /　 BOSQUE DE DATOS</small><div></div></section>
<aside></aside><i></i>
<nav><strong></strong><div>WASD · Caminar　 Espacio · Saltar　 Tab · Inventario　 1–9 · Seleccionar　 Esc · Pausa</div>
<footer><button>Entrar al bosque</button><a href="./">Menú</a></footer></nav>`;
const [objetivo,stock,aviso,pie,boton]=['section div','aside','strong','footer','button'].map(q=>hud.querySelector(q));
if(ciudad){
  hud.querySelector('small').textContent='01　 /　 CIUDAD CENTRAL';
  boton.textContent='Entrar al distrito';
}
const enlace=document.createElement('a');
enlace.href=ciudad?'?aventura':'?ciudad';
enlace.textContent=ciudad?'Bosque de datos':'Ciudad Central';
pie.append(enlace);
const clave='qwerty-aventura-v1';
let s=inicio(),guardado=true;
try{s=cargar(JSON.parse(localStorage.getItem(clave)));}catch{guardado=false;}
function guardar(){
  try{localStorage.setItem(clave,JSON.stringify(s));}catch{guardado=false;}
}
const renderer=new T.WebGLRenderer({canvas,antialias:true});
const scene=new T.Scene(),camera=new T.PerspectiveCamera(63,1,.05,125);
const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment();
scene.environment=pmrem.fromScene(room,.06).texture;
scene.environmentIntensity=.48;
room.dispose();
pmrem.dispose();
function ajustar(){
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
  renderer.setSize(innerWidth,innerHeight,false);
  camera.aspect=innerWidth/innerHeight;
  camera.updateProjectionMatrix();
}
ajustar();
addEventListener('resize',ajustar);
const distrito=ciudad?ciudadCentral(scene):null;
const pintar=ciudad?null:paisaje(scene);
const robot=crearAutomata(),piloto=crearPiloto(),audio=crearAudioRobot();
const p=robot.raiz.position;
robot.raiz.scale.setScalar(escalaRobot);
scene.add(robot.raiz);
const sombra=new T.Mesh(new T.CircleGeometry(.53,32),new T.MeshBasicMaterial({color:0x05232d,transparent:true,opacity:.38}));
sombra.rotation.x=-Math.PI/2;
scene.add(sombra);
piloto.estado.orientado=true;
let mensaje='',hasta=0;
function informar(texto){
  mensaje=texto;
  hasta=performance.now()+1900;
}
function reaparecer(){
  piloto.limpiar();
  piloto.orientar(0,.24);
  if(ciudad)p.set(s.ciudad===15?8:0,.25,s.ciudad===15?-4.5:11);
  else p.set(0,0,refugio(s));
}
reaparecer();
function equipar(){
  piloto.estado.mejoras=modulos(s);
  piloto.estado.energia=piloto.estado.mejoras.bateria?150:100;
}
equipar();
const mochila=inventario(hud,()=>s,()=>{
  equipar();
  guardar();
  audio.efecto('soldar');
},()=>captura.solicitar());
function abrirInventario(){
  piloto.limpiar();
  if(captura.activa())document.exitPointerLock();
  mochila.abrir();
}
const captura=crearCaptura(canvas,activa=>{
  piloto.limpiar();
  pie.hidden=activa;
  boton.textContent='Continuar';
  if(!activa)audio.actualizar(0,0,piloto.estado,null);
},informar);
function entrar(){
  if(!ciudad&&s.fin){
    s={...inicio(),ciudad:s.ciudad,botin:s.botin,equipo:s.equipo};
    equipar();
    mochila.elegir(0);
    guardar();
    reaparecer();
  }
  audio.iniciar();
  captura.solicitar();
}
boton.onclick=entrar;
function usar(clic){
  const a=ciudad?mision(s,p).accion:accion(s,p,mochila.seleccion);
  if(!a||!!a.clic!==clic)return;
  if(ciudad&&!a.cambio){
    equipar();
    abrirInventario();
    return;
  }
  Object.assign(s,a.cambio);
  if(ciudad)informar(s.ciudad===15?'Base activa · +1 aleación':s.ciudad===7?'Energía restaurada · Sigue la línea turquesa':'Fusible recuperado');
  if(a.tipo!==undefined)informar('+1 '+recursos[a.tipo][0]+' · Tab para ver inventario');
  guardar();
  audio.efecto(clic?'colocar':'soldar');
  if(!ciudad&&s.fin)document.exitPointerLock();
}
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onmousedown=e=>{
  if(!captura.activa()){
    if(!e.button&&(ciudad||!s.fin))entrar();
    return;
  }
  if(e.button===0&&!e.ctrlKey)usar(true);
  else if(!ciudad&&(e.button===2||e.ctrlKey)&&puedeRetirar(s,p)){
    s.tramos--;
    guardar();
    audio.efecto('retirar');
    informar('Tramo recuperado · +1 silicio');
  }
};
document.addEventListener('mousemove',e=>{
  if(captura.activa())piloto.mirar(e.movementX,e.movementY);
});
addEventListener('keydown',e=>{
  if((!ciudad&&s.fin)||e.metaKey||e.altKey)return;
  if(e.code==='Tab'&&(captura.activa()||mochila.abierto)){
    e.preventDefault();
    if(!e.repeat)mochila.abierto?mochila.cerrar():abrirInventario();
    return;
  }
  if(e.repeat||(!captura.activa()&&!mochila.abierto))return;
  if(/^Digit[1-9]$/.test(e.code)){
    const i=Number(e.code.slice(-1))-1;
    mochila.elegir(i);
    if(!mochila.abierto){
      if(i>=5)abrirInventario();
      else informar('Prioridad · '+recursos[i][0]);
    }
    return;
  }
  if(mochila.abierto)return;
  if(ciudad&&e.code==='KeyR')reaparecer();
  if(e.code==='KeyE')usar(false);
  if(e.code==='KeyW')piloto.pulsarW(performance.now());
  if(e.code==='Space')piloto.saltar();
  if(e.code==='KeyF'||e.code==='Escape')document.exitPointerLock();
  if(e.code!=='KeyV'||piloto.estado.mejoras.motor)piloto.teclas[e.code]=true;
});
addEventListener('keyup',e=>{
  piloto.teclas[e.code]=false;
  if(e.code==='Space')piloto.soltarSalto();
});
addEventListener('blur',()=>{if(captura.activa())document.exitPointerLock();});

function actualizarHUD(a){
  const n=cantidad(s.recogidos);
  objetivo.textContent=s.fin?'Sector restaurado · Firma del creador encontrada en la Q — iB':
    n<3?`Recoge los cristales dorados · ${n}/3`:
    s.tramos<3?`Avanza hasta el borde y construye · ${s.tramos}/3`:
    s.circuitos<3?`Conecta las terminales doradas · ${cantidad(s.circuitos)}/2`:'Acércate al portal turquesa';
  stock.textContent='⚡ '+Math.round(piloto.estado.energia)+' · ◆ '+silicio(s)+' silicio'+(guardado?'':' · Sin guardar');
  aviso.textContent=s.fin?'Portal abierto · Bosque de datos completado':
    performance.now()<hasta?mensaje:!captura.activa()?'La Q de tu pecho puede reconstruir el puente':
    a?(a.clic?'Clic':'E')+' · '+a.texto:
    n<3?'Busca el brillo dorado junto al río':s.tramos<3?'Avanza al extremo del camino':
    p.z>-10?'Cruza el puente hacia el arco':s.circuitos<3?'Busca las terminales a los lados del camino':'Entra en el arco iluminado';
  if(captura.activa()&&puedeRetirar(s,p))aviso.textContent+=' · Clic derecho para recuperar tramo';
  if(s.fin)boton.textContent='Volver a jugar';
}
let anterior=0,t=0;
const dir=new T.Vector3();
function cuadro(ms){
  const dt=Math.min(.05,(ms-anterior)/1000);
  anterior=ms;
  t+=dt;
  let vel=0;
  if(captura.activa()&&(ciudad||!s.fin)){
    vel=piloto.actualizar(dt,p,robot.raiz.rotation,ciudad?.25:piso(s,p.x,p.z)?0:-4);
    if(ciudad)distrito.mover(p);
    else{
    p.x=T.MathUtils.clamp(p.x,-5.3,5.3);
    p.z=T.MathUtils.clamp(p.z,-19.6,15);
    for(const [x,z] of [...nodos,[-4,-20],[4,-20]]){
      const distancia=Math.hypot(p.x-x,p.z-z);
      const radio=z===-20?1.52:.83;
      if(distancia>0&&distancia<radio){
        p.x=x+(p.x-x)*radio/distancia;
        p.z=z+(p.z-z)*radio/distancia;
      }
    }
    if(p.y<-.7){
      reaparecer();
      informar('Regresaste a tierra firme · Conservas tus recursos');
    }
    }
    audio.actualizar(dt,vel,piloto.estado,null);
  }
  robot.raiz.rotation.y=piloto.vista.giro+Math.PI;
  robot.animar(t,dt,vel,piloto.estado.aire,false,piloto.estado);
  sombra.position.set(p.x,ciudad?.29:.04,p.z);
  sombra.visible=ciudad||piso(s,p.x,p.z);
  const {giro,elevacion}=piloto.vista;
  camera.rotation.set(-elevacion,giro,0,'YXZ');
  camera.getWorldDirection(dir);
  camera.position.copy(p);
  camera.position.y+=1.95;
  // Acercar la cámara al girar frente al portal para evitar atravesarlo.
  const distancia=ciudad?distrito.distanciaCamara(camera.position,dir):dir.z>0?Math.min(4.4,Math.max(.1,(p.z+19.4)/dir.z)):4.4;
  camera.position.addScaledVector(dir,-distancia);
  robot.raiz.visible=distancia>1;
  camera.position.y=Math.max(.35,camera.position.y);
  if(ciudad){
    const meta=mision(s,p);
    distrito.pintar(s,t,dt,p,meta);
    const [x,z]=meta.destino;
    const angulo=Math.atan2(x-p.x,p.z-z)+giro;
    const flecha='↑↗→↘↓↙←↖'[(Math.round(angulo*4/Math.PI)%8+8)%8];
    objetivo.textContent=meta.objetivo+(meta.accion?'':' · '+flecha+' '+Math.ceil(meta.metros)+' m');
    stock.textContent='⚡ '+Math.round(piloto.estado.energia)+(guardado?'':' · Sin guardar');
    aviso.textContent=performance.now()<hasta?mensaje:!captura.activa()?
      (s.ciudad>=7?'La red eléctrica está activa':'Distrito sin energía · Busca los fusibles dorados'):
      meta.accion?(meta.accion.clic?'Clic':'E')+' · '+meta.accion.texto:
      s.ciudad===15?'R · Volver a la base':'Sigue el marcador dorado · R para volver';
  }else{
    const a=accion(s,p,mochila.seleccion);
    pintar(s,t,!!a?.clic,mochila.seleccion);
    actualizarHUD(a);
  }
  renderer.render(scene,camera);
  requestAnimationFrame(cuadro);
}
requestAnimationFrame(cuadro);
