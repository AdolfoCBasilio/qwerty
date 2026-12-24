import * as T from 'three';
import {crearArena} from './arena.js';
import {crearPiloto} from './piloto.js';
import {crearCombate,modulos} from './combate.js';

export function crearDespertar(render,entorno,audio,salir){
  const lienzo=render.domElement,arena=crearArena(entorno),juego=crearCombate(),{c}=juego;
  const {enemigo,p,camara}=arena;
  const ui=document.createElement('div');ui.id='despertar';ui.hidden=true;
  ui.innerHTML=`<div class="vitales">
    <strong>QWERTY <small></small></strong>
    ${['Integridad','Energía','Estabilidad'].map((n,i)=>'<label>'+n+'<progress max="100"></progress><b></b></label>').join('')}
    </div><div class="rival"><strong></strong><progress></progress></div>
    <div class="reticula">+</div><div class="consigna"></div>
    <div class="mando"><span>WASD · Mover</span><span>Clic · Disparar</span><span>Derecho · Escudo</span><span>E · Golpe</span><span>Q · Esquiva</span><span>R · Reparar</span><span>Esc · Pausa</span></div>
    <div class="velo"><div class="tarjeta"></div></div>`;
  document.body.append(ui);
  const el=s=>ui.querySelector(s),tarjeta=el('.tarjeta'),velo=el('.velo');
  const barras=[...ui.querySelectorAll('label')],reticula=el('.reticula'),consigna=el('.consigna');
  const rival=el('.rival strong'),barra=el('.rival progress'),nivel=el('.vitales small');
  const antes=new T.Vector3(),direccion=new T.Vector3(),delta=new T.Vector3(),proyeccion=new T.Vector3();
  let piloto,activo=false,pausa=false,fuego=false,defensa=false,objetivo=null,acierta=false,feedback='',duracion=0;
  const enJuego=()=>c.fase==='juego'||c.fase==='recoger';
  const texto=(n,t)=>{if(n.textContent!==t)n.textContent=t;};
  function soltar(){fuego=defensa=false;piloto.limpiar();}
  function mostrar(titulo,detalle,opciones){
    soltar();
    if(document.pointerLockElement===lienzo)document.exitPointerLock();
    velo.hidden=false;
    tarjeta.innerHTML='<small>QWERTY &nbsp; / &nbsp; PROTOCOLO DESPERTAR</small><h1>'+titulo+'</h1><p>'+detalle+'</p>';
    for(const [nombre,fn,nota] of [...opciones,['Volver al Laboratorio',cerrar]]){
      const b=document.createElement('button');b.textContent=nombre;
      if(nota){const info=document.createElement('span');info.textContent=nota;b.append(info);}
      b.onclick=fn;tarjeta.append(b);
    }
  }
  function cerrar(){
    activo=false;soltar();ui.hidden=true;document.body.classList.remove('enPrueba');
    if(document.pointerLockElement===lienzo)document.exitPointerLock();
    audio.actualizar(0,0,{empuje:0,aire:false},null);
    salir();
  }
  function pausar(){
    if(!activo||pausa||!enJuego())return;
    pausa=true;
    mostrar('Prueba en pausa','Ronda '+c.ronda+' de 3 · Las mejoras adquiridas se conservan.',[['Continuar',continuar],['Reiniciar ronda',()=>iniciar(c.ronda)]]);
  }
  async function continuar(){
    pausa=false;velo.hidden=true;lienzo.focus();
    try{await lienzo.requestPointerLock();}catch{pausar();}
  }
  function iniciar(n){
    piloto=crearPiloto(true);piloto.estado.orientado=true;
    piloto.orientar(0,.057);
    p.set(0,0,4);enemigo.set(0,1.45,-6);
    objetivo=null;duracion=0;acierta=false;soltar();
    juego.ronda(n);
    if(n>1)decir('Protege tu estabilidad · R repara por 40 de energía');
    continuar();
  }
  function abrir(color,brillo){
    activo=true;pausa=true;ui.hidden=false;document.body.classList.add('enPrueba');
    piloto=crearPiloto(true);
    arena.robot.pintar(color,brillo);p.set(0,0,4);enemigo.set(0,1.45,-6);
    juego.ronda(1);objetivo=null;c.fase='inicio';
    mostrar('Protocolo Despertar','Neutraliza tres anomalías. Apunta al núcleo y mantén el clic para disparar. Cuando el suelo se ilumine en rojo, sal del círculo o mantén el clic derecho para protegerte. Recoge los núcleos para evolucionar.',[
      ['Iniciar prueba',()=>iniciar(1),'Entrenamiento en tercera persona · Teclado y mouse'],
      ['Ver módulos',taller,'Blindaje, emisor y propulsores · 2 niveles cada uno']
    ]);
  }
  function taller(){
    mostrar('Módulos del autómata',modulos.map(([n,d],i)=>n+' '+c.niveles[i]+'/2 · '+d).join('\n'),[['Iniciar prueba',()=>iniciar(1)]]);
  }
  function premio(){
    const opciones=[];
    for(const [i,[nombre,nota]] of modulos.entries()){
      if(c.niveles[i]===2)continue;
      opciones.push([nombre+' · Nivel '+(c.niveles[i]+1),()=>{
        if(juego.mejorar(i)){audio.efecto('soldar');resultado();}
      },nota]);
    }
    mostrar('Núcleo recuperado','Elige una mejora permanente para la simulación.',opciones);
  }
  function resultado(){
    const fin=c.ronda===3;
    mostrar(fin?'Protocolo completado':'Ronda superada', (c.local?'Progreso local · ':'Sin acceso al guardado · ')+modulos.map(([nombre],i)=>nombre+' '+c.niveles[i]).join('  /  '),
      [[fin?'Jugar de nuevo':'Siguiente ronda',()=>iniciar(fin?1:c.ronda+1)]]);
  }
  function decir(t){feedback=t;duracion=.85;}
  function atacar(corto){
    const hit=corto?p.distanceTo(enemigo)<3.1:acierta;
    if(!juego.atacar(corto,hit))return;
    arena.atacar(corto,hit);audio.efecto(hit?'impacto':'retirar');
    if(corto&&!hit)decir('Acércate para golpear');
  }
  function teclado(e){
    if(!activo)return;
    e.stopImmediatePropagation();
    if(!velo.hidden)return;
    e.preventDefault();
    const k=e.code,on=e.type==='keydown';
    if(e.repeat)return;
    if(k==='Escape'&&on)return pausar();
    if(k==='KeyM'&&on)audio.alternar();
    if(k==='KeyW'&&on)piloto.pulsarW(performance.now());
    if(k==='KeyE'&&on)atacar(true);
    if(k==='KeyQ'&&on)piloto.esquivar();
    if(k==='KeyR'&&on){
      if(juego.reparar()){audio.efecto('soldar');decir('Integridad y estabilidad restauradas');}
      else decir(c.escudo?'Baja el escudo':c.energia<40?'Necesitas 40 de energía':'Sistemas al máximo');
    }
    if(k==='Space'){if(on)piloto.saltar();else piloto.soltarSalto();}
    if(['KeyW','KeyA','KeyS','KeyD','ControlLeft','ControlRight','ShiftLeft','ShiftRight','Space'].includes(k))piloto.teclas[k]=on;
  }
  for(const k of ['keydown','keyup'])window.addEventListener(k,teclado,true);
  addEventListener('blur',pausar);
  document.addEventListener('pointerlockchange',()=>{
    if(activo&&document.pointerLockElement!==lienzo&&velo.hidden)pausar();
  });
  document.addEventListener('pointerlockerror',()=>{if(activo&&velo.hidden)pausar();});
  document.addEventListener('mousemove',e=>{
    if(activo&&velo.hidden&&document.pointerLockElement===lienzo)piloto.mirar(e.movementX,e.movementY);
  });
  for(const k of ['pointerdown','pointerup','pointercancel','pointermove','wheel','lostpointercapture']){
    lienzo.addEventListener(k,e=>{
      if(!activo)return;
      e.stopImmediatePropagation();e.preventDefault();
      if(!velo.hidden||document.pointerLockElement!==lienzo)return;
      if(k==='pointermove')return;
      if(k==='pointercancel'){fuego=defensa=false;return;}
      if(k!=='pointerup'&&k!=='pointerdown')return;
      if(e.button===0){fuego=k==='pointerdown';if(fuego&&!defensa)atacar(false);}
      if(e.button===2)defensa=k==='pointerdown';
    },{capture:true,passive:false});
  }
  function cuadro(dt){
    let v=0;
    if(!pausa&&enJuego()&&velo.hidden){
      duracion-=dt;
      antes.copy(p);
      v=piloto.actualizar(dt,p,arena.robot.raiz.rotation);
      p.x+=(p.x-antes.x)*.14*c.niveles[2];p.z+=(p.z-antes.z)*.14*c.niveles[2];
      const radio=Math.hypot(p.x,p.z);
      if(radio>14.3){p.x*=14.3/radio;p.z*=14.3/radio;}
      juego.avanzar(dt,defensa);
      if(c.fase==='juego'){
        enemigo.y=1.45+Math.sin(c.tiempo*2)*.16;
        delta.subVectors(p,enemigo);delta.y=0;
        if(c.ataque>1&&delta.length()>2.25)enemigo.addScaledVector(delta.normalize(),dt*(.88+.28*c.ronda));
        if(c.ataque<=1&&!objetivo){objetivo=p.clone();audio.efecto('voz');}
        if(c.ataque<=0){
          const impacto=juego.resolver(Math.hypot(p.x-objetivo.x,p.z-objetivo.z)<1.95,piloto.estado.esquiva);
          objetivo=null;decir({daño:'Impacto · R para reparar',bloqueado:'Escudo activo · Impacto bloqueado',evadido:'Ataque evadido'}[impacto]);
          audio.efecto(impacto==='daño'?'impacto':'voz');
        }
        if(fuego&&!defensa)atacar(false);
        if(c.fase==='derrota')mostrar('Señal perdida',c.vida<=0?'Integridad agotada. Usa R para repararte antes del próximo impacto.':'Estabilidad agotada. Usa R para estabilizar el sistema.',[['Reintentar ronda',()=>{c.vida=c.estabilidad=100;iniciar(c.ronda);}]]);
      }else if(juego.recoger(Math.hypot(p.x-enemigo.x,p.z-enemigo.z))){
        audio.efecto('voz');if(c.fase==='mejora')premio();else resultado();
      }
      audio.actualizar(dt,v,piloto.estado,null);
    }
    arena.dibujar(render,c,piloto,velo.hidden?dt:0,v,objetivo);
    proyeccion.copy(enemigo).project(camara);
    const frente=camara.getWorldDirection(direccion).dot(delta.subVectors(enemigo,camara.position))>0;
    acierta=frente&&Math.hypot(proyeccion.x*camara.aspect,proyeccion.y)<.14;
    reticula.classList.toggle('acierto',acierta&&c.fase==='juego');
    ui.classList.toggle('herido',c.impacto>0);
    for(const [i,valor] of [c.vida,c.energia,c.estabilidad].entries()){
      barras[i].querySelector('progress').value=valor;
      texto(barras[i].querySelector('b'),Math.ceil(valor));
    }
    texto(nivel,'NV '+(1+c.niveles.reduce((a,b)=>a+b,0)));
    texto(rival,'ANOMALÍA  /  0'+c.ronda+' DE 03');barra.max=c.maximo;barra.value=c.enemigo;
    const lejos=!frente||Math.abs(proyeccion.x)>.95||Math.abs(proyeccion.y)>.95;
    const guia=lejos?(frente&&Math.abs(proyeccion.y)>Math.abs(proyeccion.x)?
      (proyeccion.y>0?'↑ Mira arriba':'↓ Mira abajo'):(frente?proyeccion.x:-proyeccion.x)>0?'Gira a la derecha →':'← Gira a la izquierda'):'';
    consigna.classList.toggle('alerta',!!objetivo&&!c.escudo&&c.fase==='juego');
    texto(consigna,c.fase==='recoger'?'Recoge el núcleo · '+(guia||Math.ceil(p.distanceTo(enemigo))+' m'):
      objetivo?(c.escudo?'Escudo activo':c.agotado?'Sin escudo · ¡Esquiva con Q!':'¡Sal del círculo o activa el escudo!'):
      duracion>0?feedback:guia|| (c.agotado?'Suelta el escudo para recargar':c.escudo?'Escudo activo':c.energia<10?'Recargando energía':'Apunta al núcleo · Mantén clic para disparar'));
  }
  return {abrir,cuadro,get activo(){return activo;}};
}
