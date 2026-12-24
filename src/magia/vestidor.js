import {opciones,claveAspecto,alAzar} from './aspecto.js';

// Panel lateral: el personaje queda a la vista y cada toque se ve al momento.
export function crearVestidor({hud,menu,mago,abrir,volver,estrella}){
  const boton=document.createElement('button');
  boton.id='abrirVestidor';boton.textContent='Personalizar';
  menu.insertBefore(boton,menu.querySelector('a'));
  const d=document.createElement('dialog');
  d.id='vestidor';d.setAttribute('aria-label','Personalizar personaje');
  const css=document.createElement('style');
  css.textContent=`
  #magia #vestidor{pointer-events:auto;box-sizing:border-box;margin:auto 18px auto auto;width:min(380px,44vw);max-height:94dvh;overflow:auto;touch-action:pan-y;background:#191328f2;color:#fff3d4;border:1px solid #b8975f;border-radius:20px;padding:14px 16px;text-align:left}
  #vestidor::backdrop{background:none}
  #magia:has(#vestidor[open])>:is(section,footer,#verMapa,#horaMagica,#hechizos){visibility:hidden}
  #vestidor h2{font:normal 22px Georgia;color:#ffda94;margin:0 0 6px}
  #vestidor h3{font:600 13px system-ui;margin:9px 0 3px;color:#ffe1a6}
  #vestidor .fila{display:flex;flex-wrap:wrap;gap:5px}
  #magia #vestidor .fila button{margin:0;min-height:40px;padding:4px 10px;touch-action:pan-y}
  #magia #vestidor .fila .tono{width:40px;min-width:40px;padding:0;border-radius:50%;border:2px solid #ffffff40}
  #magia #vestidor .fila .tono[aria-pressed=true]{border-color:#ffda94;box-shadow:0 0 0 3px #ffda9488}
  #magia #vestidor .fila button:disabled{opacity:.6}
  #vestidor .pie{display:flex;gap:8px;position:sticky;bottom:-14px;background:#191328;padding:10px 0;margin-top:8px}
  #magia #vestidor .pie button{flex:1;margin:0;min-height:44px}
  #magia #vestidor .pie .listo{background:#ffda94;color:#251730}
  @media(max-aspect-ratio:1/1){#magia #vestidor{width:96vw;max-height:52dvh;margin:auto auto 8px}}
  `;
  hud.append(css,d);
  function guardar(){try{localStorage.setItem(claveAspecto,JSON.stringify(mago.aspecto));}catch{}}
  function pintar(){
    const y=d.scrollTop;
    d.replaceChildren();
    d.insertAdjacentHTML('beforeend','<h2>Tu personaje</h2>');
    for(const [k,o] of Object.entries(opciones)){
      const h=document.createElement('h3'),fila=document.createElement('div');
      h.textContent=o.titulo;fila.className='fila';
      (o.nombres??o.colores).forEach((v,i)=>{
        const b=document.createElement('button');
        if(o.nombres)b.textContent=v;
        else{b.className='tono';b.style.background=v;b.setAttribute('aria-label',o.titulo+' '+(i+1));}
        if(k==='varita'&&i===5&&!estrella()){b.disabled=true;b.textContent='🔒 '+v+' · 3 secretos';}
        b.setAttribute('aria-pressed',String(mago.aspecto[k]===i));
        b.onclick=()=>{mago.vestir({[k]:i});mago.expresar('alegria',1.2);guardar();pintar();};
        fila.append(b);
      });
      d.append(h,fila);
    }
    const pie=document.createElement('div');pie.className='pie';
    const azar=document.createElement('button'),listo=document.createElement('button');
    azar.textContent='Al azar';listo.textContent='Listo';listo.className='listo';
    azar.onclick=()=>{mago.vestir(alAzar(Math.random,estrella()));mago.expresar('asombro',.9);guardar();pintar();};
    listo.onclick=cerrar;pie.append(azar,listo);d.append(pie);
    d.scrollTop=y;
  }
  function cerrar(){d.close();volver();}
  d.oncancel=e=>{e.preventDefault();cerrar();};
  boton.onclick=()=>{abrir();pintar();d.showModal();};
  return {abierto:()=>d.open};
}
