import {lugares} from './terreno.js';
import {sellos} from './sellos.js';

export function misiones(fase,estado,etapa){
  if(etapa===1)return [[4,10]];
  if(etapa===2)return [[19,11]];
  if(etapa===3)return [[44,-3]];
  if(fase===1)return [[0,0]];
  if(fase===2)return [[0,-11]];
  if(fase!==3)return [];
  const pendientes=sellos.filter(s=>!(estado&s.bit)).map(s=>[s.x,s.z]);
  if(!pendientes.length&&!etapa)pendientes.push([4,10]);
  return pendientes;
}

export function exploracion(hud,menu){
  const mapa=hud.querySelector('#verMapa'),mini=document.createElement('canvas');
  mini.width=mini.height=192;
  mapa.replaceChildren(mini);
  mapa.setAttribute('aria-label','Abrir mapa y elegir destino');
  mapa.title='Mapa · M';
  const ctx=mini.getContext('2d');
  const opcion=document.createElement('label');
  opcion.innerHTML='<input type="checkbox"> Ocultar controles al estar inactivo';
  opcion.style.cssText='display:block;pointer-events:auto;cursor:pointer';
  menu.append(opcion);
  const control=opcion.firstElementChild;
  control.checked=true;
  try{control.checked=localStorage.getItem('magia-inmersion')!=='no';}catch{}
  control.onchange=()=>{try{localStorage.setItem('magia-inmersion',control.checked?'si':'no');}catch{}};
  const css=document.createElement('style');
  css.textContent=`
    #magia #verMapa{width:clamp(66px,10vmin,96px);aspect-ratio:1;border:2px solid #dbbd80;padding:0;border-radius:50%;overflow:hidden;box-shadow:0 4px 14px #11092350}
    #verMapa canvas{display:block;width:100%;height:100%}
    #magia #horaMagica,#magia.movil #horaMagica{top:calc(max(10px,env(safe-area-inset-top)) + clamp(66px,10vmin,96px) + 7px);left:max(10px,env(safe-area-inset-left));right:auto}
    #magia :is(.mandos,footer,#horaMagica,#verMapa,#hechizos,section){transition:opacity .18s}
    #magia.inmersivo :is(.mandos,footer,#horaMagica,#verMapa,#hechizos,section){opacity:0;transition-duration:.55s}
    #magia:not(.movil) #verMapa{left:22px;right:auto;top:auto;bottom:22px;width:clamp(110px,17vmin,170px);border:3px solid #a98a4d;box-shadow:0 0 0 2px #0b0d10b0,0 0 0 5px #a98a4d55,0 6px 22px #0009}
    #magia:not(.movil) #horaMagica{top:auto;bottom:calc(clamp(110px,17vmin,170px) + 36px);left:22px}
    #magia::before{content:'';position:absolute;inset:0;background:radial-gradient(ellipse at center,#0000 55%,#0508106e 100%)}
    #magia:not(:has(nav:not([hidden]))) :is(section,footer){background:linear-gradient(90deg,#0000,#0b0d12b8 22%,#0b0d12b8 78%,#0000);border:0;box-shadow:none;padding:9px 60px}
    #magia #atlas .leyenda{font-size:12px;color:#ffe0a1;margin:4px}
  `;
  hud.append(css);
  hud.querySelector('#atlas .cabecera').insertAdjacentHTML('afterend','<p class="leyenda">● Lugar　◆ Misión　✦ Destino　▲ Tú　🐉🦅 Criaturas</p>');
  let actividad=performance.now(),ultimo=-Infinity;
  const despertar=()=>{actividad=performance.now();hud.classList.remove('inmersivo');};
  for(const nombre of ['pointerdown','pointermove','pointerup','keydown','keyup','wheel'])addEventListener(nombre,despertar,{capture:true,passive:true});
  const dedos=new Set();
  addEventListener('pointerdown',e=>dedos.add(e.pointerId),true);
  for(const tipo of ['pointerup','pointercancel'])addEventListener(tipo,e=>dedos.delete(e.pointerId),true);
  addEventListener('blur',()=>dedos.clear());
  function punto(x,z,color,forma){
    const r=Math.hypot(x,z);
    if(r>80&&forma==='●')return;
    const f=80/Math.max(80,r);
    ctx.fillStyle=color;ctx.font='bold '+(forma==='●'?19:32)+'px system-ui';
    ctx.strokeText(forma,x*f,z*f);ctx.fillText(forma,x*f,z*f);
  }
  const senderos=new Path2D('M0 -68V60H24V48L45 16V5L56 -31L62 -62M56 -31L30 -48L4 -68M53 19L45 16H24V11H0M-43 12H-23V-26H25L45 -16M25 -26V16');
  const lago=new Path2D('M-120 -120H-32L-26 -32 -32 20 -39 34 30 32 32 5 36 35 29 43 -38 46 -69 120H-120Z');
  return (ms,p,giro,permitido,destino,fase,estado,etapa,fauna=[])=>{
    if(!permitido)actividad=ms;
    const oculto=permitido&&control.checked&&!dedos.size&&ms-actividad>4200;
    hud.classList.toggle('inmersivo',oculto);
    if(oculto||ms-ultimo<80)return;
    ultimo=ms;
    ctx.setTransform(1,0,0,1,96,96);
    ctx.fillStyle='#152e39';ctx.fillRect(-96,-96,192,192);
    ctx.save();
    ctx.rotate(giro);ctx.scale(2,2);ctx.translate(-p.x,-p.z);
    ctx.fillStyle='#345044';ctx.fillRect(-115,-115,230,230);
    ctx.fillStyle='#1b425e';ctx.fill(lago);
    ctx.fillStyle='#68605c';ctx.fillRect(-22,-22,44,45);
    ctx.fillStyle='#42404a';
    for(const x of [-21,11])ctx.fillRect(x,0,10,22);
    ctx.fillRect(-8,-20,16,20);
    ctx.strokeStyle='#c8b996';ctx.lineWidth=1.5;ctx.stroke(senderos);
    ctx.beginPath();ctx.ellipse(48,57,21,26,0,0,Math.PI*2);ctx.stroke();
    ctx.restore();
    ctx.strokeStyle='#ffffff32';ctx.lineWidth=2;
    for(const r of [42,83]){
      ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.stroke();
    }
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.strokeStyle='#101426';ctx.lineWidth=4;
    const c=Math.cos(giro),s=Math.sin(giro);
    function marca(x,z,color,forma){
      const dx=x-p.x,dz=z-p.z;
      punto(2*(dx*c-dz*s),2*(dx*s+dz*c),color,forma);
    }
    for(const [,x,z] of lugares)marca(x,z,'#d8e0de','●');
    for(const [x,z] of misiones(fase,estado,etapa))marca(x,z,'#ffcb59','◆');
    // Las criaturas se dibujan con su propio icono; las lejanas quedan en el borde.
    ctx.font='21px system-ui';ctx.fillStyle='#fff';
    for(const [[,x,z],icono] of fauna){
      const dx=x-p.x,dz=z-p.z,a=2*(dx*c-dz*s),b=2*(dx*s+dz*c),r=Math.hypot(a,b);
      if(r>84&&icono!=='🐉'&&icono!=='⭐')continue;
      const f=82/Math.max(82,r);
      ctx.fillText(icono,a*f,b*f);
    }
    if(destino)marca(destino[1],destino[2],'#78ffdd','✦');
    punto(0,0,'#fff','▲');
  };
}
