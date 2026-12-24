import {depositos,recursos} from './recursos.js';
import * as T from 'three';
import {cristales,nodos} from './sector.js';

export function paisaje(scene){
  const caja=new T.BoxGeometry(), roca=new T.DodecahedronGeometry(1),
    tronco=new T.CylinderGeometry(.65,1,1,7), gema=new T.OctahedronGeometry();
  const materiales=new Map();
  function material(color){
    if(!materiales.has(color))materiales.set(color,color[0]==='!'
      ?new T.MeshBasicMaterial({color:color.slice(1)})
      :new T.MeshStandardMaterial({color,flatShading:true}));
    return materiales.get(color);
  }
  function objeto(geo,c,x,y,z,w,h,d){
    const m=new T.Mesh(geo,material(c));
    m.position.set(x,y,z);
    m.scale.set(w,h,d);
    scene.add(m);
    return m;
  }
  const bloque=(...args)=>objeto(caja,...args);
  const acero='#263b50',oro='!#ffbd4c',luz='!#67ffed';
  scene.background=new T.Color('#afe9eb');
  scene.fog=new T.FogExp2('#9adadf',.031);
  const sol=new T.DirectionalLight('#ffedc0',2.1);
  sol.position.set(-9,14,6);
  scene.add(sol,new T.HemisphereLight('#caffff','#477183',1.55));

  // Agrupar la vegetación por geometría y color para dibujar el bosque en pocos lotes.
  let seed=41;
  const azar=()=>((seed=seed*16807%2147483647)/2147483647);
  const lotes=new Map();
  function planta(geo,c,x,y,z,w,h,d,giro=0){
    const id=geo.uuid+c;
    if(!lotes.has(id))lotes.set(id,{geo,c,matrices:[]});
    const m=new T.Object3D();
    m.position.set(x,y,z);
    m.scale.set(w,h,d);
    m.rotation.set(0,azar()*6,giro);
    m.updateMatrix();
    lotes.get(id).matrices.push(m.matrix);
  }
  for(const lado of [-1,1]){
    const borde=lado===1?2:-10;
    const centro=borde+lado*20;
    bloque('#244657',0,-3,centro,80,5.9,40);
    bloque('#347c70',0,-.12,centro,80,.24,40);
    for(let i=0;i<65;i++){
      const x=azar()*64-32,z=borde+lado*(1+azar()*35);
      if(Math.abs(x)<6&&Math.abs(z)<24)continue;
      const h=4+azar()*9;
      planta(tronco,'#143d49',x,h*.45,z,.055*h,h,.055*h);
      planta(tronco,luz,x,h*.34,z,.054*h,.11,.054*h);
      for(let j=0;j<3;j++)
        planta(roca,['#0f6666','#269e83','#68c98b'][j],x+.55*j,h*(.79+.12*j),z,h*.29,h*.19,h*.26,.2);
      planta(roca,'#205e59',x,0,z,2,.14,1.7);
    }
    for(let i=0;i<680;i++){
      const x=azar()*34-17,z=borde+lado*azar()*25;
      if(Math.abs(x)<2.5)continue;
      const a=.1+azar()*.5;
      if(i%6===0)planta(roca,'#375960',x,0,z,a*1.4,a*.72,a);
      else planta(gema,i%9?'#8adf90':luz,x,a*.33,z,.1,a,.12,azar()-.5);
    }
    for(let i=-15;i<=15;i++)
      planta(roca,'#244657',i*1.6,-2.2,borde,1.3,2.1,1.2);
    for(let i=0;i<5;i++)bloque('#577d7b',0,.009,borde+lado*(1+i*2),3.5,.02,1.88);
    for(const x of [-2,2]){
      bloque(acero,x,.48,borde+lado*.36,.38,1,.48);
      bloque(oro,x,1,borde+lado*.36,.4,.11,.5);
    }
  }
  for(let i=0;i<30;i++)planta(roca,'#366072',azar()*100-50,0,-38-azar()*14,8,5+azar()*22,8);
  for(const {geo,c,matrices} of lotes.values()){
    const grupo=new T.InstancedMesh(geo,material(c),matrices.length);
    matrices.forEach((m,i)=>grupo.setMatrixAt(i,m));
    scene.add(grupo);
  }
  bloque('!#00aacb',0,-1.8,-4,100,.1,12);
  const corrientes=Array.from({length:60},()=>bloque(luz,azar()*60-30,-1.73,-9.8+azar()*11.6,1+azar()*6,.02,.045));
  const motas=new T.BufferGeometry();
  motas.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:540},(_,i)=>i%3===1?azar()*8:azar()*40-20),3));
  const polvo=new T.Points(motas,new T.PointsMaterial({color:0xffef95,size:.052}));
  scene.add(polvo);

  const piezas=[...cristales,...depositos].map(([x,z,tipo=0])=>{
    objeto(tronco,acero,x,.09,z,.61,.18,.61);
    return objeto([gema,roca,caja,gema,roca][tipo],'!'+recursos[tipo][1],x,1,z,.39,tipo?.42:.73,.39);
  });
  const cables=nodos.map(([x,z])=>{
    bloque(acero,x,.76,z,.85,1.52,.85);
    const terminal=bloque(oro,x,1.57,z,.9,.19,.9);
    const linea=bloque(acero,x,.03,-17,.12,.05,6);
    const union=bloque(acero,x/2,.03,-20,3,.05,.12);
    return [terminal,linea,union];
  });
  for(const x of [-4,4]){
    bloque(acero,x,3,-20,1.4,6,2);
    bloque('#96ada8',x,4.8,-20,1.6,2,2.3);
    bloque(luz,x,3,-18.97,.13,5,.1);
    for(let i=0;i<3;i++)bloque(acero,x*1.8,3+i,-5*i-10,2,1,2).rotation.y=i*.6;
  }
  bloque(acero,0,6.2,-20,10,.7,2);
  objeto(new T.TorusGeometry(2.65,.45,8,48),acero,0,2.55,-20,1,1,1);
  const aro=objeto(new T.TorusGeometry(2.6,.105,8,60),oro,0,2.55,-19.55,1,1,1);
  const portal=objeto(new T.CircleGeometry(2.45,48),luz,0,2.55,-20,1,1,1);
  const puente=[0,-4,-8].map(z=>[
    bloque('#506780',0,-.16,z,3.6,.32,3.98),
    ...[-1.72,1.72].map(x=>bloque(luz,x,.01,z,.1,.05,4))
  ]);
  const plano=bloque(luz,0,-.05,0,3.6,.1,4);
  plano.material=plano.material.clone();
  plano.material.transparent=true;
  plano.material.opacity=.38;
  return (s,t,prever,seleccion)=>{
    sol.intensity=1.8+.65*Math.cos(t*.07);
    polvo.position.y=Math.sin(t*.6)*.48;
    corrientes.forEach((m,i)=>m.position.x=((i*13.7+t*(2+i%3))%60)-30);
    piezas.forEach((m,i)=>{
      const extra=i-cristales.length;
      m.visible=extra<0?!(s.recogidos&1<<i):!(s.botin&1<<extra);
      const elegido=(extra<0?0:depositos[extra][2])===seleccion;
      m.scale.y=(extra<0?.73:.42)*(elegido?1.22:1);
      m.position.y=1+.12*Math.sin(t*2+i);
      m.rotation.y=t;
    });
    cables.forEach((lista,i)=>lista.forEach((m,j)=>m.material=material(s.circuitos&1<<i?luz:j?acero:oro)));
    portal.visible=s.circuitos===3;
    aro.material=material(portal.visible?luz:oro);
    puente.forEach((lista,i)=>lista.forEach(m=>m.visible=i<s.tramos));
    plano.visible=prever;
    plano.position.z=-4*s.tramos;
  };
}
