// Portada de carga de Mundo mágico: aparece al instante, mide la descarga real y abre paso al juego.
const total=67,minimo=2600;
const raiz=document.createElement('div');raiz.id='espera';raiz.setAttribute('role','status');raiz.setAttribute('aria-label','Mundo mágico está cargando');
const letras=p=>`<span>${[...p].map((c,i)=>`<i style="--i:${i+(p==='MÁGICO'?5:0)}">${c}</i>`).join('')}</span>`;
raiz.innerHTML=`<style>
#espera{position:fixed;inset:0;z-index:2147483647;overflow:hidden;background:linear-gradient(#070817,#141a44 30%,#35346f 52%,#7a5480 64%,#232650 69%,#060717);transition:opacity .6s ease-out;font-family:Cinzel,Georgia,serif;color:#ffe2a8;text-align:center}
#espera canvas{position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity .5s}
#espera.vivo canvas{opacity:1}
#espera.ido{opacity:0;pointer-events:none}
#espera>div{position:absolute;left:0;right:0;bottom:max(6.5%,calc(env(safe-area-inset-bottom) + 18px));transition:opacity .45s,transform .9s cubic-bezier(.5,0,.8,.4)}
#espera.abre>div{opacity:0;transform:scale(1.25)}
#espera h1{font:600 clamp(34px,min(7.6vw,12.5vh),104px)/1.04 Cinzel,Georgia,serif;letter-spacing:.09em;margin:0;padding-left:.09em}
#espera h1 span{display:inline-block;white-space:nowrap;margin:0 .16em}
#espera i{display:inline-block;font-style:normal;opacity:0;background:linear-gradient(#fffbe9 18%,#ffdf98 46%,#c98a3a 74%,#ffe7b0);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 2px 10px #ff9f3d66)}
#espera.letra i{animation:nace 1s cubic-bezier(.16,.8,.3,1) calc(var(--i)*55ms + .1s) both}
@keyframes nace{from{opacity:0;transform:translateY(.35em) scale(1.25)}to{opacity:1;transform:none}}
#espera hr{border:0;height:2px;width:min(440px,62vw);margin:clamp(14px,3vh,28px) auto clamp(10px,2vh,18px)}
#espera p{margin:0;font:500 clamp(12px,1.9vh,17px)/1.4 Cinzel,Georgia,serif;letter-spacing:.16em;color:#f6e3bd;text-shadow:0 1px 8px #060717;transition:opacity .25s}
@media (orientation:portrait){#espera h1{font-size:clamp(40px,14.5vw,96px)}#espera>div{bottom:max(9%,calc(env(safe-area-inset-bottom) + 24px))}}
@media (prefers-reduced-motion:reduce){#espera.letra i{animation-duration:.01s;animation-delay:0s}#espera.abre>div{transform:none}}
</style><canvas></canvas><div aria-hidden="true"><h1>${letras('MUNDO')}${letras('MÁGICO')}</h1><hr><p>Las puertas del castillo se abren</p></div>`;
document.documentElement.append(raiz);
const canvas=raiz.querySelector('canvas'),linea=raiz.querySelector('hr'),frase=raiz.querySelector('p'),comienzo=performance.now();
const dormir=ms=>new Promise(r=>setTimeout(r,ms));
Promise.race([document.fonts?.load?.('600 40px Cinzel','MUNDOÁGIC').catch(()=>{}),dormir(700)]).then(()=>raiz.classList.add('letra'));

const medidas=()=>{
  const w=innerWidth,h=innerHeight,r=linea.getBoundingClientRect();
  return {w,h,dpr:Math.min(devicePixelRatio||1,2,Math.sqrt(2.8e6/(w*h))),barra:[r.left,r.top+r.height/2,r.width],quieto:matchMedia('(prefers-reduced-motion:reduce)').matches};
};
let quitada=false,mandar=()=>{},abierta=()=>{},cerrar=()=>{};
const puerta=new Promise(r=>{abierta=r;});
function enEsteHilo(){
  import('./espera-escena.js').then(({escena})=>{
    if(quitada)return;
    const e=escena(canvas);raiz.classList.add('vivo');
    mandar=m=>m.avance?e.avance(m.avance):m.terminar?e.terminar(abierta):e.acomodar(m);
    cerrar=()=>e.apagar();
    e.iniciar(medidas()).catch(()=>{});mandar({avance:.04+real*.9});
  }).catch(()=>{});
}
let real=0;
if(canvas.transferControlToOffscreen&&window.Worker){
  // Primero se confirma que el hilo aparte funciona; si no, se dibuja aquí mismo.
  const w=new Worker(new URL('./espera-escena.js',import.meta.url),{type:'module'});let vive=false;
  const caer=()=>{if(!vive){vive=true;w.terminate();enEsteHilo();}};
  w.onerror=caer;
  w.onmessage=({data})=>{
    if(quitada)return w.terminate();
    if(data==='listo')return abierta();
    if(vive)return;vive=true;
    const o=canvas.transferControlToOffscreen();
    mandar=m=>w.postMessage(m,m.canvas?[m.canvas]:[]);cerrar=()=>w.terminate();
    mandar({canvas:o,...medidas()});mandar({avance:.04+real*.9});raiz.classList.add('vivo');
  };
}else enEsteHilo();
const ajustar=()=>mandar(medidas());
addEventListener('resize',ajustar);

const etapas=[[0,'Las puertas del castillo se abren'],[.3,'Se encienden las antorchas'],[.6,'Despiertan las criaturas'],[.85,'Tu varita te espera']];
let dicha=0,vistos=0;
function decir(){
  const n=etapas.findLastIndex?etapas.findLastIndex(([v])=>real>=v):etapas.filter(([v])=>real>=v).length-1;
  if(n===dicha)return;dicha=n;frase.style.opacity=0;setTimeout(()=>{frase.textContent=etapas[n][1];frase.style.opacity=1;},220);
}
// Cuenta los archivos del juego que ya llegaron: el castillo se ilumina al mismo ritmo.
const vigia=window.PerformanceObserver&&new PerformanceObserver(l=>{
  vistos+=l.getEntries().filter(e=>/\/(src\/(magia|central)|assets\/magia)\/|\/three@/.test(e.name)&&!e.name.includes('espera')).length;
  real=Math.min(1,vistos/total);mandar({avance:.04+real*.89});decir();
});
vigia?.observe({type:'resource',buffered:true});
window.espera={
  get archivos(){return vistos;},
  async abrir(){
    vigia?.disconnect();real=1;decir();
    await dormir(Math.max(0,minimo-(performance.now()-comienzo)));
    mandar({terminar:true});setTimeout(()=>raiz.classList.add('abre'),250);
    await Promise.race([puerta,dormir(3500)]);
    raiz.classList.add('ido');await dormir(620);this.quitar();
  },
  quitar(){quitada=true;vigia?.disconnect();removeEventListener('resize',ajustar);cerrar();raiz.remove();}
};
// Si el juego ya abrió o falló antes de llegar aquí, no se tapa nada.
if(!document.documentElement.classList.contains('magia'))window.espera.quitar();
