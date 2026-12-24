import * as T from 'three';
import {cargarEspecie,ejemplar,amortiguar,girarHacia} from './esqueletos.js';
import {dragon as mover} from './andares.js';
import {pasada,guardia,invade,cadaCuanto,primera,duracion} from './bestiario.js';
import {suelo,agua} from './terreno.js';

const N=170;
// Llamas: puntos que nacen en el hocico, se abren y se apagan.
function crearFuego(escena){
  const pos=new Float32Array(N*3).fill(-999),vida=new Float32Array(N),vel=Array.from({length:N},()=>new T.Vector3());
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(pos,3));
  geo.setAttribute('vida',new T.BufferAttribute(vida,1));
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{alto:{value:800}},
    vertexShader:`attribute float vida;varying float v;uniform float alto;
      void main(){v=vida;vec4 q=modelViewMatrix*vec4(position,1.);
      gl_PointSize=min(180.,alto*mix(3.6,.9,vida)/max(1.,-q.z));gl_Position=projectionMatrix*q;}`,
    fragmentShader:`varying float v;void main(){float d=length(gl_PointCoord-.5)*2.;
      float a=smoothstep(1.,0.,d)*smoothstep(0.,.35,v);if(a<.01)discard;
      vec3 c=mix(vec3(.75,.09,.02),mix(vec3(1.,.42,.06),vec3(1.,.93,.6),smoothstep(.65,1.,v)),smoothstep(.1,.6,v));
      gl_FragColor=vec4(c*a*.8,a);}`});
  const nube=new T.Points(geo,mat);nube.frustumCulled=false;nube.visible=false;escena.add(nube);
  let siguiente=0,resto=0;
  return (dt,activo,origen,dir)=>{
    resto+=activo?dt*110:0;
    let vivos=0;
    for(;resto>=1;resto--){
      const i=siguiente=(siguiente+1)%N;
      vida[i]=1;origen.toArray(pos,i*3);
      vel[i].copy(dir).multiplyScalar(30+Math.random()*13);
      vel[i].x+=(Math.random()-.5)*8;vel[i].y+=(Math.random()-.5)*7;vel[i].z+=(Math.random()-.5)*8;
    }
    for(let i=0;i<N;i++){
      if(vida[i]<=0)continue;
      vida[i]-=dt/1.35;vivos++;
      vel[i].multiplyScalar(Math.exp(-1.1*dt));vel[i].y+=3*dt;
      pos[i*3]+=vel[i].x*dt;pos[i*3+1]+=vel[i].y*dt;pos[i*3+2]+=vel[i].z*dt;
      if(vida[i]<=0)pos[i*3+1]=-999;
    }
    nube.visible=vivos>0;
    if(vivos){mat.uniforms.alto.value=innerHeight;geo.attributes.position.needsUpdate=geo.attributes.vida.needsUpdate=true;}
  };
}

export function crearDragon({escena,p,audio,mancha,informar,alFuego}){
  const escala=2.7,meta={},pos=new T.Vector3(0,74,-172),antes=new T.Vector3(),dir=new T.Vector3(),boca=new T.Vector3(),hacia=new T.Vector3();
  const fuego=crearFuego(escena),sombra=mancha(17,.34);
  let cuerpo,espera=primera,estado='guardia',u=0,angulo=0,centro={x:0,y:0,z:0},reloj=0,fase=0,fuerza=.45,abre=0,frena=0;
  let giro=0,alabeo=0,cabeceo=0,rugio=false,quema=0,ronda=0,miraX=0,miraY=0;
  const marca=[ 'Umbraz, el dragón',0,-172];
  cargarEspecie('dragon').then(modelo=>{
    cuerpo=ejemplar(modelo,14,0);
    cuerpo.raiz.scale.setScalar(escala);cuerpo.raiz.rotation.order='YXZ';
    escena.add(cuerpo.raiz);
  }).catch(e=>console.warn('Sin dragón',e));
  function iniciarPasada(){
    estado='pasada';u=0;rugio=false;
    centro={x:p.x*.75,y:p.y,z:p.z*.75};
    // Entra por donde ya estaba para no aparecer de golpe.
    angulo=Math.atan2(-pos.x,-pos.z);
    informar('🐉 ¡Mira arriba! Umbraz sobrevuela el castillo');
    audio.rugido(.55);
  }
  return {marca,pos,get estado(){return estado;},get cerca(){return Math.max(0,1-pos.distanceTo(p)/95);},
    llamar(){if(estado==='guardia')iniciarPasada();},
    actualizar(dt,t,jugando,vuelo,protegido){
      if(!cuerpo||dt<=0)return;
      antes.copy(pos);reloj+=dt;
      if(jugando)espera-=dt;
      const intruso=jugando&&vuelo&&invade(p);
      if(intruso&&estado!=='defensa'){
        estado='defensa';quema=1.6;informar('🐉 Umbraz protege las montañas · ¡Retírate!');audio.rugido(.8);
      }else if(!intruso&&estado==='defensa'){
        ronda+=dt;
        if(ronda>2.5){estado='guardia';espera=Math.max(espera,35);}
      }else if(estado==='guardia'&&espera<=0&&jugando)iniciarPasada();
      if(intruso)ronda=0;
      let ritmo=.9,dispara=false;
      if(estado==='pasada'){
        u+=dt/duracion;
        pasada(u,centro,angulo,meta);
        // Se integra suave a la ruta desde su vuelo de guardia.
        const k=1-Math.exp(-dt*(1+u*14));
        pos.x+=(meta.x-pos.x)*k;pos.y+=(meta.y-pos.y)*k;pos.z+=(meta.z-pos.z)*k;
        if(!rugio&&u>.41){rugio=true;audio.rugido(1);}
        dispara=u>.44&&u<.53;ritmo=.8;
        if(u>=1){estado='guardia';espera=cadaCuanto;reloj=Math.atan2(pos.x,pos.z)/.085;}
      }else if(estado==='defensa'){
        const r=Math.max(1,Math.hypot(p.x,p.z)),lejos=27;
        meta.x=p.x+p.x/r*lejos;meta.z=p.z+p.z/r*lejos;meta.y=p.y+5;
        const d=Math.hypot(meta.x-pos.x,meta.y-pos.y,meta.z-pos.z),v=Math.min(d,dt*Math.min(62,9+d*1.6));
        if(d>.01){pos.x+=(meta.x-pos.x)/d*v;pos.y+=(meta.y-pos.y)/d*v;pos.z+=(meta.z-pos.z)/d*v;}
        if(d<13){
          quema-=dt;ritmo=1.35;
          dispara=quema<0&&quema>-1.1;
          if(quema<-1.1){quema=2.6;audio.rugido(.8);}
          if(dispara&&quema<-.45){
            if(protegido)informar('Tu guardián detiene las llamas');
            else alFuego(-p.x/r,-p.z/r);
          }
        }
      }else{
        guardia(reloj,meta);
        const k=1-Math.exp(-dt*.7);
        pos.x+=(meta.x-pos.x)*k;pos.y+=(meta.y-pos.y)*k;pos.z+=(meta.z-pos.z)*k;
      }
      const dx=pos.x-antes.x,dz=pos.z-antes.z,vx=Math.hypot(dx,dz)/dt;
      const frente=estado==='defensa'&&vx<14?Math.atan2(p.x-pos.x,p.z-pos.z):vx>1?Math.atan2(dx,dz):giro;
      const previo=giro;
      giro=girarHacia(giro,frente,dt*(estado==='defensa'?2.4:1.5));
      const vira=Math.atan2(Math.sin(giro-previo),Math.cos(giro-previo))/dt;
      alabeo=amortiguar(alabeo,Math.max(-.6,Math.min(.6,-vira*1.1)),2.5,dt);
      frena=amortiguar(frena,estado==='defensa'&&vx<16?1:0,3,dt);
      cabeceo=amortiguar(cabeceo,-Math.atan2(pos.y-antes.y,Math.max(.2,Math.hypot(dx,dz)))*(1-frena)*.8,3,dt);
      // Planea en la parte baja de la pasada y bate fuerte cuando sostiene el vuelo.
      const planea=estado==='pasada'&&u>.38&&u<.62;
      fuerza=amortiguar(fuerza,planea?.1:frena>.5?.72:.5,2,dt);
      const faseAntes=Math.sin(fase);
      fase+=dt*ritmo*(2.9+frena*1.8);
      if(faseAntes>0&&Math.sin(fase)<=0&&!planea)audio.aleteo(Math.max(0,1-pos.distanceTo(p)/120));
      abre=amortiguar(abre,dispara||estado==='pasada'&&u>.4&&u<.5?1:frena*.25,7,dt);
      const {raiz,h}=cuerpo;
      raiz.position.copy(pos);raiz.rotation.set(cabeceo,giro,alabeo);
      // La cabeza busca a quien juega cuando pasa cerca.
      hacia.copy(p).sub(pos);
      const d=hacia.length(),rel=Math.atan2(Math.sin(Math.atan2(hacia.x,hacia.z)-giro),Math.cos(Math.atan2(hacia.x,hacia.z)-giro));
      const atento=d<110&&Math.abs(rel)<1.3;
      miraY=amortiguar(miraY,atento?rel*.8:0,2.2,dt);
      miraX=amortiguar(miraX,atento?Math.min(.9,Math.max(-.5,-Math.asin(hacia.y/d)*.8)):0,2.2,dt);
      mover(h,t,{fase,fuerza,boca:abre,mirarX:miraX,mirarY:miraY,frena});
      if(dispara||abre>.3){
        raiz.updateMatrixWorld(true);
        h.cabeza.localToWorld(boca.set(0,-.1,1.5));
        dir.copy(p).sub(boca).normalize();
        if(estado==='pasada')dir.set(Math.sin(giro),-.25,Math.cos(giro)).normalize();
      }
      fuego(dt,dispara,boca,dir);
      const piso=Math.max(agua,suelo(pos.x,pos.z));
      sombra.visible=Math.max(Math.abs(pos.x),Math.abs(pos.z))<88;
      sombra.position.set(pos.x,piso+.16,pos.z);
      marca[1]=pos.x;marca[2]=pos.z;
    }
  };
}
