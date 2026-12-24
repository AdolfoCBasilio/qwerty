// @dimforge/rapier3d-compat 0.17.3, distribución ESM original (Apache 2.0).
import R from './vendor/rapier.js';
await R.init();

export const enCanal = (x,z) => Math.abs(x)<9 && Math.abs(z)<3.5;
export const tipos = [
  {nombre:'Caja', tam:[1.2,1.2,1.2], color:0xe49034, densidad:.68},
  {nombre:'Tablón', tam:[2,.28,4], color:0xc99452, densidad:.45},
  {nombre:'Viga', tam:[.5,.5,5], color:0x68849c, densidad:3},
  {nombre:'Boya', tam:[2,.68,2], color:0x35c6ac, densidad:.32}
];

export function crearFisica(){
  const mundo=new R.World({x:0,y:-9.81,z:0});
  const piezas=[];
  function fijo(x,y,z,w,h,d) {
    return mundo.createCollider(R.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(x,y,z));
  }
  fijo(0,-2.5,0,330,1,330);
  for(const s of [-1,1]){
    fijo(0,-.75,s*84,330,2,161);
    fijo(s*87,-.75,0,156,2,7);
  }
  function crear(tipo,x,y,z){
    const {tam,densidad}=tipos[tipo];
    const cuerpo=mundo.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x,y,z).setCcdEnabled(true));
    const forma=R.ColliderDesc.cuboid(...tam.map(v=>v/2)).setDensity(densidad).setFriction(.84);
    mundo.createCollider(forma,cuerpo);
    const pieza={tipo,cuerpo};
    piezas.push(pieza);
    return pieza;
  }
  let acumulado=0;
  function paso(dt){
    acumulado+=Math.min(dt,.1);
    while(acumulado>=1/60){
      for(const {tipo,cuerpo} of piezas){
        if(!cuerpo.isDynamic() || cuerpo.isSleeping()) continue;
        const {x,y,z}=cuerpo.translation();
        const {tam,densidad}=tipos[tipo];
        const fraccion=Math.min(1,Math.max(0,(.32-y)/tam[1]+.5));
        if(!enCanal(x,z) || !fraccion) continue;
        const v=cuerpo.linvel();
        const k=cuerpo.mass()*fraccion/60;
        cuerpo.applyImpulse({x:-v.x*k*3,y:(9.81/densidad-v.y*6)*k,z:-v.z*k*3},true);
        const a=cuerpo.angvel();
        cuerpo.setAngvel({x:a.x*.96,y:a.y*.96,z:a.z*.96},true);
      }
      mundo.step();
      acumulado-=1/60;
    }
  }
  function modo(p,estado){
    const b=p.cuerpo;
    b.setEnabled(estado!=='mano');
    b.setBodyType(estado==='fija'?R.RigidBodyType.Fixed:R.RigidBodyType.Dynamic,true);
    b.setLinvel({x:0,y:0,z:0},true);
    b.setAngvel({x:0,y:0,z:0},true);
  }
  return {mundo,piezas,crear,fijo,paso,modo};
}
