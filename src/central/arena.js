import * as T from 'three';
import {crearAutomata} from './automata.js';
import {escalaRobot} from './escala.js';

export function crearArena(entorno){
  const escena=new T.Scene();
  escena.environment=entorno;escena.environmentIntensity=.65;
  escena.background=new T.Color(0x07152b);escena.fog=new T.FogExp2(0x0e2142,.033);
  const camara=new T.PerspectiveCamera(56,1,.04,110);
  const luz=new T.DirectionalLight(0xffecd8,2.6);
  luz.position.set(-5,14,6);
  const contra=new T.DirectionalLight(0x59dfff,2.2);contra.position.set(2,5,-7);
  escena.add(luz,contra,new T.HemisphereLight(0xc1eaff,0x606db8,1.45));
  const robot=crearAutomata();robot.raiz.scale.setScalar(escalaRobot);escena.add(robot.raiz);
  const p=robot.raiz.position;
  const plano=(color,opacity=1)=>new T.MeshBasicMaterial({color,transparent:opacity<1,opacity,depthWrite:opacity===1,side:T.DoubleSide});
  const metal=color=>new T.MeshStandardMaterial({color,metalness:.52,roughness:.4});
  const turquesa=plano(0x56ffeb),rojo=plano(0xff375d),blanco=plano(0xffecbc),oscuro=metal(0x192f4b);
  function pieza(grupo,geo,mat,x=0,y=0,z=0){
    const m=new T.Mesh(geo,mat);m.position.set(x,y,z);grupo.add(m);return m;
  }
  function aro(r,grosor,mat,y){
    const m=pieza(escena,new T.RingGeometry(r-grosor,r,96),mat,0,y);m.rotation.x=-Math.PI/2;return m;
  }
  pieza(escena,new T.CylinderGeometry(15,14,1,96),metal(0x23405b),0,-.5);
  const rejilla=new T.GridHelper(30,30,0x63dbf2,0x387088);
  rejilla.position.y=.009;escena.add(rejilla);
  for(const r of [4,9,14.6,15])aro(r,r>14?.09:.035,r>14?turquesa:plano(0x61cbdc,.46),.016);
  const torre=new T.BoxGeometry(1,1,1),luminaria=plano(0x37cbff,.72);
  for(let i=0;i<72;i++){
    const a=i*Math.PI/36,r=19+i%5*2.4,h=6+Math.sin(i*23)*5+i%12;
    const x=Math.sin(a)*r,z=Math.cos(a)*r;
    pieza(escena,torre,oscuro,x,h/2-4,z).scale.set(1.8,h+8,1.8);
    pieza(escena,torre,i%7?luminaria:rojo,x,h+.045,z).scale.set(1.81,.09,1.81);
    pieza(escena,torre,luminaria,x*.945,h/2,z*.945).scale.set(.07,h,.07);
  }
  const sombra=aro(.69,.69,plano(0x020918,.55),.022);
  const escudo=pieza(escena,new T.IcosahedronGeometry(1.19,1),plano(0x49ffec,.15));
  escudo.add(new T.LineSegments(new T.EdgesGeometry(escudo.geometry),new T.LineBasicMaterial({color:0x7bffff,transparent:true,opacity:.7})));
  const enemigo=new T.Group();escena.add(enemigo);
  const nucleo=pieza(enemigo,new T.OctahedronGeometry(.62),metal(0x940f50));
  const ojo=pieza(enemigo,new T.SphereGeometry(.21,16,12),rojo,0,0,.42);
  pieza(enemigo,new T.TorusGeometry(.32,.033,8,32),blanco,0,0,.43);
  const petalos=new T.Group();enemigo.add(petalos);
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3;
    const ala=pieza(petalos,new T.ConeGeometry(.23,.86,4),oscuro,-Math.sin(a)*.84,Math.cos(a)*.84);
    ala.rotation.z=a;
    pieza(petalos,torre,rojo,ala.position.x,ala.position.y,.16).scale.set(.14,.14,.12);
  }
  const botin=pieza(escena,new T.OctahedronGeometry(.46),turquesa);
  botin.add(new T.Mesh(new T.OctahedronGeometry(.66),new T.MeshBasicMaterial({color:0xffdd74,wireframe:true})));
  const peligro=aro(1.95,.09,rojo,.038),zona=aro(1.86,1.86,plano(0xff235c,.24),.031);
  const disparo=pieza(escena,torre,turquesa),onda=aro(1,.08,plano(0x94fff5,.85),.04);
  const fin=new T.Vector3(),mano=new T.Vector3();
  let pulso=0;
  function atacar(corto,acierta){
    pulso=.14;onda.visible=corto;disparo.visible=!corto;
    if(acierta)fin.copy(enemigo.position);else camara.getWorldDirection(fin).multiplyScalar(30).add(camara.position);
  }
  function dibujar(render,c,piloto,dt,vel,objetivo){
    const t=c.tiempo,giro=piloto.vista.giro;
    enemigo.scale.setScalar(.92+c.ronda*.09);
    const estado=piloto.estado;
    Object.assign(estado,{mirada:enemigo.position,construye:true,impulsoBrazo:pulso/.14,energia:c.energia});
    estado.mejoras={bateria:true,refuerzo:c.niveles[0]===2,blindaje:c.niveles[0],brazo:c.niveles[1],motor:c.niveles[2],piernas:c.niveles[2]};
    robot.animar(t,dt,vel,estado.aire,false,estado);
    sombra.position.set(p.x,.022,p.z);
    escudo.visible=c.escudo;escudo.position.copy(p);escudo.position.y+=.94;escudo.rotation.y=t;
    enemigo.visible=c.enemigo>0;enemigo.lookAt(p.x,enemigo.position.y,p.z);
    nucleo.rotation.y=t*2;petalos.rotation.z=t*(c.ataque<1?4:.6);
    ojo.material=c.ataque<1?blanco:rojo;
    nucleo.material.emissive.setHex(c.golpe>0?0xffffff:0x390721);
    botin.visible=c.fase==='recoger';botin.position.copy(enemigo.position);botin.position.y=1+.16*Math.sin(t*3);botin.rotation.y=t*2;
    peligro.visible=zona.visible=!!objetivo&&enemigo.visible;
    if(objetivo){
      peligro.position.set(objetivo.x,.038,objetivo.z);zona.position.set(objetivo.x,.031,objetivo.z);
      zona.material.opacity=.18+.14*Math.sin(t*21);
    }
    const el=T.MathUtils.clamp(piloto.vista.elevacion,-.08,.97);
    camara.aspect=innerWidth/innerHeight;camara.updateProjectionMatrix();
    camara.position.set(p.x+5*Math.sin(giro)*Math.cos(el),p.y+2.12+5*Math.sin(el),p.z+5*Math.cos(giro)*Math.cos(el));
    camara.lookAt(p.x,p.y+2.12,p.z);camara.updateMatrixWorld();
    pulso=Math.max(0,pulso-dt);
    if(!pulso)onda.visible=disparo.visible=false;
    if(onda.visible){onda.position.set(p.x,p.y+.2,p.z);onda.scale.setScalar(3-18*pulso);}
    if(disparo.visible){
      robot.puntas[0].getWorldPosition(mano);
      disparo.position.lerpVectors(mano,fin,.5);disparo.lookAt(fin);
      disparo.scale.set(.055,.055,mano.distanceTo(fin));
    }
    render.render(escena,camara);
  }
  return {dibujar,atacar,p,enemigo:enemigo.position,camara,robot};
}
