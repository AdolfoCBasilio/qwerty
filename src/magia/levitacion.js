import * as T from 'three';
import {objetivoMagico,despejado} from './magiaActiva.js';
import {suelo,agua} from './terreno.js';
import {cargarEspecie,ejemplar,amortiguar} from './esqueletos.js';
import {mandragora} from './andares.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export function levitacion(scene,audio){
  const objetos=[],vector=new T.Vector3();
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.79});
  function modelo(){
    const partes=[];
    function pieza(geo,color,x,y,z,angulo=0){
      geo.rotateZ(angulo);geo.translate(x,y,z);
      const c=new T.Color(color),n=geo.attributes.position.count,datos=new Float32Array(n*3);
      for(let i=0;i<n;i++)c.toArray(datos,i*3);
      geo.setAttribute('color',new T.BufferAttribute(datos,3));
      partes.push(geo);
    }
    pieza(new T.BoxGeometry(.79,.74,.79),'#9f5d34',0,0,0);
    for(const s of [-1,1]){
      pieza(new T.BoxGeometry(.85,.073,.85),'#553322',0,s*.32,0);
      pieza(new T.BoxGeometry(.1,.86,.83),'#e1a452',0,0,0,s*.79);
      pieza(new T.BoxGeometry(.1,.77,.85),'#57342b',s*.34,0,0);
    }
    return mergeGeometries(partes);
  }
  const caja=modelo();
  function agregar(x,y,z,planta=false){
    const o=planta?new T.Group():new T.Mesh(caja,material);
    o.position.set(x,y,z);o.userData={planta,plantada:planta};
    objetos.push(o);scene.add(o);
  }
  for(const [x,z] of [[-2.8,15],[3,18],[0,32],[46,14],[56,-29],[5,6]])agregar(x,.38,z);
  // Maceta torneada: pie, panza, cuello y labio grueso, con tierra suelta adentro.
  const perfil=[[0,0],[.25,0],[.265,.03],[.3,.16],[.345,.33],[.355,.4],[.35,.415],[.415,.425],[.43,.45],[.43,.52],[.415,.545],[.375,.545],[.365,.52],[.36,.4]];
  const maceta=new T.LatheGeometry(perfil.map(([x,y])=>new T.Vector2(x,y)),28);
  const barro=new T.MeshStandardMaterial({color:'#a9583a',roughness:.88});
  const tierra=new T.SphereGeometry(.365,22,8,0,Math.PI*2,0,Math.PI/2),pt=tierra.attributes.position;
  for(let i=0;i<pt.count;i++){const x=pt.getX(i),z=pt.getZ(i);pt.setY(i,pt.getY(i)*.16+.018*Math.sin(x*31)*Math.cos(z*27));}
  tierra.computeVertexNormals();
  const humus=new T.MeshStandardMaterial({color:'#3a261b',roughness:1});
  for(const x of [35,43,51])for(const z of [-3,-12]){
    const tiesto=new T.Mesh(maceta,barro);
    tiesto.position.set(x+1.1,.005,z);tiesto.castShadow=tiesto.receiveShadow=true;scene.add(tiesto);
    const suelta=new T.Mesh(tierra,humus);suelta.position.y=.47;suelta.receiveShadow=true;tiesto.add(suelta);
    agregar(x+1.1,.53,z,true);
  }
  const plantas=objetos.filter(o=>o.userData.planta);
  let pedidas=false;
  // Las mandrágoras se descargan al acercarse al invernadero y solo se mueven si están a la vista.
  function animar(p,t,dt){
    for(const [i,o] of plantas.entries()){
      const d=o.position.distanceTo(p),u=o.userData;
      if(!pedidas&&d<60){
        pedidas=true;
        cargarEspecie('mandragora').then(m=>plantas.forEach((q,k)=>{
          const e=ejemplar(m,1.4,.2);q.userData.h=e.h;q.add(e.raiz);
          e.raiz.scale.setScalar(.94+.05*(k%3));e.raiz.rotation.y=.5*Math.sin(k*2.3);
          e.raiz.traverse(x=>{if(x.isMesh)x.castShadow=true;});
        })).catch(()=>{pedidas=false;});
      }
      o.visible=d<48;
      if(!u.h||d>30)continue;
      u.hundida=amortiguar(u.hundida??1,u.plantada?1:0,7,dt);
      // Grita fuerte al salir y, mientras cuelga en el aire, no deja de quejarse.
      u.grito=u.grita>0?1:amortiguar(u.grito??0,o===sujeto?.45:0,1.6,dt);
      u.grita=Math.max(0,(u.grita??0)-dt);
      mandragora(u.h,t+i*1.7,{grito:u.grito,plantada:u.hundida});
    }
  }
  const aro=new T.Mesh(new T.TorusGeometry(.55,.022,6,32),new T.MeshBasicMaterial({color:0x8ffaff}));
  aro.rotation.x=Math.PI/2;scene.add(aro);
  const marca=new T.Mesh(new T.OctahedronGeometry(.115),
    new T.MeshBasicMaterial({color:0x70fff4,depthTest:false,depthWrite:false,transparent:true}));
  marca.renderOrder=8;
  scene.add(marca);
  let sujeto=null,objetivo=null;
  function soltar(){
    if(!sujeto)return;
    const q=sujeto.position;
    q.y=Math.max(agua,suelo(q.x,q.z,q.y))+(sujeto.userData.planta?.5:.38);
    sujeto=null;
  }
  function lanzar(p,vista,muros){
    if(sujeto){soltar();audio.encantar(2);return 'Objeto soltado';}
    const o=objetivoMagico(p,vista.giro,objetos,vista.elevacion,muros);
    if(!o||!despejado(p,o.position,muros))return '';
    sujeto=o;
    if(o.userData.plantada){o.userData.plantada=false;o.userData.grita=2.6;audio.grito();}
    audio.encantar(2);
    return o.userData.planta?'¡Mandrágora arrancada!':'Caja levitando';
  }
  function actualizar(p,vista,muros,activo,t,dt){
    animar(p,t,dt);
    objetivo=activo&&!sujeto?objetivoMagico(p,vista.giro,objetos,vista.elevacion,muros):null;
    const o=sujeto||objetivo;
    aro.visible=!!o&&despejado(p,o.position,muros);
    marca.visible=aro.visible&&!sujeto;
    if(!o)return '';
    if(marca.visible){
      marca.position.copy(o.position);
      marca.position.y+=1.32+.07*Math.sin(t*4);
      marca.rotation.y=t*2;
    }
    if(sujeto){
      const x=p.x-2.6*Math.sin(vista.giro),z=p.z-2.6*Math.cos(vista.giro);
      vector.set(x,Math.max(suelo(x,z,p.y)+.53,p.y+1.48-2*Math.sin(vista.elevacion)+.07*Math.sin(t*4)),z);
      if(despejado(o.position,vector,muros))o.position.lerp(vector,1-Math.exp(-9*dt));
      if(o.position.distanceTo(p)>7){soltar();return '';}
      o.rotation.y=vista.giro+(o.userData.planta?.35*Math.sin(t*.9):0);
    }
    aro.position.copy(o.position);aro.position.y-=.31;
    return sujeto?'Camina y mira para mover · Lanza para soltar':aro.visible?'Lanza para '+(o.userData.plantada?'arrancar la mandrágora':'levantar'):'';
  }
  return {lanzar,actualizar,soltar,get sujeto(){return sujeto;},get objetivo(){return objetivo;}};
}
