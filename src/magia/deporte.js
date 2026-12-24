export const ruta=[[48,5,65],[45,6,61],[44,8,57],[48,7,53],[52,5,48],[54,3,44]];
export const meta=[54,0,40];
export function cruza(a,b,[x,y,z]){
  if(a.z===b.z||(a.z-z)*(b.z-z)>0)return false;
  const t=(z-a.z)/(b.z-a.z);
  return Math.hypot(a.x+(b.x-a.x)*t-x,a.y+1+(b.y-a.y)*t-y)<=2;
}
export function aterriza(p){
  return p.y<=.05&&Math.hypot(p.x-meta[0],p.z-meta[2])<=2.3;
}
export function porteria(x){
  const lado=Math.max(-1,Math.min(1,Math.round((x-48)/4)));
  return [48+lado*4,lado?6:8,39];
}
export function guardia(t){return 48+4.3*Math.sin(t*1.65);}
export function gol(x,t){return Math.abs(guardia(t)-x)>1.6;}
export function marca(carrera,valor){
  const clave='magia-campo-v1-'+(carrera?'tiempo':'puntos');
  try{
    const anterior=Number(localStorage.getItem(clave));
    if(anterior>0&&(carrera?anterior<=valor:anterior>=valor))return anterior;
    localStorage.setItem(clave,String(valor));
    return valor;
  }catch{return null;}
}
