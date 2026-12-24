import {crearDespertar} from './despertar.js';
import {crearCamaraJugador} from './camaraJugador.js';
import {crearCaptura,atajoJugador} from './entradas.js';
import {crearBrazo} from './brazo.js';
import {planos} from './materiales.js';
import {escalaRobot} from './escala.js';
import {crearRueda} from './rueda.js';
import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { crearAutomata } from './automata.js';
import { crearAudioRobot } from './audioRobot.js';
import { crearPruebas } from './pruebas.js';
import { crearPanel } from './panel.js';
import { crearPiloto } from './piloto.js';

const escena=new T.Scene();
escena.background=new T.Color(0xffffff);
const camara=new T.PerspectiveCamera(36,1,.05,60);
const lienzo=document.getElementById('gl');
document.body.replaceChildren(lienzo);
const render=new T.WebGLRenderer({canvas:lienzo,antialias:true});
const pmrem=new T.PMREMGenerator(render);
const entorno=new RoomEnvironment();
escena.environment=pmrem.fromScene(entorno,.06).texture;
escena.environmentIntensity=.51;
const brazo=crearBrazo(escena.environment);
entorno.dispose();
pmrem.dispose();
const luz=new T.DirectionalLight(0xfff4e6,1.45);
luz.position.set(-4,6,5);
render.shadowMap.enabled=true;render.shadowMap.type=T.PCFShadowMap;
luz.castShadow=true;luz.shadow.mapSize.set(1024,1024);
Object.assign(luz.shadow.camera,{left:-14,right:14,bottom:-14,top:14,near:.5,far:65});
luz.shadow.normalBias=.018;luz.shadow.bias=-.0003;
escena.add(luz.target);
const filo=new T.DirectionalLight(0xc7eaff,1.6);
filo.position.set(4,4,-5);
escena.add(luz,filo,new T.HemisphereLight(0xffffff,0xc6bfc5,.62));
const robot=crearAutomata();
escena.add(robot.raiz);
const p=robot.raiz.position;

// Sombra de contacto sin añadir suelo ni paredes al laboratorio.
const sombra=new T.Mesh(new T.PlaneGeometry(2.86,1.87),new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  uniforms:{intensidad:{value:1}},
  vertexShader:`varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 v;uniform float intensidad;void main(){
    vec2 d=vec2(abs(v.x)-.098,v.y);
    float a=.16*exp(-17.*dot(v,v))+.46*exp(-125.*dot(d,d));
    gl_FragColor=vec4(.22,.23,.28,a*intensidad);
  }`
}));
sombra.rotation.x=-Math.PI/2;
escena.add(sombra);
function ajustar(){
  render.setPixelRatio(Math.min(2,devicePixelRatio));
  render.setSize(innerWidth,innerHeight,false);
  camara.aspect=innerWidth/innerHeight;
  camara.updateProjectionMatrix();
}
ajustar();
addEventListener('resize',ajustar);

const piloto=crearPiloto(true);
let pinza=false,prueba=null;
const dedos=new Map();
const audio=crearAudioRobot();
addEventListener('pointerdown',audio.iniciar,{once:true});
addEventListener('keydown',audio.iniciar,{once:true});
const banco=crearPruebas(escena,robot,piloto,audio,aviso);
const panel=crearPanel(accion,continuo,piloto);
robot.raiz.rotation.y=piloto.vista.giro+Math.PI;
const rueda=crearRueda(accion,banco);
let vista=0,foco=null;
const desplazamiento=new T.Vector3();

const alternar=()=>accion('KeyE');
const colores=[0xffebca,0x699cca,0xef7049,0x65bf9f,0x444e64];
let color=0,brillo=false;
function salto(){
  if(banco.garaje.conduce||banco.garaje.enObra) return;
  if(banco.trepar()) piso=p.y;
  else piloto.saltoCreativo(performance.now());
}
function continuo(k,on){
  piloto.teclas[k]=on;
  if(k==='Space'){
    if(on) salto(); else piloto.soltarSalto();
  }
}
let punteroTrazo=null,retiro=null,repetir=null;
function finTrazo(){
  retiro=repetir=null;
  banco.obra.terminarTrazo();
  punteroTrazo=null;
}
function extender(e){
  banco.obra.pintar(e,camara,()=>{if(banco.stock)banco.colocarPlano(true);});
}
const vistaJugador=()=>vista!==2;
function equipar(i){
  if(!banco.obra.activa)cursorLibre=false;
  banco.crearPlano(i);
  if(puedeCapturar())cambiarModo();
}
function accion(k,indice){
  if(k==='Despertar'){
    finTrazo();piloto.limpiar();dedos.clear();aviso('');
    prueba??=crearDespertar(render,escena.environment,audio,()=>{panel.pausar(false);});
    prueba.abrir(colores[color],brillo);return;
  }
  if(k==='Retomar'){cursorLibre=false;return captura.solicitar();}
  if(k==='Mira'){cursorLibre=capturado();return cambiarModo();}
  if(k==='Equipar')return equipar(indice);
  finTrazo();
  const g=banco.garaje;
  const estado=piloto.estado;
  if(k.startsWith('Mundo')){
    panel.cerrar();banco.abrirMundo(Number(k.slice(-1)));piso=0;seguimiento.copy(p);return;
  }
  if(k==='KeyCam'||k==='Perspectiva'){
    if(g.enObra)return;
    desplazamiento.set(0,0,0);foco=null;
    vista=g.conduce?(vista===1?0:1):k==='KeyCam'?2:({1:0,0:3,3:1,2:1})[vista];

    aviso(['Tercera persona','Primera persona','Construcción','Vista frontal'][vista],950);
    return;
  }
  if(k==='KeyN'&&banco.grupo.visible&&!banco.mano&&!banco.agarre&&!g.enObra&&!g.conduce){
    panel.catalogo();return;
  }
  if(k==='KeyG'){piloto.limpiar();panel.equipo();return;}
  if(k==='KeyT'&&banco.obra.activa)banco.obra.cerrar();
  if(k==='DuplicarTodo')return banco.duplicarTodo();
  if(k==='Reciclar')return banco.activar(k);
  if(k==='KeyE'&&banco.obra.activa){
    if(!banco.obra.objetivo)return aviso('Apunta a una pieza para tomarla');
    return banco.tomarObjetivo();
  }
  if(banco.obra.activa&&['Precision','Superficie','Retirar','Orientar','KeyU','Inclinar','Subir','Bajar','Enter','KeyK','Cancelar'].includes(k)){
    if(k==='Precision'){
      const obra=banco.obra;
      if(!obra.precision)retomarPrecision=capturado();
      obra.alternar();
      if(obra.precision&&capturado())document.exitPointerLock();
      else if(!obra.precision&&retomarPrecision)accion('Retomar');
    }
    if(k==='Superficie'&&!banco.obra.precision){
      const modo=banco.obra.cambiarModo();
      aviso(modo==='Pieza'?'Pieza · Clic para colocar':modo+' · Arrastra entre dos esquinas',1800);
    }
    if(k==='Retirar')banco.desmontar();
    if(k==='Orientar'){
      const eje=banco.obra.orientar();
      aviso(eje?'Orientación · '+eje:'Esta pieza es simétrica',850);
    }
    if(k==='KeyU')banco.obra.girar();
    if(k==='Inclinar')banco.obra.inclinar();
    if(k==='Subir'||k==='Bajar'){
      if(!banco.obra.precision)accion('Precision');
      banco.obra.elevar(k==='Subir'?1:-1);
    }
    if(['Enter','KeyK'].includes(k))banco.colocarPlano();
    if(k==='Cancelar'){cursorLibre=false;banco.obra.cerrar();if(capturado())document.exitPointerLock();aviso('');}
    return;
  }
  if(k==='Subir'||k==='Bajar'){
    if(banco.mano)banco.activar(k==='Subir'?'Equal':'Minus');
    else banco.seleccion.ajustarAltura(k==='Subir'?1:-1);
    return;
  }
  if(banco.seleccion.activa)return;
  if(k==='Cancelar'&&banco.seleccion.elegidas.size){banco.seleccion.limpiar();return;}
  if(k==='Cancelar'&&banco.agarre){banco.activar('KeyJ');return;}
  if(k==='KeyC'){foco=null;desplazamiento.set(0,0,0);piloto.centrar(robot.raiz.rotation.y);return;}
  if(k==='Enter'||k==='KeyT') banco.seleccion.limpiar();
  if(k==='Herramientas'){
    if(capturado()) document.exitPointerLock();
    rueda.abrir();return;
  }
  if(k==='SalirAuto') k='Enter';
  if(k==='Enter'){
    panel.cerrar();
    if(g.enObra||g.conduce||(!banco.mano&&!banco.agarre)){
      piloto.limpiar();
      piloto.dejarVuelo();
      Object.assign(estado,{vuelo:false,aire:false,agachado:false,empuje:0,esquiva:false});
      vista=0;
    }
    aviso('');banco.activar('Enter');return;
  }
  if(k==='KeyZ'&&g.conduce){g.enderezar();return;}
  if(g.conduce&&!['KeyH','KeyG','KeyM','Escape'].includes(k)) return;
  if(['Guardar','Cargar','Deshacer','Rehacer','Duplicar','Cancelar'].includes(k)){
    banco.activar(k);panel.cerrar();return;
  }
  if(g.enObra){
    if(k==='KeyK'||k==='Montar'||k==='KeyE'){aviso('');banco.activar('Montar');}
    else if(!['KeyH','KeyG','KeyM','Escape'].includes(k)) return;
    if(['KeyK','Montar','KeyE'].includes(k)) return;
  }
  if(k==='KeyH'){
    const volver=capturado();
    if(volver)document.exitPointerLock();
    piloto.limpiar();panel.cerrar(false);panel.ayuda.showModal();
    if(volver)panel.ayuda.addEventListener('close',()=>accion('Retomar'),{once:true});
    return;
  }
  if(k==='KeyJ'&&banco.mano) k='Bisagra';
  if(['KeyHacer','Bisagra','Equal','Minus','BracketLeft','BracketRight'].includes(k)){
    if(banco.mano) banco.activar(k);
    return;
  }

  if(k==='KeyE'){
    if(banco.grupo.visible&&!banco.mano&&!banco.cerca)return aviso('Acércate y apunta a una pieza para tomarla');
    if(banco.grupo.visible&&(banco.mano||banco.cerca)){
      banco.activar(k);pinza=false;
    }else{pinza=!pinza;audio.efecto('pinza');}
  }else if(k==='KeyT'){
    if(banco.mano||banco.agarre) return aviso('Suelta la pieza para cambiar de vista');
    banco.grupo.visible=!banco.grupo.visible;
    if(!banco.grupo.visible) p.y=0;
  }else if(k==='KeyM') panel.audio(audio.alternar());
  else if(k==='KeyZ'){
    if(banco.agarre) banco.activar('KeyJ');
    p.set(0,0,0);piloto.limpiar();seguimiento.copy(p);
  }else if(k==='KeyQ') piloto.esquivar();
  else if(k==='Escape') location.href='?';
  else if(/^Digit[1-6]$/.test(k)){
    const i=Number(k[5]);
    if(i===1) color=(color+1)%colores.length;
    if(i===2) brillo=!brillo;
    if(i>=3){
      const id=['brazo','piernas','bateria','motor'][i-3];
      estado.mejoras[id]=!estado.mejoras[id];
      if(id==='bateria') estado.energia=Math.min(estado.energia,estado.mejoras.bateria?150:100);
    }
    robot.pintar(colores[color],brillo);audio.efecto('voz');
  }else if(k==='KeyO'||k==='KeyDoble') banco.activar('KeyDoble');
  else if(['KeyJ','KeyY','KeyN','KeyP','KeyB','KeyL','KeyI','KeyDorso','KeyU','KeyK','KeyR'].includes(k)) banco.activar(k);
}
const mensaje=document.createElement('div');
mensaje.setAttribute('role','status');
mensaje.style.cssText='position:fixed;top:clamp(54px,10vh,92px);left:50%;transform:translateX(-50%);max-width:92vw;width:max-content;padding:9px 15px;background:#172735e8;color:white;border-radius:14px;text-align:center;font:500 13px/1.6 system-ui;white-space:pre-line;pointer-events:none';
document.body.append(mensaje);
let temporizador;
function aviso(texto,ms=2400,deshacer=false){
  clearTimeout(temporizador);
  mensaje.textContent=texto;
  if(deshacer){
    const boton=document.createElement('button');
    boton.textContent='Deshacer';
    boton.style.cssText='margin-left:12px;border:0;border-radius:8px;padding:9px 12px;font:inherit;color:#103649;background:#68efd0;pointer-events:auto;cursor:pointer';
    boton.onclick=()=>accion('Deshacer');
    mensaje.append(boton);
  }
  mensaje.hidden=!texto;
  if(ms) temporizador=setTimeout(()=>{mensaje.hidden=true;},ms);
}
let cursorLibre=false,retomarPrecision=false;
const captura=crearCaptura(lienzo,cambioDeMira,aviso);
const capturado=captura.activa,cambiarModo=captura.alternar;
const puedeCapturar=()=>vistaJugador()&&!capturado()&&!cursorLibre&&!panel.abierto&&!panel.ayuda.open&&
  !rueda.abierta&&!banco.seleccion.activa&&!banco.garaje.conduce&&
  !banco.garaje.enObra&&!(banco.obra.activa&&banco.obra.precision)&&matchMedia('(pointer:fine)').matches;
function cambioDeMira(){
  if(prueba?.activo)return;
  finTrazo();banco.seleccion.terminar(false);dedos.clear();
  if(capturado()){
    cursorLibre=false;foco=null;
    aviso('');
  }else{
    piloto.limpiar();
    if(!cursorLibre&&!panel.abierto&&!banco.copia.activa&&!panel.ayuda.open&&!rueda.abierta&&!document.hidden&&!banco.mano&&
      !(banco.obra.activa&&banco.obra.precision)&&!banco.seleccion.elegidas.size)panel.pausar(true);
  }
}
document.addEventListener('mousemove',e=>{
  if(prueba?.activo)return;
  if(rueda.abierta&&capturado()){rueda.mover(e);return;}
  if(capturado()&&!panel.abierto&&!banco.copia.activa){
    if(repetir&&banco.obra.trazando){
      repetir.recorrido+=Math.hypot(e.movementX,e.movementY);
      if(repetir.recorrido>6)repetir=null;
    }
    piloto.mirar(e.movementX,e.movementY);
  }
});
mensaje.hidden=true;
addEventListener('keydown',e=>{
  if(['INPUT','SELECT'].includes(e.target?.tagName)&&e.code!=='Escape')return;
  if(banco.copia.activa){
    e.preventDefault();
    if(!e.repeat||e.code.startsWith('Arrow'))banco.copia.tecla(e.code);
    return;
  }
  if(panel.abierto){
    if(panel.elegirConTeclado(e))return;
    if(['KeyG','Escape'].includes(e.code)){e.preventDefault();if(!e.repeat)panel.cerrar();}
    return;
  }
  if(panel.ayuda.open){
    if(e.code==='KeyH'&&!e.repeat) panel.ayuda.close();
    return;
  }
  if(e.code==='F5'&&!e.metaKey&&!e.ctrlKey){
    e.preventDefault();if(!e.repeat)accion('Perspectiva');return;
  }
  if(!panel.abierto&&!rueda.abierta&&!banco.seleccion.activa&&!banco.garaje.enObra&&!banco.garaje.conduce){
    if(!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&['KeyW','KeyA','KeyS','KeyD','Space'].includes(e.code)&&puedeCapturar())cambiarModo();
    if(e.code==='ControlLeft'||e.code==='ControlRight'){
      piloto.teclas[e.code]=true;return;
    }
    if(!e.metaKey&&!e.altKey&&['KeyW','KeyA','KeyS','KeyD'].includes(e.code)&&
      (!e.ctrlKey||e.code==='KeyW'||(piloto.teclas.ControlLeft||piloto.teclas.ControlRight)&&capturado()&&e.code!=='KeyS')){
      e.preventDefault();
      if(e.code==='KeyW'&&!e.repeat)piloto.pulsarW(performance.now());
      piloto.teclas[e.code]=true;return;
    }
    if(e.code==='Space'){
      e.preventDefault();if(!e.repeat)continuo('Space',true);return;
    }
  }
  if(capturado()&&banco.obra.activa&&!panel.abierto&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
    if(e.code==='KeyC'){e.preventDefault();piloto.teclas.KeyC=true;return;}
    if(e.code==='Comma'||e.code==='Period'){
      e.preventDefault();panel.ajustarMira(e.code==='Comma'?-5:5);return;
    }
  }
  if(!rueda.abierta&&!banco.seleccion.activa&&!banco.garaje.conduce&&!banco.garaje.enObra){
    const orden=atajoJugador(e);
    if(orden&&!(e.code==='Escape'&&(banco.mano||banco.agarre||banco.seleccion.elegidas.size))){
      e.preventDefault();
      if(e.repeat)return;
      if(orden==='KeyN'&&banco.seleccion.elegidas.size)banco.seleccion.limpiar();
      if(orden==='KeyN'&&(banco.mano||banco.agarre))return aviso('Suelta la pieza antes de abrir el inventario');
      if(orden==='Mira'&&banco.obra.activa&&banco.obra.precision)return accion('Precision');
      if(orden==='KeyG'&&e.code==='Escape'){finTrazo();return panel.pausar(capturado());}
      return accion(orden);
    }
  }
  if((punteroTrazo!==null||retiro)&&!['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight'].includes(e.code))finTrazo();
  if(!e.ctrlKey&&!e.metaKey&&(banco.mano||banco.seleccion.elegidas.size||banco.obra.activa)){
    if(['Equal','Minus','NumpadAdd','NumpadSubtract','PageUp','PageDown'].includes(e.code)){
      e.preventDefault();accion(['Equal','NumpadAdd','PageUp'].includes(e.code)?'Subir':'Bajar');return;
    }
  }
  const numero=/^(Digit|Numpad)([0-9])$/.exec(e.code);
  if(numero&&!e.metaKey&&!e.ctrlKey&&!e.altKey){
    e.preventDefault();
    const n=Number(numero[2]);
    if(rueda.abierta||banco.garaje.conduce||banco.garaje.enObra)return;
    if(n===0&&banco.obra.activa&&!e.repeat){
      banco.obra.cerrar();aviso('Manos libres · 1–9 para equipar',1200);return;
    }
    if(banco.seleccion.activa)return;
    if(n>=1&&n<=planos.length&&!e.repeat){
      if(!banco.grupo.visible)return aviso('Pulsa T para volver al taller');
      if(banco.mano||banco.agarre)return aviso('Suelta la pieza antes de construir');
      panel.cerrar();equipar(n-1);
    }
    return;
  }
  if(banco.obra.activa){
    e.preventDefault();
    if(e.ctrlKey||e.metaKey){
      const k={KeyO:'Cargar',KeyD:'Duplicar',KeyZ:e.shiftKey?'Rehacer':'Deshacer',KeyY:'Rehacer',KeyS:'Guardar'}[e.code];
      if(k&&!e.repeat)accion(k);return;
    }
    if(e.code==='Space'){if(!e.repeat){piloto.teclas.Space=true;salto();}return;}
    if(['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight','KeyV','KeyX'].includes(e.code)){piloto.teclas[e.code]=true;return;}
    if(e.code.startsWith('Arrow')){
      if(!banco.obra.precision)accion('Precision');
      banco.obra.mover(e.code,piloto.vista.giro);return;
    }
    if(e.repeat)return;
    if(e.code==='KeyT'&&e.shiftKey)accion('KeyT');
    else if(e.code==='KeyI')accion('Inclinar');
    else if(e.code==='KeyP')accion('Precision');
    else if(e.code==='KeyB')accion('Superficie');
    else if(e.code==='KeyR')accion('Orientar');
    else if(e.code==='NumpadEnter')accion('Enter');
    else if(['KeyG','KeyN','KeyH','KeyU','KeyK','Enter'].includes(e.code))accion(e.code);
    return;
  }
  if(rueda.abierta&&e.code!=='Escape'){e.preventDefault();return;}

  if(banco.seleccion.activa){
    e.preventDefault();
    if(e.code==='Escape')banco.seleccion.terminar(false);
    return;
  }
  if(e.code==='Escape'&&banco.seleccion.elegidas.size){banco.seleccion.limpiar();return;}
  if(e.altKey)return;
  if(e.ctrlKey||e.metaKey){
    const orden={KeyS:'Guardar',KeyO:'Cargar',KeyZ:e.shiftKey?'Rehacer':'Deshacer',KeyY:'Rehacer',KeyD:'Duplicar'}[e.code];
    if(orden){e.preventDefault();if(!e.repeat) accion(orden);}
    return;
  }
  if(e.code==='KeyT'&&!e.shiftKey){
    e.preventDefault();
    if(!e.repeat&&banco.grupo.visible&&!banco.garaje.conduce&&!banco.garaje.enObra){panel.cerrar();rueda.abrir();}
    return;
  }
  if(e.shiftKey&&e.code==='KeyC'){
    if(e.repeat) return;
    foco=foco?null:banco.cerca;
    aviso(foco?'Siguiendo pieza':'Cámara libre');
    return;
  }

  if(vista===2&&e.shiftKey&&e.code.startsWith('Arrow')&&!banco.garaje.conduce&&!banco.garaje.enObra){
    e.preventDefault();piloto.teclas['pan'+e.code]=true;return;
  }
  if(e.shiftKey&&e.code==='KeyV'){if(!e.repeat)accion('KeyCam');return;}
  if(e.code==='Space'||e.code.startsWith('Arrow')) e.preventDefault();
  if(e.repeat) return;
  if(e.code==='Escape'){
    if(rueda.abierta) rueda.cerrar();
    else if(banco.garaje.conduce||banco.garaje.enObra) accion('Enter');
    else if(banco.mano) accion('Cancelar');
    else if(capturado()) document.exitPointerLock();
    else if(banco.agarre) accion('KeyJ');
    else panel.equipo();
    return;
  }
  if(e.code==='KeyR')return banco.girarObjetivo();
  if(e.code==='Delete'||e.code==='Backspace'){e.preventDefault();return accion('Reciclar');}
  if(e.code==='Period'&&banco.mano){accion('KeyHacer');return;}
  if(e.code==='KeyO'&&banco.mano){
    piloto.teclas.KeyDorso=true;accion('KeyDorso');return;
  }
  piloto.teclas[e.code]=true;
  if(e.code==='Space') salto();
  accion(e.code);

});
addEventListener('keyup',e=>{
  if(e.code==='KeyT'&&rueda.abierta) rueda.confirmar();
  if(e.code==='KeyO')piloto.teclas.KeyDorso=false;
  piloto.teclas[e.code]=false;
  if(e.code.startsWith('Arrow')) piloto.teclas['pan'+e.code]=false;
  if(e.code==='Space') piloto.soltarSalto();
});
let ultimoCambio=-Infinity;
lienzo.onwheel=e=>{
  e.preventDefault();
  if(punteroTrazo!==null||retiro)return;
  if(banco.obra.activa&&!banco.obra.precision&&!e.ctrlKey){
    if(!panel.abierto&&e.deltaY&&performance.now()-ultimoCambio>110){
      banco.crearPlano((banco.obra.tipo+Math.sign(e.deltaY)+planos.length)%planos.length);
      ultimoCambio=performance.now();
    }
    return;
  }
  if(banco.seleccion.activa){banco.seleccion.elevar(e.deltaY);return;}
  piloto.zoom(Math.exp(.001*e.deltaY*(e.deltaMode===1?16:1)));
};
lienzo.oncontextmenu=e=>e.preventDefault();
const base=document.createElement('div'), pomo=document.createElement('div');
base.style.cssText='position:fixed;pointer-events:none;display:none;width:110px;height:110px;border-radius:50%;border:2px solid #39536555;background:#3953650e;transform:translate(-50%,-50%)';
pomo.style.cssText='position:absolute;left:33px;top:33px;width:40px;height:40px;border-radius:50%;background:#39536588';
base.append(pomo);
document.body.append(base);
function distancia(){
  const manos=[...dedos.values()].filter(d=>d.tactil&&!d.mover);
  if(manos.length!==2) return 0;
  const [a,b]=manos;
  a.arrastre=b.arrastre=true;
  return Math.hypot(a.x-b.x,a.y-b.y);
}
lienzo.onpointerdown=e=>{
  if(banco.copia.activa){banco.copia.tecla(e.button===0?'Enter':'Escape');return;}
  if(panel.abierto){panel.cerrar();return;}
  if(puedeCapturar()&&!e.shiftKey&&
     e.pointerType==='mouse'&&!e.altKey&&lienzo.requestPointerLock){
    if(e.button===0)cambiarModo();
    return;
  }
  if(banco.obra.activa){
    const obra=banco.obra;
    if(punteroTrazo!==null||retiro)return;
    if(!obra.precision&&e.pointerType!=='touch'&&!e.altKey){
      obra.apuntar(capturado()?{clientX:innerWidth/2,clientY:innerHeight/2}:e,camara);
      if(e.button===0){
        if(banco.stock&&!obra.motivo){
          obra.iniciarTrazo(e.shiftKey);punteroTrazo=e.pointerId;
          if(!obra.area&&!e.shiftKey)repetir={clientX:e.clientX,clientY:e.clientY,siguiente:performance.now()+480,origen:p.clone(),recorrido:0};
          if(!capturado())lienzo.setPointerCapture(e.pointerId);
        }
        if(!obra.area)banco.colocarPlano();
      }
      if(e.button===2&&banco.desmontar()){
        retiro={id:e.pointerId,siguiente:performance.now()+430,x:e.clientX,y:e.clientY};
        if(!capturado())lienzo.setPointerCapture(e.pointerId);
      }
      if(e.button===1&&obra.objetivo)banco.crearPlano(obra.objetivo.tipo);
      e.preventDefault();return;
    }
    if(e.button===2||e.altKey){
      lienzo.setPointerCapture(e.pointerId);
      dedos.set(e.pointerId,{orbita:true,x:e.clientX,y:e.clientY});return;
    }
    lienzo.setPointerCapture(e.pointerId);
    dedos.set(e.pointerId,{obra:true});
    banco.obra.apuntar(e,camara);return;
  }
  if(rueda.abierta){rueda.confirmar();return;}
  if(banco.seleccion.activa){if(e.button===2)banco.seleccion.terminar(false);return;}
  if(e.button===2&&banco.mano){accion('Cancelar');return;}
  if(capturado()){
    if(e.button===0) alternar();
    if(e.button===2&&banco.cerca)accion('Reciclar');
    return;
  }
  lienzo.setPointerCapture(e.pointerId);
  const tactil=e.pointerType==='touch';
  let pieza;
  if(!tactil&&e.button===0&&banco.grupo.visible&&!banco.mano&&!banco.agarre&&!banco.garaje.conduce&&!banco.garaje.enObra){
    pieza=banco.seleccion.elegir(e,camara);
    if(pieza===true)return;
  }
  const mover=tactil && e.clientX<innerWidth*.4 && ![...dedos.values()].some(d=>d.mover);
  dedos.set(e.pointerId,{pieza,x:e.clientX,y:e.clientY,tactil,mover,arrastre:false,boton:e.button});
  distancia();
};
lienzo.onpointermove=e=>{
  if(repetir&&!capturado()&&banco.obra.trazando&&Math.hypot(e.clientX-repetir.clientX,e.clientY-repetir.clientY)>6)repetir=null;
  if(retiro?.id===e.pointerId){retiro.x=e.clientX;retiro.y=e.clientY;}
  if(banco.obra.trazando){
    if(e.pointerId===punteroTrazo&&!capturado())extender(e);
    return;
  }
  const d=dedos.get(e.pointerId);
  if(!d){
    if(!puedeCapturar()&&banco.obra.activa&&!banco.obra.precision&&!capturado()&&e.pointerType==='mouse'&&!panel.abierto)banco.obra.apuntar(e,camara);
    return;
  }
  if(d.orbita){
    piloto.mirar(e.clientX-d.x,e.clientY-d.y);d.x=e.clientX;d.y=e.clientY;return;
  }
  if(d.obra){if(banco.obra.activa)banco.obra.apuntar(e,camara);return;}
  const x=e.clientX-d.x,y=e.clientY-d.y;
  const radio=Math.hypot(x,y);
  if(!d.arrastre && radio<(d.tactil?9:4)) return;
  if(d.pieza){
    if(!d.pieza.mesh.parent||banco.mano||banco.garaje.enObra||banco.garaje.conduce)return;
    if(!d.arrastre)banco.seleccion.iniciar(d.pieza,{clientX:d.x,clientY:d.y},camara);
    d.arrastre=true;banco.seleccion.mover(e,camara);return;
  }
  d.arrastre=true;
  if(d.mover){
    const fuerza=Math.min(1,Math.max(0,(radio-9)/48));
    const dx=x/(radio||1)*fuerza,dy=y/(radio||1)*fuerza;
    Object.assign(piloto.joy,{activo:true,x:dx,y:dy});
    Object.assign(base.style,{display:'block',left:d.x+'px',top:d.y+'px'});
    pomo.style.transform='translate('+dx*35+'px,'+dy*35+'px)';
  } else {
    const antes=distancia();
    d.x=e.clientX; d.y=e.clientY;
    const ahora=distancia();
    if(antes && ahora) piloto.zoom(antes/ahora);
    else piloto.mirar(x,y,d.tactil);
  }
};
function liberar(e){
  if(retiro?.id===e.pointerId)retiro=null;
  if(e.pointerId===punteroTrazo){
    if(e.type==='pointerup'&&banco.obra.area){
      if(!capturado())extender(e);
      const cantidad=banco.obra.confirmarArea(banco.colocarPlano);
      panel.asistencia.area(banco.obra.modo,cantidad);
      aviso(cantidad?cantidad+' colocadas · Ctrl o ⌘ + Z para deshacer':'No se colocaron piezas',1800);
    }
    finTrazo();return;
  }
  const d=dedos.get(e.pointerId);
  if(!d) return;
  if(d.obra||d.orbita){dedos.delete(e.pointerId);return;}
  if(d.pieza&&d.arrastre)banco.seleccion.terminar(e.type==='pointerup');
  if(e.type==='pointerup' && !d.arrastre){
    if(d.pieza&&d.pieza.mesh.parent&&!banco.mano&&!banco.agarre){
      if(d.pieza.centro.distanceTo(p)<(piloto.estado.mejoras.brazo?5:3.35)) banco.tomar(d.pieza);
      else aviso('Acércate para tomar o arrastra para colocar');
    }else if(d.boton===0&&banco.garaje.enObra) accion('Montar');
    else if(d.boton===2) piloto.centrar(robot.raiz.rotation.y);
  }
  if(d.mover){piloto.joy.activo=false;base.style.display='none';}
  dedos.delete(e.pointerId);
}
lienzo.onpointerup=lienzo.onpointercancel=lienzo.onlostpointercapture=liberar;
addEventListener('blur',()=>{
  finTrazo();banco.seleccion.terminar(false);dedos.clear();base.style.display='none';piloto.limpiar();
});
let quieto=0,piso=0;
if(banco.mundos.iniciar()){
  const guardar=()=>banco.mundos.guardar();
  setInterval(guardar,3000);
  addEventListener('pagehide',guardar);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)guardar();});
}
const anterior=new T.Vector3();
const reloj=new T.Clock(), seguimiento=new T.Vector3();
const actualizarCamara=crearCamaraJugador(camara,piloto,robot,banco,seguimiento,desplazamiento);
function cuadro(){
  const dt=Math.min(.05,reloj.getDelta());
  if(prueba?.activo){prueba.cuadro(dt);requestAnimationFrame(cuadro);return;}
  anterior.copy(p);
  const estado=piloto.estado;
  const g=banco.garaje;
  robot.raiz.scale.setScalar(g.conduce?1:escalaRobot);
  sombra.scale.setScalar(escalaRobot);
  const parado=banco.copia.activa||panel.abierto||panel.ayuda.open||banco.seleccion.activa||g.conduce||g.enObra||rueda.abierta;
  estado.frontal=vista===3;
  estado.orientado=vista===1||estado.frontal||capturado();
  estado.primera=vista===1;
  const vel=parado?0:piloto.actualizar(dt,p,robot.raiz.rotation,piso);
  if(!panel.abierto&&!panel.ayuda.open&&!banco.copia.activa)banco.actualizar(reloj.elapsedTime,dt);
  if(!g.conduce&&!g.enObra){
    piso=banco.apoyo(anterior);
    p.y=Math.max(p.y,piso);
  }
  if(anterior.distanceToSquared(p)>16) seguimiento.copy(p);
  estado.construye=banco.obra.activa;
  if(estado.ultimoEvento!==banco.evento){
    estado.ultimoEvento=banco.evento;
    if(banco.evento)estado.impulsoBrazo=1;
  }
  estado.impulsoBrazo=Math.max(0,(estado.impulsoBrazo||0)-dt*3.8);
  estado.mirada=estado.construye&&banco.obra.guia.material.visible?banco.obra.guia.position:banco.grupo.visible&&!g.conduce&&!g.enObra?(banco.mano||banco.agarre||banco.cerca)?.centro:null;
  estado.alturaPie=banco.alturaPie;
  estado.radioCarga=banco.mano?.mitad.z;
  estado.peso=banco.mano?banco.masa:0;
  estado.carga=!!(banco.mano||banco.agarre);
  if(estado.carga) pinza=false;
  estado.proyector=estado.carga||banco.escaneo;
  estado.zoom=piloto.vista.zoom;
  estado.esperaMira=puedeCapturar();
  panel.actualizar(banco,estado,pinza);
  audio.actualizar(dt,g.conduce?g.velocidad:vel,estado,banco.pisada);
  quieto=vel<.1&&!estado.aire?quieto+dt:0;
  if(quieto>6 && quieto-dt<=6) audio.efecto('voz');

  robot.animar(reloj.elapsedTime,dt,vel,estado.aire,pinza,estado);
  sombra.position.set(p.x,0,p.z);
  sombra.rotation.z=robot.raiz.rotation.y;
  sombra.visible=!g.conduce;
  sombra.material.uniforms.intensidad.value=1/(1+p.y*4);
  const encuadre=actualizarCamara(dt,vel,vista,capturado(),foco);
  foco=encuadre.foco;
  const primera=encuadre.primera;
  if(!panel.abierto&&!banco.copia.activa&&!rueda.abierta)banco.apuntarCentro(capturado()?camara:null);
  luz.target.position.copy(p);luz.position.set(p.x-12,p.y+22,p.z+10);
  if(repetir&&banco.obra.trazando&&p.distanceTo(repetir.origen)>.12)repetir=null;
  if(repetir&&performance.now()>=repetir.siguiente){
    const obra=banco.obra;
    obra.terminarTrazo();
    obra.apuntar(capturado()?{clientX:innerWidth/2,clientY:innerHeight/2}:repetir,camara);
    if(!obra.motivo)banco.colocarPlano(true);
    repetir.siguiente=performance.now()+220;
  }
  if(retiro&&performance.now()>=retiro.siguiente){
    banco.obra.apuntar(capturado()?{clientX:innerWidth/2,clientY:innerHeight/2}:{clientX:retiro.x,clientY:retiro.y},camara);
    if(banco.obra.objetivo)banco.desmontar(true);
    retiro.siguiente=performance.now()+175;
  }
  render.render(escena,camara);
  if(primera&&!g.conduce&&!banco.mano)brazo.dibujar(render,banco,dt,vel,estado.aire);
  lienzo.style.cursor=capturado()?'none':estado.esperaMira?'pointer':banco.obra.activa?'crosshair':'';
  if(banco.obra.trazando&&capturado())extender({clientX:innerWidth/2,clientY:innerHeight/2});
  if(!banco.copia.activa&&!panel.abierto&&!panel.ayuda.open)banco.obra.seguir(camara,capturado());
  panel.situar(camara);
  requestAnimationFrame(cuadro);
}
cuadro();
