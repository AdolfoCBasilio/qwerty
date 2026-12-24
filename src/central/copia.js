import * as T from 'three';

export function crearCopia(grupo,banco,robot,piloto,confirmar,aviso){
  const fantasma=new T.Group(),material=new T.MeshBasicMaterial({transparent:true,opacity:.54,depthWrite:false});
  grupo.add(fantasma);
  let datos=[],valida=false;
  function actualizar(){
    valida=true;
    for(const m of fantasma.children){
      if(!banco.libre(m.position,m.userData.mitad,robot)){valida=false;break;}
    }
    material.color.setHex(valida?0x00caa3:0xff5443);
  }
  function iniciar(items){
    if(!items.length)return aviso('Apunta a una pieza o selecciona una estructura');
    piloto.limpiar();
    datos=items;
    const ancho=Math.max(...items.map(a=>a.centro.x+a.mitad.x))-Math.min(...items.map(a=>a.centro.x-a.mitad.x));
    for(const a of items){
      const m=new T.Mesh(a.mesh.geometry,material);
      m.position.copy(a.centro);m.position.x+=ancho;
      m.quaternion.copy(a.mesh.quaternion);m.userData.mitad=a.mitad.clone();
      fantasma.add(m);
    }
    actualizar();
  }
  function tecla(k){
    if(!datos.length)return;
    if(k==='Enter'||k==='NumpadEnter'||k==='Escape'){
      if(k!=='Escape'){
        actualizar();
        if(!valida)return aviso('Espacio ocupado · Mueve la copia');
        confirmar(datos.map((a,i)=>({tipo:a.tipo,pos:fantasma.children[i].position.toArray(),rot:a.mesh.quaternion.toArray(),modo:'fija'})));
        aviso('Copia fijada · Ctrl o ⌘ + Z para deshacer');
      }
      fantasma.clear();datos=[];return;
    }
    const x=Number(k==='ArrowRight')-Number(k==='ArrowLeft'),z=Number(k==='ArrowDown')-Number(k==='ArrowUp');
    const y=Number(['PageUp','Equal','NumpadAdd'].includes(k))-Number(['PageDown','Minus','NumpadSubtract'].includes(k));
    const giro=Math.round(piloto.vista.giro/(Math.PI/2))*Math.PI/2;
    const delta=new T.Vector3(x,y,z).applyAxisAngle(new T.Vector3(0,1,0),giro).multiplyScalar(.25);
    for(const m of fantasma.children)m.position.add(delta);
    actualizar();
  }
  return {iniciar,tecla,get activa(){return datos.length>0;},get valida(){return valida;},get cantidad(){return datos.length;}};
}
