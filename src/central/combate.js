export const modulos=[
  ['Blindaje','Reduce el daño de cada impacto un 25 % por nivel.'],
  ['Emisor','Añade 6 de daño al disparo y al golpe por nivel.'],
  ['Propulsores','Aumentan la velocidad y recargan energía más rápido.']
];
const clave='qwerty-despertar-v1';
export function crearCombate(almacen){
  let niveles=[0,0,0],local=true;
  try{
    almacen??=localStorage;
    const datos=JSON.parse(almacen.getItem(clave));
    if(Array.isArray(datos)&&datos.length===3&&datos.every(n=>Number.isInteger(n)&&n>=0&&n<=2))niveles=datos;
  }catch{local=false;}
  const c={niveles,local,fase:'inicio'};
  function ronda(n){
    Object.assign(c,{fase:'juego',ronda:n,vida:n===1?100:Math.min(100,c.vida+25),
      estabilidad:n===1?100:Math.min(100,c.estabilidad+30),energia:100,
      enemigo:60*n,maximo:60*n,tiempo:0,ataque:n===1?3:1.9,recarga:0,impacto:0,golpe:0,escudo:false,agotado:false});
  }
  function atacar(corto,acierta){
    const costo=corto?0:10;
    if(c.fase!=='juego'||c.recarga>0||c.energia<costo||c.escudo)return false;
    c.recarga=corto?.55:.26;
    c.energia-=costo;
    if(acierta){
      c.enemigo=Math.max(0,c.enemigo-(corto?36:15)-6*niveles[1]);
      c.golpe=.16;
      if(!c.enemigo){c.fase='recoger';c.escudo=false;}
    }
    return true;
  }
  function avanzar(dt,defensa){
    if(c.fase!=='juego'&&c.fase!=='recoger')return;
    c.tiempo+=dt;
    for(const k of ['impacto','golpe','recarga'])c[k]=Math.max(0,c[k]-dt);
    if(!defensa)c.agotado=false;
    c.escudo=defensa&&!c.agotado&&c.fase==='juego'&&c.energia>0;
    c.energia=Math.max(0,Math.min(100,c.energia+dt*(c.escudo?-25:13+4*niveles[2])));
    if(!c.energia){c.agotado=true;c.escudo=false;}
    if(c.fase==='juego')c.ataque-=dt;
  }
  function resolver(cerca,esquiva){
    if(c.fase!=='juego'||c.ataque>0)return;
    c.ataque=3.4-.32*c.ronda;
    if(!cerca||esquiva)return 'evadido';
    if(c.escudo)return 'bloqueado';
    c.vida=Math.max(0,c.vida-(14+4*c.ronda)*(1-.25*niveles[0]));
    c.estabilidad=Math.max(0,c.estabilidad-24);
    c.impacto=.35;
    if(!c.vida||!c.estabilidad)c.fase='derrota';
    return 'daño';
  }
  function recoger(distancia){
    if(c.fase!=='recoger'||!Number.isFinite(distancia)||distancia>1.6)return false;
    c.fase=niveles.every(n=>n===2)?'completo':'mejora';return true;
  }
  function mejorar(i){
    if(c.fase!=='mejora'||!Number.isInteger(i)||!(niveles[i]<2))return false;
    niveles[i]++;
    try{almacen.setItem(clave,JSON.stringify(niveles));c.local=true;}catch{c.local=false;}
    c.fase='completo';return true;
  }
  function reparar(){
    if(c.fase!=='juego'||c.energia<40||c.escudo||c.vida===100&&c.estabilidad===100)return false;
    c.energia-=40;c.vida=Math.min(100,c.vida+30);c.estabilidad=Math.min(100,c.estabilidad+30);return true;
  }
  return {c,ronda,atacar,avanzar,resolver,recoger,mejorar,reparar};
}
