import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export function autoSauce(){
  const piezas=[];
  const azul='#60bce5',cromo='#d2dce2',cristal='#23384c',goma='#151820';
  function agregar(geo,color,x,y,z){
    const g=geo.index?geo.toNonIndexed():geo;
    const c=new T.Color(color),rgb=new Float32Array(g.attributes.position.count*3);
    for(let i=0;i<rgb.length;i+=3)c.toArray(rgb,i);
    g.setAttribute('color',new T.BufferAttribute(rgb,3));
    piezas.push(g.translate(x,y,z));
  }
  function caja(color,x,y,z,w,h,d,r=0,angulo=0){
    const geo=r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d);
    agregar(geo.rotateZ(angulo),color,x,y,z);
  }
  function disco(color,x,y,z,r,d,frontal=false){
    const geo=new T.CylinderGeometry(r,r,d,16);
    agregar(frontal?geo.rotateZ(Math.PI/2):geo.rotateX(Math.PI/2),color,x,y,z);
  }
  caja(azul,0,.31,0,3.84,.72,1.52,.14);
  caja(azul,-1.27,.66,0,1.23,.14,1.48,.065);
  caja(cristal,.14,.93,0,1.9,.65,1.37,.12);
  caja('#fffaf0',.14,1.28,0,1.96,.13,1.47,.06);
  for(const s of [-1,1]){
    caja(cristal,.14+s*.98,.95,0,.07,.67,1.29,0,-s*.36);
    caja(cromo,0,.48,s*.763,3.71,.045,.025);
    caja(azul,.21,.94,s*.69,.065,.63,.05);
    caja(cromo,.06,.56,s*.776,.18,.04,.035);
    caja(cromo,1.92*s,.055,0,.15,.15,1.61,.055);
    disco(cromo,-1.9,.49,s*.56,.158,.08,true);
    disco('#ffe6a0',-1.95,.49,s*.56,.118,.04,true);
    caja('#ab2026',1.91,.45,s*.61,.05,.24,.16);
    for(const lado of [-1,1]){
      caja(azul,.14+lado*.99,.95,s*.676,.088,.68,.064,0,-lado*.36);
      const x=lado*1.23;
      disco(goma,x,0,s*.7,.36,.25);
      disco(cromo,x,0,s*.835,.206,.035);
      disco('#76838d',x,0,s*.86,.13,.03);
    }
  }
  caja(goma,-1.925,.34,0,.04,.32,.74);
  for(let i=0;i<4;i++)caja(cromo,-1.955,.23+i*.07,0,.03,.029,.73);
  // Una sola llamada de dibujo para todas las piezas del coche.
  const coche=new T.Mesh(mergeGeometries(piezas),new T.MeshStandardMaterial({
    vertexColors:true,roughness:.41,metalness:.22
  }));
  coche.receiveShadow=true;
  coche.position.set(3.03,1.32,.16);
  coche.rotation.set(0,1.42,.43,'YXZ');
  return coche;
}
