import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {planos} from './materiales.js';

// La herramienta se dibuja en su propia escena para que no atraviese la pared.
export function crearBrazo(entorno){
  const escena=new T.Scene(),cam=new T.PerspectiveCamera(54,1,.01,4);
  escena.environment=entorno;escena.environmentIntensity=.65;
  const sol=new T.DirectionalLight(0xfff6df,2.2);
  sol.position.set(-2,4,2);escena.add(sol,new T.HemisphereLight(0xf2fdff,0x637684,1.3));
  const base=new T.Group();escena.add(base);
  const acabado=(color,metalness=.44)=>new T.MeshStandardMaterial({color,metalness,roughness:.36});
  const marfil=acabado(0xffebca),negro=acabado(0x192534),titanio=acabado(0x8895a0,.85),oro=acabado(0xff9f05);
  const luz=new T.MeshBasicMaterial({color:0x28edff});
  function caja(p,m,x,y,z,w,h,d,r=.012){
    const a=new T.Mesh(new RoundedBoxGeometry(w,h,d,2,r),m);
    a.position.set(x,y,z);p.add(a);return a;
  }
  caja(base,negro,0,0,.19,.22,.215,.57,.045);
  caja(base,marfil,0,0,.24,.26,.26,.45,.06);
  caja(base,titanio,0,0,.025,.235,.24,.06,.03);
  caja(base,negro,0,.125,.22,.13,.025,.26);
  caja(base,luz,0,.141,.2,.028,.008,.16);
  for(let i=0;i<3;i++)caja(base,negro,-.129,.012,.11+i*.05,.009,.103,.021);
  caja(base,oro,0,0,-.065,.29,.178,.12,.035);
  const dedos=[-1,1].map(lado=>{
    const dedo=new T.Group();base.add(dedo);
    dedo.position.set(.114*lado,0,-.11);
    caja(dedo,oro,0,0,-.085,.052,.077,.21);
    caja(dedo,titanio,0,.042,0,.041,.012,.043);
    caja(dedo,negro,-lado*.029,0,-.18,.042,.084,.089);
    return dedo;
  });
  const muestra=caja(base,acabado(0xffffff),0,.071,-.235,.205,.205,.205);
  const lineas=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(.205,.205,.205)),new T.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.4}));
  muestra.add(lineas);
  let tiempo=0,anterior=-1,cambio=0,evento=0,impulso=0;
  function dibujar(render,banco,dt,vel,aire){
    cam.aspect=render.domElement.width/render.domElement.height;cam.updateProjectionMatrix();
    const tipo=banco.obra.activa?banco.obra.tipo:-1;
    if(tipo!==anterior){
      anterior=tipo;cambio=1;
      muestra.visible=tipo>=0;
      if(tipo>=0){
        const pl=planos[tipo],max=Math.max(...pl.medidas);
        muestra.material.color.setHex(pl.color);
        muestra.material.emissive.setHex(tipo===5?0xffac34:0);
        muestra.material.transparent=tipo===4;muestra.material.opacity=tipo===4?.6:1;
        muestra.scale.set(...pl.medidas.map(n=>Math.max(.29,n/max)));
        muestra.rotation.set(.1,.42,0);
      }
    }
    if(evento!==banco.evento){evento=banco.evento;impulso=1;}
    impulso=Math.max(0,impulso-dt*4);cambio=Math.max(0,cambio-dt*5);
    const avance=Math.sin(impulso*Math.PI),andar=aire?0:Math.min(1,vel/4);
    tiempo+=dt*(1.7+vel*2.4);
    const factor=Math.min(1,cam.aspect/.99);
    base.scale.setScalar(factor);
    base.position.set((.34*cam.aspect+.013*Math.sin(tiempo)*andar)*factor**.25,
      -.32-.013*Math.sin(tiempo*2)*andar-.12*cambio+.06*avance,-1.04-.18*avance);
    base.rotation.set(.25+.13*avance,.38+.19*avance,-.16+.12*avance*banco.accionBrazo);
    dedos.forEach((d,i)=>d.rotation.y=(i?1:-1)*(.04-.34*avance-(tipo<0?.25:0)));
    render.autoClear=false;render.clearDepth();render.render(escena,cam);render.autoClear=true;
  }
  return {dibujar};
}
