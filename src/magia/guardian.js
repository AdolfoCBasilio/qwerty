import {crearPersecucion} from './persecucion.js';
import {crearEspectros} from './dementor.js';
import * as T from 'three';
import {cargarEspecie,ejemplar} from './esqueletos.js';
import {ciervo as andar} from './andares.js';
import {resplandor,cintas,cupula,frente,sello} from './luces.js';
import {mota,estrella,bruma,ceniza} from './particulas.js';
import {suelo,agua} from './terreno.js';
import {estadoSombra} from './magiaActiva.js';

const V=T.Vector3;
function destello(color,tamano){
  const lienzo=document.createElement('canvas');
  lienzo.width=lienzo.height=64;
  const ctx=lienzo.getContext('2d'),g=ctx.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'white');g.addColorStop(.32,'#ffffff66');g.addColorStop(1,'#ffffff00');
  ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
  const luz=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(lienzo),color,blending:T.AdditiveBlending,depthWrite:false}));
  luz.scale.setScalar(tamano);
  return luz;
}
export {destello};

const {sin,cos,min,max,exp}=Math,azar=(a,b)=>a+Math.random()*(b-a);
const suave=(x,a,b)=>T.MathUtils.smoothstep(x,a,b);
const plata=[.82,.95,1],hielo=[.45,.8,1],azul=[.25,.52,1],blanco=[1,1,1],hollin=[.035,.03,.06];

// Cuerpo de luz líquida: contorno encendido, vetas que corren y astas blancas.
const mezcla={transparent:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor};
const piel=`
  #include <common>
  #include <skinning_pars_vertex>
  attribute vec3 tono;varying vec3 vN,vV,vR;varying float vT;uniform float grosor;
  void main(){
    #include <beginnormal_vertex>
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <begin_vertex>
    vR=(bindMatrix*vec4(position,1.)).xyz;vT=tono.r;
    #include <skinning_vertex>
    vec4 v=modelViewMatrix*vec4(transformed,1.);
    vN=normalize(normalMatrix*objectNormal);v.xyz+=vN*grosor;vV=-v.xyz;
    gl_Position=projectionMatrix*v;
  }`;
function venado(movil){
  const raiz=new T.Group(),u={t:{value:0},materia:{value:0},junta:{value:0},va:{value:0},alto:{value:800}};
  const o={raiz,u,h:null,animar(){}};
  raiz.visible=false;
  const cuerpo=new T.ShaderMaterial({...mezcla,uniforms:{...u,grosor:{value:0}},vertexShader:piel,fragmentShader:`
    uniform float t,materia;varying vec3 vN,vV,vR;varying float vT;
    void main(){
      vec3 q=vR*3.1+vec3(0.,-t*.7,-t*1.5);
      float n=sin(q.x*2.3+1.6*sin(q.y*1.7))*sin(q.y*2.1+1.4*sin(q.z*1.9))+.6*sin(q.z*2.7+sin(q.x*3.1));
      float corte=.5+.3*n+.2*sin(vR.y*21.+vR.x*17.)*sin(vR.z*19.);
      float queda=materia*1.5-.25-corte;
      if(queda<0.)discard;
      float borde=(1.-smoothstep(0.,.2,queda))*(1.-smoothstep(.93,1.,materia));
      float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),1.6);
      float veta=pow(max(0.,1.-abs(n)*1.5),5.);
      float asta=smoothstep(.55,.95,vT),pelo=smoothstep(.3,.45,vT);
      vec3 c=mix(vec3(.1,.33,.86),vec3(.5,.84,1.),min(1.,f*.95+pelo*.4+veta*.35));
      c=mix(c,vec3(.95,.99,1.),min(1.,f*f*.95+asta*.85+veta*.3+borde));
      float a=min(1.,.42+f*.6+asta*.5+pelo*.16+veta*.22+borde)*mix(.5,1.,smoothstep(0.,.75,vR.y));
      gl_FragColor=vec4(c*a*1.08,a*.8);
    }`});
  const halo=new T.ShaderMaterial({...mezcla,side:T.BackSide,depthWrite:false,uniforms:{...u,grosor:{value:.085}},vertexShader:piel,fragmentShader:`
    uniform float materia;varying vec3 vN,vV,vR;varying float vT;
    void main(){float f=abs(dot(normalize(vN),normalize(vV))),a=pow(f,1.7)*.5*materia*materia;gl_FragColor=vec4(vec3(.3,.7,1.)*a,a*.22);}`});
  // Almas: motas que vuelan desde la explosión hasta su lugar en el cuerpo.
  const almas=new T.ShaderMaterial({...mezcla,depthWrite:false,uniforms:u,vertexShader:`
    #include <common>
    #include <skinning_pars_vertex>
    attribute vec2 punta;attribute vec4 azar;uniform float t,junta,va;varying vec2 vQ;varying float vA;
    void main(){
      #include <skinbase_vertex>
      #include <begin_vertex>
      #include <skinning_vertex>
      vec4 w=modelMatrix*vec4(transformed,1.),c=modelMatrix*vec4(0.,1.3,0.,1.);
      float k=smoothstep(azar.w*.45,.55+azar.w*.45,junta);
      vec3 d=normalize(azar.xyz-.5+1e-3);
      float g=(1.-k)*5.;d.xz=mat2(cos(g),-sin(g),sin(g),cos(g))*d.xz;
      vec3 lejos=c.xyz+d*(1.6+4.2*azar.w);
      w.xyz=mix(lejos,w.xyz,k*k*(3.-2.*k));
      float ida=va*(1.2+azar.w);
      w.xyz+=vec3(sin(t*2.+azar.x*20.)*ida*.5,ida*ida*.75+.02*sin(t*5.+azar.y*30.),cos(t*1.7+azar.z*20.)*ida*.5);
      vec4 v=viewMatrix*w;
      float s=(.022+.05*azar.x*azar.x)*(1.+1.6*(1.-k));
      v.xy+=punta*s;vQ=punta;
      vA=smoothstep(0.,.12,junta)*(1.-smoothstep(.55,1.,va))*(.35+.65*(.5+.5*sin(t*9.+azar.y*40.)))*mix(1.,.6,k);
      gl_Position=projectionMatrix*v;
    }`,fragmentShader:`varying vec2 vQ;varying float vA;
    void main(){float r=length(vQ);if(r>1.)discard;float a=(exp(-r*r*5.)*(1.-r)+exp(-r*r*30.))*vA;gl_FragColor=vec4(mix(vec3(.45,.8,1.),vec3(1.),exp(-r*r*14.))*a,a*.3);}`});
  o.listo=cargarEspecie('ciervo').then(modelo=>{
    const e=ejemplar(modelo,4),piezas=Object.values(e.mallas);
    piezas.forEach(m=>{
      const g=m.geometry.clone();g.setAttribute('tono',g.attributes.color);g.deleteAttribute('color');
      m.geometry=g;m.material=cuerpo;m.frustumCulled=false;m.castShadow=m.receiveShadow=false;m.renderOrder=3;
      const total=g.attributes.position.count,n=min(total,Math.round((movil?500:1300)/piezas.length));
      const q=new T.BufferGeometry(),idx=[],esquinas=[],suerte=[],fuente=[];
      for(let i=0;i<n;i++){
        const r=[Math.random(),Math.random(),Math.random(),Math.random()],k=Math.floor(Math.random()*total);
        for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){fuente.push(k);esquinas.push(x,y);suerte.push(...r);}
        const b=i*4;idx.push(b,b+1,b+2,b,b+2,b+3);
      }
      for(const nombre of ['position','skinIndex','skinWeight']){
        const a=g.attributes[nombre],datos=new Float32Array(fuente.length*a.itemSize);
        // getComponent respeta los datos comprimidos del modelo.
        fuente.forEach((k,i)=>{for(let c=0;c<a.itemSize;c++)datos[i*a.itemSize+c]=a.getComponent(k,c);});
        q.setAttribute(nombre,new T.BufferAttribute(datos,a.itemSize));
      }
      q.setAttribute('punta',new T.Float32BufferAttribute(esquinas,2));q.setAttribute('azar',new T.Float32BufferAttribute(suerte,4));q.setIndex(idx);
      for(const [geo,mat,orden] of [[g,halo,2],[q,almas,5]]){
        const s=new T.SkinnedMesh(geo,mat);
        s.position.copy(m.position);s.quaternion.copy(m.quaternion);s.scale.copy(m.scale);
        m.parent.add(s);s.bind(m.skeleton,m.bindMatrix);s.frustumCulled=false;s.renderOrder=orden;
      }
    });
    raiz.add(e.raiz);o.h=e.h;
  }).catch(e=>console.warn('Sin ciervo',e));
  return o;
}

const nace=.52,parte=1.95,termina=5.7,acaba=6.7,talla=1.3;
export function guardian({escena,magia,audio,movil}){
  const bicho=venado(movil),{polvo}=magia,n=polvo.cuantas;
  const nucleo=resplandor('#8fd4ff'),aura=resplandor('#4aa8ff',0),listones=cintas(movil?6:9,'#7cc8ff',.075,movil);
  const corona=cintas(movil?7:12,'#a8dcff',.06,movil),escudo=cupula('#58b0ff'),suelta=frente('#7cc4ff'),runa=sello('#8fd2ff','astas');
  escena.add(bicho.raiz,nucleo.m,aura.m,listones.m,corona.m,escudo.m,suelta.m,runa.m);
  const espectro=crearEspectros();
  const sombras=[[-27,9,26],[64,7,-48],[26,11,-23]].map(([x,y,z],i)=>{
    const modelo=espectro(i*2.3);
    escena.add(modelo.figura);
    return {...modelo,base:new V(x,y,z),sigue:false,ausente:0,cita:null,desde:new V(),muere:0};
  });
  let edad=99,camino=null,volando=false,estallo=false,paso=0,rastro=0;
  const ancla=new V(),fr=new V(),lado=new V(),centro=new V(),pos=new V(),prev=new V(),q=new V(),corre=new V(),rumbo=new V();
  const piso=(x,z,y)=>max(agua,suelo(x,z,y));
  function invocar(p,giro){
    edad=0;estallo=false;volando=false;corre.set(0,0,0);paso=0;
    ancla.copy(p);fr.set(-sin(giro),0,-cos(giro));lado.set(cos(giro),0,-sin(giro));
    const rodean=sombras.filter(s=>!s.ausente&&!s.cita&&estadoSombra(s.sigue,false,s.figura.position.distanceTo(p),true)==='disolver');
    // Los dementores cierran el paso al frente: ahí los enfrenta el ciervo.
    rodean.forEach((s,i)=>{
      const x=i-(rodean.length-1)/2;
      s.sigue=false;s.muere=0;s.desde.copy(s.figura.position);
      s.cita=new V().copy(p).addScaledVector(fr,11+Math.abs(x)*1.5).addScaledVector(lado,x*4.8);
      s.cita.y=p.y+3;
    });
    const punto=(f,l,y)=>new V().copy(p).addScaledVector(fr,f).addScaledVector(lado,l).setY(p.y+y);
    const citas=rodean.map(s=>s.cita.clone().setY(s.cita.y-2.1));
    camino=new T.CatmullRomCurve3(citas.length
      ?[punto(4.4,-1.5,0),...citas,punto(14,7,2),punto(9,8,1.2),punto(5.2,3,0)]
      :[punto(4.4,-1.5,0),punto(8,2.4,.5),punto(11,1,1.1),punto(10.5,-4,1.1),punto(6.5,-4.6,.4),punto(5,-1.6,0)],false,'centripetal');
    return rodean.length>0;
  }
  function estallar(p){
    estallo=true;
    const o={freno:2.6,remolino:.2,sigue:volando};
    polvo.esfera(n(420),centro,15,[blanco,plata,hielo,azul],1.7,.11,mota,o);
    polvo.esfera(n(130),centro,7,[plata,hielo],2.6,.07,mota,{...o,freno:1.5,peso:-.12,remolino:.5});
    polvo.esfera(n(64),centro,9,[blanco,plata],2,.46,estrella,o);
    polvo.esfera(n(46),centro,5.5,[azul,hielo],2.2,1.9,bruma,{...o,freno:2});
    // Corona de chispas a ras de suelo.
    for(let k=0;k<n(120);k++){const a=k/n(120)*6.283;polvo.soltar(centro.x,ancla.y+.25,centro.z,cos(a)*13,azar(.2,2.4),sin(a)*13,k%3?hielo:blanco,azar(.7,1.4),azar(.06,.13),mota,{freno:2.3,peso:1.4,sigue:volando});}
  }
  function deshacer(s){
    s.muere=.0001;audio.deshacer();
    const c=s.figura.position;
    polvo.esfera(n(150),c,8,[blanco,plata,hielo],1.5,.13,mota,{freno:2.6,remolino:.2,sigue:volando});
    polvo.esfera(n(20),c,4,[blanco,plata],1.6,.55,estrella,{freno:2.4,sigue:volando});
    for(let k=0;k<n(70);k++)polvo.soltar(c.x+azar(-.6,.6),c.y+azar(-1.8,1.4),c.z+azar(-.5,.5),azar(-2.2,2.2)+fr.x*3,azar(.2,2.6),azar(-2.2,2.2)+fr.z*3,hollin,azar(1,2.4),azar(.25,.85),ceniza,{freno:1.6,peso:-.35,remolino:.3,sigue:volando});
    magia.foco.pos.copy(c);magia.foco.color.set('#9fd8ff');magia.foco.fuerza=15;
  }
  const grupo=[],perseguir=crearPersecucion();
  function conducir(p,dt,t,antes,vuelo){
    edad+=dt;
    const activo=edad<acaba,e=edad;
    for(const m of [listones.m,corona.m,escudo.m,suelta.m,runa.m,aura.m,nucleo.m])m.visible=false;
    bicho.raiz.visible=false;
    if(!activo)return;
    // En la escoba, toda la escena viaja junto con el mago.
    if(vuelo&&dt){volando=true;corre.add(q.subVectors(p,antes));}
    centro.copy(ancla).add(corre).addScaledVector(fr,4.4).addScaledVector(lado,-1.5);centro.y+=1.6;
    const punta=magia.punta;
    if(e<nace){
      // 1. La magia acude a la varita desde todas partes.
      const k=e/nace;
      for(let i=0;i<n(dt?11:0);i++){
        const a=azar(0,6.283),b=azar(-.6,1),r=azar(1,2.5),x=cos(a)*r,y=b*r,z=sin(a)*r,v=azar(.28,.42);
        polvo.soltar(punta.x+x,punta.y+y,punta.z+z,-x/v,-y/v,-z/v,[plata,hielo,azul][i%3],v,azar(.05,.12),i%6?mota:estrella,{freno:.05,sigue:volando});
      }
      nucleo.poner(punta,.5+1.7*k*k,.25+.9*k,t);
      magia.foco.pos.copy(punta).addScaledVector(fr,1.4);magia.foco.color.set('#9ed6ff');magia.foco.fuerza=max(magia.foco.fuerza,9*k);
    }else{
      if(!estallo)estallar(p);
      const x=e-nace;
      // 2. Estallido: destello, cúpula protectora, onda en el suelo y listones que se abren.
      if(x<1.5){
        nucleo.poner(centro,4.5+7*(1-exp(-x*7)),1.35*exp(-x*2.5),t);
        magia.foco.pos.copy(centro);magia.foco.pos.y+=.8;magia.foco.color.set('#a9dcff');magia.foco.fuerza=max(magia.foco.fuerza,24*exp(-x*2.2));
      }
      if(x<1.25){
        const k=1-exp(-x*3.1);
        escudo.m.visible=suelta.m.visible=true;
        escudo.m.position.copy(centro);escudo.m.scale.setScalar(.3+11*k);escudo.u.fuerza.value=1.1*(1-x/1.25);escudo.u.t.value=t;
        suelta.m.position.set(centro.x,volando?centro.y-1.6:piso(centro.x,centro.z,ancla.y)+.08,centro.z);
        suelta.m.scale.set(.4+15*k,1,.4+15*k);suelta.cortina.scale.y=1.5;suelta.u.fuerza.value=1.2*(1-x/1.25);suelta.u.t.value=t;
      }
      if(x<1.7){
        corona.m.visible=true;const c=corona.u;
        c.a.value.copy(centro);c.b.value.copy(centro);c.b.value.y+=4.6;c.abre.value=1;c.radio.value=5.2*(1-exp(-x*2.6));c.vueltas.value=.42;
        c.t.value=t*.8;c.cabeza.value=x*1.5;c.cola.value=.7;c.fuerza.value=1.15*(1-suave(x,.9,1.7));
      }
    }
    if(e>nace*.8&&e<2){
      listones.m.visible=true;const l=listones.u;
      l.a.value.copy(punta);l.b.value.copy(centro);l.t.value=t*2;l.radio.value=.95;l.vueltas.value=1.5;l.cola.value=.9;
      l.cabeza.value=(e-nace*.8)*2.7;l.fuerza.value=1.2*(1-suave(e,1.2,2));
    }
    // 3. Las motas regresan y dan cuerpo al ciervo sobre un sello de luz.
    if(e>nace&&e<3){
      runa.m.visible=true;runa.m.rotation.order='YXZ';runa.m.rotation.set(-Math.PI/2,Math.atan2(-fr.x,-fr.z),0);
      runa.m.position.copy(centro);runa.m.position.y=volando?centro.y-1.5:piso(centro.x,centro.z,ancla.y)+.1;
      runa.m.scale.setScalar(2.1+.35*suave(e,nace,1.4));
      runa.u.traza.value=suave(e,nace,1.15);runa.u.fuerza.value=1.1*(1-suave(e,2.2,3));runa.u.t.value=t;
    }
    if(!bicho.h||e<nace+.08)return;
    const cargar=max(0,(e-parte)/(termina-parte)),f=min(1,cargar),avance=f<.12?f*f/.24:(f-.06)/.94;
    camino.getPointAt(min(1,avance),pos);pos.add(corre);
    if(!volando)pos.y=max(pos.y,piso(pos.x,pos.z,ancla.y)+.02);
    else pos.y+=.35;
    camino.getTangentAt(min(1,avance),rumbo);
    const marcha=suave(e,parte-.15,parte+.3)*(1-suave(e,termina-.5,termina));
    if(marcha>.02)paso+=dt*13;
    const r=bicho.raiz;
    r.visible=true;r.position.copy(pos);r.scale.setScalar(talla);
    r.rotation.order='YXZ';r.rotation.y=Math.atan2(rumbo.x,rumbo.z)+1.05*(1-suave(e,parte-.35,parte+.45));r.rotation.x=-Math.asin(T.MathUtils.clamp(rumbo.y,-.5,.5))*marcha;
    const alza=suave(e,1,1.35)*(1-suave(e,1.7,2.05));
    andar(bicho.h,t,{paso,marcha,encabrita:alza,mirar:.35*sin(t*.9)*(1-marcha)});
    const va=suave(e,termina,acaba);
    bicho.u.t.value=t;bicho.u.junta.value=min(1,(e-nace)/.95);bicho.u.va.value=va;
    bicho.u.materia.value=suave(e,nace+.4,1.75)*(1-suave(e,termina-.05,termina+.65));
    q.copy(pos);q.y+=1.6;
    aura.poner(q,5.4+.3*sin(t*3),1.3*suave(e,nace+.3,1.6)*(1-va),t);
    if(e>1.9){magia.foco.pos.copy(q);magia.foco.pos.y+=.7;magia.foco.color.set('#9ed4ff');magia.foco.fuerza=max(magia.foco.fuerza,8.5*(1-va));}
    // 4. Al galope deja bruma, chispas en las pezuñas y polvo de estrellas.
    if(dt&&marcha>.2){
      rastro+=dt*(movil?40:110);
      for(;rastro>1;rastro--){
        const k=Math.random(),c=k<.3?blanco:k<.7?plata:hielo,y=azar(.15,2.6);
        polvo.soltar(pos.x+azar(-.3,.3),pos.y+y,pos.z+azar(-.3,.3),-rumbo.x*azar(0,2),azar(-.2,.6),-rumbo.z*azar(0,2),c,azar(.8,1.9),azar(.05,.13),k<.14?estrella:mota,{freno:1.2,remolino:.28,sigue:volando});
        if(k>.72)polvo.soltar(pos.x,pos.y+azar(.5,1.6),pos.z,-rumbo.x,.1,-rumbo.z,k>.86?azul:hielo,1.5,azar(1,1.8),bruma,{freno:1,remolino:.2,sigue:volando});
        if(k>.5&&sin(paso*2)<-.2)polvo.soltar(pos.x+azar(-.2,.2),pos.y+.08,pos.z+azar(-.2,.2),azar(-1.6,1.6),azar(.6,2.4),azar(-1.6,1.6),blanco,azar(.3,.7),.09,mota,{freno:1.5,peso:4,sigue:volando});
      }
    }
  }
  function actualizar(p,vuelo,dt,t,antes,giro){
    conducir(p,dt,t,antes,vuelo);
    grupo.length=0;
    for(const s of sombras){
      const c=s.figura.position;
      if(s.cita){
        // Atraído por la magia, planea por encima del mago hasta quedar frente al ciervo.
        const k=suave(edad,0,1.45);
        q.copy(s.cita).add(corre);
        if(!s.muere){
          c.lerpVectors(s.desde,s.cita,k).add(corre);c.y+=sin(k*3.1416)*3.4+.2*sin(t*2+s.base.x);
          if(edad>parte&&(c.distanceTo(bicho.raiz.position)<3.1||edad>termina-.6))deshacer(s);
        }else{
          s.muere+=dt;s.deshace.value=min(1,s.muere/1.15);
          c.copy(q).addScaledVector(fr,s.muere*1.7);c.y+=s.muere*1.3;
          if(s.muere>1.15){s.cita=null;s.muere=0;s.ausente=33;s.figura.visible=false;continue;}
        }
        s.animar(t,dt,p,true);
        continue;
      }
      if(s.ausente>0){
        s.ausente=max(0,s.ausente-dt);
        s.figura.visible=s.ausente<1.5;
        s.deshace.value=min(1,s.ausente/1.5);
        if(s.ausente>1.5)continue;
      }
      s.figura.visible=true;
      if(!s.sigue)c.copy(s.base).add(rumbo.set(4*sin(t*.32),cos(t*1.2),4*cos(t*.32)));
      s.sigue=!s.ausente&&estadoSombra(s.sigue,vuelo,c.distanceTo(p),false)==='seguir';
      if(s.sigue)grupo.push(c);
    }
    perseguir(grupo,p,antes,giro,dt,t);
    for(const s of sombras)if(!s.cita&&s.figura.visible)s.animar(t,dt,p,s.sigue);
    return grupo.length;
  }
  return {invocar,actualizar,get activo(){return edad<termina;}};
}
