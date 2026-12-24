import {lugares} from './terreno.js';

export function crearMapa(hud,p,piloto,abrir,volver,criaturas=()=>[]){
  const boton=document.createElement('button');
  boton.id='verMapa';
  boton.textContent='Mapa';
  const dialogo=document.createElement('dialog');
  dialogo.id='atlas';
  dialogo.innerHTML=`<style>
#magia #verMapa{position:absolute;top:max(8px,env(safe-area-inset-top));left:max(8px,env(safe-area-inset-left));background:#21172fee;min-height:44px}
#atlas{pointer-events:auto;background:#172330;color:#ffe7b6;padding:12px;border:1px solid #dbb475;border-radius:16px;margin:auto;max-height:92dvh;width:min(95vw,790px);box-sizing:border-box;touch-action:pan-y}
#atlas::backdrop{background:#100b20c9}
#atlas .atlas-cuerpo{display:grid;grid-template-columns:1.65fr 1fr;gap:10px;text-align:left;align-items:center}
#atlas svg{width:100%;max-height:72dvh;display:block}
#atlas .destinos{max-height:69dvh;overflow:auto;touch-action:pan-y}
#magia #atlas .destinos button{width:97%;text-align:left;display:block;padding:6px;touch-action:pan-y;margin:3px 0;background:#283c46;color:#fff0ce}
#magia #atlas .destinos button:focus,#magia #atlas .destinos button:hover{background:#51416a}
#atlas .cabecera{display:flex;justify-content:space-between;align-items:center;gap:4px}
#atlas svg g{cursor:pointer}
@media(max-aspect-ratio:4/5){
 #atlas .atlas-cuerpo{grid-template-columns:1fr}
 #atlas .destinos{max-height:25dvh}
 #atlas svg{max-height:47dvh}
}
</style>
<div class="cabecera"><b>Hogwarts · Marca un destino</b><button>Volver</button></div>
<div class="atlas-cuerpo">
<svg viewBox="-103 -103 206 206" aria-label="Mapa de Hogwarts">
<rect x="-103" y="-103" width="206" height="206" rx="5" fill="#526249"/>
<path fill="#254954" d="M-103 -103H-33L-30 -49 -38 -20 -32 0 -39 29 30 32 32 5 36 35 29 43 -38 46 -69 103H-103Z"/>
<path fill="#203d32" d="M26 -103H103V-15L86 -4 60 -19 41 -26Z"/>
<g fill="#b49872" stroke="#e3c79d" stroke-width=".8">
<path fill="none" stroke-width="2" d="M0 -68V60H24L45 16 55 -31 61 -62M55 -31L4 -68M45 16H0M-43 12H-19M25 16V-26H-23V12"/>
<path d="M-23 -23H22V23H-23Z" fill="#504653"/>
<path d="M-21 21V-1H-10V21ZM11 21V-1H21V21ZM-8 -1V-20H8V-1Z"/>
<path d="M-3 25V51H3V25ZM32 0V-16H54V0Z"/>
<ellipse cx="48" cy="57" rx="22" ry="26" fill="#588153" stroke-width="2"/>
</g>
<text x="-96" y="-91" font-size="9" fill="#ffe4b6">↑ N</text>
${lugares.map(([,x,z],i)=>`<g data-lugar="${i}" transform="translate(${x} ${z})"><circle r="5.8" stroke="#ffdf9e" fill="#221c34"/><text y="2" font-size="6" text-anchor="middle" fill="#ffe5ad">${i+1}</text></g>`).join('')}
<g id="fauna" font-size="9" text-anchor="middle"></g>
<path id="posMago" d="M0 -6L4 4 0 2 -4 4Z" fill="#6cffff" stroke="#093442" pointer-events="none"/>
</svg>
<div class="destinos">${lugares.map(([nombre],i)=>`<button data-lugar="${i}">${i+1} · ${nombre}</button>`).join('')}<button data-lugar="-1">Quitar destino</button></div></div>`;
  hud.append(boton,dialogo);
  const lista=dialogo.querySelector('.destinos');
  const clases=[['Iria · Encantamientos',4,10],['Elio · Pociones',44,-3]];
  clases.forEach(([nombre],i)=>{
    const b=document.createElement('button');
    b.dataset.lugar=lugares.length+i;
    b.textContent='✦ '+nombre;
    lista.insertBefore(b,lista.lastElementChild);
  });
  let destino,vivas=[];
  function fauna(){
    vivas=criaturas();
    const dentro=n=>Math.max(-96,Math.min(96,n));
    dialogo.querySelector('#fauna').innerHTML=vivas.map(([[,x,z],icono],i)=>
      `<g data-lugar="c${i}" transform="translate(${dentro(x)} ${dentro(z)})"><circle r="6.4" fill="#14202be0" stroke="#8ff0dc" stroke-width=".8"/><text y="3.2">${icono}</text></g>`).join('');
    lista.querySelectorAll('.vivo').forEach(b=>b.remove());
    vivas.forEach(([[nombre],icono],i)=>{
      const b=document.createElement('button');
      b.className='vivo';b.dataset.lugar='c'+i;b.textContent=icono+' '+nombre;
      lista.insertBefore(b,lista.lastElementChild);
    });
  }
  function mostrar(){
    abrir();
    dialogo.querySelector('#posMago').setAttribute('transform','translate('+p.x+' '+p.z+') rotate('+(-piloto.vista.giro*180/Math.PI)+')');
    fauna();
    dialogo.showModal();
  }
  function cerrar(){
    dialogo.close();
    volver();
  }
  boton.onclick=mostrar;
  dialogo.querySelector('.cabecera button').onclick=cerrar;
  dialogo.oncancel=e=>{e.preventDefault();cerrar();};
  dialogo.onclick=e=>{
    const opcion=e.target.closest('[data-lugar]');
    if(!opcion)return;
    const cual=opcion.dataset.lugar;
    destino=cual[0]==='c'?vivas[Number(cual.slice(1))][0]:[...lugares,...clases][Number(cual)];
    cerrar();
  };
  addEventListener('keydown',e=>{
    if(!hud.classList.contains('deporte')&&!document.querySelector('#clase[open],#vestidor[open]')&&e.code==='KeyM'&&!e.repeat&&!e.metaKey&&!e.ctrlKey)dialogo.open?cerrar():mostrar();
  });
  function rumbo(){
    if(!destino)return '';
    const [nombre,x,z]=destino,d=Math.hypot(x-p.x,z-p.z);
    const a=Math.atan2(x-p.x,p.z-z)+piloto.vista.giro;
    const flecha='↑↗→↘↓↙←↖'[(Math.round(a*4/Math.PI)%8+8)%8];
    return nombre+(d<4?' · Llegaste':' · '+flecha+' '+Math.ceil(d)+' m');
  }
  rumbo.destino=()=>destino;
  rumbo.marcar=d=>{destino=d;};
  return rumbo;
}
