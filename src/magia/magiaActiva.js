import {ocupado} from './reglas.js';

export function objetivoMagico(p,giro,objetos,elevacion=0,muros=[]){
  let elegido=null,mejor=-Infinity;
  for(const o of objetos){
    const {x,y,z}=o.position,dx=x-p.x,dz=z-p.z;
    const distancia=Math.hypot(dx,dz);
    const frente=(-dx*Math.sin(giro)-dz*Math.cos(giro))/Math.max(.01,distancia);
    const vertical=Math.atan2(p.y+1.25-y,distancia);
    const desvio=Math.abs(vertical-elevacion);
    if(distancia>5||Math.abs(y-p.y-1)>2.5||frente<.84||desvio>(distancia<1.6?1.05:.74))continue;
    if(!despejado(p,o.position,muros))continue;
    const valor=frente*12-desvio*2-distancia*.32;
    if(valor>mejor){mejor=valor;elegido=o;}
  }
  return elegido;
}

export function despejado(a,b,muros){
  const pasos=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z)/.22);
  for(let i=1;i<=pasos;i++){
    const u=i/pasos;
    if(ocupado({x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,z:a.z+(b.z-a.z)*u},muros))return false;
  }
  return true;
}

export function estadoSombra(sigue,vuelo,distancia,patronus){
  if(patronus&&(sigue||distancia<16))return 'disolver';
  return sigue||vuelo&&distancia<13?'seguir':'rondar';
}
