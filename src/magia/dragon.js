import * as T from 'three';
import {cargarEspecie,ejemplar,amortiguar,girarHacia} from './esqueletos.js';
import {dragon as mover,alturaDragon} from './andares.js';
import {guarida,invade,aSalvo,siguienteEstado,rodear,librar,pasoDragon,vueloDragon} from './bestiario.js';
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

// Hilos de humo que suelta por la nariz mientras duerme.
function crearHumo(escena){
  const l=document.createElement('canvas');l.width=l.height=64;
  const c=l.getContext('2d'),d=c.createRadialGradient(32,32,2,32,32,31);
  d.addColorStop(0,'#ffffffb0');d.addColorStop(1,'#ffffff00');c.fillStyle=d;c.fillRect(0,0,64,64);
  const map=new T.CanvasTexture(l);
  const nubes=Array.from({length:9},(_,i)=>{const m=new T.Sprite(new T.SpriteMaterial({map,color:'#8d8580',transparent:true,depthWrite:false,opacity:0}));m.visible=false;escena.add(m);return {m,u:i/9};});
  return (dt,activo,origen)=>{
    for(const n of nubes){
      n.u+=dt/5.4;
      if(n.u>=1){n.u%=1;n.vive=activo;n.m.position.copy(origen);n.x=(Math.random()-.5)*.9;n.z=(Math.random()-.5)*.9;}
      n.m.visible=!!n.vive;if(!n.vive)continue;
      n.m.position.x+=n.x*dt;n.m.position.z+=n.z*dt;n.m.position.y+=(2.2-n.u)*dt;
      n.m.scale.setScalar(1.6+n.u*6.5);n.m.material.opacity=.42*Math.sin(Math.PI*Math.sqrt(n.u));
    }
  };
}

const escala=5.2,cuello=8*escala,altoTierra=alturaDragon.corre*escala,altoNido=alturaDragon.duerme*escala;
export function crearDragon({escena,p,audio,muros,mancha,informar,alFuego,alMorder}){
  const nido=new T.Vector3(guarida.x,0,guarida.z),pos=new T.Vector3(),antes=new T.Vector3(),dir=new T.Vector3(),boca=new T.Vector3(),hacia=new T.Vector3(),empuje=new T.Vector3();
  const fuego=crearFuego(escena),humo=crearHumo(escena),sombra=mancha(40,.38),q={x:0,z:0},nariz=new T.Vector3();
  const piso=(x,z)=>Math.max(agua-2.5,suelo(x,z));
  pos.set(nido.x,piso(nido.x,nido.z)+altoNido,nido.z);
  let cuerpo,estado='duerme',giro=guarida.giro,molesto=false,reloj=0,tierra=1,duerme=1,vel=0,paso=0,marcha=0,aire=false;
  let fase=0,fuerza=.4,abre=0,frena=0,alabeo=0,cabeceo=0,miraX=0,miraY=0,quema=2,descansa=0,masca=0,atorado=0,salta=0,avisado=false,pisada=0;
  const marca=['Umbraz, el dragón dormido',pos.x,pos.z];
  // Mientras duerme, su cuerpo estorba el paso.
  const bultos=[0,1,2,3,4].map(()=>{const b={x:0,z:0,w:0,d:0,base:1e9,alto:1e9};muros.push(b);return b;});
  function estorbar(si){
    const s=Math.sin(guarida.giro),c=Math.cos(guarida.giro);
    [[0,1,6.5],[0,-13,6],[2,17,5.5],[10,27,5],[-3,-27,4.5]].forEach(([lado,largo,w],i)=>Object.assign(bultos[i],{x:nido.x+c*lado+s*largo,z:nido.z-s*lado+c*largo,w,d:w,base:si?-3:1e9,alto:si?11:1e9}));
  }
  estorbar(true);
  cargarEspecie('dragon').then(modelo=>{
    cuerpo=ejemplar(modelo,24,0);
    cuerpo.raiz.scale.setScalar(escala);cuerpo.raiz.rotation.order='YXZ';
    escena.add(cuerpo.raiz);
  }).catch(e=>console.warn('Sin dragón',e));
  const avisos={
    despierta:['🐉 ¡Despertaste a Umbraz! Corre al castillo',1],
    persigue:['🐉 ¡Umbraz te persigue! Refúgiate en el castillo',.8],
    regresa:['🏰 A salvo · Umbraz regresa a dormir',.35],
    duerme:['Umbraz volvió a dormirse',0]
  };
  function cambiar(nuevo){
    if(nuevo===estado)return;
    const previo=estado;estado=nuevo;reloj=0;atorado=salta=0;
    if(nuevo==='despierta')estorbar(false);
    if(nuevo==='duerme')estorbar(true);
    if(nuevo==='regresa')aire=aire||Math.hypot(pos.x-nido.x,pos.z-nido.z)>70;
    marca[0]=nuevo==='duerme'?'Umbraz, el dragón dormido':'¡Umbraz está despierto!';
    if(nuevo==='persigue'&&previo==='despierta')return;
    informar(avisos[nuevo][0]);if(avisos[nuevo][1])audio.rugido(avisos[nuevo][1]);
  }
  return {marca,pos,get estado(){return estado;},get despierto(){return estado!=='duerme';},get acecha(){return estado==='despierta'||estado==='persigue';},
    get enAire(){return aire;},get cerca(){return Math.max(0,1-pos.distanceTo(p)/95);},get boca(){return boca;},
    // Punto del lomo al que llega un hechizo si se le apunta; null si no está al alcance.
    apuntado(desde,rumbo){
      if(!cuerpo)return null;
      let mejor=null,nota=.0;
      for(const k of [1.25,.7,0,-.8,-1.6]){
        const g=duerme>.5?giro:giro,x=pos.x+Math.sin(g)*k*24,z=pos.z+Math.cos(g)*k*24,d=Math.hypot(x-desde.x,z-desde.z);
        if(d>58)continue;
        const n=(-Math.sin(rumbo)*(x-desde.x)-Math.cos(rumbo)*(z-desde.z))/Math.max(1,d)-Math.cos(Math.atan2(8,d));
        if(n>nota||!mejor&&n>0){nota=n;mejor=new T.Vector3(x,pos.y,z);}
      }
      return mejor;
    },
    molestar(){molesto=true;if(estado==='persigue'){descansa=Math.max(descansa,1.1);audio.rugido(.5);}},
    actualizar(dt,t,jugando,vuelo,protegido){
      if(!cuerpo||dt<=0)return;
      antes.copy(pos);reloj+=dt;
      const salvo=aSalvo(p),casa=Math.hypot(pos.x-nido.x,pos.z-nido.z),desvio=Math.atan2(Math.sin(guarida.giro-giro),Math.cos(guarida.giro-giro));
      if(jugando)cambiar(siguienteEstado(estado,{molesto,volando:vuelo,extremo:invade(p,piso(p.x,p.z)),salvo,listo:reloj>2.1,enCasa:casa<2.5&&!aire&&Math.abs(desvio)<.12}));
      molesto=false;
      if(estado==='duerme'&&jugando&&!avisado&&casa<1&&pos.distanceTo(p)<52){avisado=true;informar('🤫 Umbraz duerme… No lo despiertes');}
      const persigue=estado==='persigue'&&jugando,regresa=estado==='regresa';
      descansa=Math.max(0,descansa-dt);
      // En tierra te corretea; si vuelas, o si algo le estorba, abre las alas.
      if(persigue)aire=vuelo||salta>0;
      salta=Math.max(0,salta-dt);
      const mx=persigue?p.x:nido.x,mz=persigue?p.z:nido.z,dx=mx-pos.x,dz=mz-pos.z,lejos=Math.hypot(dx,dz);
      let rumbo=giro,meta=0,vira=0;
      if(persigue||regresa){
        rumbo=regresa&&lejos<4?guarida.giro:Math.atan2(dx,dz);
        const error=Math.atan2(Math.sin(rumbo-giro),Math.cos(rumbo-giro)),previo=giro;
        giro=girarHacia(giro,rumbo,dt*(aire?.95:regresa&&lejos<4?.6:.62));
        vira=Math.atan2(Math.sin(giro-previo),Math.cos(giro-previo))/dt;
        const frente=Math.max(0,Math.cos(error));
        if(persigue){
          const falta=lejos-cuello+7;
          meta=(aire?vueloDragon:pasoDragon)*frente*Math.min(1,Math.max(0,falta/7));
          if(falta<-5)meta=-3;
          if(descansa>0)meta*=.12;
        }else meta=(aire?17:7.5)*Math.min(1,lejos/(aire?16:8))*(lejos<4?.6:Math.max(.12,frente));
      }
      vel=amortiguar(vel,meta,aire?1.3:1.8,dt);
      q.x=pos.x+Math.sin(giro)*vel*dt;q.z=pos.z+Math.cos(giro)*vel*dt;
      if(regresa&&lejos<4){q.x=amortiguar(pos.x,nido.x,1.6,dt);q.z=amortiguar(pos.z,nido.z,1.6,dt);}
      if(!aire&&estado!=='duerme'){
        const x=q.x,z=q.z;rodear(q);
        // Si un edificio no lo deja avanzar, lo cruza volando.
        const real=Math.hypot(q.x-pos.x,q.z-pos.z)/dt;
        atorado=(persigue&&lejos>cuello+14||regresa&&lejos>12)&&(Math.hypot(q.x-x,q.z-z)>.001&&real<4)?atorado+dt:Math.max(0,atorado-dt);
        if(atorado>1.6){atorado=0;if(persigue)salta=7;aire=true;audio.rugido(.5);}
      }
      pos.x=Math.max(-125,Math.min(125,q.x));pos.z=Math.max(-125,Math.min(125,q.z));
      const base=piso(pos.x,pos.z);
      let alto;
      if(aire){
        alto=persigue?Math.max(p.y+(vuelo?5:22),base+26,librar(pos.x,pos.z)):Math.max(librar(pos.x,pos.z),base+altoTierra+Math.max(0,Math.min(34,(lejos-7)*.62)));
        if(regresa&&lejos<7&&pos.y<base+altoTierra+2.5)aire=false;
      }else alto=base+altoTierra+(altoNido-altoTierra)*duerme;
      const sube=alto-pos.y;
      pos.y+=aire||sube<-5?Math.sign(sube)*Math.min(Math.abs(sube),dt*Math.min(17,3+Math.abs(sube)*.9)):sube*(1-Math.exp(-5*dt));
      const suelta=!aire&&pos.y-base<altoTierra+7;
      tierra=amortiguar(tierra,suelta?1:0,2.6,dt);
      duerme=amortiguar(duerme,estado==='duerme'?1:0,estado==='duerme'?.9:1.9,dt);
      if(estado==='duerme'&&duerme>.999)duerme=1;
      // Zancadas al ritmo de su avance; cada apoyo retumba.
      marcha=amortiguar(marcha,Math.min(1,Math.abs(vel)/4+Math.abs(vira)*.8)*(aire?0:1),3,dt);
      paso+=dt*(vel*.36+Math.sign(vel||1)*Math.abs(vira)*1.6);
      if(tierra>.8&&marcha>.3&&Math.floor(paso/Math.PI)!==pisada){pisada=Math.floor(paso/Math.PI);audio.aleteo(Math.max(0,1-pos.distanceTo(p)/90)*1.2);}
      const falta=boca.distanceTo(p);
      // Muerde en tierra; en el aire además escupe fuego.
      let dispara=false;
      if(persigue){
        const d=lejos-cuello;
        if(aire&&vuelo){
          if(d<62&&Math.abs(Math.atan2(Math.sin(rumbo-giro),Math.cos(rumbo-giro)))<.6)quema-=dt;
          dispara=quema<0;
          if(quema<-1.6){quema=3.4;}
          if(dispara&&quema<-.55&&d<38){
            if(protegido)informar('Tu guardián detiene las llamas');
            else{const k=Math.hypot(p.x,p.z)||1;alFuego(-p.x/k,-p.z/k);}
          }
        }else quema=1.5;
        masca+=dt*(falta<20?6.5:3);
        if(falta<6.6&&descansa<=0){
          descansa=2.6;masca=0;audio.rugido(.7);
          if(protegido)informar('Tu guardián detiene la mordida');
          else{
            // Empuja hacia afuera de las fauces, por donde se pueda seguir corriendo.
            hacia.set(p.x-pos.x,0,p.z-pos.z).normalize();alMorder(hacia.x,hacia.z);
          }
        }
      }
      const ruge=estado==='despierta'&&reloj>.7||descansa>1.5;
      const quiere=estado==='duerme'?0:dispara||ruge?1:persigue?(falta<26?.45+.5*Math.sin(masca):.28):0;
      abre=amortiguar(abre,Math.max(0,quiere),9,dt);
      alabeo=amortiguar(alabeo,aire?Math.max(-.5,Math.min(.5,-vira*.8)):0,2.5,dt);
      frena=amortiguar(frena,aire&&Math.abs(vel)<4?1:0,2,dt);
      const inclina=aire?-Math.atan2(pos.y-antes.y,Math.max(.12,Math.abs(vel)*dt+.1))*.55
        :Math.atan2(piso(pos.x-Math.sin(giro)*14,pos.z-Math.cos(giro)*14)-piso(pos.x+Math.sin(giro)*14,pos.z+Math.cos(giro)*14),28)*(1-duerme)*.8;
      cabeceo=amortiguar(cabeceo,Math.max(-.6,Math.min(.6,inclina)),2.2,dt);
      fuerza=amortiguar(fuerza,frena>.5||pos.y<alto-3?.55:.38,2,dt);
      const faseAntes=Math.sin(fase);
      fase+=dt*(1.9+frena*.9+(sube>4?.8:0));
      if(tierra<.4&&faseAntes>0&&Math.sin(fase)<=0)audio.aleteo(Math.max(0,1-pos.distanceTo(p)/130));
      const {raiz,h,mallas}=cuerpo;
      raiz.position.copy(pos);raiz.rotation.set(cabeceo,giro,alabeo);
      // La cabeza busca a quien huye.
      hacia.copy(p).sub(pos);
      const d=Math.max(1,Math.hypot(hacia.x,hacia.z)),rel=Math.atan2(Math.sin(Math.atan2(hacia.x,hacia.z)-giro),Math.cos(Math.atan2(hacia.x,hacia.z)-giro));
      const atento=(persigue||estado==='despierta')&&Math.abs(rel)<1.9;
      miraY=amortiguar(miraY,atento?Math.max(-.95,Math.min(.95,rel*.95)):0,2.4,dt);
      miraX=amortiguar(miraX,atento?Math.max(-.5,Math.min(.95,(tierra>.5?.18:0)-Math.atan2(hacia.y,d)*.8+(falta<13&&tierra>.5?.30:0))):0,2.4,dt);
      mover(h,t,{fase,fuerza,boca:abre,mirarX:miraX,mirarY:miraY,frena,tierra,duerme,paso,marcha});
      if(mallas.Ojos)mallas.Ojos.visible=duerme<.55;
      raiz.updateMatrixWorld(true);
      h.cabeza.localToWorld(boca.set(0,-.25,1.9));
      if(dispara){
        dir.copy(p).sub(boca).normalize();
      }
      fuego(dt,dispara,boca,dir,t,empuje.copy(pos).sub(antes).divideScalar(dt).multiplyScalar(.85));
      h.cabeza.localToWorld(nariz.set(0,.3,2.1));
      humo(dt,estado==='duerme'&&duerme>.9,nariz);
      const bajo=Math.max(agua,suelo(pos.x,pos.z));
      sombra.visible=Math.max(Math.abs(pos.x),Math.abs(pos.z))<100;
      sombra.position.set(pos.x,bajo+.16,pos.z);sombra.scale.setScalar(26+14*(1-tierra));
      marca[1]=pos.x;marca[2]=pos.z;
    }
  };
}
