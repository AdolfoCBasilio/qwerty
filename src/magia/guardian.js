import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {estadoSombra} from './magiaActiva.js';

const V=T.Vector3;
function destello(color,tamano){
  const lienzo=document.createElement('canvas');
  lienzo.width=lienzo.height=64;
  const ctx=lienzo.getContext('2d'),g=ctx.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'white');g.addColorStop(.32,'#ffffff66');g.addColorStop(1,'#ffffff00');
  ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
  const luz=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(lienzo),color,blending:T.AdditiveBlending,depthWrite:false}));
  luz.scale.setScalar(tamano);
  return luz;
}
export {destello};

function venado(){
  const raiz=new T.Group(),partes=[],patas=[];
  const luz=new T.MeshBasicMaterial({color:0xb9faff,transparent:true,opacity:.84,depthWrite:false});
  function oval(x,y,z,w,h,d,a=0){
    partes.push(new T.SphereGeometry(1,14,10).scale(w,h,d).rotateX(a).translate(x,y,z));
  }
  function vara(a,b,r){
    partes.push(new T.TubeGeometry(new T.LineCurve3(new V(...a),new V(...b)),1,r,6));
  }
  oval(0,0,0,.31,.39,.95);
  oval(0,.39,-.74,.23,.68,.27,-.42);
  oval(0,.95,-1.04,.22,.25,.33);
  oval(0,.86,-1.31,.15,.14,.23);
  oval(0,.17,.91,.12,.13,.24,-.7);
  for(const s of [-1,1]){
    oval(s*.23,1.13,-.96,.09,.12,.22,.65);
    let inicio=[s*.1,1.11,-1];
    for(let i=1;i<=4;i++){
      const b=[s*(.14+i*.16),1.14+i*.2,-1+i*.095];
      vara(inicio,b,.058-i*.008);
      if(i<4)vara(b,[b[0]-s*.06,b[1]+.32,b[2]-.19],.025);
      inicio=b;
    }
    for(const par of [-1,1]){
      const pierna=new T.Group();
      pierna.position.set(.18*s,-.12,.6*par);
      const muslo=new T.Mesh(new T.SphereGeometry(1,9,7).scale(.115,.39,.15),luz);
      muslo.position.y=-.25;
      const cana=new T.Mesh(new T.CylinderGeometry(.067,.036,.65,8),luz);
      cana.position.set(0,-.85,-.11*par);cana.rotation.x=par*.33;
      pierna.add(muslo,cana);raiz.add(pierna);patas.push(pierna);
    }
  }
  raiz.add(new T.Mesh(mergeGeometries(partes),luz),destello(0x53dbff,4.5));
  return {raiz,animar(t){
    patas.forEach((p,i)=>p.rotation.x=Math.sin(t*9+i*.85)*.87);
    const escala=Math.min(1,t*3.5,Math.max(0,4-t));
    raiz.scale.setScalar(escala*1.25);
    luz.opacity=.82*escala;
  }};
}

export function guardian(scene){
  const ciervo=venado(),origen=new V(),destino=new V(),rumbo=new V();
  const estela=new T.BufferGeometry(),puntos=new Float32Array(360);
  estela.setAttribute('position',new T.BufferAttribute(puntos,3));
  const polvo=new T.Points(estela,new T.PointsMaterial({color:0xa4faff,size:.087,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  polvo.frustumCulled=false;
  scene.add(ciervo.raiz,polvo);
  const sombras=[[-27,9,26],[64,7,-48],[26,11,-23]].map(([x,y,z])=>{
    const figura=new T.Group(),tela=new T.MeshStandardMaterial({color:0x17132a,transparent:true,side:T.DoubleSide});
    const capa=new T.Mesh(new T.CylinderGeometry(.29,.68,1.9,12,1,true),tela);
    const capucha=new T.Mesh(new T.SphereGeometry(.41,12,10),tela);
    capucha.position.y=1;
    figura.add(capa,capucha);
    for(let i=0;i<9;i++){
      const jiron=new T.Mesh(new T.ConeGeometry(.19,1+i%3*.4,5),tela);
      jiron.rotation.x=Math.PI+.25;jiron.position.set(.52*Math.sin(i*2.4),-1.28,.52*Math.cos(i*2.4));
      figura.add(jiron);
    }
    scene.add(figura);
    return {figura,tela,base:new V(x,y,z),sigue:false,ausente:0};
  });
  let edad=5;
  const lateral=new V(),tangente=new V();
  function invocar(p,giro,punta){
    edad=0;punta.getWorldPosition(origen);
    destino.copy(p).add(new V(-14*Math.sin(giro),2,-14*Math.cos(giro)));
    let menor=Infinity;
    for(const s of sombras){
      if(s.ausente)continue;
      const d=s.figura.position.distanceTo(p);
      if(estadoSombra(s.sigue,false,d,true)==='disolver'){
        if(d<menor){destino.copy(s.figura.position);menor=d;}
        s.sigue=false;s.ausente=35;
      }
    }
    ciervo.raiz.position.copy(origen);
    lateral.set(Math.cos(giro),0,-Math.sin(giro)).multiplyScalar(Math.min(3.4,origen.distanceTo(destino)*.42));
    return menor<Infinity;
  }
  function actualizar(p,vuelo,dt,t){
    edad+=dt;
    ciervo.raiz.visible=polvo.visible=edad<4;
    if(edad<4){
      const u=1-Math.exp(-edad*.94);
      ciervo.animar(edad);
      ciervo.raiz.position.lerpVectors(origen,destino,u).addScaledVector(lateral,Math.sin(u*2*Math.PI)*.74);
      tangente.subVectors(destino,origen).addScaledVector(lateral,4.65*Math.cos(u*2*Math.PI));
      ciervo.raiz.rotation.y=Math.atan2(-tangente.x,-tangente.z);
      ciervo.raiz.position.y+=Math.sin(u*Math.PI)*1.45+.12*Math.sin(edad*9);
      for(let i=0;i<120;i++){
        const f=i/120,v=Math.max(0,u-f*.39);
        rumbo.lerpVectors(origen,destino,v).addScaledVector(lateral,Math.sin(v*2*Math.PI)*.74);
        puntos[i*3]=rumbo.x+f*Math.cos(i*13+t*3);
        puntos[i*3+1]=rumbo.y+Math.sin(v*Math.PI)*1.45+f*Math.sin(i*4+t);
        puntos[i*3+2]=rumbo.z+f*Math.sin(i*7+t*3);
      }
      estela.attributes.position.needsUpdate=true;
      polvo.material.opacity=Math.min(1,4-edad);
    }
    let alerta=false;
    for(const s of sombras){
      const q=s.figura.position;
      if(s.ausente>0){
        s.ausente=Math.max(0,s.ausente-dt);
        s.tela.opacity=Math.max(0,s.ausente-34);
        s.figura.visible=s.ausente>34;
        if(s.figura.visible)q.y+=dt*1.2;
        continue;
      }
      s.figura.visible=true;s.tela.opacity=.92;
      if(!s.sigue)q.copy(s.base).add(rumbo.set(4*Math.sin(t*.32),Math.cos(t*1.2),4*Math.cos(t*.32)));
      s.sigue=estadoSombra(s.sigue,vuelo,q.distanceTo(p),false)==='seguir';
      if(s.sigue){
        alerta=true;
        rumbo.copy(p);rumbo.y+=2;
        rumbo.sub(q);
        q.addScaledVector(rumbo.normalize(),Math.min(10*dt,Math.max(0,q.distanceTo(p)-3)));
      }
      s.figura.rotation.set(.23*Math.sin(t),t*.48,.12*Math.sin(t*2));
    }
    return alerta;
  }
  return {invocar,actualizar};
}
