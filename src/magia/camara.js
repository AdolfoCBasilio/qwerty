// Inclinación visual del mago. El horizonte nunca se inclina con la escoba.
export function inclinacionEscoba(anterior,dt,giro,dx,dz,rumbo){
  if(dt<=0)return anterior;
  const velocidad=Math.hypot(dx,dz)/dt;
  const lateral=(dx*Math.cos(rumbo)-dz*Math.sin(rumbo))/dt;
  const curva=giro/dt*Math.min(1,velocidad/6);
  const objetivo=Math.max(-.23,Math.min(.23,curva*.074-lateral*.012));
  return anterior+(objetivo-anterior)*(1-Math.exp(-9*dt));
}

import {suelo,agua} from './terreno.js';
import {distanciaCamara} from './academia.js';

// Probar el volumen de la cámara, no el del personaje. El margen exterior
// comienza a recoger el brazo antes de que la cámara toque una superficie.
export function seguimiento(){
  let radio=4.8,lado=0;
  const cercanos=[];
  return (p,giro,inclinacion,muros,dt)=>{
    cercanos.length=0;
    for(const m of muros){
      if(Math.abs(m.x-p.x)<6+m.w&&Math.abs(m.z-p.z)<6+m.d)cercanos.push(m);
    }
    const cos=Math.cos(inclinacion),sen=Math.sin(inclinacion);
    function libre(angulo,margen){
      const dx=Math.sin(angulo)*cos,dz=Math.cos(angulo)*cos;
      for(let i=1;i<=32;i++){
        const d=i*.15,x=p.x+d*dx,z=p.z+d*dz,y=p.y+2+d*sen;
        if(y<Math.max(agua,suelo(x,z))+.2)return d-.15;
        for(const m of cercanos){
          if(y>m.alto+margen||y<m.base-margen)continue;
          if(Math.abs(x-m.x)<m.w+margen&&Math.abs(z-m.z)<m.d+margen)return d-.15;
        }
      }
      return 4.8;
    }
    const centro=libre(giro,.43);
    let destino=0;
    if(centro<4.5&&cos>.35){
      const izq=libre(giro-.35,.29),der=libre(giro+.35,.29);
      if(Math.max(izq,der)>centro+.6)destino=izq-der>lado*2?-.35:.35;
    }
    lado+=(destino-lado)*(1-Math.exp(-8*dt));
    const angulo=giro+lado;
    const limite=libre(angulo,.18);
    const suave=centro<4.8?libre(angulo,.44):4.8;
    radio=Math.min(limite,suave<radio?suave+(radio-suave)*Math.exp(-12*dt):distanciaCamara(radio,suave,dt));
    return {angulo,radio};
  };
}

export function dinamicaVuelo(){
  let velocidad=0,freno=0,impacto=0,previo=false;
  return (vuelo,rapidez,dt)=>{
    if(previo&&!vuelo)impacto=1;
    previo=vuelo;
    const meta=vuelo?Math.min(1,rapidez/15):0;
    freno=Math.max(freno*Math.exp(-5*dt),vuelo?velocidad-meta:0);
    velocidad+=(meta-velocidad)*(1-Math.exp(-5*dt));
    impacto*=Math.exp(-6*dt);
    return {velocidad,freno,impacto};
  };
}
