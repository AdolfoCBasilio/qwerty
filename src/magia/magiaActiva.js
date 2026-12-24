import {ocupado} from './reglas.js';

export function objetivoMagico(p,giro,objetos){
  let elegido=null,mejor=-Infinity;
  for(const o of objetos){
    const {x,y,z}=o.position,dx=x-p.x,dz=z-p.z;
    const distancia=Math.hypot(dx,dz);
    const frente=(-dx*Math.sin(giro)-dz*Math.cos(giro))/Math.max(.01,distancia);
    if(distancia>5||Math.abs(y-p.y-1)>2.5||frente<.42)continue;
    const valor=frente*5-distancia;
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
