import * as T from 'three';
import {cargarEspecie,ejemplar,amortiguar,girarHacia} from './esqueletos.js';
import {dragon as mover} from './andares.js';
import {pasada,guardia,invade,cadaCuanto,primera,duracion} from './bestiario.js';
import {suelo,agua} from './terreno.js';

const movil=matchMedia('(pointer:coarse)').matches,N=movil?240:460,CHISPAS=movil?60:140;
// Llamarada: lenguas de fuego que nacen blancas en las fauces, se abren enormes y mueren en humo. Las últimas son chispas.
function crearFuego(escena){
  const total=N+CHISPAS,pos=new Float32Array(total*3).fill(-999),vida=new Float32Array(total),dado=new Float32Array(total);
  const vel=Array.from({length:total},()=>new T.Vector3()),dura=new Float32Array(total).fill(1),lado=new T.Vector3();
  const geo=new T.BufferGeometry();
  for(let i=0;i<total;i++)dado[i]=i<N?Math.random():2+Math.random();
  geo.setAttribute('position',new T.BufferAttribute(pos,3));
  geo.setAttribute('vida',new T.BufferAttribute(vida,1));
  geo.setAttribute('dado',new T.BufferAttribute(dado,1));
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    uniforms:{alto:{value:800},tope:{value:movil?320:720}},
    vertexShader:`attribute float vida;attribute float dado;varying float v,d;uniform float alto,tope;
      void main(){v=vida;d=dado;vec4 q=modelViewMatrix*vec4(position,1.);
      float t=d>1.5?.34:mix(36.,5.,pow(vida,.62))*(.75+.5*d);
      gl_PointSize=min(tope,alto*t/max(1.,-q.z));gl_Position=projectionMatrix*q;}`,
    fragmentShader:`varying float v,d;
      float azar(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*45758.5);}
      float ruido(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(azar(i),azar(i+vec2(1,0)),f.x),mix(azar(i+vec2(0,1)),azar(i+vec2(1,1)),f.x),f.y);}
      void main(){
        vec2 p=gl_PointCoord-.5;float r=length(p)*2.;
        if(d>1.5){float a=smoothstep(1.,.1,r)*smoothstep(0.,.3,v);gl_FragColor=vec4(vec3(1.,.5,.12)*a*1.6,0.);return;}
        float g=d*6.283+(1.-v)*1.6*(d-.5);p=mat2(cos(g),-sin(g),sin(g),cos(g))*p;
        vec2 q=p*4.2+d*37.;float n=ruido(q+vec2(0,v*3.))*.62+ruido(q*2.3-v*4.)*.38;
        float forma=smoothstep(0.,.42,(1.-r)*1.25-(1.-n)*.62)*smoothstep(0.,.14,v);
        if(forma<.01)discard;
        float calor=clamp(v*1.25-.28+(n-.5)*1.15-r*.22,0.,1.);
        vec3 c=mix(vec3(.05,.035,.03),vec3(.85,.10,.015),smoothstep(.02,.28,calor));
        c=mix(c,vec3(1.15,.30,.025),smoothstep(.22,.52,calor));c=mix(c,vec3(1.6,.98,.36),smoothstep(.58,.98,calor));
        float humo=1.-smoothstep(.05,.45,calor);
        float a=forma*mix(.40,.36,humo)*smoothstep(1.,.93,v+.0);
        gl_FragColor=vec4(c*a,a*mix(.72,.97,humo));}`});
  const nube=new T.Points(geo,mat);nube.frustumCulled=false;nube.visible=false;nube.renderOrder=5;escena.add(nube);
  // Resplandor que pinta el piso mientras cae el fuego.
  const brillo=new T.Mesh(new T.CircleGeometry(1,40).rotateX(-Math.PI/2),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{f:{value:0}},
    vertexShader:'varying vec2 q;void main(){q=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 q;uniform float f;void main(){float a=pow(max(0.,1.-length(q)),1.8)*f;gl_FragColor=vec4(vec3(1.,.34,.06)*a,a);}'}));
  brillo.visible=false;brillo.scale.setScalar(52);escena.add(brillo);
  const nada=new T.Vector3();
  let siguiente=0,chispa=0,resto=0,ardor=0;
  const nace=(i,origen,dir,rapidez,abre,dt,arrastre)=>{
    vida[i]=1;dura[i]=i<N?1.7+Math.random()*.8:1.6+Math.random()*1.4;
    vel[i].copy(dir).multiplyScalar(rapidez*(.8+Math.random()*.4));
    lado.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(abre);vel[i].add(lado).add(arrastre);
    const a=Math.random()*dt;pos[i*3]=origen.x+vel[i].x*a;pos[i*3+1]=origen.y+vel[i].y*a;pos[i*3+2]=origen.z+vel[i].z*a;
  };
  return (dt,activo,origen,dir,t=0,arrastre=nada)=>{
    resto+=activo?dt*N/2.1:0;
    let vivos=0;
    for(;resto>=1;resto--){
      siguiente=(siguiente+1)%N;nace(siguiente,origen,dir,115,31,dt,arrastre);
      if(Math.random()<CHISPAS/N){chispa=(chispa+1)%CHISPAS;nace(N+chispa,origen,dir,98,58,dt,arrastre);}
    }
    for(let i=0;i<total;i++){
      if(vida[i]<=0)continue;
      vida[i]-=dt/dura[i];vivos++;
      const f=Math.exp((i<N?-1.05:-.7)*dt);
      vel[i].multiplyScalar(f);vel[i].y+=(i<N?5.5:-3)*dt;
      pos[i*3]+=vel[i].x*dt;pos[i*3+1]+=vel[i].y*dt;pos[i*3+2]+=vel[i].z*dt;
      if(i<N){const y=suelo(pos[i*3],pos[i*3+2])+1.5;if(pos[i*3+1]<y){pos[i*3+1]=y;vel[i].y=Math.abs(vel[i].y)*.15;}}
      if(vida[i]<=0)pos[i*3+1]=-999;
    }
    nube.visible=vivos>0;
    ardor=amortiguar(ardor,activo?1:0,activo?4:1.4,dt);
    brillo.visible=ardor>.02;
    if(brillo.visible){
      const x=origen.x+dir.x*55,z=origen.z+dir.z*55;
      brillo.position.set(x,Math.max(agua,suelo(x,z))+.35,z);brillo.material.uniforms.f.value=ardor*(.62+.1*Math.sin(t*23)+.08*Math.sin(t*37));
    }
    if(vivos){mat.uniforms.alto.value=innerHeight*Math.min(2,devicePixelRatio);for(const a of ['position','vida'])geo.attributes[a].needsUpdate=true;}
  };
}

export function crearDragon({escena,p,audio,mancha,informar,alFuego}){
  const escala=5.2,meta={},pos=new T.Vector3(0,74,-172),antes=new T.Vector3(),dir=new T.Vector3(),boca=new T.Vector3(),hacia=new T.Vector3(),empuje=new T.Vector3();
  const fuego=crearFuego(escena),sombra=mancha(40,.38);
  let cuerpo,espera=primera,estado='guardia',u=0,angulo=0,centro={x:0,y:0,z:0},reloj=0,fase=0,fuerza=.45,abre=0,frena=0;
  let giro=0,alabeo=0,cabeceo=0,rugio=false,quema=0,ronda=0,miraX=0,miraY=0;
  const marca=[ 'Umbraz, el dragón',0,-172];
  cargarEspecie('dragon').then(modelo=>{
    cuerpo=ejemplar(modelo,21,0);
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
        dispara=u>.42&&u<.6;ritmo=.8;
        if(u>=1){estado='guardia';espera=cadaCuanto;reloj=Math.atan2(pos.x,pos.z)/.085;}
      }else if(estado==='defensa'){
        const r=Math.max(1,Math.hypot(p.x,p.z)),lejos=62;
        meta.x=p.x+p.x/r*lejos;meta.z=p.z+p.z/r*lejos;meta.y=p.y+14;
        const d=Math.hypot(meta.x-pos.x,meta.y-pos.y,meta.z-pos.z),v=Math.min(d,dt*Math.min(62,9+d*1.6));
        if(d>.01){pos.x+=(meta.x-pos.x)/d*v;pos.y+=(meta.y-pos.y)/d*v;pos.z+=(meta.z-pos.z)/d*v;}
        if(d<20){
          quema-=dt;ritmo=1.35;
          dispara=quema<0&&quema>-1.7;
          if(quema<-1.7){quema=2.8;audio.rugido(.8);}
          if(dispara&&quema<-.6){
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
      fuerza=amortiguar(fuerza,planea?.08:frena>.5?.52:.4,2,dt);
      const faseAntes=Math.sin(fase);
      fase+=dt*ritmo*(1.85+frena*1.8);
      if(faseAntes>0&&Math.sin(fase)<=0&&!planea)audio.aleteo(Math.max(0,1-pos.distanceTo(p)/120));
      abre=amortiguar(abre,dispara||estado==='pasada'&&u>.38&&u<.6?1:frena*.25,7,dt);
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
        h.cabeza.localToWorld(boca.set(0,-.2,1.75));
        dir.copy(p).sub(boca).normalize();
        if(estado==='pasada')dir.set(Math.sin(giro),-.42,Math.cos(giro)).normalize();
      }
      fuego(dt,dispara,boca,dir,t,empuje.copy(pos).sub(antes).divideScalar(dt).multiplyScalar(.85));
      const piso=Math.max(agua,suelo(pos.x,pos.z));
      sombra.visible=Math.max(Math.abs(pos.x),Math.abs(pos.z))<88;
      sombra.position.set(pos.x,piso+.16,pos.z);
      marca[1]=pos.x;marca[2]=pos.z;
    }
  };
}
