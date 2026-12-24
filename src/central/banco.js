import {alturaRobot,radioRobot} from './escala.js';
import R from './vendor/rapier.js';
await R.init();

import {planos} from './materiales.js';
export {planos};

export function crearBanco(){
  const mundo=new R.World({x:0,y:-12,z:0});
  mundo.createCollider(R.ColliderDesc.cuboid(500,.5,500).setTranslation(0,-.5,0));
  const piezas=[];
  const ejes=['x','y','z'];
  let resto=0;
  function crear(tipo,pos){
    const cuerpo=mundo.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(pos.x,pos.y,pos.z).setCcdEnabled(true));
    const forma=R.ColliderDesc.cuboid(...planos[tipo].medidas.map(v=>v/2));
    mundo.createCollider(forma.setFriction(.86).setRestitution(.13),cuerpo);
    const pieza={tipo,cuerpo,fija:false};
    piezas.push(pieza);
    return pieza;
  }
  function soltarEje(pieza){
    if(!pieza.pivote) return;
    mundo.removeRigidBody(pieza.pivote);
    pieza.pivote=null;
  }
  function bisagra(pieza){
    const r=pieza.cuerpo.rotation(),v=pieza.cuerpo.translation();
    const l=planos[pieza.tipo].medidas[0]/2;
    const x=v.x-l*(1-2*(r.y*r.y+r.z*r.z));
    const y=v.y-l*2*(r.x*r.y+r.z*r.w);
    const z=v.z-l*2*(r.x*r.z-r.y*r.w);
    pieza.pivote=mundo.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(x,y,z).setRotation(r));
    const junta=R.JointData.revolute({x:0,y:0,z:0},{x:-l,y:0,z:0},{x:0,y:1,z:0});
    mundo.createImpulseJoint(junta,pieza.pivote,pieza.cuerpo,true);
    pieza.cuerpo.setAngularDamping(1.25);
    pieza.cuerpo.setAngvel({x:0,y:2,z:0},true);
  }
  function quitar(pieza){
    soltarEje(pieza);
    const i=piezas.indexOf(pieza);
    if(i<0) return;
    mundo.removeRigidBody(pieza.cuerpo);
    piezas.splice(i,1);
  }
  function tomar(pieza){
    soltarEje(pieza);
    pieza.cuerpo.setEnabled(false);
    pieza.fija=false;
  }
  function colocar(pieza,pos,rot,fija,vel={x:0,y:0,z:0}){
    const b=pieza.cuerpo;
    pieza.fija=fija;
    b.setBodyType(fija?R.RigidBodyType.Fixed:R.RigidBodyType.Dynamic,true);
    b.setTranslation(pos,true); b.setRotation(rot,true);
    b.setEnabled(true);
    b.setLinvel(vel,true); b.setAngvel({x:0,y:0,z:0},true);
    b.wakeUp();
  }
  function paso(dt,antes){
    resto+=Math.min(dt,.1);
    while(resto>=1/60){antes?.(1/60);mundo.step();resto-=1/60;}
  }
  function obstruccion(pos,mitad,robot,ignorar=null){
    if(pos.y<mitad.y-.001) return 'Por debajo del suelo';
    if(Math.abs(robot.x-pos.x)<mitad.x+radioRobot && Math.abs(robot.z-pos.z)<mitad.z+radioRobot &&
      robot.y<pos.y+mitad.y && robot.y+alturaRobot>pos.y-mitad.y) return 'Retrocede para dejar espacio al robot';
    return piezas.some(p=>p!==ignorar&&p.cuerpo.isEnabled() && ejes.every(k=>
      Math.abs(p.centro[k]-pos[k])<mitad[k]+p.mitad[k]-.015))?'Otra pieza ocupa esa posición':'';
  }
  function libre(pos,mitad,robot,ignorar=null){
    return !obstruccion(pos,mitad,robot,ignorar);
  }
  // El plano busca una cara libre, primero en las piezas ya ancladas.
  function encaje(centro,mitad,robot){
    const fijas=piezas.filter(p=>p.fija);
    let mejor=null,dist=2.4;
    for(const p of fijas){
      for(const eje of ejes) for(const lado of [-1,1]){
        const pos={...p.centro};
        pos[eje]+=lado*(p.mitad[eje]+mitad[eje]);
        const d=Math.hypot(...ejes.map(k=>pos[k]-centro[k]));
        if(d<dist&&libre(pos,mitad,robot)){mejor=pos;dist=d;}
      }
    }
    if(mejor) return mejor;
    const pos={...centro};
    for(const k of ['x','z']) pos[k]=Math.round(pos[k]*4)/4;
    pos.y=mitad.y+Math.max(0,Math.round((pos.y-mitad.y)*4)/4);
    return libre(pos,mitad,robot)?pos:null;
  }
  return {mundo,bisagra,piezas,crear,quitar,tomar,colocar,paso,encaje,libre,obstruccion};
}
