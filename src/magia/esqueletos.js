import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';

// Las criaturas con acabado propio visten sus materiales al llegar.
const vestidas=new Set(['hipogrifo','dragon','centauro','arana','mandragora']);

const cargados=new Map();
// Cada especie se descarga una vez. Las copias comparten geometría y materiales.
export function cargarEspecie(nombre){
  if(!cargados.has(nombre)){
    const url=new URL('../../assets/magia/personajes/'+nombre+'.glb',import.meta.url);
    const pedido=new GLTFLoader().loadAsync(url.href).then(async ({scene})=>vestidas.has(nombre)?(await import('./acabados.js')).vestir(scene):scene);
    pedido.catch(()=>cargados.delete(nombre));
    cargados.set(nombre,pedido);
  }
  return cargados.get(nombre);
}
// h guarda los huesos por nombre: sin girar, todos miran al frente (+z) con y hacia arriba.
export function ejemplar(modelo,radio=3,altura=1){
  const raiz=clone(modelo),h={},mallas={};
  raiz.traverse(o=>{
    if(o.isBone)h[o.name]=o;
    if(o.isSkinnedMesh){
      mallas[o.name]=o;
      // Una esfera holgada evita recalcular la malla deformada en cada cuadro.
      o.boundingSphere=new T.Sphere(new T.Vector3(0,altura,0),radio);
      o.receiveShadow=true;
    }
  });
  return {raiz,h,mallas};
}
export const amortiguar=(a,b,k,dt)=>b+(a-b)*Math.exp(-k*dt);
export function girarHacia(actual,meta,paso){
  const d=Math.atan2(Math.sin(meta-actual),Math.cos(meta-actual));
  return actual+Math.max(-paso,Math.min(paso,d));
}
