import {autoSauce} from './autoSauce.js';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Cada brazo conserva una sola malla, incluidas las ramitas de la punta.
function rama(puntos,rInicio,rFin,lados=9){
  const curva=new T.CatmullRomCurve3(puntos.map(p=>new T.Vector3(...p)));
  const pasos=puntos.length*3;
  const geo=new T.TubeGeometry(curva,pasos,1,lados,false);
  const pos=geo.attributes.position,v=new T.Vector3();
  for(let i=0;i<=pasos;i++){
    const centro=curva.getPointAt(i/pasos);
    for(let j=0;j<=lados;j++){
      const k=i*(lados+1)+j;
      const radio=T.MathUtils.lerp(rInicio,rFin,i/pasos)*(1+.09*Math.cos(j*6*Math.PI/lados+i*.42));
      v.fromBufferAttribute(pos,k).sub(centro).multiplyScalar(radio).add(centro);
      pos.setXYZ(k,v.x,v.y,v.z);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

export function crearSauce(scene,muros,madera){
  const corteza=madera.clone();
  corteza.color.set('#523a36');
  const arbol=new T.Group();
  arbol.position.set(53,0,19);
  scene.add(arbol);
  muros.push({x:53,z:19,w:1.36,d:1.36,base:0,alto:5});
  function unir(partes){
    const m=new T.Mesh(mergeGeometries(partes),corteza);
    m.receiveShadow=true;
    arbol.add(m);
    return m;
  }
  const tronco=[rama([[0,-.4,0],[-.48,1,0],[.23,2.7,.25],[.4,3.8,0],[0,4.7,0],[.12,5.2,0]],1.68,.65,18)];
  for(let i=0;i<11;i++){
    tronco.push(rama([[0,1.45,0],[1,.55,.28],[1.8,.29,0],[2.8+Math.sin(i),-.24,-.33]],.56,.02).rotateY(i*2.4));
  }
  unir(tronco).castShadow=true;
  const brazos=[];
  for(let i=0;i<7;i++){
    const largo=4.5+.42*Math.sin(i*4);
    const partes=[rama([[0,0,0],[1.1,.47,0],[2.4,.28,.4],[3.2,.72,.23],[largo,1,0]],.64,.32),
      new T.SphereGeometry(.51,9,6).translate(largo,1,0)];
    for(let j=0;j<10;j++){
      const u=Math.sin(j*2.4+i),v=Math.cos(j*2.4+i),h=2.1+1.8*Math.sin(j*7+i)**2;
      partes.push(rama([[largo,1,0],[largo+.48*u,1.8,.6*v],
        [largo+u*.89,1+h*.72,v],[largo+.95*u,1+h,1.7*v]],.085,.006,5));
    }
    if(i===5){
      for(const lado of [-1,1]){
        partes.push(rama([[3,.65,.2],[3.67,.98,lado*.43],[3.93,1.56,lado*.68],[4,2.1,lado*.81]],.21,.04));
      }
    }
    const brazo=unir(partes);
    if(i===5)brazo.add(autoSauce());
    brazo.position.y=4.45+.22*Math.sin(i);
    brazo.rotation.order='YXZ';
    brazos.push(brazo);
  }
  let t=0,inicio=-10,activo=-1,rumbo=0;
  return (dt,p)=>{
    t+=dt;
    const x=p.x-arbol.position.x,z=p.z-arbol.position.z;
    const distancia=Math.hypot(x,z);
    if(distancia>70)return;
    if(t-inicio>3.1&&distancia<6.4&&p.y<5){
      inicio=t;
      const angulo=Math.atan2(-z,x);
      activo=(Math.round(angulo*7/(2*Math.PI))+7)%7;
      const base=activo*2*Math.PI/7;
      rumbo=Math.atan2(Math.sin(angulo-base),Math.cos(angulo-base));
    }
    const fase=t-inicio;
    const paso=(a,b)=>T.MathUtils.smoothstep(fase,a,b);
    const levantar=paso(0,.72)-paso(.72,1.04);
    const golpe=paso(.72,1.04)-paso(1.18,2.35);
    brazos.forEach((brazo,i)=>{
      const ataca=i===activo;
      const reposo=.25+.24*Math.sin(i*4)+.115*Math.sin(t*1.4+i);
      brazo.rotation.y=i*2*Math.PI/7+.07*Math.sin(t+i)+(ataca?rumbo*(paso(0,.7)-paso(1.2,2.35)):0);
      brazo.rotation.z=ataca?reposo*(1-golpe)+.58*levantar-.99*golpe:reposo;
    });
  };
}
