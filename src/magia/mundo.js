import {revelar as revelarColor} from './atmosfera.js';
import {crearEscoba,crearBrasas} from './escoba.js';
import {crearAire} from './aire.js';
import {exploracion} from './exploracion.js';
import {seguimiento,dinamicaVuelo,inclinacionEscoba} from './camara.js';
import {ejes} from '../controles.js';
import {guardian} from './guardian.js';
import {crearHechizos} from './hechizos.js';
import {levitacion} from './levitacion.js';
import {crearCampo} from './campo.js';
import {claveAcademia,validarClase,profesor,maestros,revelar} from './academia.js';
import {panelAcademia} from './panelAcademia.js';
import {vida} from './vida.js';
import {cercano,claveSellos,validarSellos,activarSello,orientacion,completos} from './sellos.js';
import {efectosSellos} from './efectosSellos.js';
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
import {crearCriaturas} from './criaturas.js';
import {crearVestidor} from './vestidor.js';
import {leerAspecto} from './aspecto.js';
import {ritmoEscoba,validar,clave,conjuros,tareas,lanzar,ocupado} from './reglas.js';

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
#magia [hidden]{display:none}
</style>
<section><header>✦ MUNDO MÁGICO ✦</header><div></div></section>
<footer><output></output><button id="defensa" hidden>✦ Patronus</button>
<span></span>
<nav><button>Entrar al patio</button>${location.pathname==='/mundomagico'?'':'<a href="./">Menú principal</a>'}</nav></footer>`;
const [objetivo,aviso,guia,menu,entrar]=['section div','output','span','nav','nav button'].map(q=>hud.querySelector(q));
const defensa=hud.querySelector('#defensa');
// Botón de emergencia en el teléfono: un toque elige y lanza.
defensa.onclick=()=>{elegir(3);conjurar();};
let fase=0,guardado=true,sellos=0;
try{sellos=validarSellos(Number(localStorage.getItem(claveSellos)));}catch{guardado=false;}
try{fase=validar(Number(localStorage.getItem(clave)));}catch{guardado=false;}
let etapa=0,hora=8.5,revelado=0;
try{etapa=validarClase(Number(localStorage.getItem(claveAcademia)));}catch{guardado=false;}
const movil=matchMedia('(pointer: coarse)').matches||navigator.maxTouchPoints>0&&!matchMedia('(any-hover: hover)').matches;
const escena=new T.Scene(),cam=new T.PerspectiveCamera(65,1,.08,1300);
escena.add(cam);
const aire=crearAire(cam);
const render=new T.WebGLRenderer({canvas,antialias:!movil});
revelarColor(render);
render.shadowMap.enabled=true;
render.shadowMap.type=T.PCFShadowMap;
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
const mundo=castillo(escena,movil),mago=await crearMago(),piloto=crearPiloto(true),audio=sonidoMago();
const magia=crearHechizos({escena,mago,movil});
const habitantes=vida(escena,movil,magia.polvo);
const protector=guardian({escena,magia,audio,movil}),objetos=levitacion(escena,audio);
const actualizarSellos=efectosSellos(escena);
const porton={x:0,z:0,w:3,d:.23,alto:7.6,base:0};
const paredes=[...mundo.muros,porton];
const p=mago.raiz.position;
escena.add(mago.raiz);
mago.raiz.traverse(o=>{if(o.isMesh)o.receiveShadow=true;});
piloto.estado.orientado=true;
const palo=(r,R,h,c)=>new T.Mesh(new T.CylinderGeometry(r,R,h,10),new T.MeshStandardMaterial({color:c}));
mago.vestir(leerAspecto());
const escoba=crearEscoba();
escoba.position.y=.8;mago.raiz.add(escoba);
const brasas=crearBrasas(escena,movil);
let ladeo=0;
const sombra=new T.Mesh(new T.CircleGeometry(.48,32),new T.MeshBasicMaterial({color:0x120d26,transparent:true,opacity:.42}));
sombra.rotation.x=-Math.PI/2;escena.add(sombra);
let portada=true,vuelo=false,seleccion=Math.min(fase,2),iluminado=false,hasta=0,texto='';
function informar(t){texto=t;hasta=performance.now()+2200;}
let despegar=0,aterrizar=false,criaturas=null;
function inicio(){
  despegar=0;aterrizar=false;
  criaturas?.desmontar();
  objetos.soltar();
  vuelo=false;piloto.dejarVuelo();piloto.limpiar();piloto.orientar(0,.075);
  p.set(0,0,19);
}
inicio();
function elegir(i){
  if(i===4&&!etapa)return informar('Aprende Revelio con Iria en el patio');
  if(seleccion!==i)objetos.soltar();
  // Elegir nunca lanza: el hechizo sale con el clic o con el botón Lanzar.
  seleccion=i;
}
function aplicarClase(){
  piloto.estado.mejoras.piernas=etapa===4;
}
function guardarClase(n){
  etapa=n;
  try{localStorage.setItem(claveAcademia,String(n));}catch{guardado=false;}
  aplicarClase();
  if(n===4)informar('Poción de brisa · Carrera mejorada');
  audio.encantar(3);
}
aplicarClase();
elegir(seleccion);
function cambiar(activo){
  if(!activo)audio.viento(0);
  if(activo)portada=false;
  piloto.limpiar();menu.hidden=activo;entrar.textContent='Continuar';
}
const captura=movil
  ?controlesTactiles({canvas,hud,piloto,cambiar,conjurar,montar,inicio})
  :crearCaptura(canvas,cambiar,informar);
function pausar(){if(movil)captura.pausar();else document.exitPointerLock();}
function jugar(){if(deporte&&campo.fin)return;audio.iniciar();captura.solicitar();}
entrar.onclick=jugar;
entrar.className='campo';
const campo=crearCampo({escena,hud,p,piloto,audio,movil,pausar});
let deporte='',regreso,impulso=0,ritmo=0;
function comenzar(tipo){
  objetos.soltar();
  if(criaturas.montado){criaturas.desmontar();vuelo=false;piloto.dejarVuelo();}
  if(!deporte)regreso={pos:p.clone(),vuelo,...piloto.vista};
  despegar=0;aterrizar=false;
  deporte=tipo;vuelo=true;impulso=ritmo=0;
  campo.iniciar(tipo);
  jugar();
}
for(const [tipo,nombre] of [['circuito','Circuito de vuelo'],['tiros','Quidditch · Tiros']]){
  const boton=document.createElement('button');
  boton.id=tipo;boton.textContent=nombre;
  boton.onclick=()=>comenzar(tipo);
  menu.insertBefore(boton,menu.querySelector('a'));
}
campo.repetir.onclick=()=>comenzar(deporte);
campo.salir.onclick=()=>{
  campo.cerrar();deporte='';impulso=ritmo=hasta=0;
  piloto.limpiar();piloto.dejarVuelo();
  p.copy(regreso.pos);piloto.orientar(regreso.giro,regreso.elevacion);
  vuelo=regreso.vuelo;
  if(vuelo)piloto.activarVuelo();
  jugar();
};
const panel=panelAcademia({hud,piloto,pausar,jugar,elegir,progreso:()=>etapa,guardar:guardarClase,seleccion:()=>seleccion});
let reanudar=false;
const rumbo=crearMapa(hud,p,piloto,()=>{
  reanudar=captura.activa();
  if(reanudar)pausar();
},()=>{if(reanudar)jugar();},()=>criaturas.marcas());
criaturas=crearCriaturas({escena,p,piloto,muros:mundo.muros,audio,movil,informar,mago,
  mostrar:panel.mostrar,magia,marcarDestino:rumbo.marcar});
let vistiendo=false,volverJugando=false;
const vestidor=crearVestidor({hud,menu,mago,estrella:()=>criaturas.estrella,
  abrir(){volverJugando=!portada;vistiendo=true;pausar();},
  volver(){vistiendo=false;if(volverJugando)jugar();}});
const silbar=document.createElement('button');
silbar.id='silbar';silbar.textContent='Llamar a Céfiro';
silbar.onclick=()=>{jugar();criaturas.llamar();};
menu.insertBefore(silbar,menu.querySelector('a'));
const evadir=document.createElement('button');
evadir.id='evadir';evadir.hidden=true;evadir.textContent='Esquivar';
evadir.style.cssText='position:absolute;right:calc(max(12px,env(safe-area-inset-right)) + 150px);bottom:calc(max(10px,env(safe-area-inset-bottom)) + 96px);border-radius:32px;min-height:50px;background:#7b2740';
evadir.onclick=esquivar;hud.append(evadir);
function esquivar(){
  if(vuelo||deporte||piloto.estado.aire)return;
  const lado=Math.sign(ejes(piloto.teclas,piloto.joy,true).ix)||1;
  const antesDe=piloto.estado.esquiva;piloto.esquivar();
  if(!antesDe)mago.esquivar(-lado);
}
function montarCefiro(){
  vuelo=true;despegar=.6;aterrizar=false;piloto.activarVuelo();
  criaturas.montar();audio.graznido();
  informar(movil?'Vuelas con Céfiro · Aterrizar para bajar':'Vuelas con Céfiro · B para bajar');
}
const interfaz=exploracion(hud,menu);
const cercanoASello=()=>!!(fase===3&&orientacion(sellos,p,piloto.vista.giro)?.hechizo!==undefined);
function conjurar(){
  if(deporte)return deporte==='tiros'?campo.lanzar():acelerar();
  const seleccionAnterior=seleccion,giro=piloto.vista.giro;
  if(seleccion===3&&protector.activo)return informar('Tu Patronus ya te protege');
  mago.lanzar(seleccion);
  if(criaturas.hechizo(seleccion,!cercanoASello())){audio.encantar(seleccion===4?3:seleccion);return;}
  if(seleccion===3){
    const exito=protector.invocar(p,giro);
    audio.patronus();informar(exito?'Los dementores se disipan':'¡Expecto Patronum!');
    return;
  }
  if(seleccion===1){
    const s=fase===3&&cercano(p);
    magia.lanzar(1,p,giro,s&&s.hechizo===1?new T.Vector3(s.x,2.3,s.z):fase===1&&Math.hypot(p.x,p.z)<9?new T.Vector3(0,1.7,0):null);
  }else magia.lanzar(seleccion,p,giro,seleccion===2&&!objetos.sujeto?objetos.objetivo?.position:null);
  if(seleccion===2){
    const mensaje=objetos.lanzar(p,piloto.vista,fase<2?paredes:mundo.muros);
    if(mensaje)return informar(mensaje);
  }
  if(seleccion===4){
    const r=revelar(etapa,p);
    if(r.etapa!==etapa)guardarClase(r.etapa);
    else audio.encantar(3);
    informar(r.mensaje);
    revelado=4;
    return;
  }
  const sello=activarSello(fase,sellos,p,seleccion);
  if(sello){
    informar(sello.mensaje);
    if(sellos!==sello.estado){
      sellos=sello.estado;
      if(seleccion===0)iluminado=true;
      try{localStorage.setItem(claveSellos,String(sellos));}catch{guardado=false;}
      audio.encantar(sellos===completos?3:seleccion);
    }
    return;
  }
  const a=lanzar(fase,seleccion,p);
  if(a.luz){iluminado=fase===0||!iluminado;informar(iluminado?'Lumos · Luz encendida':'Nox · Luz apagada');}
  if(seleccion===2&&a.fase===fase&&fase===3&&Math.hypot(p.x,p.z+11)>=6)
    return informar('Mira una caja o mandrágora a menos de 5 m');
  if(a.mensaje)informar(a.mensaje);
  if(a.fase>fase){
    fase=a.fase;
    try{localStorage.setItem(clave,String(fase));}catch{guardado=false;}
    if(fase<3)elegir(fase);
  }
  audio.encantar(seleccionAnterior);
}
const acceso=document.createElement('button');
acceso.style.cssText='position:absolute;top:calc(12% + 20px);left:50%;transform:translateX(-50%);background:#633c20';
acceso.id='interactuar';acceso.hidden=true;
hud.append(acceso);
function usarMirador(){
  if(acceso.dataset.criatura){criaturas.usar();return;}
  if(acceso.dataset.objeto){elegir(2);conjurar();return;}
  if(acceso.hidden)return;
  const docente=profesor(p);
  if(docente>=0)return panel.clase(docente);
  const bajar=enMirador(p.x,p.z,p.y);
  piloto.limpiar();
  if(bajar)p.set(-19,0,-9);
  else p.set(-19,32,-17);
  piloto.orientar(Math.PI,.27);
  audio.encantar(2);
}
acceso.onclick=usarMirador;
function acelerar(){
  if(vuelo&&impulso<=0){impulso=3;audio.encantar(3);}
}
function montar(){
  if(deporte)return acelerar();
  if(fase<3&&!vuelo)return informar('Restaura la torre para desbloquear la escoba');
  if(vuelo){
    despegar=0;aterrizar=!aterrizar;
    informar(aterrizar?'Aterrizando · Sube para cancelar':'Vuelo libre');
    return;
  }
  vuelo=true;despegar=.6;aterrizar=false;piloto.activarVuelo();audio.encantar(3);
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
  if(k==='KeyB'&&deporte)return acelerar();
  if(deporte&&(['KeyQ','KeyE','KeyR'].includes(k)||k.startsWith('Digit')))return;
  if(k==='KeyQ')return panel.rueda();
  if(k==='KeyE')return usarMirador();
  if(k==='KeyR')return inicio();
  if(/^(Digit|Numpad)[12345]$/.test(k)){hasta=0;return elegir(Number(k.at(-1))-1);}
  if(k==='KeyB')return montar();
  if(k==='KeyH')return criaturas.llamar();
  if(k==='KeyC')return esquivar();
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
const antes=new T.Vector3(),dir=new T.Vector3();
const seguir=seguimiento(),dinamica=dinamicaVuelo();
let vistaObjeto=0;
let previo=0,alejar=0;
function cuadro(ms){
  const dt=Math.min(.05,(ms-previo)/1000),t=ms/1000;
  previo=ms;
  if(paredes.length!==mundo.muros.length+1)paredes.splice(0,paredes.length,...mundo.muros,porton);
  const limites=fase<2?paredes:mundo.muros;
  let vel=0;
  if(captura.activa()){
    if(!deporte)hora=(hora+dt/30)%24;
    antes.copy(p);
    const piso=suelo(p.x,p.z,p.y);
    if(!vuelo&&piso>agua+1&&Math.abs(p.y-piso)<.14)firme.copy(p);
    const giro=piloto.vista.giro;
    vel=piloto.actualizar(dt,p,mago.raiz.rotation,deporte?-1:piso,vuelo);
    if(vuelo){
      if(piloto.teclas.Space)aterrizar=false;
      if(piloto.teclas.ShiftLeft||piloto.teclas.ShiftRight)despegar=0;
      if(despegar>0){
        const restante=Math.max(0,despegar-dt);
        p.y+=.95*(Math.cos(Math.PI*restante/.6)-Math.cos(Math.PI*despegar/.6));
        despegar=restante;
      }
      if(aterrizar){
        const altura=Math.max(0,p.y-Math.max(agua,piso));
        p.y-=Math.min(altura,dt*Math.min(10,.85+altura*2.4));
      }
      impulso=Math.max(0,impulso-dt);
      const avance=ejes(piloto.teclas,piloto.joy,true).iz;
      ritmo=ritmoEscoba(ritmo,dt,avance,piloto.estado.corriendo,deporte,impulso);
      // Evitar saltos al cruzar el umbral de carrera de la palanca.
      const escala=deporte?ritmo:Math.min(ritmo,Math.min(.68,15*dt)/Math.max(.00001,Math.hypot(p.x-antes.x,p.z-antes.z)));
      const dx=(p.x-antes.x)*escala,dz=(p.z-antes.z)*escala;
      p.x=antes.x+dx;p.z=antes.z+dz;
      ladeo=inclinacionEscoba(ladeo,dt,piloto.vista.giro-giro,dx,dz,piloto.vista.giro);
      mago.raiz.rotation.z=ladeo*2.1;
    }
    if(!deporte)p.addScaledVector(criaturas.empuje,dt);
    if(deporte)campo.actualizar(dt,antes);
    p.y=Math.min(72,p.y);
    if(ocupado(p,limites)){
      const destino=p.clone();p.copy(antes);
      for(const eje of ['y','x','z']){
        p[eje]=destino[eje];
        if(ocupado(p,limites))p[eje]=antes[eje];
      }
    }
    if(aterrizar&&p.y===antes.y&&p.y>piso+.015){
      aterrizar=false;informar('Busca un lugar despejado para aterrizar');
    }
    if(aterrizar&&p.y<=piso+.015){
      piloto.dejarVuelo();vuelo=false;aterrizar=false;informar('En tierra');
    }
    if(vuelo&&!piloto.estado.vuelo)vuelo=false;
    if(!vuelo){despegar=0;aterrizar=false;}
    if(p.y<agua+.1){
      p.copy(firme);piloto.limpiar();piloto.dejarVuelo();vuelo=false;
      informar('De vuelta en tierra firme');
    }
    audio.caminar(dt,vel,piloto.estado.aire||vuelo);
  }
  if(!vuelo&&criaturas.montado)criaturas.desmontar();
  const docente=profesor(p);
  delete acceso.dataset.objeto;delete acceso.dataset.criatura;
  const arriba=enMirador(p.x,p.z,p.y);
  acceso.hidden=!captura.activa()||vuelo||(docente<0&&!arriba&&(p.y>2||Math.hypot(p.x+19,p.z+9)>2.6));
  if(!acceso.hidden)acceso.textContent=(movil?'':'E · ')+(docente>=0?'Clase · '+maestros[docente].nombre:arriba?'Bajar al patio':'Subir al mirador');
  if(!vuelo){ritmo=impulso=ladeo=mago.raiz.rotation.z=0;}
  mago.raiz.rotation.order='YXZ';
  const rapidez=captura.activa()&&dt>0?p.distanceTo(antes)/dt:0;
  const movimiento=dinamica(vuelo,rapidez,captura.activa()?dt:0);
  aire(captura.activa()&&vuelo?movimiento.velocidad:0,dt);
  audio.viento(captura.activa()&&vuelo?movimiento.velocidad:0);
  escoba.visible=vuelo&&!criaturas.montado;
  escoba.rotation.x=.1*movimiento.velocidad-.22*movimiento.freno-.2*despegar;
  escoba.position.y=.8+.035*Math.sin(t*1.5);
  // Abrir la rueda en vuelo conserva la postura del piloto.
  mago.raiz.rotation.y=vistiendo?piloto.vista.giro-.32:piloto.vista.giro+(captura.activa()||vuelo?Math.PI:-.32);
  mago.animar(t,dt,vel,piloto.estado.aire,vuelo,movimiento);
  if(escoba.visible)mago.raiz.updateMatrixWorld(true);
  brasas(escoba,escoba.visible,rapidez,dt);
  sombra.position.set(p.x,Math.max(agua,suelo(p.x,p.z,p.y))+.05,p.z);
  habitantes(hora,t,p,deporte,cam);
  criaturas.actualizar(dt,t,{jugando:captura.activa()&&!deporte,vuelo,vel,rapidez,deporte,montar:montarCefiro});
  const jugando=captura.activa()&&!deporte;
  const pistaObjeto=objetos.actualizar(p,piloto.vista,limites,jugando,t,jugando?dt:0);
  if(jugando&&acceso.hidden&&objetos.objetivo&&seleccion!==2){
    acceso.hidden=false;acceso.dataset.objeto='1';
    acceso.textContent=(movil?'':'E · ')+(objetos.objetivo.userData.plantada?'Arrancar':'Levitar');
  }
  // Una criatura cercana tiene prioridad salvo que haya clase con un docente.
  if(jugando&&criaturas.pista&&docente<0){
    delete acceso.dataset.objeto;
    acceso.hidden=false;acceso.dataset.criatura='1';
    acceso.textContent=(movil?'':'E · ')+criaturas.pista;
  }
  evadir.hidden=!(movil&&jugando&&criaturas.peligro);
  silbar.hidden=portada||!criaturas.puedeLlamar;
  const pulso=captura.activa()?dt:0;
  magia.actualizar(pulso,{p,antes,vuelo,iluminado,sujeto:objetos.sujeto});
  const perseguido=protector.actualizar(p,jugando&&vuelo,jugando?dt:0,t,antes,piloto.vista.giro);
  panel.actualizar(hora,captura.activa());
  mundo.actualizar(fase,t,hora,etapa>=3,dt,p);
  revelado=Math.max(0,revelado-dt);
  actualizarSellos(fase,sellos,t,dt,p,vuelo,revelado>0,piloto.vista.giro);
  const enfocar=jugando&&objetos.objetivo&&!vuelo;
  vistaObjeto=T.MathUtils.damp(vistaObjeto,enfocar?Math.max(0,.44-piloto.vista.elevacion):0,7,dt);
  const inclinacion=Math.min(1.54,piloto.vista.elevacion+vistaObjeto);
  const {angulo,radio:radioCamara}=seguir(p,piloto.vista.giro,inclinacion,limites,dt);
  cam.rotation.set(-inclinacion,angulo,0,'YXZ');
  cam.getWorldDirection(dir);
  cam.position.copy(p);cam.position.y+=2;
  // Sobre el hipogrifo la cámara retrocede para que quepan las alas.
  alejar=T.MathUtils.damp(alejar,criaturas.montado?1.8:vuelo?.08+.22*movimiento.velocidad:0,3,dt);
  const campoVista=65+(vuelo?7*movimiento.velocidad:0);
  if(Math.abs(cam.fov-campoVista)>.05){cam.fov=T.MathUtils.damp(cam.fov,campoVista,3,dt);cam.updateProjectionMatrix();}
  cam.position.y+=alejar*1.1;
  cam.position.addScaledVector(dir,-radioCamara*(1+alejar*(radioCamara>4.5?.75:0)));
  mago.raiz.visible=radioCamara>.87;
  const reto=fase===3?orientacion(sellos,p,piloto.vista.giro):null;
  const tarea=reto?.titulo??(fase===3?'Tres sellos · Estela desbloqueada':tareas[fase]);
  const misiones=['Busca a Iria en el patio','Practica Revelio con Iria','Revela el paso en la biblioteca','Pociones · Invernadero central','Poción de brisa activa'];
  const enClase=etapa>0&&etapa<4;
  const siguiente=enClase||fase===3&&sellos===completos&&etapa<4;
  objetivo.textContent=(rumbo()||criaturas.mision()||(siguiente?misiones[etapa]:tarea))+(guardado?'':' · Sin guardar');
  if(movil){
    captura.actualizar(fase,vuelo,deporte,Math.ceil(impulso),aterrizar);
    const pista=vuelo?'Palanca hacia delante para acelerar':fase===3?'Toca Escoba para volar':
      fase===2?'Busca el cristal azul':fase===1?'Acércate al portón y toca Lanzar':'Toca Lanzar para encender la varita';
    aviso.textContent=ms<hasta?texto:pista;
    guia.textContent='Palanca para moverte · Desliza para mirar';
  }else{
  aviso.textContent=ms<hasta?texto:vuelo?'W · Acelerar　Espacio · Subir　Shift · Bajar　B · Aterrizar':
    'Clic · '+conjuros[seleccion]+(fase===2?'　✦　Busca el cristal azul':'');
  guia.textContent='1–5 · Hechizos　M · Mapa　'+(criaturas.puedeLlamar?'H · Céfiro　':'')+(criaturas.peligro?'C · Esquivar　':'WASD · Moverse　')+'Esc · Menú';
  }
  if(!siguiente&&reto&&ms>=hasta&&!vuelo&&captura.activa()){
    if(reto.hechizo!==undefined){
      const listo=seleccion===reto.hechizo;
      aviso.textContent=listo?(movil?'Toca Lanzar':'Clic para lanzar')+' · '+conjuros[seleccion]:reto.pista;
    }else{
      aviso.textContent=reto.pista+(movil?'':' · B para volar');
    }
  }
  if(captura.activa()&&siguiente&&ms>=hasta&&!vuelo){
    aviso.textContent=[
      'Busca la túnica morada junto a la alfombra',
      'Lanza Revelio sobre la alfombra',
      'Lanza Revelio junto al aro dorado',
      'Busca a Elio junto al caldero'
    ][etapa];
  }
  if(!acceso.hidden&&docente>=0&&ms>=hasta)aviso.textContent=maestros[docente].asignatura+' · '+maestros[docente].nombre;
  if(jugando&&seleccion===2&&pistaObjeto&&(!objetos.sujeto||ms>=hasta))aviso.textContent=pistaObjeto;
  defensa.hidden=!(movil&&jugando&&perseguido);
  aviso.hidden=!defensa.hidden;
  if(jugando&&perseguido)objetivo.textContent=(perseguido===1?'Te sigue un dementor':'Te siguen '+perseguido+' dementores')+' · '+(movil?'Usa Patronus':seleccion===3?'Clic · Patronus':'4 y clic · Patronus');
  if(movil&&!deporte){
    const boton=hud.querySelector('.lanzar'),accion=objetos.sujeto?'Soltar':'Lanzar';
    if(boton.textContent!==accion)boton.textContent=accion;
  }
  if(deporte){
    objetivo.textContent=campo.indicacion();
    aviso.textContent=campo.pista();
    guia.textContent=movil?'Palanca para volar · Desliza para mirar':'WASD · Volar　Espacio · Subir　Shift · Bajar　B · Impulso　Esc · Pausa';
    entrar.hidden=!!campo.fin;
  }else entrar.hidden=false;
  interfaz(ms,p,piloto.vista.giro,jugando&&!perseguido&&!objetos.sujeto&&acceso.hidden&&ms>=hasta&&rapidez<.1,rumbo.destino(),fase,sellos,etapa,criaturas.marcas());
  if(vistiendo){
    // Retrato: a la izquierda en pantalla ancha, arriba en vertical.
    const ancho=innerWidth>innerHeight,g=mago.raiz.rotation.y+.22,lejos=ancho?2.75:3.6;
    cam.position.set(p.x+Math.sin(g)*lejos,p.y+1.5,p.z+Math.cos(g)*lejos);
    cam.lookAt(p.x,p.y+(ancho?1.12:.62),p.z);
    if(ancho)cam.translateX(.62);
    mago.raiz.visible=true;
  }else if(portada){
    cam.position.set(49,49,79);
    cam.lookAt(0,movil?27:17,-3);
  }
  mundo.pasto(t,cam,p);
  render.render(escena,cam);
  if(document.title.startsWith("Cargando Mundo mágico"))document.title="Mundo mágico · QWERTY";
  requestAnimationFrame(cuadro);
}
requestAnimationFrame(cuadro);
