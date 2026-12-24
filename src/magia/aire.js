import * as T from 'three';

// Trazos periféricos en coordenadas de cámara. El centro queda libre para apuntar.
export function crearAire(cam){
  const n=26,datos=new Float32Array(n*6),geo=new T.BufferGeometry();
  const atributo=new T.BufferAttribute(datos,3);
  geo.setAttribute('position',atributo);
  const trazos=new T.LineSegments(geo,new T.LineBasicMaterial({
    color:0xdbf6ff,transparent:true,depthWrite:false,depthTest:false
  }));
  trazos.frustumCulled=false;
  cam.add(trazos);
  let fase=0;
  return (velocidad,dt)=>{
    trazos.visible=velocidad>.47;
    if(!trazos.visible)return;
    fase+=dt*(.68+velocidad);
    trazos.material.opacity=(velocidad-.47)*.54;
    for(let i=0;i<n;i++){
      const a=i*2.4,r=.69+.62*((i*.618+fase)%1);
      const x=Math.cos(a)*cam.aspect*.63,y=Math.sin(a)*.63;
      atributo.setXYZ(2*i,x*r,y*r,-1);
      atributo.setXYZ(2*i+1,x*(r+.17*velocidad),y*(r+.17*velocidad),-1);
    }
    atributo.needsUpdate=true;
  };
}
