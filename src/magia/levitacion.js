import * as T from 'three';
import {objetivoMagico,despejado} from './magiaActiva.js';
import {suelo,agua} from './terreno.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export function levitacion(scene,audio){
  const objetos=[],vector=new T.Vector3();
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.79});
  function modelo(planta){
    const partes=[];
    function pieza(geo,color,x,y,z,angulo=0){
      geo.rotateZ(angulo);geo.translate(x,y,z);
      const c=new T.Color(color),n=geo.attributes.position.count,datos=new Float32Array(n*3);
      for(let i=0;i<n;i++)c.toArray(datos,i*3);
      geo.setAttribute('color',new T.BufferAttribute(datos,3));
      partes.push(geo);
    }
    function oval(c,x,y,z,w,h,d,a){
      pieza(new T.SphereGeometry(1,10,7).scale(w,h,d),c,x,y,z,a);
    }
    if(planta){
      oval('#bf8149',0,0,0,.24,.31,.19);
      oval('#713627',0,-.08,.18,.085,.105,.035);
      for(const s of [-1,1]){
        oval('#301925',s*.095,.067,.18,.036,.029,.02);
        oval('#9b623e',s*.12,.13,.15,.09,.019,.027,s*.33);
        oval('#b47543',s*.26,0,0,.055,.18,.05,-s*.9);
        oval('#a26338',s*.09,-.31,0,.062,.21,.07,s*.23);
      }
      for(let i=-2;i<=2;i++)oval(i%2?'#449132':'#9aae29',i*.13,.43-Math.abs(i)*.056,0,.095,.32,.065,-i*.54);
    }else{
      pieza(new T.BoxGeometry(.79,.74,.79),'#9f5d34',0,0,0);
      for(const s of [-1,1]){
        pieza(new T.BoxGeometry(.85,.073,.85),'#553322',0,s*.32,0);
        pieza(new T.BoxGeometry(.1,.86,.83),'#e1a452',0,0,0,s*.79);
        pieza(new T.BoxGeometry(.1,.77,.85),'#57342b',s*.34,0,0);
      }
    }
    return mergeGeometries(partes);
  }
  const raiz=modelo(true),caja=modelo(false);
  function agregar(x,y,z,planta=false){
    const o=new T.Mesh(planta?raiz:caja,material);
    o.position.set(x,y,z);o.userData={planta,plantada:planta};
    objetos.push(o);scene.add(o);
  }
  for(const [x,z] of [[-2.8,15],[3,18],[0,32],[46,14],[56,-29],[5,6]])agregar(x,.38,z);
  const maceta=new T.CylinderGeometry(.38,.25,.53,14);
  const barro=new T.MeshStandardMaterial({color:'#b75a38'});
  for(const x of [35,43,51])for(const z of [-3,-12]){
    const tiesto=new T.Mesh(maceta,barro);
    tiesto.position.set(x+1.1,.27,z);scene.add(tiesto);
    agregar(x+1.1,.53,z,true);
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
    if(o.userData.plantada){o.userData.plantada=false;audio.grito();}
    audio.encantar(2);
    return o.userData.planta?'¡Mandrágora arrancada!':'Caja levitando';
  }
  function actualizar(p,vista,muros,activo,t,dt){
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
      o.rotation.y=vista.giro;
    }
    aro.position.copy(o.position);aro.position.y-=.31;
    return sujeto?'Camina y mira para mover · Lanza para soltar':aro.visible?'Lanza para '+(o.userData.plantada?'arrancar la mandrágora':'levantar'):'';
  }
  return {lanzar,actualizar,soltar,get sujeto(){return sujeto;},get objetivo(){return objetivo;}};
}
