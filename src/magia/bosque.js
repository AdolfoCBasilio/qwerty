import * as T from 'three';
import {terreno,senda,agua,enGuarida} from './terreno.js';
import {serrania,tierras,borde} from './paisaje.js';

const enCampo=(x,z)=>((x-48)/23)**2+((z-57)/28)**2<1.15;
const enCastillo=(x,z)=>x>-26&&x<25&&z>-27&&z<53&&!(z>27&&Math.abs(x)>7);

// Peñasco irregular con caras rotas; el musgo crece solo en lo que mira al cielo.
function penasco(semilla){
  const g=new T.IcosahedronGeometry(1,3),p=g.attributes.position,v=new T.Vector3();
  const planos=Array.from({length:13},(_,i)=>{
    const a=i*2.4+semilla,y=1-(i+.5)/6.5,r=Math.sqrt(1-y*y);
    return [new T.Vector3(Math.cos(a)*r,y,Math.sin(a)*r),.52+.3*Math.abs(Math.sin(i*7.3+semilla*3))];
  });
  for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i);
    for(const [n,d] of planos){const e=v.dot(n)-d;if(e>0)v.addScaledVector(n,-e*.93);}
    v.multiplyScalar(1+.05*Math.sin(v.x*9+semilla)*Math.sin(v.y*11)*Math.sin(v.z*8));
    p.setXYZ(i,v.x,v.y,v.z);
  }
  g.computeVertexNormals();
  return g;
}

export function rocas(scene,muros,ruido,azar){
  const m=new T.MeshStandardMaterial({roughness:.96,envMapIntensity:.6});
  m.onBeforeCompile=s=>{
    s.uniforms.ruidoP={value:ruido};
    s.vertexShader='varying vec3 vMonte,vCara;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvMonte=(instanceMatrix*vec4(position,1.)).xyz;vCara=mat3(instanceMatrix)*normal;');
    s.fragmentShader='uniform sampler2D ruidoP;varying vec3 vMonte,vCara;\n'+tierras+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 n=normalize(vCara);float q=texture2D(ruidoP,vMonte.xz*.09+vMonte.y*.05).r;
      vec3 piedra=roca(ruidoP,vMonte*vec3(2.2,3.,2.2));
      piedra*=.8+.7*texture2D(ruidoP,vec2(vMonte.x+vMonte.z,vMonte.y)*.42).r;
      diffuseColor.rgb=mix(piedra,hierba(ruidoP,vMonte.xz)*1.1,smoothstep(.8,.98,n.y+(q-.5)*.9)*step(-5.,vMonte.y));`);
  };
  const listas=[[],[],[]],o=new T.Object3D();
  function poner(x,y,z,w,h,d,solida){
    o.position.set(x,y,z);o.rotation.set((azar()-.5)*.35,azar()*6.28,(azar()-.5)*.35);o.scale.set(w,h,d);o.updateMatrix();
    const cual=Math.floor(azar()*3);
    if(enGuarida(x,z))return;
    listas[cual].push(o.matrix.clone());
    if(solida)muros.push({x,z,w:w*.62,d:d*.62,base:y-h,alto:y+h*.72});
  }
  // Risco bajo el castillo y las orillas del lago.
  for(let i=0;i<1300;i++){
    const x=-46+azar()*92,z=-72+azar()*142,y=terreno(x,z);
    if(y>-1.3||y<agua-1||senda(x,z)<3.2||Math.abs(x)<4.2&&z>24||Math.abs(z-16)<3.4&&x>20||Math.abs(z-11)<3.4&&x>20||Math.abs(z-12)<4&&x<-30)continue;
    const cerca=Math.abs(x)<34&&z>-34&&z<34;
    if(!cerca&&azar()<.72)continue;
    const g=cerca?2+azar()*2.3:.6+azar()*1.5;
    poner(x,y-.35*g,z,g,g*(1+azar()*.9),g);
  }
  // Afloramientos en los prados, agrupados como en las tierras altas.
  for(let i=0;i<34;i++){
    const cx=-90+azar()*180,cz=-90+azar()*180;
    for(let j=0;j<7;j++){
      const x=cx+(azar()-.5)*9,z=cz+(azar()-.5)*9,y=terreno(x,z),g=.35+azar()**2*2.1;
      if(y<-.6||senda(x,z)<2.6+g||enCampo(x,z)||enCastillo(x,z)||x>30&&x<56&&z>-19&&z<30||Math.hypot(x-61,z+36)<9||z<-58&&x>-16&&x<24||x>47&&x<80&&z<-42&&z>-79)continue;
      poner(x,y-.12*g,z,g*1.25,g*.72,g,g>.9);
    }
  }
  listas.forEach((lista,i)=>{
    const lote=new T.InstancedMesh(penasco(i*1.7+.4),m,lista.length);
    lista.forEach((mat,j)=>lote.setMatrixAt(j,mat));
    lote.castShadow=lote.receiveShadow=true;scene.add(lote);
  });
}

// Miles de árboles lejanos como siluetas: dan escala sin pesar.
export function bosqueLejano(scene,pino,movil,azar){
  const cruz=ancho=>{
    const g=new T.BufferGeometry(),p=[],u=[],n=[];
    for(const a of [0,Math.PI/2]){
      const c=Math.cos(a)*ancho,s=Math.sin(a)*ancho;
      for(const [i,j] of [[-1,0],[1,0],[1,1],[-1,0],[1,1],[-1,1]]){p.push(i*c,j,i*s);u.push((i+1)/2,j);n.push(0,1,0);}
    }
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));
    g.setAttribute('normal',new T.Float32BufferAttribute(n,3));return g;
  };
  // Copa redonda pintada con manchas de hoja.
  const l=document.createElement('canvas');l.width=l.height=128;
  const c=l.getContext('2d');
  c.strokeStyle='#4a4038';c.lineWidth=5;c.beginPath();c.moveTo(64,128);c.lineTo(64,70);c.stroke();
  for(let i=0;i<620;i++){
    const a=azar()*6.28,r=Math.sqrt(azar())*46,y=54+Math.sin(a)*r*.98,k=105+(1-y/110)*105+azar()*45|0;
    c.fillStyle=`rgb(${k},${k},${k})`;c.beginPath();c.arc(64+Math.cos(a)*r*(.78+.3*Math.sin(a*3)),y,2+azar()*4.6,0,7);c.fill();
  }
  const copa=new T.CanvasTexture(l);copa.colorSpace=T.SRGBColorSpace;
  const tipos=[
    [cruz(.24),pino.silueta,['#3d4a2c','#4c5a34','#35432c','#59602f']],
    [cruz(.5),copa,['#8c5a22','#a8762c','#7d3f1e','#6f7032','#5a6630','#98431f']]
  ];
  const o=new T.Object3D(),color=new T.Color();
  tipos.forEach(([g,map,tonos],k)=>{
    const total=(k?1500:4300)*(movil?.5:1)|0;
    const lote=new T.InstancedMesh(g,new T.MeshLambertMaterial({map,alphaTest:.3,side:T.DoubleSide}),total);
    let n=0;
    for(let i=0;i<total*9&&n<total;i++){
      const a=azar()*6.28,r=borde+3+azar()**1.4*300,x=Math.cos(a)*r*1.06,z=Math.sin(a)*r*1.06;
      if(Math.max(Math.abs(x),Math.abs(z))<borde+1)continue;
      const y=serrania(x,z);
      // Manchones de bosque separados por claros.
      const mancha=Math.sin(x*.031+Math.sin(z*.019)*2)+Math.sin(z*.036+x*.011);
      if(y<agua+1.2||y>74||mancha<(k?-.1:-.35)+azar()*.6)continue;
      if(Math.abs(serrania(x+3,z)-y)>4.6)continue;
      const h=(k?5+azar()*5:8+azar()*9);
      o.position.set(x,y-.4,z);o.rotation.y=azar()*3.14;o.scale.set(h,h,h);o.updateMatrix();
      lote.setMatrixAt(n,o.matrix);
      lote.setColorAt(n++,color.set(tonos[azar()*tonos.length|0]).multiplyScalar(1.1+azar()*.6));
    }
    lote.count=n;scene.add(lote);
  });
}
