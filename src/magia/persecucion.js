// El rumbo sigue el desplazamiento de la escoba, incluso al mirar hacia atrás.
export function crearPersecucion(){
  let rumbo;
  return (grupo,p,antes,giro,dt,t)=>{
    if(!grupo.length){rumbo=undefined;return;}
    if(!dt)return;
    const dx=antes.x-p.x,dz=antes.z-p.z;
    const moviendo=Math.hypot(dx,dz)>.35*dt;
    const meta=moviendo?Math.atan2(dx,dz):rumbo??giro;
    rumbo??=meta;
    const giroCorto=Math.atan2(Math.sin(meta-rumbo),Math.cos(meta-rumbo));
    rumbo+=Math.max(-2.5*dt,Math.min(2.5*dt,giroCorto));
    const sen=Math.sin(rumbo),cos=Math.cos(rumbo);
    grupo.forEach((q,i)=>{
      const lado=(i-(grupo.length-1)/2)*4.6;
      const fondo=7.6-Math.abs(lado)*.4;
      const x=p.x+sen*fondo+cos*lado-q.x;
      const z=p.z+cos*fondo-sen*lado-q.z;
      const y=p.y+3.2+.35*Math.sin(t*1.7+i*2)+.25*Math.abs(lado)-q.y;
      const distancia=Math.hypot(x,y,z);
      // Pueden recuperar terreno incluso con la escoba a máxima velocidad.
      const paso=Math.min(1-Math.exp(-4*dt),22*dt/Math.max(.001,distancia));
      q.x+=x*paso;q.y+=y*paso;q.z+=z*paso;
    });
    // Mantener espacio para las capas también al incorporarse o cruzar trayectorias.
    for(let vuelta=0;vuelta<6;vuelta++){
      for(let i=0;i<grupo.length;i++){
        const a=grupo[i];
        for(let j=i+1;j<grupo.length;j++){
          const b=grupo[j],x=b.x-a.x,z=b.z-a.z,d=Math.hypot(x,z);
          if(d>=3.8)continue;
          const fuerza=(3.8-d)/2;
          const u=fuerza*(d?x/d:cos),v=fuerza*(d?z/d:-sen);
          a.x-=u;a.z-=v;b.x+=u;b.z+=v;
        }
        const x=a.x-p.x,z=a.z-p.z,d=Math.hypot(x,z);
        if(d<3.4){
          a.x=p.x+3.4*(d?x/d:sen);
          a.z=p.z+3.4*(d?z/d:cos);
        }
      }
    }
  };
}
