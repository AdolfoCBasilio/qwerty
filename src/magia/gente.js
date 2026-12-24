import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {cargarEspecie,ejemplar,amortiguar,girarHacia} from './esqueletos.js';
import {sinQuemar,carne,textura,pano} from './mago.js';

// La gente del castillo comparte el modelo humano del protagonista. Cada tipo se dibuja de una
// sola vez: la postura de cada quien viaja en una textura de huesos.
const {sin,cos,max,min,abs,PI}=Math,V=T.Vector3;
const L=[['I',1],['D',-1]],anchoHuesos=72,tonos=6;
const g=(h,n,x=0,y=0,z=0)=>h[n].rotation.set(x,y,z);

// Todas las posturas salen de unos cuantos números: marcha, hechizo, escoba y charla.
export function posar(h,base,t,{paso=0,ritmo=0,hechizo=0,monta=0,charla=0,mirar=0,semilla=0}){
  const onda=sin(paso),quieto=1-ritmo,r=t+semilla*7,resp=sin(r*1.7);
  h.cadera.position.y=base-.01+.028*abs(cos(paso))*ritmo-.035*hechizo;
  g(h,'cadera',.35*monta+.03*ritmo,-.08*onda*ritmo+.18*hechizo,.03*onda*ritmo+.035*sin(r*.45)*quieto*(1-monta));
  const pecho=.05*ritmo+.1*hechizo+.24*monta+.012*resp;
  g(h,'torso',pecho*.5,.05*onda*ritmo,-.03*sin(r*.45)*quieto);
  g(h,'pecho',pecho*.5,.06*onda*ritmo-.2*hechizo,0);
  g(h,'cuello',-.42*monta,mirar*.4);
  g(h,'cabeza',-.22*monta-.02+.025*sin(r*.9)+.05*charla*sin(r*2.3),mirar*.55+.13*sin(r*.37)*quieto-.05*onda*ritmo,.03*sin(r*.6));
  for(const [l,s] of L){
    const andar=s*onda*ritmo,eleva=max(0,s*cos(paso))*ritmo;
    g(h,'muslo'+l,andar*.5-1.22*monta-.12*hechizo*s,0,s*(.02+.17*monta+.05*hechizo));
    g(h,'rodilla'+l,eleva*.85+.06*ritmo+1.5*monta+.1*hechizo);
    g(h,'pie'+l,-andar*.3+.6*monta);
    g(h,'dedos'+l,0,0,-s*(.28+.75*monta+(s<0?.75*hechizo:0)));
    g(h,'puntas'+l,0,0,-s*(.35+.8*monta+(s<0?.8*hechizo:0)));
    // Al conversar, una mano acompaña lo que se dice.
    const habla=charla*(s>0?.5+.5*sin(r*1.3):.35+.35*sin(r*.9+2));
    let bx=-andar*.42-.03-.35*habla,cx=-.22-.25*ritmo-1.1*habla,bz=s*(.05+.05*ritmo+.1*habla);
    bx+=(-.98-bx)*monta;cx+=(-.42-cx)*monta;bz+=(-s*.22-bz)*monta;
    if(s<0){const k=hechizo;bx+=(-1.42+.16*sin(t*5+semilla)-bx)*k;cx+=(-.2+.12*sin(t*5+1+semilla)-cx)*k;bz+=(-.12+.14*cos(t*5+semilla)-bz)*k;}
    else bx+=(.25-bx)*hechizo;
    g(h,'brazo'+l,bx,0,bz);g(h,'codo'+l,cx);g(h,'mano'+l,.02*sin(r));
  }
}

const claves=['Piel','Traje','Ojos','Cejas','Pestanas','Tela','Pelo','Mechas'];
const zonas={Capa:0,Forro:1,Metal:2,Zapatos:3};
const cascos={alumno:'pelo_revuelto',bruno:'pelo_rizado',alumna:'pelo_largo',lia:'pelo_largo',maestro:'pelo_largo',maestra:'pelo_largo'};
// Marca los labios para darles un tono propio.
function labios(geo,ojos){
  const p=geo.attributes.position,z=geo.attributes.zona;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i)/.027,y=(p.getY(i)-ojos.y+.069)/.0105,d=x*x+y*y;
    if(p.getZ(i)>ojos.z&&d<1.3)z.setX(i,T.MathUtils.clamp((1.3-d)*2,0,1));
  }
}
// Une las piezas de un tipo por material y las deja listas para repetirse.
function agrupar(modelo,lejos){
  const {h,mallas}=ejemplar(modelo),grupos={};
  const vista=Object.values(mallas).find(m=>m.name==='Ojos'),ella=!!Object.values(mallas).find(m=>m.name==='Pestanas');
  vista?.geometry.computeBoundingBox();const ojos=vista?.geometry.boundingBox.getCenter(new V());
  let esqueleto;
  for(const m of Object.values(mallas)){
    if(m.name.endsWith('_lejos')!==lejos)continue;
    esqueleto=m.skeleton;
    const nombre=m.material.name,clave=nombre in zonas?'Tela':nombre,o=m.geometry,n=o.attributes.position.count,geo=new T.BufferGeometry();
    for(const [k,tam] of [['position',3],['normal',3],['uv',2],['skinIndex',4],['skinWeight',4]]){
      const a=o.attributes[k],datos=new Float32Array(n*tam);
      if(a)for(let i=0;i<n;i++)for(let c=0;c<tam;c++)datos[i*tam+c]=a.getComponent(i,c);
      geo.setAttribute(k,new T.BufferAttribute(datos,tam));
    }
    geo.setAttribute('zona',new T.BufferAttribute(new Float32Array(n).fill(zonas[nombre]??0),1));
    geo.setIndex(Array.from(o.index.array));
    if(nombre==='Piel'&&ojos&&ella)labios(geo,ojos);
    (grupos[clave]??=[]).push(geo);
  }
  for(const k in grupos)grupos[k]=mergeGeometries(grupos[k]);
  return {h,esqueleto,grupos};
}
export async function crearGente(escena,elenco,movil){
  const N=elenco.length,huesos=new Float32Array(N*anchoHuesos*4),colores=new Float32Array(N*tonos*4);
  const mapa=(d,w)=>{const t=new T.DataTexture(d,w,N,T.RGBAFormat,T.FloatType);t.needsUpdate=true;return t;};
  const texHuesos=mapa(huesos,anchoHuesos),texColores=mapa(colores,tonos),tinta=new T.Color(),clara=new T.Color('#e9bb97');
  elenco.forEach((e,i)=>{
    [e.tela,e.forro,e.ribete,e.piel,e.pelo,e.ojos??'#6b4a30'].forEach((c,k)=>{
      tinta.set(c);
      if(k===3)tinta.setRGB(tinta.r/clara.r*.8,tinta.g/clara.g*.8,tinta.b/clara.b*.8);
      if(k===4||k===5)tinta.multiplyScalar(k===4?2.6:2.1);
      colores.set([tinta.r,tinta.g,tinta.b,1],(i*tonos+k)*4);
    });
  });
  function vestir(m,cual){
    const antes=m.onBeforeCompile,llave=m.customProgramCacheKey?.()??'';
    m.onBeforeCompile=s=>{
      antes(s);s.uniforms.texHuesos={value:texHuesos};s.uniforms.texColores={value:texColores};
      s.vertexShader=`attribute vec4 skinIndex,skinWeight;attribute float fila,zona;varying vec3 vTono;
        uniform highp sampler2D texHuesos,texColores;
        vec4 celda(float hueso,int k){return texelFetch(texHuesos,ivec2(int(hueso+.5)*3+k,int(fila+.5)),0);}
        vec3 color6(int k){return texelFetch(texColores,ivec2(k,int(fila+.5)),0).rgb;}
      `+s.vertexShader.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
        vec4 fx=vec4(0.),fy=vec4(0.),fz=vec4(0.);
        for(int i=0;i<4;i++){float w=skinWeight[i];if(w>0.){fx+=w*celda(skinIndex[i],0);fy+=w*celda(skinIndex[i],1);fz+=w*celda(skinIndex[i],2);}}
        objectNormal=vec3(dot(fx.xyz,objectNormal),dot(fy.xyz,objectNormal),dot(fz.xyz,objectNormal));
        vTono=${{Tela:'zona<.5?color6(0):zona<1.5?color6(1):zona<2.5?color6(2):vec3(.045,.035,.03)',Piel:'color6(3)*mix(vec3(1.),vec3(1.02,.6,.62),zona)',Pelo:'color6(4)',Mechas:'color6(4)',Cejas:'color6(4)*.32',Pestanas:'vec3(.02)',Ojos:'color6(5)',Traje:'color6(1)*1.5'}[cual]};`)
        .replace('#include <begin_vertex>',`#include <begin_vertex>
        {vec4 q=vec4(transformed,1.);transformed=vec3(dot(fx,q),dot(fy,q),dot(fz,q));}`);
      s.fragmentShader='varying vec3 vTono;\n'+(cual==='Ojos'||cual==='Traje'
        ?s.fragmentShader.replace('#include <map_fragment>','vec4 foto=texture2D(map,vMapUv);diffuseColor.rgb*=foto.rgb*mix(vec3(1.),vTono,clamp((1.-foto.a)/.75,0.,1.));')
        :s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n  diffuseColor.rgb*=vTono;'));
    };
    m.customProgramCacheKey=()=>'gente'+cual+llave;
    return m;
  }
  const [piel,ojos,cejas,pestanas,traje,mechones,revuelto,rizado,largo]=await Promise.all(['piel','ojos','cejas','pestanas','traje','mechones','pelo_revuelto','pelo_rizado','pelo_largo'].map(textura));
  const mate=o=>sinQuemar(new T.MeshStandardMaterial({metalness:0,roughness:.85,...o})),lana=pano();
  const hebra=map=>mate({map,side:T.DoubleSide,alphaTest:.35,alphaToCoverage:!movil,roughness:.6});
  const material={
    Piel:vestir(carne(mate({map:piel,roughness:.58}),{value:0}),'Piel'),Ojos:vestir(mate({map:ojos,roughness:.1}),'Ojos'),
    Cejas:vestir(mate({map:cejas,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),'Cejas'),
    Pestanas:vestir(mate({map:pestanas,transparent:true,depthWrite:false,side:T.DoubleSide}),'Pestanas'),
    Traje:vestir(mate({map:traje,color:new T.Color(2,2,2),roughness:.92,side:T.DoubleSide}),'Traje'),
    Tela:vestir(mate({map:lana,roughness:.92,side:T.DoubleSide}),'Tela'),Mechas:vestir(hebra(mechones),'Mechas')
  };
  const pelos=Object.fromEntries(Object.entries({pelo_revuelto:revuelto,pelo_rizado:rizado,pelo_largo:largo}).map(([k,m])=>[k,vestir(hebra(m),'Pelo')]));
  const tipos={};
  await Promise.all([...new Set(elenco.map(e=>e.tipo))].map(async tipo=>{
    const modelo=await cargarEspecie('gente/'+tipo),cupo=elenco.filter(e=>e.tipo===tipo).length;
    const niveles=[false,true].map(lejos=>{
      const {h,esqueleto,grupos}=agrupar(modelo,lejos);
      const lotes=claves.filter(k=>grupos[k]).map(k=>{
        const geo=grupos[k],fila=new T.InstancedBufferAttribute(new Float32Array(cupo),1).setUsage(T.DynamicDrawUsage);
        geo.setAttribute('fila',fila);
        const m=new T.InstancedMesh(geo,k==='Pelo'?pelos[cascos[tipo]]:material[k],cupo);
        m.frustumCulled=false;m.receiveShadow=true;m.count=0;m.renderOrder=k==='Cejas'||k==='Pestanas'?1:0;
        escena.add(m);return {m,fila};
      });
      return {h,esqueleto,lotes,n:0};
    });
    tipos[tipo]={niveles,base:niveles[0].h.cadera.position.y};
  }));
  // Varitas y sombras de contacto, también de una sola pasada.
  const varitas=new T.InstancedMesh(new T.CylinderGeometry(.0055,.011,.4,7).translate(0,-.16,0),new T.MeshStandardMaterial({color:'#5a3a22',roughness:.6}),N);
  const lienzo=document.createElement('canvas');lienzo.width=lienzo.height=64;
  const c=lienzo.getContext('2d'),d=c.createRadialGradient(32,32,2,32,32,32);
  d.addColorStop(0,'#0b0814c8');d.addColorStop(.5,'#0b081470');d.addColorStop(1,'#0b081400');c.fillStyle=d;c.fillRect(0,0,64,64);
  const sombras=new T.InstancedMesh(new T.PlaneGeometry(1.15,1.15).rotateX(-PI/2),new T.MeshBasicMaterial({map:new T.CanvasTexture(lienzo),transparent:true,depthWrite:false}),N);
  for(const m of [varitas,sombras]){m.frustumCulled=false;m.count=0;escena.add(m);}
  const estado=elenco.map((e,i)=>({x:0,z:0,giro:null,paso:i*1.7,ritmo:0,hechizo:0,mirar:0,mano:new V()}));
  const M=new T.Matrix4(),W=new T.Matrix4(),lugar=new T.Object3D(),bola=new T.Sphere(new V(),1.3),cono=new T.Frustum(),agarre=new T.Matrix4().compose(new V(.02,-.092,.022),new T.Quaternion().setFromEuler(new T.Euler(-.62,0,0)),new V(1,1,1));
  let nv=0,ns=0;
  const cerca=movil?11:19,limite=movil?58:95;
  return {
    comenzar(cam){
      cam.updateMatrixWorld();cono.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
      nv=ns=0;for(const k in tipos)for(const q of tipos[k].niveles)q.n=0;
      this.ojo=cam.position;
    },
    // Coloca a la persona i. La marcha sale de lo que en verdad avanzó, así los pies no patinan.
    poner(i,x,y,z,giro,dt,t,{accion=false,monta=false,charla=0,mira=null}={}){
      const e=elenco[i],s=estado[i],talla=e.talla??1;
      const dx=x-s.x,dz=z-s.z,avance=Math.hypot(dx,dz);s.x=x;s.z=z;
      if(s.giro===null||avance>2)s.giro=giro;
      s.giro=girarHacia(s.giro,giro,dt*5);
      const v=dt&&avance<2?avance/dt:0;
      if(avance<2)s.paso+=avance*4.6;
      s.ritmo=amortiguar(s.ritmo,monta?0:min(.85,v/1.7),8,dt);
      s.hechizo=amortiguar(s.hechizo,accion&&!monta?1:0,6,dt);
      let quiere=0;
      if(mira){const a=Math.atan2(mira.x-x,mira.z-z)-s.giro;quiere=Math.atan2(sin(a),cos(a));quiere=abs(quiere)<1.5?T.MathUtils.clamp(quiere,-1,1):0;}
      s.mirar=amortiguar(s.mirar,quiere,4,dt);
      bola.center.set(x,y+1,z);
      const dist=this.ojo.distanceTo(bola.center);
      if(dist>limite||!cono.intersectsSphere(bola))return null;
      const tipo=tipos[e.tipo],q=tipo.niveles[dist<cerca?0:1];
      posar(q.h,tipo.base,t,{paso:s.paso,ritmo:s.ritmo,hechizo:s.hechizo,monta:monta?1:0,charla,mirar:s.mirar,semilla:i*1.31});
      q.h.cadera.updateMatrixWorld(true);
      q.esqueleto.bones.forEach((b,k)=>{
        W.multiplyMatrices(b.matrixWorld,q.esqueleto.boneInverses[k]);
        const a=W.elements,o=(i*anchoHuesos+k*3)*4;
        for(let f=0;f<3;f++)for(let c=0;c<4;c++)huesos[o+f*4+c]=a[c*4+f];
      });
      lugar.position.set(x,y,z);lugar.rotation.set(0,s.giro,0);lugar.scale.setScalar(talla);lugar.updateMatrix();
      for(const l of q.lotes){l.m.setMatrixAt(q.n,lugar.matrix);l.fila.setX(q.n,i);}
      q.n++;
      M.multiplyMatrices(lugar.matrix,q.h.manoD.matrixWorld).multiply(agarre);
      if(s.hechizo>.3)varitas.setMatrixAt(nv++,M);
      s.mano.set(0,-.37,0).applyMatrix4(M);
      if(!monta&&dist<45){lugar.position.y+=.035;lugar.rotation.y=0;lugar.updateMatrix();sombras.setMatrixAt(ns++,lugar.matrix);}
      return s;
    },
    terminar(){
      for(const k in tipos)for(const q of tipos[k].niveles)for(const l of q.lotes){
        l.m.count=q.n;l.m.visible=q.n>0;
        if(q.n){l.m.instanceMatrix.needsUpdate=true;l.fila.needsUpdate=true;}
      }
      varitas.count=nv;sombras.count=ns;varitas.visible=nv>0;
      varitas.instanceMatrix.needsUpdate=sombras.instanceMatrix.needsUpdate=texHuesos.needsUpdate=true;
    }
  };
}
