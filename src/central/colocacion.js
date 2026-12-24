import {celda,recorrido,ejePrincipal,rectangulo,limiteArea} from './cuadricula.js';
import * as T from 'three';

// La guía no crea un cuerpo físico ni consume material hasta confirmar.
export function crearColocacion(grupo,banco,suelo,geos,juntas,robot,garaje,estado){
  const guia=new T.Mesh(geos[0],new T.MeshBasicMaterial({transparent:true,opacity:.62,depthWrite:false}));
  const borde=new T.LineSegments(juntas[0],new T.LineBasicMaterial());
  guia.add(borde);grupo.add(guia);guia.visible=false;
  const cara=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
    color:0xffd25f,transparent:true,opacity:.52,depthWrite:false,side:T.DoubleSide
  }));
  cara.visible=false;cara.renderOrder=2;grupo.add(cara);
  const rayo=new T.Raycaster(),cursor=new T.Vector2(),mitad=new T.Vector3();
  const caja=new T.Box3(),normal=new T.Vector3();
  let tipo=0,superficie=null,eje='',lado=1,motivo='',elegido=false;
  const referencia=new T.Vector3();
  let altura=0,precision=false,fuera=false;
  const puntero={clientX:0,clientY:0};
  let seguir=false,camaraActual,trazo=null;
  const plano=new T.Plane(),punto=new T.Vector3();
  const modos=['Pieza','Pared','Piso / techo'];
  let modo=0;
  const muestra=new T.InstancedMesh(geos[0],new T.MeshBasicMaterial({transparent:true,opacity:.48,depthWrite:false}),limiteArea);
  muestra.visible=false;muestra.frustumCulled=false;grupo.add(muestra);
  const matriz=new T.Matrix4(),escala=new T.Vector3(.96,.96,.96);
  const valido=new T.Color(0x00c89b),ocupado=new T.Color(0xff483c);
  function cambiarModo(){
    modo=(modo+1)%modos.length;
    return modos[modo];
  }
  function proyectar(fin){
    if(trazo.fin?.every((v,i)=>v===fin[i]))return;
    trazo.fin=fin;
    const celdas=rectangulo(fin);
    trazo.destinos=[];
    muestra.count=celdas.length;
    for(const [i,cel] of celdas.entries()){
      const pos=trazo.origen.clone();
      trazo.ejes.forEach((k,j)=>pos[k]+=cel[j]*2*mitad[k]);
      const libre=!obstaculo(pos);
      if(libre)trazo.destinos.push(pos);
      muestra.setMatrixAt(i,matriz.compose(pos,guia.quaternion,escala));
      muestra.setColorAt(i,libre?valido:ocupado);
    }
    muestra.instanceMatrix.needsUpdate=true;
    if(muestra.instanceColor)muestra.instanceColor.needsUpdate=true;
    trazo.resumen=celdas.length?fin.map(v=>Math.abs(v)+1).join(' × ')+' · '+trazo.destinos.length+' libres de '+celdas.length:'Máximo '+limiteArea+' piezas · Reduce el área';
  }
  function confirmarArea(poner){
    let cantidad=0;
    for(const pos of trazo.destinos){
      guia.position.copy(pos);validar();
      if(!motivo&&poner(cantidad>0))cantidad++;
    }
    return cantidad;
  }
  function iniciarTrazo(libre){
    if(precision||motivo||!seguir)return;
    const dir=rayo.ray.direction;
    const k=modo===1?(Math.abs(dir.x)>Math.abs(dir.z)?'x':'z'):modo===2?'y':superficie?eje:'y';
    const signo=modo?(dir[k]>0?-1:1):superficie?lado:1;
    plano.normal.set(0,0,0);plano.normal[k]=signo;
    plano.constant=mitad[k]-guia.position[k]*signo;
    trazo={libre,direccion:null,origen:guia.position.clone(),ejes:['x','y','z'].filter(a=>a!==k),ultima:[0,0]};
    if(modo){
      trazo.area=true;
      // Ancla la esquina inicial al punto señalado, incluso al mirar en diagonal.
      plano.constant=-signo*guia.position[k];
      trazo.inicio=rayo.ray.intersectPlane(plano,new T.Vector3())||trazo.origen.clone();
      muestra.geometry=geos[tipo];muestra.visible=true;
      guia.material.visible=borde.visible=cara.visible=false;
      proyectar([0,0]);
    }
  }
  function pintar(e,camara,poner){
    if(!trazo)return;
    cursor.set(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight);
    rayo.setFromCamera(cursor,camara);
    if(!rayo.ray.intersectPlane(plano,punto)||punto.distanceTo(robot)>16){
      if(trazo.area){proyectar([limiteArea,0]);trazo.resumen='Fuera de alcance · Acerca la mira';}
      return;
    }
    const {origen,ejes,ultima}=trazo;
    const fin=ejes.map(k=>Math.round((punto[k]-(trazo.inicio||origen)[k])/(2*mitad[k])));
    if(trazo.area){
      const y=ejes.indexOf('y');
      if(y>=0)fin[y]=Math.max(fin[y],-Math.floor((origen.y-mitad.y+.001)/(2*mitad.y)));
      proyectar(fin);return;
    }
    if(!trazo.libre){
      trazo.direccion??=ejePrincipal(fin);
      if(trazo.direccion!==null)fin[1-trazo.direccion]=0;
    }
    for(const cel of recorrido(ultima,fin)){
      guia.position.copy(origen);
      ejes.forEach((k,i)=>guia.position[k]+=cel[i]*2*mitad[k]);
      validar();
      if(!motivo)poner();
    }
    trazo.ultima=fin;
    puntero.clientX=e.clientX;puntero.clientY=e.clientY;
  }
  function terminarTrazo(){
    if(!trazo)return;
    muestra.visible=false;trazo=null;
    apuntar(puntero,camaraActual);
  }
  function iniciar(i,giro){
    if(guia.visible){
      tipo=i;guia.geometry=geos[i];borde.geometry=juntas[i];
      actualizar();return;
    }
    altura=0;precision=fuera=seguir=false;
    tipo=i;superficie=null;elegido=false;
    guia.geometry=geos[i];borde.geometry=juntas[i];guia.rotation.set(0,0,0);
    guia.visible=true;
    // Busca una zona despejada al costado de la silueta, sin mover la cámara.
    const sen=Math.sin(giro),cos=Math.cos(giro);
    for(const fondo of [3,1,5,7]){
      for(const lateral of [1.75,-1.75,3.75,-3.75,0]){
        referencia.set(robot.x-fondo*sen+lateral*cos,0,robot.z-fondo*cos-lateral*sen);
        actualizar();
        if(!motivo)return;
      }
    }
  }
  function apuntar(e,camara){
    camaraActual=camara;
    puntero.clientX=e.clientX;puntero.clientY=e.clientY;
    seguir=true;
    cursor.set(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight);
    rayo.setFromCamera(cursor,camara);
    const objetos=banco.piezas.map(a=>a.mesh);
    const impacto=rayo.intersectObjects([suelo,...objetos],false)[0];
    fuera=!impacto||impacto.distance>50;
    cara.visible=false;
    if(estado.vuelo&&(fuera||impacto.point.distanceTo(robot)>8)){
      rayo.ray.closestPointToPoint(robot,referencia);
      referencia.addScaledVector(rayo.ray.direction,4);
      altura=Math.max(0,Math.floor(referencia.y));
      superficie=null;fuera=false;elegido=true;
      guia.material.visible=borde.visible=true;
      actualizar();return;
    }
    if(fuera){
      superficie=null;guia.material.visible=borde.visible=false;
      motivo='Apunta al suelo o a una pieza';return;
    }
    guia.material.visible=borde.visible=true;
    altura=0;
    elegido=true;
    superficie=banco.piezas.find(a=>a.mesh===impacto.object);
    referencia.copy(impacto.point);
    if(superficie){
      normal.copy(impacto.face.normal).transformDirection(impacto.object.matrixWorld);
      eje=['x','y','z'].sort((a,b)=>Math.abs(normal[b])-Math.abs(normal[a]))[0];
      lado=Math.sign(normal[eje]);
      const m=superficie.mitad;
      cara.position.copy(superficie.centro);
      cara.position[eje]+=lado*(m[eje]+.004);
      cara.rotation.set(eje==='y'?Math.PI/2:0,eje==='x'?Math.PI/2:0,0);
      cara.scale.set(1.92*(eje==='x'?m.z:m.x),1.92*(eje==='y'?m.z:m.y),1);
      cara.visible=true;
    }
    actualizar();
  }
  function actualizar(){
    if(fuera||trazo)return;
    guia.updateMatrixWorld();
    caja.copy(guia.geometry.boundingBox).applyMatrix4(guia.matrixWorld).getSize(mitad).multiplyScalar(.5);
    const pos=guia.position;
    if(superficie){
      pos.copy(superficie.centro);
      pos[eje]+=lado*(mitad[eje]+superficie.mitad[eje]);
      if(!precision&&seguir){
        // Alinea la base al acoplar una pieza alta al lateral de otra más baja.
        if(eje!=='y'&&mitad.y>superficie.mitad.y)pos.y+=mitad.y-superficie.mitad.y;
        // Sobre una placa grande, usa la zona de la cara que se señaló.
        for(const k of ['x','y','z']){
          if(k===eje)continue;
          const cantidad=Math.floor((superficie.mitad[k]+.0001)/mitad[k]);
          if(cantidad<2)continue;
          const ancho=2*mitad[k];
          const indice=Math.floor((referencia[k]-pos[k])/ancho+cantidad/2);
          pos[k]+=(T.MathUtils.clamp(indice,0,cantidad-1)-(cantidad-1)/2)*ancho;
        }
      }
    }else{
      if(precision)pos.set(Math.round(referencia.x*4)/4,mitad.y,Math.round(referencia.z*4)/4);
      else pos.set(celda(referencia.x,mitad.x*2),mitad.y,celda(referencia.z,mitad.z*2));
    }
    pos.y+=altura;
    validar();
  }
  function obstaculo(pos){
    const auto=garaje.raiz.position;
    return Math.hypot(pos.x-robot.x,pos.z-robot.z)>16?'Demasiado lejos':
      garaje.pasoActual&&Math.abs(pos.x-auto.x)<mitad.x+2.5&&Math.abs(pos.z-auto.z)<mitad.z+2.5&&pos.y-mitad.y<3?'El auto ocupa ese lugar':
      banco.obstruccion(pos,mitad,robot);
  }
  function validar(){
    motivo=obstaculo(guia.position);
    guia.material.color.setHex(motivo?0xff483c:0x00c89b);
    borde.material.color.setHex(motivo?0x971c18:0x005b56);
  }
  return {cambiarModo,confirmarArea,get modo(){return modos[modo];},get area(){return !!trazo?.area;},
    get medidas(){
      if(!guia.visible||fuera||trazo)return '';
      return 'Distancia '+guia.position.distanceTo(robot).toFixed(1)+' m · Base '+Math.max(0,guia.position.y-mitad.y).toFixed(2)+' m';
    },
    get resumen(){return trazo?.resumen||'';},iniciar,apuntar,actualizar,guia,iniciarTrazo,pintar,terminarTrazo,get trazando(){return !!trazo;},
    get objetivo(){return superficie&&superficie.centro.distanceTo(robot)<=16?superficie:null;},
    get precision(){return precision;},
    alternar(){
      precision=!precision;seguir=false;
      if(precision&&fuera){this.separar();actualizar();}
    },
    seguir(camara,centrada){
      if(!guia.visible||precision||trazo)return;
      if(centrada)this.apuntar({clientX:innerWidth/2,clientY:innerHeight/2},camara);
      else if(seguir)this.apuntar(puntero,camara);
    },
    liberar(){cara.visible=false;superficie=null;seguir=false;},
    siguiente(pieza){
      if(trazo)return;
      if(precision||!seguir){superficie=pieza;eje='y';lado=1;altura=0;actualizar();}
      else apuntar(puntero,camaraActual);
    },
    separar(){
      cara.visible=false;precision=true;fuera=false;guia.material.visible=borde.visible=true;
      if(superficie){
        altura=Math.max(0,guia.position.y-mitad.y);
        superficie=null;
      }
      referencia.copy(guia.position);elegido=true;
    },
    elevar(paso){
      this.separar();
      altura=T.MathUtils.clamp(altura+paso*.25,0,12);
      actualizar();
    },
    mover(tecla,giro){
      const dx=Number(tecla==='ArrowRight')-Number(tecla==='ArrowLeft');
      const dz=Number(tecla==='ArrowDown')-Number(tecla==='ArrowUp');
      const angulo=Math.round(giro/(Math.PI/2))*Math.PI/2;
      this.separar();
      referencia.x+=(dx*Math.cos(angulo)+dz*Math.sin(angulo))*.25;
      referencia.z+=(dz*Math.cos(angulo)-dx*Math.sin(angulo))*.25;
      superficie=null;elegido=true;actualizar();
    },
    orientar(){
      if(tipo<1||tipo>3)return;
      // El eje distintivo es el largo de una viga o columna y la normal de una placa.
      const eje=tipo===1?new T.Vector3(0,0,1):new T.Vector3(0,1,0);
      const actual=eje.clone().applyQuaternion(guia.quaternion);
      const siguiente=Math.abs(actual.z)>.9?'x':Math.abs(actual.x)>.9?'y':'z';
      const destino=new T.Vector3();
      destino[siguiente]=1;
      guia.quaternion.setFromUnitVectors(eje,destino);
      actualizar();
      return {x:'Lateral',y:'Vertical',z:'Fondo'}[siguiente];
    },
    girar(){guia.rotateOnWorldAxis(new T.Vector3(0,1,0),Math.PI/2);actualizar();},
    inclinar(){guia.rotateOnWorldAxis(new T.Vector3(1,0,0),Math.PI/2);actualizar();},
    cerrar(){modo=0;cara.visible=false;guia.visible=false;superficie=null;guia.material.visible=borde.visible=true;},
    get tipo(){return tipo;},get activa(){return guia.visible;},
    get elegido(){return elegido;},get motivo(){return motivo;}};
}
