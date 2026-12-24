import {alturaRobot,radioRobot} from './escala.js';
import * as T from 'three';

// Las previsualizaciones son independientes de los cuerpos hasta confirmar el arrastre.
export function crearSeleccion(grupo,banco,robot,cambio,aviso){
  const elegidas=new Set(),rayo=new T.Raycaster(),suelo=new T.Plane(new T.Vector3(0,1,0));
  const punto=new T.Vector3(),delta=new T.Vector3(),centro=new T.Vector3();
  const marca=new T.Mesh(new T.SphereGeometry(.085,12,8),new T.MeshBasicMaterial({color:0xffae16,depthTest:false}));
  marca.renderOrder=4;marca.visible=false;grupo.add(marca);
  const ejes=new T.Group();
  for(const [v,c] of [[[1,0,0],0xff704d],[[0,1,0],0x007e68],[[0,0,1],0x235dc1]]){
    const flecha=new T.ArrowHelper(new T.Vector3(...v),new T.Vector3(),.9,c,.19,.11);
    flecha.line.material.depthTest=flecha.cone.material.depthTest=false;
    flecha.line.renderOrder=flecha.cone.renderOrder=5;
    ejes.add(flecha);
  }
  marca.add(ejes);
  const material=new T.MeshBasicMaterial({color:0x00bda7,transparent:true,opacity:.65,depthWrite:false});
  let arrastre=null,valido=false;
  function apuntar(e,camara){
    rayo.setFromCamera({x:2*e.clientX/innerWidth-1,y:1-2*e.clientY/innerHeight},camara);
  }
  function elegir(e,camara){
    apuntar(e,camara);
    const hit=rayo.intersectObjects(banco.piezas.map(a=>a.mesh),false)[0];
    const a=hit&&banco.piezas.find(a=>a.mesh===hit.object);
    if(e.shiftKey){
      if(!a) elegidas.clear();
      else if(elegidas.has(a)) elegidas.delete(a);
      else elegidas.add(a);
      return true;
    }
    return a;
  }
  function iniciar(a,e,camara){
    if(!elegidas.has(a)){elegidas.clear();elegidas.add(a);}
    suelo.constant=-a.centro.y;
    apuntar(e,camara);
    if(!rayo.ray.intersectPlane(suelo,punto)) return;
    preparar();
    actualizar();
  }
  function preparar(){
    delta.set(0,0,0);
    arrastre=[...elegidas].map(p=>{
      const guia=new T.Mesh(p.mesh.geometry,material);
      guia.quaternion.copy(p.mesh.quaternion);
      grupo.add(guia);
      return {p,guia,origen:p.centro.clone()};
    });
  }
  function altura(){
    let base=Infinity;
    for(const p of elegidas){
      const pos=arrastre?.find(a=>a.p===p)?.guia.position||p.centro;
      base=Math.min(base,pos.y-p.mitad.y);
    }
    return elegidas.size?Math.max(0,base):0;
  }
  function ajustarAltura(sentido){
    if(!elegidas.size)return;
    if(arrastre){elevar(-sentido);return;}
    const base=altura();
    if(sentido<0&&base<.005)return aviso('La selección ya está en el suelo');
    preparar();
    delta.y=sentido>0?.25:-Math.min(.25,base);
    terminar(true,true);
  }
  function mover(e,camara){
    if(!arrastre)return;
    apuntar(e,camara);
    const v=rayo.ray.intersectPlane(suelo,new T.Vector3());
    if(!v)return;
    v.sub(punto).clampLength(0,16);
    delta.x=Math.round(v.x*4)/4;delta.z=Math.round(v.z*4)/4;
    actualizar();
  }
  function elevar(d){
    delta.y=T.MathUtils.clamp(delta.y-Math.sign(d)*.25,-16,16);
    actualizar();
  }
  function actualizar(vertical=false){
    if(!arrastre)return;
    const restantes=banco.piezas.filter(a=>!elegidas.has(a));
    let ajuste=null,min=vertical||delta.y!==0?0:.4;
    for(const {p,origen} of arrastre){
      const pos=origen.clone().add(delta);
      for(const a of restantes) if(a.fija){
        for(const k of ['x','y','z'])for(const s of [-1,1]){
          const v=a.centro.clone().sub(pos);
          v[k]+=s*(p.mitad[k]+a.mitad[k]);
          if(v.length()<min){ajuste=v;min=v.length();}
        }
      }
    }
    valido=true;
    for(const {guia,p,origen} of arrastre){
      const v=guia.position.copy(origen).add(delta);
      if(ajuste)v.add(ajuste);
      if(v.y<p.mitad.y-.015||Math.abs(v.x-robot.x)<p.mitad.x+radioRobot&&Math.abs(v.z-robot.z)<p.mitad.z+radioRobot&&
        v.y+p.mitad.y>robot.y&&v.y-p.mitad.y<robot.y+alturaRobot||
        restantes.some(a=>['x','y','z'].every(k=>Math.abs(v[k]-a.centro[k])<p.mitad[k]+a.mitad[k]-.015))) valido=false;
    }
    material.color.setHex(valido?0x00bda7:0xff4433);
  }
  function terminar(confirmar,vertical=false){
    if(!arrastre)return;
    actualizar(vertical);
    if(confirmar&&valido){
      cambio();
      for(const {p,guia} of arrastre){
        banco.tomar(p);
        p.centro.copy(guia.position);p.mesh.quaternion.copy(guia.quaternion);
        banco.colocar(p,p.centro,p.mesh.quaternion,true);
      }
      if(!vertical)aviso(arrastre.length===1?'Pieza fijada':'Conjunto fijado');
    }else if(confirmar) aviso('Espacio ocupado · se conserva la posición anterior');
    for(const {guia} of arrastre) grupo.remove(guia);
    arrastre=null;
  }
  function limpiar(){terminar(false);elegidas.clear();marca.visible=false;}
  function dibujar(){
    let masa=0;centro.set(0,0,0);
    for(const p of elegidas){
      p.borde.material.color.setHex(0xff8600);
      const m=p.cuerpo.collider(0).mass();
      centro.addScaledVector(arrastre?.find(a=>a.p===p)?.guia.position||p.centro,m);masa+=m;
    }
    marca.visible=masa>0;
    if(masa)marca.position.copy(centro.divideScalar(masa));
    return masa;
  }
  return {altura,ajustarAltura,elegir,iniciar,mover,elevar,terminar,limpiar,dibujar,elegidas,get activa(){return !!arrastre;}};
}
