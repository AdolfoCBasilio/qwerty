import {recursos,recetas,saldo,fabricar} from './recursos.js';
import {silicio} from './sector.js';

export function inventario(hud,estado,alFabricar,volver){
  const panel=document.createElement('dialog');
  panel.id='mochila';
  panel.setAttribute('aria-label','Inventario');
  hud.append(panel);
  panel.innerHTML=`<style>
#mochila{pointer-events:auto;margin:auto;background:#0b2431;color:#f5ffff;border:1px solid #427281;border-radius:22px;padding:clamp(14px,3vw,32px);width:min(680px,94vw);max-height:90dvh;box-sizing:border-box;box-shadow:0 24px 80px #03172280}
#mochila::backdrop{background:#00182399;backdrop-filter:blur(5px)}
#mochila header{display:flex;align-items:center;justify-content:space-between}
#mochila h2{font-size:24px;margin:0}
#mochila h3{font-size:13px;letter-spacing:2px;color:#9fc1cc;margin:16px 0 6px}
#mochila .fila{display:grid;grid-template-columns:repeat(auto-fit,minmax(105px,1fr));gap:6px}
#bosque #mochila .fila button{background:#173746;color:white;border:1px solid #315366;margin:0;padding:10px 7px;text-align:left;line-height:1.3;font-size:13px}
#bosque #mochila .fila button[aria-pressed=true]{background:#21504f;border-color:#79ffe0}
#mochila b{display:block;color:var(--tono);font-size:18px;margin:5px 0}
#mochila kbd{float:right;color:#bdcedb}
#mochila article{margin-top:18px;border-top:1px solid #315366;padding-top:14px}
#mochila p{color:#bbd5de;margin:4px 0}
#mochila button:disabled{opacity:.55;cursor:default}
</style>
<header><h2>Inventario</h2><button>Volver · Tab</button></header>
<h3>RECURSOS</h3><div class="fila"></div>
<h3>MEJORAS DEL ROBOT</h3><div class="fila"></div>
<article aria-live="polite"></article>`;
  const filas=panel.querySelectorAll('.fila'),detalle=panel.querySelector('article');
  let seleccion=0;
  function pintar(){
    const s=estado(),cuenta=saldo(s);
    cuenta[0]=silicio(s);
    filas.forEach(f=>f.replaceChildren());
    [...recursos,...recetas].forEach(([nombre,color],i)=>{
      const b=document.createElement('button');
      b.style.setProperty('--tono',i<5?color:'#75fadd');
      b.setAttribute('aria-pressed',i===seleccion);
      const instalada=s.equipo&1<<(i-5);
      const lista=i>=5&&recetas[i-5][2].every(t=>cuenta[t]);
      b.innerHTML=`<kbd>${i+1}</kbd>${nombre}<b>${i<5?'◆ '+cuenta[i]:instalada?'Instalada':lista?'Lista':'Pendiente'}</b>`;
      b.onclick=()=>elegir(i);
      filas[Number(i>=5)].append(b);
    });
    if(seleccion<5){
      const [nombre,,uso]=recursos[seleccion];
      detalle.innerHTML=`<small>${nombre}</small><p>${uso}</p>Con E priorizas este material si hay varios cerca.`;
    }else{
      const i=seleccion-5;
      const [nombre,,coste,uso]=recetas[i];
      const instalada=s.equipo&1<<i;
      detalle.innerHTML=`<small>${nombre}</small><p>${uso}</p>`;
      if(instalada)detalle.append('✓ Mejora activa');
      else{
        detalle.append(coste.map(t=>recursos[t][0]+' '+cuenta[t]+'/1').join(' · '));
        const b=document.createElement('button');
        b.disabled=coste.some(t=>!cuenta[t]);
        b.textContent=b.disabled?'Faltan recursos':'Fabricar e instalar';
        b.onclick=()=>{if(fabricar(s,i)){alFabricar();pintar();}};
        detalle.append(b);
      }
    }
  }
  function elegir(i){
    seleccion=i;
    if(panel.open){
      pintar();
      panel.querySelector('[aria-pressed=true]').focus();
    }
  }
  function cerrar(){
    panel.close();
    volver();
  }
  panel.querySelector('header button').onclick=cerrar;
  panel.oncancel=e=>{e.preventDefault();cerrar();};
  return {
    get abierto(){return panel.open;},
    get seleccion(){return seleccion;},
    abrir(){pintar();panel.showModal();},
    elegir,cerrar
  };
}
