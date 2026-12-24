import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { crearVehiculo,ejesRuedas,partes } from './vehiculo.js';
import { ejes } from '../controles.js';

function modelo(){
  const raiz=new T.Group();
  const modulos=partes.map(()=>new T.Group());
  raiz.add(...modulos);
  const pintura=color=>new T.MeshStandardMaterial({color,metalness:.32,roughness:.4});
  const azul=pintura(0x144159),goma=pintura(0x1a202a),ambar=pintura(0xf58a18);
  const plata=pintura(0xa0adba),blanco=pintura(0xf3eee1);
  const luz=new T.MeshBasicMaterial({color:0x55ffef});
  const rojo=new T.MeshBasicMaterial({color:0xff3933});
  function poner(g,geo,mat,x,y,z){
    const m=new T.Mesh(geo,mat);m.position.set(x,y,z);g.add(m);return m;
  }
  function caja(g,mat,x,y,z,w,h,d,r=.045){
    return poner(g,new RoundedBoxGeometry(w,h,d,2,r),mat,x,y,z);
  }
  const base=modulos[0];
  caja(base,azul,0,0,0,2,.47,4.2,.15);
  caja(base,goma,0,-.18,0,2.09,.15,4.23);
  caja(base,ambar,0,.26,1.47,1.89,.43,1.24,.14).rotation.x=.13;
  caja(base,azul,0,.23,2.03,1.12,.16,.15);
  for(const s of [-1,1]){
    caja(base,luz,s*.71,.21,2.088,.31,.103,.05);
    caja(base,rojo,s*.72,.08,-2.103,.39,.105,.052);
    caja(base,ambar,s*.97,.25,0,.14,.27,1.65);
    caja(base,blanco,s*.97,.05,0,.09,.11,1.52);
    caja(base,goma,s*.9,.59,.36,.105,.099,1.35);
    for(const z of [-.27,.98]) caja(base,goma,s*.9,.4,z,.11,.42,.11);
  }
  const ruedas=ejesRuedas.map(([x,z],i)=>{
    const eje=modulos[i+1], rueda=new T.Group();
    eje.position.set(x,-.38,z);eje.add(rueda);
    const disco=(mat,r,d,offset)=>poner(rueda,new T.CylinderGeometry(r,r,d,32),mat,offset,0,0).rotation.z=Math.PI/2;
    const s=Math.sign(x);
    disco(goma,.5,.4,0);
    disco(plata,.354,.42,0);
    disco(azul,.29,.45,0);
    disco(ambar,.114,.48,0);
    for(let j=0;j<18;j++){
      const a=j*Math.PI/9;
      caja(rueda,goma,0,.496*Math.cos(a),.496*Math.sin(a),.408,.04,.097,.01).rotation.x=a;
      if(j%3===0) caja(rueda,plata,s*.225,.19*Math.cos(a),.19*Math.sin(a),.025,.17,.06).rotation.x=a;
    }
    return rueda;
  });
  const motor=modulos[5],bateria=modulos[6],silla=modulos[7];
  caja(motor,azul,0,.54,-1.47,1.72,.64,1.1,.12);
  for(let i=-3;i<=3;i++) caja(motor,plata,i*.2,.87,-1.45,.097,.085,.82);
  for(const x of [-.69,.69]) caja(motor,goma,x,.58,-2.03,.24,.25,.29);
  caja(bateria,goma,0,.54,-2.05,.98,.43,.18);
  for(let j=-2;j<=2;j++) caja(bateria,luz,j*.165,.54,-2.145,.105,.19,.024);
  caja(silla,goma,0,.46,-.23,1.18,.27,1.04,.13);
  caja(silla,ambar,0,.99,-.73,1.23,1.46,.22,.105).rotation.x=-.12;
  caja(silla,goma,0,1.14,-.59,1.04,1.12,.21,.1).rotation.x=-.12;
  caja(silla,azul,0,.7,.85,.14,.98,.14);
  poner(silla,new T.TorusGeometry(.36,.047,10,28),goma,0,1.23,.82).rotation.x=-.44;
  const fantasma=new T.MeshBasicMaterial({color:0x00b7c4,transparent:true,opacity:.28,depthWrite:false});
  raiz.traverse(o=>{if(o.isMesh)o.userData.original=o.material;});
  function mostrar(n,previa=true){
    modulos.forEach((g,i)=>{
      g.visible=i<n||(previa&&i===n);
      g.traverse(o=>{if(o.isMesh)o.material=i===n?fantasma:o.userData.original;});
    });
  }
  return {raiz,mostrar,ruedas};
}

export function crearGaraje(grupo,banco,robot,piloto,aviso,audio){
  const {raiz,mostrar,ruedas}=modelo();
  grupo.add(raiz);raiz.visible=false;
  const p=robot.raiz.position;
  const asiento=new T.Vector3(0,.63,-.22),frente=new T.Vector3();
  let n=0,auto=null,conduce=false,enObra=false,rapidez=0;
  function iniciar(){
    if(n===partes.length) return conducir();
    if(!n){
      raiz.position.copy(p).add(new T.Vector3(0,0,4.6));
      raiz.position.y=.89;raiz.rotation.set(0,0,0);
      if(!libre()) return aviso('Busca un espacio despejado delante de la zona de montaje');
    }
    enObra=!enObra;
    raiz.visible=enObra||n>0;mostrar(n,enObra);
  }
  function libre(){
    return !banco.piezas.some(a=>Math.abs(a.centro.x-raiz.position.x)<1.5+a.mitad.x&&
      Math.abs(a.centro.z-raiz.position.z)<2.25+a.mitad.z && a.centro.y-a.mitad.y<2.6);
  }
  function instalar(){
    if(!enObra||n>=partes.length) return false;
    if(!libre()) {aviso('Retira las piezas que ocupan el montaje');return false;}
    mostrar(++n);audio.efecto('soldar');
    if(n===partes.length){
      enObra=false;
      auto=crearVehiculo(banco.mundo,raiz.position,0);
      aviso('Auto listo · Enter para conducir');
    }
    return true;
  }
  function conducir(){
    if(!auto) return;
    if(conduce){
      p.set(-2.35,0,0).applyQuaternion(raiz.quaternion).add(raiz.position);
      p.y=0;
    }else if(p.distanceTo(raiz.position)>7) return aviso('Acércate al auto para conducir');
    conduce=!conduce;
    piloto.limpiar();
    piloto.estado.conduce=conduce;
  }
  function rumbo(){
    frente.set(0,0,1).applyQuaternion(raiz.quaternion);
    return Math.atan2(frente.x,frente.z);
  }
  function paso(dt){
    if(!auto) return;
    const {ix,iz}=ejes(piloto.teclas,piloto.joy,conduce);
    auto.paso(dt,T.MathUtils.clamp(iz,-1,1),T.MathUtils.clamp(-ix,-1,1),!conduce||piloto.teclas.Space);
  }
  function actualizar(){
    if(!auto) return;
    raiz.position.copy(auto.cuerpo.translation());
    raiz.quaternion.copy(auto.cuerpo.rotation());
    const v=auto.cuerpo.linvel();
    rapidez=Math.hypot(v.x,v.z);
    if(raiz.position.y < -2 || Math.abs(raiz.position.x)>475 || Math.abs(raiz.position.z)>475) enderezar();
    ruedas.forEach((rueda,i)=>{
      rueda.parent.position.y=.02-auto.motor.wheelSuspensionLength(i);
      rueda.parent.rotation.y=auto.motor.wheelSteering(i);
      rueda.rotation.x=auto.motor.wheelRotation(i);
    });
    if(conduce){
      p.copy(asiento).applyQuaternion(raiz.quaternion).add(raiz.position);
      robot.raiz.rotation.y=rumbo();
    }
  }
  function enderezar(){
    if(!auto)return;
    const {x,z}=auto.cuerpo.translation();
    auto.quitar();
    auto=crearVehiculo(banco.mundo,{x:T.MathUtils.clamp(x,-468,468),z:T.MathUtils.clamp(z,-468,468)},rumbo());
  }
  function datos(){
    return {n,enObra,x:raiz.position.x,z:raiz.position.z,angulo:rumbo()};
  }
  function cargar(d){
    auto?.quitar();auto=null;
    n=d.n;enObra=(d.enObra??(n>0))&&n<partes.length;
    raiz.position.set(d.x,.89,d.z);raiz.rotation.set(0,d.angulo,0);
    raiz.visible=enObra||n>0;mostrar(n,enObra);
    if(n===partes.length) auto=crearVehiculo(banco.mundo,raiz.position,d.angulo);
  }
  return {iniciar,instalar,paso,actualizar,enderezar,datos,cargar,rumbo,raiz,
    get conduce(){return conduce;},get enObra(){return enObra;},get completo(){return !!auto;},
    get velocidad(){return rapidez;},get pasoActual(){return n;},get siguiente(){return partes[n];}};
}
