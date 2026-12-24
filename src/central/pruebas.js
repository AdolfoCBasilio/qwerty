import {crearCopia} from './copia.js';
import {alturaRobot,cruzaTecho,radioRobot} from './escala.js';
import {crearColocacion} from './colocacion.js';
import {crearSeleccion} from './seleccion.js';
import {crearMundos} from './mundos.js';
import {historial} from './disenos.js';
import {crearGaraje} from './garaje.js';
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {crearBanco,planos} from './banco.js';

export function crearPruebas(escena,robot,piloto,audio,aviso){
  const banco=crearBanco(), grupo=new T.Group(), p=robot.raiz.position;
  escena.add(grupo);
  const suelo=new T.Mesh(new T.PlaneGeometry(1000,1000),new T.MeshStandardMaterial({color:0xc2d2df,roughness:.9}));
  suelo.rotation.x=-Math.PI/2;
  suelo.receiveShadow=true;grupo.add(suelo);
  const malla=new T.GridHelper(100,100,0x6a9da9,0x94adb9);
  malla.material.transparent=true;
  malla.material.depthWrite=false;
  malla.material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
      'diffuseColor.a *= 0.74 * (1.0 - smoothstep(5.0, 32.0, gl_FragCoord.z / gl_FragCoord.w));\n#include <opaque_fragment>');
  };
  malla.position.y=.004;
  grupo.add(malla);
  const colores=planos.map(pl=>pl.color);
  const geos=planos.map(pl=>new RoundedBoxGeometry(...pl.medidas,2,.055));
  const sombraGeo=new T.CircleGeometry(1,32);
  const sombraMat=new T.MeshBasicMaterial({color:0x152d43,transparent:true,opacity:.16,depthWrite:false});
  const juntas=planos.map(pl=>new T.EdgesGeometry(new T.BoxGeometry(...pl.medidas)));
  const laser=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3()]),new T.LineBasicMaterial({color:0x00aecb}));
  laser.frustumCulled=false;
  const plano=new T.Mesh(geos[0],new T.MeshBasicMaterial({color:0x00acc8,transparent:true,opacity:.35,depthWrite:false}));
  const contorno=new T.LineSegments(juntas[0],new T.LineBasicMaterial({color:0x00819b}));
  plano.add(contorno);
  const haz=laser.clone();
  haz.geometry=laser.geometry.clone();
  grupo.add(haz);
  grupo.add(plano,laser);
  const chispas=new T.Points(new T.BufferGeometry(),new T.PointsMaterial({
    color:0x0095af,size:.066,transparent:true,depthWrite:false
  }));
  const puntos=new T.BufferAttribute(new Float32Array(54),3);
  chispas.geometry.setAttribute('position',puntos);
  chispas.frustumCulled=false;chispas.visible=false;
  grupo.add(chispas);
  let destello=0;
  const portales=[0x00ced4,0xb963fe].map(color=>{
    const aro=new T.Mesh(new T.TorusGeometry(1.16,.067,10,48),new T.MeshBasicMaterial({color}));
    aro.rotation.x=Math.PI/2;aro.visible=false;grupo.add(aro);return aro;
  });
  const frente=new T.Vector3(),lateral=new T.Vector3(),destino=new T.Vector3();
  const caja=new T.Box3(),inicio=new T.Vector3(),final=new T.Vector3();
  let mano=null,cerca=null,tipo=0,anclaje=null,portal=0,viaje=false,escaneo=0;
  let aciertos=0,agarre=null,evento=0,accionBrazo=0;
  function sujetar(){
    if(agarre){agarre=null;return;}
    if(mano || !cerca?.fija) return aviso('Usa la pinza libre junto a una pieza fija');
    agarre=cerca;
    audio.efecto('pinza');
    aviso('Sujeto · Espacio para trepar o J para soltar');
  }
  function crear(i,pos){
    const a=banco.crear(i,pos);
    a.mesh=new T.Mesh(geos[i],new T.MeshStandardMaterial({color:colores[i],metalness:.29,roughness:.48}));
    a.mesh.castShadow=i!==4;a.mesh.receiveShadow=true;
    if(i===4)Object.assign(a.mesh.material,{transparent:true,opacity:.36,depthWrite:false});
    if(i===5){a.mesh.material.emissive.setHex(0xffb535);a.mesh.material.emissiveIntensity=.85;}
    if(i===6||i===7){a.mesh.material.metalness=0;a.mesh.material.roughness=i===6?.72:.94;}
    if(i===8){a.mesh.material.metalness=.88;a.mesh.material.roughness=.32;}
    a.mesh.position.copy(pos);
    a.borde=new T.LineSegments(juntas[i],new T.LineBasicMaterial({color:0x334558}));
    a.mesh.add(a.borde);
    a.sombra=new T.Mesh(sombraGeo,sombraMat);
    a.sombra.rotation.x=-Math.PI/2;
    grupo.add(a.mesh,a.sombra);
    a.mitad=new T.Vector3();a.centro=a.mesh.position;
    medir(a);
    return a;
  }
  function medir(a){
    a.mesh.updateMatrixWorld();
    caja.copy(a.mesh.geometry.boundingBox).applyMatrix4(a.mesh.matrixWorld);
    caja.getSize(a.mitad).multiplyScalar(.5);
  }
  for(const g of geos) g.computeBoundingBox();
  crear(0,new T.Vector3(2.5,.52,-3.5));
  const garaje=crearGaraje(grupo,banco,robot,piloto,aviso,audio);
  const obra=crearColocacion(grupo,banco,suelo,geos,juntas,p,garaje,piloto.estado);
  const rayoPinza=new T.Raycaster(),centroMira=new T.Vector2();
  let dirigida=false;
  function apuntarCentro(camara){
    dirigida=!!camara;
    if(!dirigida||mano||!grupo.visible)return;
    rayoPinza.setFromCamera(centroMira,camara);
    rayoPinza.far=camara.position.distanceTo(p)+6;
    const impacto=rayoPinza.intersectObjects(banco.piezas.map(a=>a.mesh),false)[0];
    cerca=null;
    if(!impacto||impacto.point.distanceTo(p)>(piloto.estado.mejoras.brazo?5:3.35))return;
    cerca=banco.piezas.find(a=>a.mesh===impacto.object)||null;
  }
  function tomarObjetivo(){
    const a=obra.objetivo;
    if(!a||!banco.piezas.includes(a))return aviso('Apunta a una pieza');
    if(dirigida?a!==cerca:a.centro.distanceTo(p)>(piloto.estado.mejoras.brazo?5:3.35))return aviso('Acércate a la pieza para tomarla');
    obra.cerrar();tomar(a);
  }
  function girarObjetivo(){
    if(mano)return activar('KeyU');
    if(!cerca)return aviso('Apunta a la pieza que quieres girar');
    if(cerca.pivote)return aviso('Suelta la bisagra antes de girar');
    const a=cerca,original=a.mesh.quaternion.clone();
    a.mesh.rotateOnWorldAxis(new T.Vector3(0,1,0),Math.PI/2);medir(a);
    const libre=banco.libre(a.centro,a.mitad,p,a);
    const rot=a.mesh.quaternion.clone();
    a.mesh.quaternion.copy(original);medir(a);
    if(!libre)return aviso('No hay espacio para girar la pieza');
    cambio();a.mesh.quaternion.copy(rot);medir(a);
    banco.colocar(a,a.centro,rot,a.fija);audio.efecto('pinza');
  }
  function crearPlano(i){
    seleccion.limpiar();aviso('');tipo=i;audio.efecto('cambio');
    obra.iniciar(i,piloto.vista.giro);
  }
  function desmontar(continuacion=false){
    const a=obra.objetivo;
    if(!a||!banco.piezas.includes(a))return aviso('Apunta a la pieza que quieres retirar',950);
    if(!continuacion)cambio();
    evento++;accionBrazo=-1;
    chispas.position.copy(a.centro);chispas.material.color.setHex(colores[a.tipo]);destello=.38;
    obra.liberar();borrar(a);cerca=null;
    audio.efecto('retirar');return true;
  }
  function colocarPlano(continuacion=false){

    obra.actualizar();
    if(obra.motivo)return aviso(obra.motivo+' · Elige otro lugar');
    if(!continuacion)cambio();
    const a=crear(obra.tipo,obra.guia.position);
    a.mesh.quaternion.copy(obra.guia.quaternion);medir(a);
    banco.colocar(a,a.centro,a.mesh.quaternion,true);
    chispas.position.copy(a.centro);destello=.38;
    evento++;accionBrazo=1;chispas.material.color.setHex(0x0095af);
    aciertos++;obra.siguiente(a);
    if(!continuacion||!obra.area){audio.efecto('colocar');aviso('');}
    return true;
  }
  let angulo=90,distancia=0,altura=0,previo=null;
  function capturar(){
    return {version:1,stock:96,aciertos,auto:garaje.datos(),origen:p.toArray(),
      piezas:banco.piezas.map(a=>({tipo:a.tipo,pos:a.centro.toArray(),rot:a.mesh.quaternion.toArray(),
        modo:a.fija?'fija':a.pivote?'bisagra':'libre'}))};
  }
  const seleccion=crearSeleccion(grupo,banco,p,cambio,aviso);
  let masa=0;
  function borrar(a){
    seleccion.elegidas.delete(a);
    grupo.remove(a.mesh,a.sombra);
    a.mesh.material.dispose();a.borde.material.dispose();
    banco.quitar(a);
  }
  function reponer(d){
    const pos=new T.Vector3().fromArray(d.pos),rot=new T.Quaternion().fromArray(d.rot);
    const a=crear(d.tipo,pos);
    a.mesh.quaternion.copy(rot);medir(a);
    banco.colocar(a,pos,rot,d.modo==='fija');
    if(d.modo==='bisagra') banco.bisagra(a);
  }
  function restaurar(d,reubicar=false){
    obra.liberar();
    if(reubicar){p.fromArray(d.origen);piloto.limpiar();}
    seleccion.limpiar();
    mano=cerca=agarre=anclaje=previo=null;
    for(const a of [...banco.piezas]) borrar(a);
    d.piezas.forEach(reponer);
    aciertos=d.aciertos;
    garaje.cargar(d.auto);
    let radio=piloto.estado.mejoras.brazo?5:3.35;
    for(const a of banco.piezas){
      const dist=a.centro.distanceTo(p);
      if(dist<radio){radio=dist;cerca=a;}
    }
  }
  const historialBanco=historial(capturar,restaurar);
  const mundos=crearMundos(()=>previo||capturar(),restaurar,aviso);
  function abrirMundo(i){
    if(mano||agarre||garaje.conduce||garaje.enObra)return aviso('Termina la acción actual antes de cambiar de mundo');
    if(i===0){
      cambio();restaurar(mundos.vacio(),true);
    }else{
      if(!mundos.abrir(i))return;
      historialBanco.limpiar();
    }
    obra.cerrar();piloto.dejarVuelo();grupo.visible=true;
    for(const aro of portales)aro.visible=false;
    mundos.guardar();aviso(i?'Mundo '+i:'Mundo vacío · Puedes deshacer');
  }
  function cambio(){
    historialBanco.registrar(previo||capturar());
    previo=null;
  }
  const copia=crearCopia(grupo,banco,p,piloto,items=>{
    cambio();items.forEach(reponer);
  },aviso);
  function edicion(k){
    if(k==='Cancelar'&&previo){
      restaurar(previo);aviso('Acción cancelada');return;
    }
    if(k==='KeyHacer'&&mano){
      angulo=angulo===90?45:angulo===45?15:angulo===15?0:90;
      return;
    }
    if(mano||agarre) return aviso('Suelta la pieza primero');
    if(k==='Enter'){
      garaje.iniciar();return;
    }
    if(k==='Montar'){
      const antes=capturar();
      if(garaje.instalar()) historialBanco.registrar(antes);
      return;
    }
    if(k==='Duplicar'){
      const objetivo=obra.activa?obra.objetivo:cerca;
      const items=seleccion.elegidas.size?[...seleccion.elegidas]:objetivo?[objetivo]:[];
      if(!items.length)return aviso('Apunta a una pieza o selecciona una estructura');
      if(obra.activa)obra.cerrar();
      copia.iniciar(items);return;
    }
    try{
      if(k==='Guardar'){historialBanco.guardar();aviso('Diseño guardado en este navegador');}
      if(k==='Cargar'){
        if(historialBanco.cargar()){
          aviso('Diseño cargado');
        }else aviso('Sin diseño guardado');
      }
      if(k==='Deshacer') aviso(historialBanco.deshacer()?'Cambio deshecho':'Sin cambios');
      if(k==='Rehacer') aviso(historialBanco.rehacer()?'Cambio recuperado':'Sin cambios');
    }catch{aviso('No se pudo acceder al diseño local');}
  }
  function tomar(a){
    aviso('');seleccion.limpiar();
    previo??=capturar();
    altura=distancia=0;
    banco.tomar(a);mano=a;cerca=null;anclaje=null;
    if(!a.mesh.quaternion.toArray().every(Number.isFinite)) a.mesh.rotation.set(0,0,0);
    if(!piloto.estado.orientado&&Math.cos(piloto.vista.giro-robot.raiz.rotation.y)>.22) piloto.montar(robot.raiz.rotation.y);
    audio.efecto('pinza');
  }
  function trepar(){
    if(!agarre) return false;
    p.copy(agarre.centro);
    p.y+=agarre.mitad.y;
    agarre=null;
    piloto.limpiar();
    audio.efecto('despegue');
    return true;
  }
  function activar(k){
    if(!grupo.visible) return;
    if(k==='Cancelar' || k==='Deshacer'&&mano) return edicion('Cancelar');
    if(['KeyHacer','Enter','Montar','Guardar','Cargar','Duplicar','Deshacer','Rehacer'].includes(k)) return edicion(k);
    if(k==='KeyJ') return sujetar();
    if(agarre) return aviso('Suelta primero con J');
    if(k==='KeyY'){tipo=(tipo+1)%planos.length;aviso(planos[tipo].nombre);return;}
    if(k==='KeyDoble'){
      if(aciertos<2) return aviso('Ensambla dos piezas para desbloquear la copia');
      if(!cerca||mano) return aviso('Acércate a una pieza con la pinza libre');
      tipo=cerca.tipo;
      k='KeyN';
    }
    if(k==='KeyN'){
      if(mano) return aviso('Suelta o ensambla la pieza primero');

      crearPlano(tipo);return;
    }
    if(k==='KeyB'){
      const a=mano||cerca;
      if(!a) return aviso('Acércate a una pieza para analizarla');
      escaneo=2.5;audio.efecto('voz');
      aviso(planos[a.tipo].nombre+' · '+planos[a.tipo].medidas.join(' × ')+' m · '+(a.fija?'Fija':'Libre'));
      return;
    }
    if(k==='KeyP'){
      const aro=portales[portal];
      aro.position.copy(p);aro.position.y=.05;aro.visible=true;
      portal=1-portal;viaje=true;audio.efecto('soldar');
      aviso(portales[1].visible?'Portales enlazados · Sal y vuelve a entrar':'Coloca el segundo portal con P');
      return;
    }
    if(k==='Reciclar'){
      const a=mano||cerca;
      if(!a) return aviso('Acércate a una pieza');
      cambio();borrar(a);mano=cerca=null;audio.efecto('impacto');aviso('Material recuperado');return;
    }
    if(!mano){
      if(k==='KeyE'&&cerca){seleccion.limpiar();tomar(cerca);}
      else aviso('Acércate al cubo o crea una pieza con N');
      return;
    }
    if(k==='BracketRight'||k==='BracketLeft'){
      distancia=T.MathUtils.clamp(distancia+(k==='BracketRight'?.25:-.25),-.2,4);
      return;
    }
    if(k==='Equal'||k==='Minus'){
      altura=T.MathUtils.clamp(altura+(k==='Equal'?.25:-.25),-1,6);
      return;
    }
    if(k==='KeyU'||k==='KeyI'||k==='KeyDorso'){
      if(k==='KeyU') mano.mesh.rotateY((angulo||1)*Math.PI/180); else if(k==='KeyDorso') mano.mesh.rotateZ((angulo||1)*Math.PI/180); else mano.mesh.rotateX((angulo||1)*Math.PI/180);
      anclaje=null; audio.efecto('pinza');return;
    }
    if(!['KeyK','KeyE','KeyL','Bisagra'].includes(k)) return;
    const fija=k==='KeyK'||k==='Bisagra';
    if(fija&&!anclaje) return aviso('Sin espacio · cambia de posición');
    const vel=k==='KeyL'?frente.clone().multiplyScalar(piloto.estado.mejoras.brazo?19:12).setY(5):undefined;
    cambio();
    banco.colocar(mano,fija?anclaje:mano.mesh.position,mano.mesh.quaternion,k==='KeyK',vel);
    if(k==='Bisagra') banco.bisagra(mano);
    if(fija){
      mano.centro.copy(anclaje);chispas.position.copy(anclaje);destello=.38;
      aciertos++;audio.efecto('soldar');aviso(aciertos===2?'Ya puedes copiar piezas desde Herramientas':'Pieza ensamblada');}
    else audio.efecto('pinza');
    mano=null;anclaje=null;
  }
  function actualizar(t,dt){
    if(!grupo.visible) return;
    if(agarre){
      const alto=agarre.centro.y+agarre.mitad.y;
      if(piloto.estado.vuelo) agarre=null;
      else{
        const v=p.clone().sub(agarre.centro);v.y=0;
        if(!v.lengthSq()) v.z=1;
        v.normalize();
        const radio=Math.min((agarre.mitad.x+.48)/Math.abs(v.x),(agarre.mitad.z+.48)/Math.abs(v.z));
        p.copy(agarre.centro).addScaledVector(v,radio);
        p.y=Math.max(0,alto-1.75);
        robot.raiz.rotation.y=Math.atan2(-v.x,-v.z);
      }
    }
    if(destello>0){
      destello=Math.max(0,destello-dt);
      const u=1-destello/.38;
      chispas.material.opacity=1-u;
      for(let i=0;i<puntos.count;i++){
        const a=i*2.4,r=.4+u*(.5+i%4*.24);
        puntos.setXYZ(i,Math.cos(a)*r,.25+u*(i%5*.6)-1.2*u*u,Math.sin(a)*r);
      }
      puntos.needsUpdate=true;
    }
    chispas.visible=destello>0;
    banco.paso(dt,garaje.paso);
    garaje.actualizar();
    malla.position.x=Math.round(p.x);malla.position.z=Math.round(p.z);
    escaneo=Math.max(0,escaneo-dt);
    const giro=piloto.estado.frontal?piloto.vista.giro+Math.PI:robot.raiz.rotation.y;
    frente.set(Math.sin(giro),0,Math.cos(giro));
    lateral.set(Math.cos(giro),0,-Math.sin(giro));
    let menor=piloto.estado.mejoras.brazo?5:3.35;
    if(!dirigida)cerca=null;
    for(const a of banco.piezas){
      if(a===mano) continue;
      const pos=a.cuerpo.translation();
      if(pos.y<-5){
        a.cuerpo.setTranslation({x:p.x+2,y:2,z:p.z},true);
        a.cuerpo.setLinvel({x:0,y:0,z:0},true);
      }
      a.centro.copy(a.cuerpo.translation());a.mesh.quaternion.copy(a.cuerpo.rotation());
      medir(a);
      const dist=a.centro.distanceTo(p);
      if(!dirigida&&dist<menor){menor=dist;cerca=a;}
      a.borde.material.color.setHex(a.fija?0x1ed6b8:0x31485e);
      a.sombra.visible=true;
      a.sombra.position.set(pos.x,.012,pos.z);
      a.sombra.scale.set(a.mitad.x*1.48,a.mitad.z*1.48,1);
    }
    const resaltada=obra.activa?obra.objetivo:cerca;
    if(resaltada&&!mano)resaltada.borde.material.color.setHex(obra.activa?0xff9c00:0xfff4b4);
    if(mano){
      if(!angulo){
        if(piloto.teclas.KeyU) mano.mesh.rotateY(dt*1.5);
        if(piloto.teclas.KeyDorso) mano.mesh.rotateZ(dt*1.5);
        if(piloto.teclas.KeyI) mano.mesh.rotateX(dt*1.5);
      }
      medir(mano);
      const alcance=distancia+Math.max(1.5,Math.max(mano.mitad.z,mano.mitad.x)+1.05);
      destino.copy(p).addScaledVector(frente,alcance).addScaledVector(lateral,-.46);
      destino.y+=Math.max(mano.mitad.y+.05,altura+1.1+( .24-piloto.vista.elevacion)*2);
      mano.centro.copy(destino);mano.sombra.visible=false;
      mano.borde.material.color.setHex(0x7effff);
      const centro=destino.clone();
      centro.y=p.y+mano.mitad.y+Math.max(0,altura+(.25-piloto.vista.elevacion)*8);
      anclaje=banco.encaje(centro,mano.mitad,p);
      plano.geometry=geos[mano.tipo];
      contorno.geometry=juntas[mano.tipo];
      plano.quaternion.copy(mano.mesh.quaternion);
      if(anclaje) plano.position.copy(anclaje);
    }
    for(const a of banco.piezas){
      if(a.tipo===4)continue;
      const ver=escaneo>0&&a!==mano&&a!==cerca;
      const m=a.mesh.material;
      if(m.transparent!==ver){
        m.transparent=ver;m.depthWrite=!ver;m.opacity=ver?.21:1;m.needsUpdate=true;
      }
    }
    if(obra.activa)obra.actualizar();
    masa=seleccion.dibujar();
    plano.visible=!!(mano&&anclaje);
    haz.visible=plano.visible;
    if(haz.visible){
      robot.puntas[1].getWorldPosition(inicio);
      haz.geometry.setFromPoints([inicio,plano.position]);
    }
    laser.visible=!!(mano||agarre||(escaneo&&cerca));
    if(laser.visible){
      robot.puntas[mano||agarre?0:1].getWorldPosition(inicio);
      final.copy((mano||agarre||cerca).centro);
      const attr=laser.geometry.attributes.position;
      attr.setXYZ(0,inicio.x,inicio.y,inicio.z);
      attr.setXYZ(1,final.x,final.y,final.z);attr.needsUpdate=true;
    }
    const i=portales.findIndex(a=>a.visible&&a.position.distanceTo(p)<1.1);
    if(agarre||garaje.conduce) return;
    if(i<0) viaje=false;
    else if(!viaje&&portales[1-i].visible){
      p.copy(portales[1-i].position);p.y=0;viaje=true;audio.efecto('voz');
    }
  }
  let pisada=null;
  function apoyo(antes){
    pisada=null;
    if(!grupo.visible) return 0;
    if(agarre) return p.y;
    if(piloto.estado.agachado&&antes.y>.01){
      const apoyado=(x,z)=>banco.piezas.some(a=>a.fija&&Math.abs(a.centro.y+a.mitad.y-antes.y)<.02&&
        Math.abs(a.centro.x-x)<a.mitad.x+.28&&Math.abs(a.centro.z-z)<a.mitad.z+.28);
      if(apoyado(antes.x,antes.z)){
        if(!apoyado(p.x,antes.z))p.x=antes.x;
        if(!apoyado(p.x,p.z))p.z=antes.z;
      }
    }
    let altura=0;
    for(const a of banco.piezas){
      if(a===mano) continue;
      const dx=p.x-a.centro.x,dz=p.z-a.centro.z;
      const x=a.mitad.x+radioRobot-Math.abs(dx),z=a.mitad.z+radioRobot-Math.abs(dz);
      const base=a.centro.y-a.mitad.y;
      if(x<=0||z<=0||p.y+alturaRobot<base) continue;
      if(a.fija&&cruzaTecho(antes.y,p.y,base)){
        p.y=Math.max(0,base-alturaRobot);
        piloto.frenarAscenso();
        continue;
      }
      const techo=a.centro.y+a.mitad.y;
      if(antes.y>=techo-.3){if(techo>=altura){altura=techo;pisada=a.tipo;}}
      else if(a.fija){
        if(x<z) p.x+=x*Math.sign(dx||1);else p.z+=z*Math.sign(dz||1);
      }else if(!a.cuerpo.isSleeping()||antes.distanceToSquared(p)>.00001){
        a.cuerpo.setLinvel({x:-dx*4,y:a.cuerpo.linvel().y,z:-dz*4},true);
      }
    }
    return altura;
  }
  function alturaPie(x,z){
    let y=0;
    if(grupo.visible) for(const a of banco.piezas){
      const alto=a.centro.y+a.mitad.y;
      if(a.fija&&alto<=p.y+.3&&Math.abs(x-a.centro.x)<a.mitad.x&&Math.abs(z-a.centro.z)<a.mitad.z)y=Math.max(y,alto);
    }
    return y;
  }
  const rayoCam=new T.Raycaster(),direccionCam=new T.Vector3();
  function limitarCamara(origen,destino){
    direccionCam.subVectors(destino,origen);
    rayoCam.far=direccionCam.length();
    rayoCam.set(origen,direccionCam.normalize());
    const hit=rayoCam.intersectObjects(banco.piezas.filter(a=>a!==mano).map(a=>a.mesh),false)[0];
    if(hit)destino.copy(origen).addScaledVector(direccionCam,Math.max(.12,hit.distance-.18));
  }
  return {garaje,seleccion,tomar,alturaPie,mundos,abrirMundo,limitarCamara,
    get pisada(){return pisada;},
    get evento(){return evento;},get accionBrazo(){return accionBrazo;},
    get encajable(){return !!anclaje;},
    duplicarTodo(){
      if(mano||agarre||garaje.conduce||garaje.enObra)return;
      const items=banco.piezas.filter(a=>a.fija||a.pivote);
      if(!items.length)return aviso('Fija una pieza para duplicar la estructura');
      if(obra.activa)obra.cerrar();
      copia.iniciar(items);
    },
    copia,crearPlano,obra,colocarPlano,desmontar,apuntarCentro,tomarObjetivo,girarObjetivo,
    get masa(){return mano?mano.cuerpo.collider(0).mass():masa;},get angulo(){return angulo;},get medidas(){
    if(!mano) return '';
    const metros=destino.distanceTo(p).toFixed(1);
    return planos[mano.tipo].medidas.join(' × ')+' m · '+mano.cuerpo.collider(0).mass().toFixed(2)+' kg · '+metros+' m de alcance';
  },grupo,activar,trepar,actualizar,apoyo,get agarre(){return agarre;},get mano(){return mano;},get cerca(){return cerca;},
    get stock(){return Infinity;},get plano(){return planos[tipo].nombre;},get escaneo(){return escaneo>0;},
    get aciertos(){return aciertos;},get posicion(){return p;},get total(){return banco.piezas.length;}};
}
