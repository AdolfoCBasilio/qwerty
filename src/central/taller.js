import * as T from 'three';
import {crearFisica, tipos, enCanal} from './fisica.js';
import {distrito} from './distrito.js';

export function crearTaller({S,ciudad,P,aviso,activo,volver}){
  const zona=distrito(S,ciudad);
  const f=crearFisica();
  const paredes=new Map();
  let mano=null, tipo=0, cerca=null, altura=1.3, vista=false, puerta=false;
  const frente=new T.Vector3(0,0,-1);
  const limites=new T.Box3(), dim=new T.Vector3();
  const cubo=new T.BoxGeometry(), bordes=new T.EdgesGeometry(cubo);
  function nueva(i,x,y,z){
    const p=f.crear(i,x,y,z);
    p.mesh=new T.Mesh(cubo,new T.MeshStandardMaterial({color:tipos[i].color,roughness:.48,envMapIntensity:.3}));
    p.mesh.scale.fromArray(tipos[i].tam);
    p.mesh.position.set(x,y,z);
    p.linea=new T.LineSegments(bordes,new T.LineBasicMaterial({color:0x162836}));
    p.mesh.add(p.linea); S.add(p.mesh);
    p.caja={off:true,pieza:true};
    ciudad.cajas.push(p.caja);
    return p;
  }
  nueva(0,-2,1,6);
  nueva(0,-4,1,6);
  nueva(1,-6,1,7);
  nueva(3,6,1,2);
  nueva(2,7,1,8);
  const panel=document.createElement('div');
  panel.id='taller';
  const titulo=document.createElement('strong');
  panel.append(titulo);
  const acciones={J:'Tomar',L:'Lanzar',U:'Girar',I:'Inclinar',K:'Fijar',N:'Crear',Y:'Pieza',P:'Central',Delete:'Reciclar'};
  for(const [k,txt] of Object.entries(acciones)){
    const b=document.createElement('button');
    b.textContent=k+' '+txt;
    b.dataset.k=k;
    b.onpointerdown=e=>{e.preventDefault(); ejecutar(k);};
    panel.append(b);
  }
  document.body.append(panel);
  const css=document.createElement('style');
  css.textContent=`
    #taller{display:none;position:fixed;left:50%;top:16%;transform:translateX(-50%);z-index:11;max-width:52vw;background:#081727df;border:1px solid #88dfff52;border-radius:12px;padding:6px;gap:4px;justify-content:center;flex-wrap:wrap}
    body.jugando #taller:not([hidden]){display:flex}
    #taller strong{font:600 12px monospace;color:#89efff;text-align:center;width:100%;padding:3px}
    #taller button{font:700 11px system-ui;background:#29435b;color:white;padding:6px;border:none;border-radius:5px;cursor:pointer}
    #taller button:hover{background:#176f92}
    body:not(.ayudaOn) .hud .dat,body:not(.ayudaOn) #teclasPC,body:not(.ayudaOn) #embestida{display:none!important}
    #taller button:disabled{opacity:.4}
    #invitar,#mision,#tutorial{display:none!important}
    @media(pointer:coarse),(max-height:540px){#taller{top:18%;max-width:58vw;padding:3px}#taller strong{font-size:10px}#taller button{font-size:10px;padding:5px}}
  `;
  document.head.append(css);
  function tomar(p){
    mano=p; altura=1.3;
    f.modo(p,'mano');
    p.caja.off=true; cerca=null;
    p.mesh.material.transparent=true;
    p.mesh.material.opacity=.66;
    p.mesh.material.needsUpdate=true;
    p.linea.material.color.setHex(0x79ffff);
  }
  function colocar(k){
    const p=mano;
    if(!p) return;
    const b=p.cuerpo;
    const destino=p.mesh.position;
    const mitad=dimensiones(p);
    if(k==='K'){
      destino.x=Math.round(destino.x*4)/4;
      destino.z=Math.round(destino.z*4)/4;
      destino.y=Math.round((destino.y-mitad.y)*4)/4+mitad.y;
      if(p.tipo===1 && altura<=.25 && Math.abs(P.y)<1) destino.y=.34+mitad.y;
    }
    const soporte=enCanal(destino.x,destino.z) ? (k==='K' ? .34 : -1.95) : .25;
    destino.y=Math.max(destino.y,soporte+mitad.y);
    const solapa=(x,z,hw,hd,base,techo)=>
      Math.abs(destino.x-x)<mitad.x+hw-.025 && Math.abs(destino.z-z)<mitad.z+hd-.025 &&
      destino.y+mitad.y>base+.025 && destino.y-mitad.y<techo-.025;
    if(Math.abs(destino.x)+mitad.x>161 || Math.abs(destino.z)+mitad.z>161){
      aviso('Muévete hacia el centro para colocar la pieza'); return;
    }
    // Al fijar, alinea los extremos de los tramos contiguos del puente.
    if(k==='K' && p.tipo===1){
      for(const otro of f.piezas){
        if(otro===p || otro.tipo!==1 || !otro.cuerpo.isFixed()) continue;
        const c=otro.caja;
        if(Math.abs(destino.y-otro.mesh.position.y)>.6) continue;
        for(const [eje,transversal,radio] of [['x','z',c.hw],['z','x',c.hd]]){
          const salto=destino[eje]-c[eje];
          if(Math.abs(destino[transversal]-c[transversal])<.6 && Math.abs(Math.abs(salto)-radio-mitad[eje])<.8){
            destino[eje]=c[eje]+Math.sign(salto)*(radio+mitad[eje]);
            destino[transversal]=c[transversal];
            destino.y=otro.mesh.position.y;
          }
        }
      }
    }
    if(solapa(P.x,P.z,.38,.38,P.y,P.y+1.8) ||
       ciudad.cajas.some(c=>!c.off && solapa(c.x,c.z,c.hw,c.hd,c.base||0,c.techo))){
      aviso('Sin espacio · cambia la altura o gira'); return;
    }
    p.mesh.material.opacity=1;
    p.mesh.material.transparent=false;
    p.mesh.material.needsUpdate=true;
    p.linea.material.color.setHex(0x162836);
    b.setTranslation(destino,true);
    b.setRotation(p.mesh.quaternion,true);
    f.modo(p,k==='K'?'fija':'libre');
    if(k==='L') b.setLinvel({x:frente.x*15,y:5+altura*1.2,z:frente.z*15},true);
    mano=null;
  }
  function dimensiones(p){

    p.mesh.updateMatrixWorld();
    limites.setFromObject(p.mesh);
    return limites.getSize(dim).multiplyScalar(.5);
  }
  function ejecutar(k){
    if(!activo()) return;
    switch(k){
      case 'P': volver(); break;
      case 'Delete':
        if(mano){
          f.mundo.removeRigidBody(mano.cuerpo);
          f.piezas.splice(f.piezas.indexOf(mano),1);
          ciudad.cajas.splice(ciudad.cajas.indexOf(mano.caja),1);
          S.remove(mano.mesh);
          mano.mesh.material.dispose();
          mano.linea.material.dispose();
          cerca=mano=null;
        }
        break;
      case 'Y': tipo=(tipo+1)%tipos.length; break;
      case 'N':
        if(mano) return aviso('Suelta la pieza con J');
        if(f.piezas.length>=48) return aviso('48 piezas · reutiliza con J');
        tomar(nueva(tipo,P.x,P.y+2,P.z)); break;
      case 'J':
        if(mano) colocar(k);
        else if(cerca) tomar(cerca);
        else aviso('Acércate a una pieza o crea una con N');
        break;
      case 'K': case 'L': colocar(k); break;
      case 'U': if(mano) mano.mesh.rotateY(Math.PI/4); break;
      case 'I': if(mano) mano.mesh.rotateX(Math.PI/4); break;
    }
  }
  addEventListener('keydown',e=>{
    const k=e.code==='Delete'?'Delete':e.code.slice(3);
    if(!e.repeat && (e.code.startsWith('Key') || k==='Delete') && Object.hasOwn(acciones,k)) ejecutar(k);
  });
  function sincronizar(){
    const existentes=new Set(ciudad.cajas);
    // Incluye las cajas de edificios y planos activos. Un edificio roto pierde su colisión.
    for(const [c,o] of paredes){
      if(c.off || !existentes.has(c)){
        f.mundo.removeCollider(o,true); paredes.delete(c);
      }
    }
    for(const c of ciudad.cajas){
      if(c.pieza || c.off) continue;
      const base=c.base||0, h=c.techo-base;
      let o=paredes.get(c);
      if(!o && h>0 && c.hw>0 && c.hd>0){
        o=f.fijo(c.x,base+h/2,c.z,c.hw*2,h,c.hd*2);
        paredes.set(c,o);
      }
      if(o && (c===zona.puerta || c.dueno)) o.setTranslation({x:c.x,y:base+h/2,z:c.z});
    }
  }
  let reloj=0,anterior='';
  function actualizar(t,dt,yaw,pitch,nivel){
    panel.hidden=!activo();
    zona.grupo.visible=Math.hypot(P.x,P.z)<125;
    frente.set(-Math.sin(yaw),0,-Math.cos(yaw));
    if(mano){
      altura=T.MathUtils.clamp((mano.tipo===1 ? .2 : 1.45)-(pitch-.46)*3,-.18,4.4);
      const mitad=dimensiones(mano);
      mano.mesh.position.copy(P).addScaledVector(frente,3.35);
      mano.mesh.position.y+=Math.max(altura,mitad.y+.01);
      if(mano.tipo===1 && altura<=.25 && Math.abs(P.y)<1) mano.mesh.position.y=.38+mitad.y;
    }
    reloj-=dt;
    if(reloj<=0){sincronizar(); reloj=.1;}
    f.paso(dt);
    let mejor=5, candidato=null, presion=false;
    for(const p of f.piezas){
      if(p===mano) continue;
      const b=p.cuerpo, obj=p.mesh;
      const v=b.translation();
      if(Math.abs(v.x)>161 || Math.abs(v.z)>161 || v.y<-4){
        b.setTranslation({x:-4,y:3,z:6},true); b.setLinvel({x:0,y:0,z:0},true);
      }
      obj.position.copy(b.translation()); obj.quaternion.copy(b.rotation());
      const mitad=dimensiones(p);
      const {x,y,z}=obj.position;
      Object.assign(p.caja,{off:false,x,z,w:mitad.x+.45,d:mitad.z+.45,hw:mitad.x,hd:mitad.z,
        base:y-mitad.y,techo:y+mitad.y});
      if(Math.abs(x-4)<1.35 && Math.abs(z-6)<1.35 && y-mitad.y<.55) presion=true;
      const dist=P.distanceTo(obj.position);
      if(dist<5){
        const coste=dist-.6*((x-P.x)*frente.x+(z-P.z)*frente.z);
        if(coste<mejor){mejor=coste;candidato=p;}
      }
      p.linea.material.color.setHex(b.isFixed()?0x5cdbad:0x162836);
    }
    cerca=mano?null:candidato;
    if(cerca) cerca.linea.material.color.setHex(0xfffa83);
    const sobre=(x,z)=>Math.abs(P.x-x)<1.4&&Math.abs(P.z-z)<1.4&&P.y<1;
    const encendido=presion||sobre(4,6)||(Math.abs(P.x)<2.5 && Math.abs(P.z+6)<1 && puerta);
    if(encendido!==puerta){puerta=encendido;if(activo()) aviso(puerta?'Compuerta abierta':'Compuerta cerrada');}
    zona.animar(t,dt,puerta,nivel);
    if(!vista && P.distanceTo(zona.nucleo.position)<2){
      vista=true; zona.nucleo.visible=false; aviso('Núcleo recuperado · Central 01');
    }
    const msg=mano?tipos[mano.tipo].nombre+' · Mira arriba o abajo para mover':(cerca?'J · '+tipos[cerca.tipo].nombre+'   /   ':'')+'N · '+tipos[tipo].nombre+(vista?'   ✓ Núcleo':'');
    if(msg!==anterior){
      titulo.textContent=msg; anterior=msg;
      for(const b of panel.querySelectorAll('button')){
        const k=b.dataset.k;
        b.hidden=mano?'NY'.includes(k):('LUIK'.includes(k)||k==='Delete');
        if(k==='J'){b.textContent=mano?'J Soltar':'J Tomar';b.disabled=!mano&&!cerca;}
      }
    }
  }
  return {actualizar,enCanal,piezas:f.piezas,get mano(){return mano;},get abierta(){return puerta;},get nucleo(){return vista;}};
}
