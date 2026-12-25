import * as T from 'three';
import {cargarEspecie,ejemplar,amortiguar} from './esqueletos.js';
import {crearVarita,desechar,largo} from './varitas.js';
import {opciones} from './aspecto.js';
import {gestos,porHechizo,mezclarPose,expresiones} from './poses.js';

// Caída de la capa. Nace en el anillo donde termina la parte modelada y el viento la lleva hacia atrás.
function crearAbrigo(padre,anillo){
  const tela=new T.PlaneGeometry(1,1,44,18);
  const pos=tela.attributes.position,uv=tela.attributes.uv;
  pos.setUsage(T.DynamicDrawUsage);
  const lienzo=document.createElement('canvas');
  lienzo.width=1024;lienzo.height=512;
  const c=lienzo.getContext('2d');
  function pintar(fondo,ribete){
    c.fillStyle=fondo;c.fillRect(0,0,1024,512);
    // Trama, costuras y desgaste cerca del ruedo.
    for(let i=0;i<9000;i++){
      c.fillStyle=i%2?'#ffffff':'#000000';c.globalAlpha=.022+.03*Math.random();
      c.fillRect(Math.random()*1024,Math.random()*512,1+Math.random()*2,3+Math.random()*16);
    }
    c.globalAlpha=.3;c.strokeStyle='#000';c.lineWidth=3;
    for(const x of [250,512,774]){c.beginPath();c.moveTo(x,0);c.lineTo(x,512);c.stroke();}
    c.globalAlpha=1;
    c.fillStyle=ribete;
    c.fillRect(0,488,1024,24);c.fillRect(0,0,6,512);c.fillRect(1018,0,6,512);
    c.globalAlpha=.75;c.fillRect(0,474,1024,5);
    c.globalAlpha=.25;c.fillStyle='#000';
    for(let x=0;x<1024;x+=9)c.fillRect(x,488,3,24);
    c.globalAlpha=1;
  }
  const map=new T.CanvasTexture(lienzo);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const frente=sinQuemar(new T.MeshStandardMaterial({map,side:T.FrontSide,roughness:.9})),
    reverso=sinQuemar(new T.MeshStandardMaterial({side:T.BackSide,roughness:.9}));
  for(const material of [frente,reverso]){
    const m=new T.Mesh(tela,material);m.frustumCulled=false;padre.add(m);
  }
  return {tenir(fondo,ribete,forro){pintar(fondo,ribete);map.needsUpdate=true;reverso.color.set(forro);},mover(t,marcha,vuelo,viento){
    for(let i=0;i<pos.count;i++){
      const u=uv.getX(i)*2-1,v=1-uv.getY(i),[x0,y0,z0]=anillo[i%45],r0=Math.hypot(x0,z0),a=Math.atan2(x0,z0);
      const pliegue=Math.cos(u*17+.6*Math.sin(t*1.7+v))*.024*v;
      const onda=Math.sin(t*(2.4+3*marcha+7*viento)-v*(4+5*viento)+u*2.6)*v*(.008+.02*marcha+.022*vuelo+.045*viento);
      const aleteo=Math.sin(t*(9+7*viento)-v*8+u*5)*v*v*.035*viento;
      // Al volar los frentes se retiran para dejar libre el palo de la escoba.
      const r=r0+v*(.05+.05*marcha+.08*vuelo)+pliegue*1.3,g=a+Math.sign(a)*(Math.PI-Math.abs(a))*.42*vuelo*Math.min(1,v*4);
      let x=Math.sin(g)*r,z=Math.cos(g)*r,y=y0;
      // De colgar recto a tenderse hacia atrás.
      const caida=Math.min(1.42,.03+.16*marcha+.42*vuelo+.86*viento)*(.35+.65*Math.max(0,-Math.cos(g)));
      const largo=.8*v,curva=caida*(.45+.55*v);
      y-=largo*Math.cos(curva);z-=largo*Math.sin(curva);
      y+=onda+aleteo;x+=onda*.7;z+=onda*.5;
      // En vuelo descansa sobre las cerdas y cae a los lados.
      if(vuelo>.02){
        const lomo=-.045-Math.max(0,Math.abs(x)-.09)*2.6;
        if(z<-.12&&y<lomo)y+=(lomo-y)*vuelo*Math.max(0,1-Math.max(0,Math.abs(x)-.1)*6);
        x+=Math.sign(u)*.05*v*vuelo*(1-viento*.5);
      }
      pos.setXYZ(i,x,y,z);
    }
    pos.needsUpdate=true;tela.computeVertexNormals();
  }};
}

const mezcla=(nodo,x=0,y=0,z=0)=>nodo.rotation.set(x,y,z);

// El modelo sale de arte/heroe.py (Blender). Aquí se viste, se anima y se le da gesto.
// La luz de la varita queda a un palmo del rostro: se limita para que no lo queme.
export function sinQuemar(m,tope=.9){
  m.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
  vec3 tope=diffuseColor.rgb*${tope.toFixed(2)};
  reflectedLight.directDiffuse=tope*(1.-exp(-reflectedLight.directDiffuse/max(tope,vec3(.0001))));
  reflectedLight.directSpecular=min(reflectedLight.directSpecular,vec3(.35));`);
  };
  return m;
}
const fotos=new URL('../../assets/magia/personajes/heroe/',import.meta.url).href;
const cargadas={};
export const textura=nombre=>cargadas[nombre]??=leerTextura(nombre);
async function leerTextura(nombre){
  const t=await new T.TextureLoader().loadAsync(fotos+nombre+'.webp');
  t.flipY=false;t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;
}
// Trama de lana que se repite sobre la capa.
export function pano(){
  const l=document.createElement('canvas');l.width=l.height=256;
  const c=l.getContext('2d');c.fillStyle='#e8e8e8';c.fillRect(0,0,256,256);
  for(let i=0;i<9000;i++){
    c.fillStyle=i%2?'#fff':'#000';c.globalAlpha=.03+.05*Math.random();
    c.fillRect(Math.random()*256,Math.random()*256,1+Math.random()*2,2+Math.random()*7);
  }
  const t=new T.CanvasTexture(l);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;
}
// El alfa de la foto marca la parte que se tiñe: el iris o la corbata.
function conTinte(m,tinte){
  const antes=m.onBeforeCompile;
  m.onBeforeCompile=s=>{
    antes(s);s.uniforms.tinte={value:tinte};
    s.fragmentShader='uniform vec3 tinte;\n'+s.fragmentShader.replace('#include <map_fragment>',`
  vec4 foto=texture2D(map,vMapUv);
  diffuseColor.rgb*=foto.rgb*mix(vec3(1.),tinte,clamp((1.-foto.a)/.75,0.,1.));`);
  };
  m.customProgramCacheKey=()=>'tinte';
  return m;
}
// Piel: pecas opcionales sobre nariz y pómulos, y sangre bajo la sombra para que no se vea de plástico.
export function carne(m,pecas){
  const antes=m.onBeforeCompile;
  m.onBeforeCompile=s=>{
    antes(s);s.uniforms.pecas=pecas;
    s.vertexShader='varying vec3 vCara;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n  vCara=position;');
    s.fragmentShader=`uniform float pecas;varying vec3 vCara;
float azarCara(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
`+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
  {vec2 q=vCara.xy*260.,c=floor(q);
  vec2 o=vec2(azarCara(c),azarCara(c+7.3));
  float zona=exp(-pow(vCara.x/.05,2.)-pow((vCara.y-1.632)/.013,2.))*step(.06,vCara.z);
  float d=1.-smoothstep(.1,.3,length(fract(q)-.25-.5*o));
  diffuseColor.rgb*=mix(vec3(1.),vec3(.72,.55,.45),d*pecas*step(.45,azarCara(c+3.1))*zona*.8);}`)
      .replace('#include <opaque_fragment>',`  outgoingLight+=diffuseColor.rgb*vec3(.09,.022,.012)*(1.-.5*abs(dot(normal,normalize(vViewPosition))));
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey=()=>'carne';
  return m;
}
export async function crearMago(){
  const [modelo,...lista]=await Promise.all([cargarEspecie('heroe'),...['piel','ojos','cejas','pestanas','dientes','traje','zapatos','pelo_revuelto','pelo_largo','pelo_rizado','mechones'].map(textura)]);
  const [piel,ojos,cejas,pestanas,dientes,traje,zapatos,...pelos]=lista;
  const {raiz:cuerpo,h,mallas}=ejemplar(modelo,2.4,1);
  const raiz=new T.Group();raiz.add(cuerpo);
  const mate=(o={})=>sinQuemar(new T.MeshStandardMaterial({metalness:0,roughness:.85,...o}));
  const hebra=map=>mate({map,bumpMap:map,bumpScale:1.1,side:T.DoubleSide,alphaTest:.35,alphaToCoverage:true,roughness:.58});
  const iris=new T.Color(),corbata=new T.Color(),pecas={value:0},lana=pano();
  const material={
    Piel:carne(mate({map:piel,bumpMap:piel,bumpScale:1.2,roughness:.56}),pecas),
    Ojos:conTinte(mate({map:ojos,roughness:.08}),iris),
    Cejas:mate({map:cejas,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),
    Pestanas:mate({map:pestanas,transparent:true,depthWrite:false,side:T.DoubleSide}),
    Dientes:mate({map:dientes,roughness:.3}),
    Traje:conTinte(mate({map:traje,roughness:.92,side:T.DoubleSide}),corbata),
    Zapatos:mate({map:zapatos,roughness:.5}),
    Capa:mate({map:lana,bumpMap:lana,bumpScale:.35,roughness:.94}),
    Forro:mate({map:lana,roughness:.6}),
    Metal:mate({metalness:.75,roughness:.36}),
    Pelo_revuelto:hebra(pelos[0]),Pelo_largo:hebra(pelos[1]),Pelo_rizado:hebra(pelos[2]),Mechones:hebra(pelos[3])
  };
  for(const o of Object.values(mallas))o.material=material[o.material.name];
  // El revés de la capa enseña el forro.
  const reves=mallas.Capa.clone();
  reves.material=mate({map:lana,roughness:.6,side:T.BackSide});reves.material.color=material.Forro.color;
  mallas.Capa.parent.add(reves);
  const conGesto=Object.values(mallas).filter(o=>o.morphTargetDictionary);
  function formar(nombre,valor){
    for(const o of conGesto){
      const i=o.morphTargetDictionary[nombre];
      if(i!==undefined)o.morphTargetInfluences[i]=valor;
    }
  }
  const abrigo=crearAbrigo(h.cadera,modelo.userData.anillo);
  // La varita descansa en la palma y sale por encima del pulgar.
  const puno=new T.Group();
  puno.position.set(.02,-.092,.022);puno.rotation.x=-.62;h.manoD.add(puno);
  const punta=new T.Object3D();
  punta.position.y=-largo-.02;puno.add(punta);
  let varita,modeloVarita=-1;
  const aspecto={};
  function vestir(nuevo){
    Object.assign(aspecto,nuevo);
    const color=k=>opciones[k].colores[aspecto[k]];
    // La foto es de piel clara: se tiñe con la razón entre el tono elegido y el suyo.
    const tono=color=>{const q=new T.Color(color),b=new T.Color('#e9bb97');return q.setRGB(q.r/b.r,q.g/b.g,q.b/b.b);};
    material.Piel.color.copy(tono(color('piel'))).multiplyScalar(.8);
    iris.set(color('ojos')).multiplyScalar(2.1);
    const pelo=new T.Color(color('pelo'));
    for(const n of ['revuelto','largo','rizado'])material['Pelo_'+n].color.copy(pelo).multiplyScalar(2.6);
    material.Mechones.color.copy(pelo).multiplyScalar(2.6);mallas.Mechones.visible=aspecto.peinado===0;
    material.Cejas.color.copy(pelo).multiplyScalar(.9);
    ['revuelto','largo','rizado'].forEach((n,i)=>{mallas['Pelo_'+n].visible=aspecto.peinado===i;});
    pecas.value=Number(aspecto.pecas===0);
    const [tela,ribete,manto,forro]=opciones.tunica.trajes[aspecto.tunica];
    const pano=new T.Color(tela).multiplyScalar(.62);
    material.Capa.color.copy(pano).multiplyScalar(1.45);
    material.Forro.color.set(forro);
    corbata.set(forro).multiplyScalar(1.5);
    material.Metal.color.set(ribete);
    material.Traje.color.set(manto).lerp(new T.Color('#ffffff'),.75).multiplyScalar(2.6);
    material.Zapatos.color.set('#8a7464');
    abrigo.tenir('#'+pano.getHexString(),ribete,forro);
    formar('redonda',Number(aspecto.rostro===1));
    formar('afilada',Number(aspecto.rostro===2));
    if(modeloVarita!==aspecto.varita){
      if(varita){puno.remove(varita);desechar(varita);}
      modeloVarita=aspecto.varita;
      varita=crearVarita(modeloVarita);puno.add(varita);
    }
  }
  let paso=0,ritmo=0,montado=0,gesto=null,avance=0,alerta=0,enGuardia=false,lado=1,conLuz=false,enAlto=0;
  let animo='calma',hasta=0,tiempo=0,parpadeo=2.4,miradaX=0,miradaY=0,cambio=0,asiento=0;
  const cara={sonrisa:0,asombro:0,esfuerzo:0,serio:0,mejillas:0,ceja:0,frunce:0,parpado:0};
  const A=h.codoD.position.length(),B=h.manoD.position.length();
  const cadera=h.cadera.position.y,suelto=cuerpo.position.y;
  let viento=0,inclina=0;
  function hacer(nombre,humor,sentido=1){
    gesto=gestos[nombre];avance=0;lado=sentido;
    if(humor)expresar(humor,gesto.dura+.35);
  }
  function expresar(nombre,dura=1.6){animo=nombre;hasta=tiempo+dura;}
  function gesticular(dt){
    tiempo+=dt;
    const e=expresiones[tiempo<hasta?animo:enGuardia?'serio':'calma'];
    for(const k in cara)cara[k]=amortiguar(cara[k],e[k]??0,14,dt);
    for(const k of ['sonrisa','asombro','esfuerzo','serio'])formar(k,k==='sonrisa'?.16+.84*cara[k]:cara[k]);
    formar('cejas',Math.max(0,cara.ceja)*60);
    formar('ceno',Math.max(0,cara.frunce)*3);
    formar('pena',Math.max(0,-cara.frunce)*2.6);
    parpadeo-=dt;
    if(parpadeo<-.16)parpadeo=1.6+Math.random()*3.4;
    const cierre=parpadeo<0?Math.sin(Math.PI*Math.min(1,-parpadeo/.16)):0;
    const caida=Math.max(0,cara.parpado*.35)*(1-cierre)+cierre;
    cambio-=dt;
    if(cambio<0){
      cambio=.7+Math.random()*2.2;
      miradaX=(Math.random()-.5)*.3;miradaY=(Math.random()-.5)*.1;
    }
    for(const n of ['ojoI','ojoD']){
      h[n].rotation.y=amortiguar(h[n].rotation.y,miradaX,26,dt);
      h[n].rotation.x=amortiguar(h[n].rotation.x,miradaY,26,dt);
    }
    formar('parpadeo',caida);
  }
  function animar(t,dt,vel,aire,vuelo,{velocidad,freno,impacto}){
    ritmo=T.MathUtils.damp(ritmo,aire?0:Math.min(1,vel/3),13,dt);
    montado=T.MathUtils.damp(montado,Number(vuelo),10,dt);
    alerta=T.MathUtils.damp(alerta,Number(enGuardia&&!vuelo),8,dt);
    paso+=dt*(5+vel*1.76);
    const carrera=T.MathUtils.clamp((vel-3.4)/3,0,1),onda=Math.sin(paso),salto=aire&&!vuelo?1:0,quieto=1-ritmo;
    let p={
      bDx:-.12*quieto+onda*(.42+.35*carrera)*ritmo-.5*alerta-.62*montado,bDy:0,bDz:-.05-.07*ritmo-.25*salto,
      cDx:-.34-.55*carrera*ritmo-.75*alerta-.42*montado-.3*salto,mDx:0,mDy:0,
      bIx:-onda*(.42+.35*carrera)*ritmo-.25*alerta-.72*montado,bIz:.05+.07*ritmo+.3*alerta+.25*salto,
      cIx:-.2-.65*carrera*ritmo-.6*alerta-.4*montado-.3*salto,
      torsoX:.05*ritmo+.12*carrera*ritmo+.07*alerta+.13*montado,torsoY:.09*onda*ritmo-.22*alerta,torsoZ:0,
      cabezaX:0,baja:.045*alerta+.012*carrera
    };
    // En la escoba ambas manos buscan el palo, sea cual sea la inclinación del cuerpo.
    viento=T.MathUtils.damp(viento,velocidad*montado,3.5,dt);
    inclina=T.MathUtils.damp(inclina,montado*(.34+.62*velocidad-.3*freno),5,dt);
    if(montado>.01){
      const espalda=inclina*.62+.2*montado,hy=.43*Math.cos(espalda+inclina*.38),hz=.43*Math.sin(espalda+inclina*.38);
      const ty=-.155-.05*velocidad-hy,tz=.5+.12*velocidad-hz,d=Math.min((A+B)*.985,Math.hypot(ty,tz,.13));
      const codo=Math.PI-Math.acos(T.MathUtils.clamp((A*A+B*B-d*d)/(2*A*B),-1,1));
      const hombro=Math.atan2(tz,-ty)-Math.acos(T.MathUtils.clamp((A*A+d*d-B*B)/(2*A*d),-1,1));
      const x=-hombro-(espalda+inclina*.38),k=montado;
      p.bDx+=(x-p.bDx)*k;p.bIx+=(x-p.bIx)*k;p.cDx+=(-codo-p.cDx)*k;p.cIx+=(-codo-p.cIx)*k;
      p.bDz+=(.3-p.bDz)*k;p.bIz+=(-.3-p.bIz)*k;p.mDx+=(.5-p.mDx)*k;
      p.torsoX+=(espalda-p.torsoX)*k;
    }
    // Con Lumos encendido lleva la varita en alto, a un lado, para alumbrar el camino.
    enAlto=T.MathUtils.damp(enAlto,Number(conLuz)*(1-.6*montado),6,dt);
    if(enAlto>.01){
      p.bDx+=(-1.12+.05*onda*ritmo-p.bDx)*enAlto;p.bDz+=(-.42-p.bDz)*enAlto;p.cDx+=(-1.02-p.cDx)*enAlto;p.mDx+=(-.12-p.mDx)*enAlto;
    }
    if(gesto){
      avance+=dt/gesto.dura;
      if(avance>=1)gesto=null;else p=mezclarPose(p,gesto,avance);
    }
    const resp=Math.sin(t*1.9);
    p.baja+=.14*impacto;
    h.cadera.position.y=cadera-p.baja+ritmo*.03*Math.abs(Math.cos(paso))-.012+asiento;
    cuerpo.position.y=suelto+.035*montado*Math.sin(t*1.5);
    mezcla(h.cadera,inclina*.38+.1*impacto+.05*ritmo,-.07*onda*ritmo,.025*onda*ritmo);
    mezcla(h.torso,p.torsoX*.5+.006*resp,p.torsoY*.5,p.torsoZ*lado*.5);
    mezcla(h.pecho,p.torsoX*.5+.012*resp,p.torsoY*.5,p.torsoZ*lado*.5);
    mezcla(h.cuello,-.42*inclina+p.cabezaX*.4,0,0);
    mezcla(h.cabeza,p.cabezaX*.6-p.torsoX*.35-.35*inclina+.01*resp,-p.torsoY*.6+.09*Math.sin(t*.55)*quieto,.025*Math.sin(t*.8)*quieto-p.torsoZ*lado*.4);
    const dobla=Math.acos(Math.max(.6,1-p.baja/.9));
    for(const [l,s] of [['I',1],['D',-1]]){
      const andar=s*onda*ritmo,eleva=Math.max(0,s*Math.cos(paso))*ritmo;
      mezcla(h['muslo'+l],andar*(.5+.28*carrera)-montado*(1.02-.3*velocidad+inclina*.38)-salto*(s>0?.62:.1)-dobla-.12*alerta*s,0,s*(.02+(.2-.06*velocidad)*montado+.06*alerta));
      mezcla(h['rodilla'+l],eleva*(.75+.75*carrera)+montado*(1.32+.28*velocidad)+salto*(s>0?.95:.45)+dobla*2+.08*ritmo);
      mezcla(h['pie'+l],-andar*.28-dobla+.75*montado+.35*salto);
      mezcla(h['dedos'+l],0,0,l==='D'?1.05:-.95*montado);
      mezcla(h['puntas'+l],0,0,l==='D'?1.25:-1.2*montado);
    }
    mezcla(h.brazoD,p.bDx,p.bDy,p.bDz);mezcla(h.codoD,p.cDx,0,0);mezcla(h.manoD,p.mDx,p.mDy,0);
    mezcla(h.brazoI,p.bIx,0,p.bIz);mezcla(h.codoI,p.cIx,0,0);
    abrigo.mover(t,ritmo,montado,viento);
    gesticular(dt);
  }
  return {raiz,punta,animar,vestir,expresar,aspecto,
    lanzar(i=0){hacer(porHechizo[i],i===3?'serio':'esfuerzo');},
    herir(){hacer('golpe','miedo');},
    esquivar(sentido){hacer('esquivar','esfuerzo',sentido);},
    saludar(){hacer('saludo','calma');},
    acariciar(){hacer('caricia','alegria');},
    guardia(si){enGuardia=si;},
    alumbrar(si){conLuz=si;},
    sentar(y){asiento=y;},
    get brillo(){return opciones.varita.brillos[aspecto.varita];}
  };
}
