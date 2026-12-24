import * as T from 'three';
import {horario,maestros} from './academia.js';

export function vida(escena){
  // Una sola malla instanciada para los cuerpos y accesorios de todos los residentes.
  const geo=new T.SphereGeometry(1,10,8);
  const figuras=new T.InstancedMesh(geo,new T.MeshStandardMaterial({roughness:.8}),128);
  figuras.frustumCulled=false;
  escena.add(figuras);
  const o=new T.Object3D(),color=new T.Color();
  let n=0;
  function parte(c,x,y,z,w,h,d,angulo=0){
    o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.y=angulo;o.updateMatrix();
    figuras.setMatrixAt(n,o.matrix);figuras.setColorAt(n++,color.set(c));
  }
  function persona(x,z,a,c,adulto,paso){
    const h=adulto?1.1:.93,dx=Math.cos(a),dz=-Math.sin(a);
    const piel=adulto?'#d59776':'#b77551';
    const lado=(u,v)=>[x+u*dx-v*dz,z+u*dz+v*dx];
    function forma(m,u,y,v,w,l,d){
      const [xx,zz]=lado(u,v);
      parte(m,xx,y*h,zz,w,l*h,d,a);
    }
    for(const s of [-1,1]){
      forma('#392538',s*.108,.22,s*paso,.08,.22,.105);
      forma(c,s*.22,1,-s*paso*.42,.085,.31,.09);
      forma(piel,s*.22,.74,-s*paso,.065,.086,.07);
    }
    forma(c,0,.72,0,.265,.51,.205);
    forma(c,0,1.09,0,.24,.29,.18);
    forma('#efb65c',0,1.31,0,.185,.073,.178);
    forma(piel,0,1.51,0,.177,.205,.177);
    forma(adulto?'#dad1c1':'#352234',0,1.61,-.035,.2,.146,.204);
    for(const s of [-1,1])forma('#281c29',s*.069,1.53,.16,.014,.022,.014);
  }
  const grupos={
    Noche:[[-4,5],[4,14],[-2,18],[2,22]],
    Desayuno:[[-16,6],[-16,14],[-12,9],[-12,12]],
    Clases:[[1,8],[2,12],[6,11],[43,-6]],
    Paseo:[[-4,22],[5,22],[1,27],[-1,33]],
    Cena:[[-16,13],[-16,5],[-12,10],[-12,14]]
  };
  const rutas=[[-12,11],[-3,11],[3,11],[8,11]];
  return (hora,t,p)=>{
    n=0;
    maestros.forEach(({x,z},i)=>{
      const a=Math.hypot(x-p.x,z-p.z)<5?Math.atan2(p.x-x,p.z-z):-.8;
      // Dejar espacio al alumno que llega de frente al puesto.
      const lateral=i?-.52:.77;
      persona(x+lateral,z,a,i?'#286256':'#563477',true,0);
      parte('#ffd171',x+lateral,2.34+.08*Math.sin(t*2),z,.085,.18,.085,t);
    });
    const periodo=horario(hora);
    grupos[periodo].forEach(([x,z],i)=>{
      const paseando=periodo==='Paseo'||periodo==='Noche';
      const u=paseando?1.35*Math.sin(t+i):0;
      const a=paseando?(Math.cos(t+i)>0?0:Math.PI):Math.atan2(4-x,10-z);
      persona(x,z+u,a,i%2?'#273959':'#77283b',false,paseando?.145*Math.sin(t*6+i):0);
    });
    rutas.forEach(([x,z],i)=>{
      const u=Math.sin(t*.29+i*1.57);
      persona(x+u*2.5,z+i*.46,Math.cos(t*.29+i*1.57)>0?1.57:-1.57,'#24364c',false,.12*Math.sin(t*6+i));
    });
    figuras.count=n;
    figuras.instanceMatrix.needsUpdate=true;
    figuras.instanceColor.needsUpdate=true;
  };
}
