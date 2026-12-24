import * as T from 'three';
import {textura} from './mago.js';
import {resplandor} from './luces.js';
import {mota,estrella} from './particulas.js';

// Ectoplasma: el rostro y la ropa se adivinan, el contorno brilla y la falda se vuelve niebla.
const fotos={};
const foto=n=>fotos[n]??=textura(n);
const tintes=[[[.16,.36,.72],[.72,.9,1]],[[.13,.42,.5],[.75,1,.93]]];
export function encarnar(o,i){
  const u={t:{value:0},avance:{value:0},hondo:{value:new T.Color(...tintes[i][0])},claro:{value:new T.Color(...tintes[i][1])}};
  const comun=`#include <common>
    #include <skinning_pars_vertex>
    varying vec3 vN,vV,vR;varying vec2 vUv;uniform float t,avance;
    void main(){
      #include <beginnormal_vertex>
      #include <skinbase_vertex>
      #include <skinnormal_vertex>
      #include <begin_vertex>
      vR=position;vUv=uv;
      #include <skinning_vertex>
      // De la cintura abajo la tela flota como bajo el agua.
      float b=pow(clamp((.95-position.y)/.95,0.,1.),1.4);
      transformed+=b*vec3(.11*sin(t*1.6+position.y*5.+position.x*4.),.03*sin(t*2.+position.x*9.),.1*sin(t*1.3+position.y*6.)-.38*avance*b);
      vec4 v=modelViewMatrix*vec4(transformed,1.);vN=normalMatrix*objectNormal;vV=-v.xyz;gl_Position=projectionMatrix*v;
    }`;
  const mat=(clase,mapa)=>new T.ShaderMaterial({transparent:true,side:clase==='pelo'||clase==='forro'?T.DoubleSide:T.FrontSide,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    uniforms:{...u,mapa:{value:mapa??null}},vertexShader:comun,fragmentShader:`
    uniform sampler2D mapa;uniform float t;uniform vec3 hondo,claro;varying vec3 vN,vV,vR;varying vec2 vUv;
    void main(){
      float luz=1.;
      ${mapa?`vec4 f=texture2D(mapa,vUv);${clase==='pelo'?'if(f.a<.35)discard;':clase==='cejas'?'if(f.a<.3)discard;':''}luz=dot(f.rgb,vec3(.33));`:''}
      vec3 n=normalize(vN),v=normalize(vV);if(!gl_FrontFacing)n=-n;
      float f1=pow(1.-abs(dot(n,v)),2.),arriba=.5+.5*n.y,lado=.5+.5*dot(n,normalize(vec3(-.5,.45,.75)));
      float velo=sin(vR.y*9.-t*1.8+2.*sin(vR.x*7.+t*.6))*sin(vR.x*11.+vR.z*8.+t*.9);
      float a=${{piel:'1.1',traje:'.6',pelo:'.62',cejas:'1.',ojos:'.95',forro:'.8',metal:'.85'}[clase]??'.5'};
      vec3 c=mix(hondo,claro,clamp(${clase==='piel'?'lado*lado*.8+(luz-.45)*1.3':clase==='ojos'?'.95*luz':clase==='cejas'?'.05':clase==='metal'||clase==='forro'?'.85':'lado*.5+(luz-.5)*.35+.1*velo'}+f1*.75,0.,1.));
      a*=.62+.55*f1+.12*velo+.1*arriba;
      // La orilla se deshilacha en jirones.
      float baja=clamp((vR.y+.05)/.95,0.,1.),jiron=.5+.3*sin(atan(vR.x,vR.z)*11.+sin(vR.y*8.-t*1.5))+.2*sin(atan(vR.x,vR.z)*23.+t);
      a*=smoothstep(jiron*.5,jiron*.5+.5,baja);
      a=clamp(a,0.,.95);
      gl_FragColor=vec4((c+claro*f1*.45)*a,a*.86);
    }`});
  const lista=Object.values(o.mallas).filter(m=>m.isSkinnedMesh);
  for(const m of lista)m.visible=false;
  // Primero se marca la superficie más cercana; así no se transparentan las capas interiores.
  const molde=new T.ShaderMaterial({uniforms:u,vertexShader:comun,fragmentShader:'varying vec3 vR;void main(){if(vR.y<.32)discard;gl_FragColor=vec4(0.);}',colorWrite:false,transparent:true,side:T.DoubleSide});
  Promise.all(['piel','ojos','cejas','traje','pelo_largo','mechones'].map(foto)).then(([piel,ojos,cejas,traje,pelo,mechas])=>{
    const lienzos={Piel:mat('piel',piel),Ojos:mat('ojos',ojos),Cejas:mat('cejas',cejas),Traje:mat('traje',traje),Pelo:mat('pelo',pelo),Mechas:mat('pelo',mechas),Capa:mat('capa'),Forro:mat('forro'),Metal:mat('metal')};
    for(const m of lista){
      const pelo=['Cejas','Pestanas','Pelo','Mechas'].includes(m.material.name);
      m.material=lienzos[m.material.name]??lienzos.Capa;m.receiveShadow=false;m.visible=true;m.renderOrder=m.material===lienzos.Cejas?4:3;
      if(pelo)continue;
      const base=m.clone();base.material=molde;base.renderOrder=2;m.parent.add(base);
    }
  }).catch(e=>console.warn('Sin fantasmas',e));
  const aura=resplandor(i?'#58c9c0':'#5a9cff',0),centro=new T.Vector3();aura.m.renderOrder=0;
  o.raiz.add(aura.m);
  let goteo=0;
  return (t,avance,magia,pos,dt)=>{
    u.t.value=t;u.avance.value=avance;
    aura.poner(centro.set(0,1.15,0),2,.75+.12*Math.sin(t*1.7),t);
    goteo+=dt*9;
    if(magia)for(;goteo>1;goteo--){
      const a=Math.random()*6.283,r=Math.random()*.4,c=tintes[i][1];
      magia.polvo.soltar(pos.x+Math.cos(a)*r,pos.y+Math.random()*.5,pos.z+Math.sin(a)*r,0,.08,0,Math.random()<.5?c:tintes[i][0],2,.05+Math.random()*.05,Math.random()<.3?estrella:mota,{freno:.6,remolino:.2});
    }
  };
}
