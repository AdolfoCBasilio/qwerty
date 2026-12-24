// Centros alineados con los bordes de la cuadrícula del suelo.
export function celda(valor,ancho){
  return (Math.floor(valor/ancho)+.5)*ancho;
}

// Recorre también las celdas intermedias si el puntero salta varios bloques.
export function recorrido(inicio,fin){
  const [x,y]=inicio,dx=fin[0]-x,dy=fin[1]-y;
  const pasos=Math.max(Math.abs(dx),Math.abs(dy)),celdas=[];
  let a=x,b=y;
  for(let i=1;i<=pasos;i++){
    const u=x+Math.round(dx*i/pasos),v=y+Math.round(dy*i/pasos);
    if(a!==u)celdas.push([u,b]);
    if(b!==v)celdas.push([u,v]);
    a=u;b=v;
  }
  return celdas;
}

export function ejePrincipal([u,v]){
  if(!u&&!v)return null;
  return Math.abs(u)>=Math.abs(v)?0:1;
}

// Las dos esquinas forman parte del área, incluso al arrastrar hacia atrás.
export const limiteArea=256;
export function rectangulo([u,v]){
  if(!Number.isInteger(u)||!Number.isInteger(v)||(Math.abs(u)+1)*(Math.abs(v)+1)>limiteArea)return [];
  const celdas=[];
  for(let i=0;i<=Math.abs(u);i++)for(let j=0;j<=Math.abs(v);j++){
    celdas.push([u<0&&i?-i:i,v<0&&j?-j:j]);
  }
  return celdas;
}
