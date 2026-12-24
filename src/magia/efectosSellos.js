import * as T from 'three';
import {sellos,completos} from './sellos.js';

export function efectosSellos(escena){
  const oro=new T.MeshBasicMaterial({color:0xffc75a});
  const activo=new T.MeshBasicMaterial({color:0x72ffdb});
  const bronce=new T.MeshStandardMaterial({color:0x926032,metalness:.45});
  const tinta=new T.MeshStandardMaterial({color:0x541e45});
  const papel=new T.MeshStandardMaterial({color:0xffdfa3});
  const caja=new T.BoxGeometry();
  function pieza(g,geo,mat,y,x=0,z=0){
    const m=new T.Mesh(geo,mat);
    m.position.set(x,y,z);g.add(m);return m;
  }
  function bloque(g,m,x,y,z,w,h,d){
    const o=pieza(g,caja,m,y,x,z);o.scale.set(w,h,d);return o;
  }
  const aro=new T.TorusGeometry(.79,.026,6,40);
  const grupos=sellos.map(s=>{
    const g=new T.Group();
    escena.add(g);g.position.set(s.x,0,s.z);
    const base=pieza(g,aro,oro,.065);base.rotation.x=Math.PI/2;
    const orbe=new T.Group();g.add(orbe);
    const corona=pieza(orbe,aro,oro,0);
    const marca=pieza(orbe,new T.OctahedronGeometry(.13),oro,.79);
    let objeto;
    if(s.hechizo===0){
      objeto=pieza(orbe,new T.CylinderGeometry(.23,.18,.54,6),tinta,0);
      for(const lado of [-1,1]){
        pieza(orbe,new T.ConeGeometry(.31,.19,6),bronce,lado*.35).rotation.z=lado<0?Math.PI:0;
        bloque(orbe,bronce,lado*.2,0,.08,.043,.6,.043);
      }
    }else if(s.hechizo===1){
      bloque(orbe,tinta,0,0,-.09,.59,.76,.08);
      bloque(orbe,papel,0,0,0,.54,.69,.15);
      objeto=new T.Group();orbe.add(objeto);objeto.position.set(-.29,0,.09);
      bloque(objeto,tinta,.29,0,0,.59,.76,.05);
      bloque(objeto,oro,.29,0,.034,.18,.18,.02).rotation.z=Math.PI/4;
    }else{
      objeto=pieza(orbe,new T.OctahedronGeometry(.28),oro,0);
      objeto.scale.y=1.5;
      for(const lado of [-1,1])
        pieza(orbe,new T.SphereGeometry(.19,8,6),activo,-.3,lado*.22).scale.set(1,.38,.5);
    }
    let progreso=0;
    return (estado,t,dt,p,revelado,giro)=>{
      const distancia=Math.hypot(s.x-p.x,s.z-p.z);
      const detras=(s.x-p.x)*Math.sin(giro)+(s.z-p.z)*Math.cos(giro);
      g.visible=distancia<40&&!(distancia<4.9&&detras>0);
      // Dejar libre la vista cuando el jugador pasa bajo el sello.
      orbe.scale.setScalar(T.MathUtils.smoothstep(distancia,.45,1.9));
      if(!g.visible)return;
      const hecho=!!(estado&s.bit);
      progreso=T.MathUtils.damp(progreso,Number(hecho),5,dt);
      orbe.position.y=2.42+.09*Math.sin(t*2);
      orbe.rotation.y=Math.atan2(p.x-s.x,p.z-s.z);
      base.material=marca.material=corona.material=hecho?activo:oro;
      corona.scale.setScalar(revelado&&!hecho?1.3+.2*Math.sin(t*8):1);
      corona.rotation.z=t*.8;
      marca.position.x=.79*Math.sin(t);marca.position.y=.79*Math.cos(t);
      if(s.hechizo===0)objeto.material=hecho?activo:tinta;
      if(s.hechizo===1)objeto.rotation.y=-progreso*2.45;
      if(s.hechizo===2){objeto.position.y=progreso*1.12;objeto.rotation.y=t;}
    };
  });
  // Reutilizar las mismas partículas durante todo el vuelo.
  const geometria=new T.BufferGeometry(),n=48;
  const posiciones=new T.BufferAttribute(new Float32Array(n*3),3);
  geometria.setAttribute('position',posiciones);
  const estela=new T.Points(geometria,new T.PointsMaterial({color:0xffda76,size:.085,transparent:true,opacity:.88,depthWrite:false}));
  estela.frustumCulled=false;estela.visible=false;escena.add(estela);
  let indice=0,total=0;
  return (fase,estado,t,dt,p,vuelo,revelado,giro)=>{
    if(fase<3)return;
    for(const actualizar of grupos)actualizar(estado,t,dt,p,revelado,giro);
    estela.visible=estado===completos&&vuelo;
    if(!estela.visible){total=indice=0;return;}
    posiciones.setXYZ(indice,p.x+.14*Math.sin(23*t),p.y+.72+.12*Math.cos(19*t),p.z);
    indice=(indice+1)%n;
    total=Math.min(total+1,n);
    geometria.setDrawRange(0,total);
    posiciones.needsUpdate=true;
  };
}
