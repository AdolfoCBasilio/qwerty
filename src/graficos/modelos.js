import * as T from 'three';

const bibliotecas=new Map();
async function biblioteca(url){
  const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
  return (await new GLTFLoader().loadAsync(url.href)).scene;
}

// Un lote por especie, sin duplicar sus vértices por ejemplar.
export async function cargarLotes(url,plantaciones){
  if(!bibliotecas.has(url.href))bibliotecas.set(url.href,biblioteca(url));
  const scene=await bibliotecas.get(url.href);
  const grupo=new T.Group(),objeto=new T.Object3D();
  for(const [nombre,lista] of Object.entries(plantaciones)){
    const geo=scene.getObjectByName(nombre)?.geometry;
    if(!geo?.attributes.color)throw new Error('Falta geometría con color en '+nombre);
    if(!geo.attributes.normal)geo.computeVertexNormals();
    const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.93});
    const lote=new T.InstancedMesh(geo,material,lista.length);
    lote.name=nombre;
    lote.receiveShadow=true;
    lote.castShadow=['Roble','Abedul','Roca'].includes(nombre);
    lista.forEach(([x,y,z,escala,angulo],i)=>{
      objeto.position.set(x,y,z);
      objeto.rotation.y=angulo;
      objeto.scale.setScalar(escala);
      objeto.updateMatrix();
      lote.setMatrixAt(i,objeto.matrix);
    });
    grupo.add(lote);
  }
  return grupo;
}
