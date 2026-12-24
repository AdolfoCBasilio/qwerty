import * as T from 'three';
import {crearCiudad,MITAD} from '../ciudad.js';
import {fusibles,reactor,taller} from './distrito.js';

export function ciudadCentral(scene){
  const mapa=crearCiudad(scene,{ligero:true,laboratorio:true});
  mapa.limitarTrafico(0,0);
  scene.background=new T.Color('#182543');
  scene.fog=new T.FogExp2('#253c61',.019);
  const cielo=new T.HemisphereLight('#bbcfff','#8981b4',1.65);
  const luna=new T.DirectionalLight('#ffe3c4',1.7);
  luna.position.set(-8,15,8);
  scene.add(cielo,luna);
  const metal=new T.MeshStandardMaterial({color:'#394967',metalness:.35,roughness:.46});
  const oscuro=new T.MeshStandardMaterial({color:'#172237'});
  const blanco=new T.MeshStandardMaterial({color:'#a6bed0'});
  const led=color=>new T.MeshBasicMaterial({color});
  const oro=led('#ffbc54'),red=led('#ff504b'),circuito=led('#364769'),verde=led('#75ffe3');
  const caja=new T.BoxGeometry();
  const solidos=[];
  function bloque(mat,x,y,z,w,h,d,solido=false){
    const m=new T.Mesh(caja,mat);
    m.position.set(x,y,z);
    m.scale.set(w,h,d);
    scene.add(m);
    if(solido)solidos.push({x,z,w:w/2+.34,d:d/2+.34,techo:y+h/2});
    return m;
  }
  function letrero(texto,x,y,z,w){
    const c=document.createElement('canvas');
    c.width=768;c.height=128;
    const ctx=c.getContext('2d');
    ctx.fillStyle='#0c1930';ctx.fillRect(0,0,768,128);
    ctx.fillStyle='#c9faff';ctx.font='bold 72px monospace';ctx.textAlign='center';
    ctx.fillText(texto,384,89);
    const map=new T.CanvasTexture(c);
    map.colorSpace=T.SRGBColorSpace;
    const placa=new T.Mesh(new T.PlaneGeometry(w,w/6),new T.MeshBasicMaterial({map}));
    placa.position.set(x,y,z);
    scene.add(placa);
  }
  bloque(metal,0,.12,0,26,.24,26);
  for(let i=-12;i<=12;i+=2){
    bloque(oscuro,i,.245,0,.032,.01,26);
    bloque(oscuro,0,.245,i,26,.01,.032);
  }
  for(const lado of [-1,1]){
    for(let i=0;i<5;i++){
      const x=lado*11.8,z=11-i*5;
      bloque(oscuro,x,1.8,z,.28,3.6,.28,true);
      bloque(circuito,x,3.5,z,.34,1.2,.34);
    }
    for(let j=0;j<7;j++)bloque(oro,lado*1.35,.261,10-j*1.65,.1,.02,.9);
  }
  // Subestación y canalizaciones.
  const [rx,rz]=reactor;
  bloque(oscuro,rx,1.8,rz,4,3.6,2.8,true);
  letrero('01 / CENTRAL',0,3,-2.57,3.8);
  for(const lado of [-1,1]){
    bloque(blanco,lado*1.79,1.45,-2.55,.35,2.4,.28);
    bloque(red,lado*.97,1.5,-2.55,.14,1.65,.2);
    for(let i=0;i<3;i++){
      bloque(metal,lado*1.32,4+i*.45,-4,1.04,.34,1.04);
      bloque(red,lado*1.32,4.2+i*.45,-4,.9,.08,.9);
    }
  }
  const rotor=new T.Mesh(new T.TorusGeometry(.57,.105,8,36),red);
  rotor.position.set(0,1.55,-2.48);
  scene.add(rotor);
  bloque(circuito,4,.27,-1,8,.036,.16);
  bloque(circuito,0,.27,-2,.16,.036,2);
  bloque(circuito,8,.27,-4,.16,.036,6);
  // Taller abierto por el frente.
  bloque(oscuro,8,2.6,-11,9,5.2,.4,true);
  for(const x of [3.7,12.3]){
    bloque(metal,x,2.6,-7.5,.4,5.2,7,true);
    bloque(circuito,x,2.6,-3.98,.22,4.9,.06);
  }
  const cubierta=bloque(metal,8,5.25,-7.5,9,.34,7.4);
  letrero('TALLER / Q',8,4.79,-3.74,5.8);
  const [tx,tz]=taller;
  const banco=[bloque(metal,tx,.85,tz,3,1.2,1.2),bloque(verde,tx,1.47,tz,3.15,.09,1.3),
    bloque(oscuro,tx,2,-7.5,2,.96,.13)];
  for(let i=0;i<5;i++)banco.push(bloque(verde,7.32+i*.34,2,-7.41,.21,.5,.04));
  const luces=[[-1,3,0],[8,3,-6],[-7,4,4]].map(([x,y,z])=>{
    const l=new T.PointLight('#42fadc',0,13);
    l.position.set(x,y,z);scene.add(l);return l;
  });
  const repuestos=fusibles.map(([x,z])=>{
    bloque(oscuro,x,.39,z,1.25,.28,1.25);
    const g=new T.Group();
    for(let j=-1;j<=1;j++){
      const m=new T.Mesh(new T.CylinderGeometry(j?.36:.26,j?.36:.26,j?.16:.88,8),j?blanco:oro);
      m.position.y=j*.5;g.add(m);
    }
    g.position.set(x,1.3,z);
    scene.add(g);return g;
  });
  const indicador=new T.Mesh(new T.ConeGeometry(.31,.48,4),oro);
  indicador.rotation.z=Math.PI;
  scene.add(indicador);
  const obstaculos=[...mapa.cajas,...solidos];
  const bancoFisico={x:tx,z:tz,w:1.84,d:1,techo:2.5,off:true};
  obstaculos.push(bancoFisico);
  function mover(p){
    p.x=T.MathUtils.clamp(p.x,-MITAD+1,MITAD-1);
    p.z=T.MathUtils.clamp(p.z,-MITAD+1,MITAD-1);
    for(const b of obstaculos){
      if(b.off||p.y>=b.techo)continue;
      const dx=p.x-b.x,dz=p.z-b.z;
      if(Math.abs(dx)>=b.w||Math.abs(dz)>=b.d)continue;
      if(b.w-Math.abs(dx)<b.d-Math.abs(dz))p.x=b.x+(dx<0?-b.w:b.w);
      else p.z=b.z+(dz<0?-b.d:b.d);
    }
  }
  function distanciaCamara(origen,dir){
    let distancia=4.4;
    for(const b of obstaculos){
      if(b.off||Math.abs(origen.x-b.x)>b.w+5||Math.abs(origen.z-b.z)>b.d+5)continue;
      for(let d=.1;d<distancia;d+=.1){
        if(origen.y-dir.y*d<b.techo&&Math.abs(origen.x-dir.x*d-b.x)<b.w-.14&&Math.abs(origen.z-dir.z*d-b.z)<b.d-.14){
          distancia=d;break;
        }
      }
    }
    return distancia;
  }
  function pintar(s,t,dt,p,meta){
    const activo=s.ciudad>=7,base=s.ciudad===15;
    mapa.luz(activo?1:.15);
    mapa.update(t,dt,p);
    red.color.set(activo?'#55ffe2':'#ff504b');
    circuito.color.set(activo?'#69ffdf':'#364769');
    luces.forEach(l=>l.intensity=activo?26:0);
    repuestos.forEach((g,i)=>{
      g.visible=!(s.ciudad&1<<i);
      g.rotation.y=t;g.position.y=1.34+.12*Math.sin(t*2+i);
    });
    cubierta.visible=!(Math.abs(p.x-8)<5&&Math.abs(p.z+7.5)<5);
    banco.forEach(m=>m.visible=base);
    bancoFisico.off=!base;
    indicador.position.set(meta.destino[0],(s.ciudad===3?5:2.73)+.14*Math.sin(t*3),meta.destino[1]);
    indicador.visible=!base;
    indicador.rotation.y=t;
  }
  return {mover,pintar,distanciaCamara};
}
