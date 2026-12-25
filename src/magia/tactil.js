import {instalarMira} from './gestos.js';
// Cada dedo conserva su propia acción al cruzar otras zonas de la pantalla.
export function controlesTactiles({canvas,hud,piloto,cambiar,conjurar,montar,llamar,inicio}){
  const css=document.createElement('link');
  css.rel='stylesheet';
  css.href=new URL('./tactil.css',import.meta.url);
  document.head.append(css);
  canvas.style.touchAction='none';
  hud.classList.add('movil');
  const panel=document.createElement('div');
  panel.className='mandos';
  panel.hidden=true;
  panel.innerHTML=`<button class="pausa" aria-label="Pausa">Ⅱ</button>
    <div class="palanca" aria-label="Moverse"><div></div></div>
    <div class="acciones"><button class="montar">Escoba</button>
      <button class="subir">Saltar</button><button class="bajar">Bajar</button>
      <button class="cefiro" aria-label="Llamar a Céfiro">🦅 Céfiro</button>
      <button class="lanzar">Lanzar</button></div>`;
  hud.append(panel);
  const el=nombre=>panel.querySelector('.'+nombre);
  const patio=document.createElement('button');
  patio.textContent='Volver al patio';patio.hidden=true;
  hud.querySelector('nav').append(patio);
  const liberar=[];
  function gesto(nodo,mover,soltar){
    let id=null;
    function fin(){
      if(id===null)return;
      id=null;
      soltar();
    }
    liberar.push(fin);
    nodo.addEventListener('pointerdown',e=>{
      if(panel.hidden||id!==null)return;
      e.preventDefault();
      id=e.pointerId;
      nodo.setPointerCapture(id);
      mover(e,true);
    });
    nodo.addEventListener('pointermove',e=>{
      if(id===e.pointerId)mover(e,false);
    });
    for(const tipo of ['pointerup','pointercancel','lostpointercapture']){
      nodo.addEventListener(tipo,e=>{if(e.pointerId===id)fin();});
    }
  }
  liberar.push(instalarMira(canvas,()=>!panel.hidden,piloto.mirar));
  const base=el('palanca'),pomo=base.firstElementChild;
  gesto(base,e=>{
    const r=base.getBoundingClientRect();
    const dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2;
    const radio=r.width*.33;
    const divisor=Math.max(radio,Math.hypot(dx,dy));
    const activo=Math.hypot(dx,dy)>radio*.12;
    Object.assign(piloto.joy,{activo,x:dx/divisor,y:dy/divisor});
    pomo.style.transform='translate('+dx/divisor*radio+'px,'+dy/divisor*radio+'px)';
  },()=>{
    Object.assign(piloto.joy,{activo:false,x:0,y:0});
    pomo.style.transform='';
  });
  let volando=false;
  gesto(el('subir'),(_,primero)=>{
    if(!primero)return;
    piloto.teclas.Space=true;
    if(!volando)piloto.saltar();
  },()=>{
    piloto.teclas.Space=false;
    piloto.soltarSalto();
  });
  gesto(el('bajar'),()=>{piloto.teclas.ShiftLeft=true;},()=>{piloto.teclas.ShiftLeft=false;});
  function limpiar(){liberar.forEach(fin=>fin());piloto.limpiar();}
  function activar(activo){
    limpiar();
    panel.hidden=!activo;
    hud.classList.toggle('jugando',activo);
    if(activo)patio.hidden=false;
    cambiar(activo);
  }
  el('lanzar').onclick=conjurar;
  el('montar').onclick=montar;
  el('cefiro').onclick=llamar;
  el('pausa').onclick=()=>activar(false);
  patio.onclick=()=>{inicio();activar(true);};
  addEventListener('resize',limpiar);
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&!panel.hidden)activar(false);});
  let anterior='';
  function actualizar(fase,vuelo,deporte,recarga,aterrizar){
    const estado=[fase,vuelo,deporte,recarga,aterrizar].join('-');
    if(estado===anterior)return;
    anterior=estado;
    volando=vuelo;
    el('lanzar').hidden=deporte==='circuito';
    el('lanzar').textContent=deporte?'Tirar':'Lanzar';
    el('montar').hidden=!deporte&&fase<3;
    el('montar').textContent=deporte?(recarga?'⚡ '+recarga+' s':'Impulso'):vuelo?(aterrizar?'Cancelar':'Aterrizar'):'Escoba';
    el('subir').textContent=vuelo?'Subir':'Saltar';
    el('bajar').hidden=!vuelo;
    el('cefiro').hidden=vuelo||!!deporte;
  }
  return {activa:()=>!panel.hidden,solicitar:()=>activar(true),pausar:()=>activar(false),actualizar};
}
