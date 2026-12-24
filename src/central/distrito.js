import * as T from 'three';
import { superficie } from './escena.js';

export function distrito(S,ciudad){
  const grupo=new T.Group();
  S.add(grupo);
  const cemento=superficie('#495566',.8), metal=superficie('#3f556b',.52);
  const naranja=new T.MeshStandardMaterial({color:0xf49a30});
  const luz=new T.MeshBasicMaterial({color:0x7dfaff});
  const estado=new T.MeshBasicMaterial({color:0xff742e});
  cemento.envMapIntensity=.16;
  metal.envMapIntensity=.25;
  const unidad=new T.BoxGeometry();
  function forma(geo,mat,x,y,z){
    const o=new T.Mesh(geo,mat);
    grupo.add(o); o.position.set(x,y,z);
    return o;
  }
  function bloque(mat,x,y,z,w,h,d,solido=false){
    const o=forma(unidad,mat,x,y,z);
    o.scale.set(w,h,d);
    if(solido){
      o.userData.caja={x,z,w:w/2+.45,d:d/2+.45,hw:w/2,hd:d/2,base:y-h/2,techo:y+h/2};
      ciudad.cajas.push(o.userData.caja);
    }
    return o;
  }
  // Dos muelles transitables dejan libre el agua en el centro de la manzana.
  for(const lado of [-1,1]){
    for(let i=-3;i<=3;i++) for(let j=0;j<2;j++){
      bloque(cemento,i*3.7,.142,lado*(5.875+j*4.75),3.7,.21,4.75);
    }
    bloque(metal,lado*11,.14,0,4,.21,7);
    bloque(naranja,0,.25,lado*3.58,18,.02,.12);
    for(let i=-8;i<=8;i+=2) bloque(metal,i,.267,lado*3.58,.84,.015,.13);
    for(let j=0;j<5;j++) bloque(luz,4,.265,4+j*.36,.13,.025,.17);
  }
  // Dos accesos laterales y una claraboya permiten entrar sin activar la puerta.
  for(const s of [-1,1]){
    bloque(cemento,s*4.6,2.5,-6,5.2,4.5,.6,true);
    bloque(cemento,s*7,2.5,-7,.45,4.5,2,true);
    bloque(cemento,s*7,2.5,-11.5,.45,4.5,2,true);
    bloque(metal,s*4.6,4.9,-9.25,5.2,.3,6.5,true);
    bloque(cemento,s*4.6,2.5,-12.4,5.2,4.5,.4,true);
    bloque(luz,s*4.6,4.15,-5.66,4.5,.075,.08);
    bloque(luz,s*4.6,4.68,-9.6,3,.05,.12);
    bloque(metal,s*4.3,.54,-10,3,.58,1.2,true);
    for(const x of [3,4.3,5.6]){
      forma(new T.CylinderGeometry(.44,.44,1.9,16),metal,s*x,1.78,-10);
      forma(new T.CylinderGeometry(.47,.47,.18,16),luz,s*x,2.4,-10);
    }
    for(const x of [3.2,5.9]){
      forma(new T.CylinderGeometry(.25,.25,3.4,16),naranja,s*x,1.95,-5.35);
      for(const y of [.6,3.25]) forma(new T.CylinderGeometry(.33,.33,.14,16),metal,s*x,y,-5.35);
    }
    bloque(metal,s*9.4,.24,0,.8,.12,7);
    for(let j=-3;j<=3;j++) bloque(luz,s*9.4,.31,j,.28,.03,.12);
    for(const z of [-9,7]){
      const x=s*11;
      forma(new T.CylinderGeometry(.19,.29,3,8),metal,x,1.65,z);
      for(let k=-1;k<=1;k++) forma(new T.DodecahedronGeometry(1.4),new T.MeshStandardMaterial({color:0x38935b,flatShading:true}),x+k,3.35+Math.cos(k),z);
    }
  }
  bloque(metal,0,4.5,-6,4,.55,.85,true);
  bloque(estado,0,4.47,-5.54,3.6,.14,.12);
  for(const s of [-1,1]){
    bloque(metal,s*2.08,2.25,-5.62,.27,4.4,.26);
    bloque(estado,s*2.08,2.25,-5.46,.08,4.3,.06);
  }
  const puerta=bloque(metal,0,2.25,-6,4,4,.32,true);
  bloque(estado,4,.28,6,2.6,.06,2.6);
  bloque(metal,4,.32,6,2.22,.06,2.22);
  bloque(estado,4,.36,6,.92,.035,.92);
  const nucleo=forma(new T.OctahedronGeometry(.55),luz,0,1.65,-9.3);
  forma(new T.TorusGeometry(.98,.04,8,32),luz,0,1.6,-9.3);
  const agua=forma(new T.PlaneGeometry(18,7,64,26),new T.MeshStandardMaterial({
    color:0x078f9f,emissive:0x033743,roughness:.18,metalness:.32,transparent:true,opacity:.88
  }),0,.33,0);
  agua.rotation.x=-Math.PI/2;
  const pos=agua.geometry.attributes.position;
  function animar(t,dt,activo,nivel){
    estado.color.setHex(activo?0x4cffb5:0xff742e);

    puerta.position.y=T.MathUtils.damp(puerta.position.y,activo?6.45:2.25,5,dt);
    puerta.userData.caja.base=puerta.position.y-2;
    puerta.userData.caja.techo=puerta.position.y+2;
    nucleo.rotation.y=t;
    nucleo.position.y=1.65+.2*Math.sin(t*2);
    if(nivel<3){
      for(let i=0;i<pos.count;i++) pos.setZ(i,.043*Math.sin(pos.getX(i)*2+t*2)+.035*Math.sin(pos.getY(i)*4-t*3));
      pos.needsUpdate=true;
      agua.geometry.computeVertexNormals();
    }
  }
  return {grupo,puerta:puerta.userData.caja,nucleo,animar};
}
