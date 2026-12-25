import * as T from 'three';
import {sinQuemar,carne,textura} from './mago.js';

// Acabado de las criaturas: pelo, plumas, escamas, corteza y ojos se dibujan aquí para no descargar fotos.
let dado=7;
const azar=(a=0,b=1)=>a+(b-a)*((dado=dado*16807%2147483647)/2147483647);

// Cuatro relieves en una sola imagen que se repite: pelo, escamas, arrugas y poro.
let relieve;
function crearRelieve(){
  dado=91;
  const n=256,d=new Uint8Array(n*n*4);
  const red=(w,h)=>{const m=Float32Array.from({length:w*h},()=>azar());return (u,v)=>{
    u*=w;v*=h;const a=Math.floor(u),b=Math.floor(v);let s=u-a,t=v-b;s=s*s*(3-2*s);t=t*t*(3-2*t);
    const f=(x,y)=>m[(y%h)*w+x%w];
    return (f(a,b)*(1-s)+f(a+1,b)*s)*(1-t)+(f(a,b+1)*(1-s)+f(a+1,b+1)*s)*t;};};
  const p1=red(10,96),p2=red(18,170),p3=red(6,14),r1=red(8,8),r2=red(18,18),r3=red(40,40),g1=red(128,128),lado=11;
  const c=Array.from({length:lado*lado},()=>[azar(.15,.85),azar(.15,.85)]);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=x/n,v=y/n,i=(y*n+x)*4,ola=.035*(p3(u,v)-.5);
    const pelo=.6*p1(u,(v+ola+1)%1)+.4*p2(u,(v+ola+1)%1);
    let a=9,b=9;
    const cx=Math.floor(u*lado),cy=Math.floor(v*lado);
    for(let q=-1;q<2;q++)for(let w=-1;w<2;w++){
      const o=c[((cy+q+lado)%lado)*lado+(cx+w+lado)%lado],e=Math.hypot(u*lado-cx-w-o[0],v*lado-cy-q-o[1]);
      if(e<a){b=a;a=e;}else if(e<b)b=e;
    }
    const escama=Math.min(1,(b-a)*2.3),abombe=1-.45*a;
    const pliegue=1-Math.abs(2*r1(u,v)-1)*.5-Math.abs(2*r2(u,v)-1)*.33-Math.abs(2*r3(u,v)-1)*.17;
    d[i]=255*Math.min(1,Math.max(0,(pelo-.5)*1.7+.5));
    d[i+1]=255*Math.min(1,Math.pow(escama,.55)*abombe);
    d[i+2]=255*Math.min(1,Math.max(0,(pliegue-.35)*1.6));
    d[i+3]=255*g1(u,v);
  }
  const t=new T.DataTexture(d,n,n);
  t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=8;t.needsUpdate=true;
  return t;
}
// Atlas de cuatro columnas: pluma de vuelo, pluma de cuerpo, mechón y cerda. La raíz queda abajo.
let atlas;
function crearAtlas(){
  dado=33;
  const W=256,H=512,l=document.createElement('canvas');l.width=W*4;l.height=H;
  const c=l.getContext('2d');c.lineCap='round';
  const gris=(g,a=1)=>`rgba(${g*255|0},${g*255|0},${g*255|0},${a})`;
  const trazo=(x,y,x1,y1,x2,y2,g,w,a=1)=>{c.strokeStyle=gris(g,a);c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x1,y1,x2,y2);c.stroke();};
  // 0: raquis con barbas apretadas y algún corte.
  for(const lado of [-1,1]){
    let corte=0;
    for(let y=8;y<500;y+=1.1){
      const f=y/500,an=(lado<0?88:114)*Math.min(1,f*5+.25)*Math.pow(1-Math.pow(f,7),.8);
      if(azar()<.012)corte=5+azar(0,7);
      if(corte>0){corte--;if(corte<4)continue;}
      const x=128+(lado<0?6:-6)*0,g=.7+.16*Math.sin(y*.9)+azar(-.1,.1)+.08*f;
      trazo(x,H-y,x+lado*an*.55,H-y-an*.16,x+lado*an*(.97+azar(-.03,.03)),H-Math.min(508,y+an*.55),g,1.9,.97);
    }
  }
  trazo(128,H,130,H*.5,128,14,.96,5);trazo(131,H,133,H*.5,130,20,.45,1.4);
  // 1: pluma de cuerpo: lanza sedosa que se deshilacha en punta.
  {const g=c.createLinearGradient(0,H,0,0);g.addColorStop(0,gris(.6));g.addColorStop(.55,gris(.84));g.addColorStop(1,gris(.98));
  c.fillStyle=g;c.beginPath();c.moveTo(360,H);c.bezierCurveTo(280,H*.7,300,H*.36,384,70);c.bezierCurveTo(468,H*.36,488,H*.7,408,H);c.fill();}
  for(let i=0;i<620;i++){
    const f=azar(),lado=azar()<.5?-1:1,y=f*430,an=12+92*Math.pow(Math.sin(Math.min(1,f*.86+.14)*Math.PI),.75);
    trazo(384,H-y,384+lado*an*.6,H-y-22,384+lado*an*azar(.8,1.08),H-Math.min(506,y+60+42*azar()),azar(.7,1)*(.78+.22*f),1.7,.85);
  }
  trazo(384,H,385,H*.6,384,24,1,2.2,.6);
  // 2: mechón de hebras que se junta en la punta.
  for(let i=0;i<150;i++){
    const a=azar(-1,1),fin=azar(.62,1),o=azar(-14,14),g=azar(.62,1),x=640+a*92;
    trazo(x,H,x+o,H*(1-fin*.55),640+a*26+o*.6,H*(1-fin)+6,g,azar(1.6,4.2),.95);
  }
  // 3: cerdas tiesas que se abren desde la raíz.
  for(let i=0;i<34;i++){
    const a=azar(-1,1),fin=azar(.45,1),x=896+a*34,x2=896+a*112,y2=H*(1-fin)+6,g=azar(.45,1);
    for(let k=0;k<10;k++){const f=k/10,q=(k+1)/10;trazo(x+(x2-x)*f,H+(y2-H)*f,x+(x2-x)*(f+.05),H+(y2-H)*(f+.05),x+(x2-x)*q,H+(y2-H)*q,g*(.7+.3*f),5.4*(1-f*.86),1);}
  }
  // El color se extiende bajo lo transparente para que no salgan orillas negras a lo lejos.
  const im=c.getImageData(0,0,W*4,H);
  for(let i=0;i<im.data.length;i+=4)if(im.data[i+3]<8){im.data[i]=im.data[i+1]=im.data[i+2]=190;im.data[i+3]=0;}
  const datos=new Uint8Array(im.data.length);
  for(let y=0;y<H;y++)datos.set(im.data.subarray((H-1-y)*W*16,(H-y)*W*16),y*W*16);
  const t=new T.DataTexture(datos,W*4,H);
  t.colorSpace=T.SRGBColorSpace;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=8;t.needsUpdate=true;
  return t;
}

const ligero=()=>matchMedia('(pointer:coarse)').matches;
// Relieve y color finos calculados sobre la forma en reposo, así acompañan al movimiento sin resbalar.
function tallar(m,{canal,fr=[3,3],hondo=.004,tinta=.35,vello=0,grano=0,luzSol=0,extra=''}){
  const antes=m.onBeforeCompile,clave=JSON.stringify([canal,fr,hondo,tinta,vello,grano,luzSol,extra,ligero()]);
  m.onBeforeCompile=s=>{
    antes(s);s.uniforms.relieve={value:relieve??=crearRelieve()};
    s.vertexShader='varying vec3 vForma;varying vec3 vCara;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n  vForma=position;vCara=normal;');
    s.fragmentShader=`uniform sampler2D relieve;varying vec3 vForma;varying vec3 vCara;
float altura(vec3 p){vec3 w=pow(abs(vCara),vec3(4.));w/=w.x+w.y+w.z;
  vec2 f=vec2(${fr.map(x=>x.toFixed(3)).join(',')});
  return texture2D(relieve,p.zy*f).${canal}*w.x+texture2D(relieve,p.zx*f).${canal}*w.y+texture2D(relieve,p.yx*f).${canal}*w.z;}
`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  float hf=altura(vForma);
  diffuseColor.rgb*=mix(1.-${tinta.toFixed(3)},1.+${(tinta*.55).toFixed(3)},hf);
  ${grano?`diffuseColor.rgb*=1.+${grano.toFixed(3)}*(texture2D(relieve,vForma.zy*7.+vForma.xx*3.).a-.5);`:''}
  ${extra}`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
  {vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);
  ${ligero()?'vec2 dh=vec2(dFdx(hf),dFdy(hf));':'vec2 dh=vec2(altura(vForma+dFdx(vForma)),altura(vForma+dFdy(vForma)))-hf;'}
  dh*=${hondo.toFixed(5)};
  vec3 r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1);
  normal=normalize(abs(det)*normal-sign(det)*(dh.x*r1+dh.y*r2));}`)
      .replace('#include <opaque_fragment>',`${vello?`  {float orilla=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),3.);
  outgoingLight+=diffuseColor.rgb*orilla*${vello.toFixed(3)}*(reflectedLight.indirectDiffuse+.35*reflectedLight.directDiffuse)/max(diffuseColor.rgb,vec3(.02));}`:''}
  ${luzSol?`
  #if NUM_DIR_LIGHTS>0
  {vec3 cara=normal*sign(dot(normal,normalize(vViewPosition)));
  float atras=max(0.,-dot(cara,directionalLights[0].direction));
  float hacia=pow(max(0.,dot(-normalize(vViewPosition),directionalLights[0].direction)),3.);
  outgoingLight+=pow(diffuseColor.rgb,vec3(.8))*vec3(1.25,.5,.2)*directionalLights[0].color*atras*(${luzSol.toFixed(3)}+hacia);}
  #endif`:''}
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey=()=>'talla'+clave;
  return m;
}
// Ojo vivo: iris con fibras, aro oscuro y un reflejo húmedo que no depende de las luces.
function mirada(m,rasgada=false,fuego=0){
  m.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  {float r=vUv.y,a=vUv.x*6.2832;
  float pupila=${rasgada?'.33*(abs(sin(a))*r/.085+pow(cos(a)*r/.44,2.))':'r*1.9'};
  float fibra=.72+.28*sin(a*23.+sin(a*7.)*2.)*sin(a*41.);
  float iris=1.-smoothstep(.40,.46,r);
  vec3 c=diffuseColor.rgb*fibra*mix(1.35,.55,smoothstep(.12,.42,r));
  c=mix(vec3(.05,.035,.03),c,iris);
  diffuseColor.rgb=mix(vec3(.004),c,smoothstep(.30,.36,pupila));}`)
      .replace('#include <opaque_fragment>',`${fuego?`  outgoingLight+=diffuseColor.rgb*${fuego.toFixed(2)};`:''}
  {vec3 r=reflect(-normalize(vViewPosition),normal);
  outgoingLight+=vec3(.95,.97,1.)*(smoothstep(.955,.985,dot(r,normalize(vec3(-.35,.75,.55))))*.85+.10*smoothstep(-.2,1.,r.y));}
#include <opaque_fragment>`);
  };
  m.defines={...m.defines,USE_UV:''};
  m.customProgramCacheKey=()=>'mirada'+rasgada+fuego;
  return m;
}
// Ojos de araña: gotas rojas, con el fondo encendido.
function gota(m){
  m.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
  {vec3 v=normalize(vViewPosition),r=reflect(-v,normal);float f=max(0.,dot(normal,v));
  outgoingLight=vColor.rgb*(.10+.75*pow(1.-abs(f-.55),3.))+vColor.rgb*vec3(1.,.35,.2)*.5*smoothstep(-.1,-.8,normal.y-.2);
  outgoingLight+=vec3(1.,.9,.88)*(smoothstep(.93,.975,dot(r,normalize(vec3(-.3,.8,.5))))*.9+.12*smoothstep(.2,1.,r.y));}
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey=()=>'gota';
  return m;
}

const base=o=>new T.MeshStandardMaterial({vertexColors:true,metalness:0,roughness:.8,...o});
const tira=o=>{const map=atlas??=crearAtlas();return base({map,side:T.DoubleSide,alphaTest:.38,alphaToCoverage:true,roughness:.72,...o});};
const RECETAS={
  Pelaje:()=>tallar(sinQuemar(base({roughness:.7})),{canal:'r',fr:[5,8],hondo:.003,tinta:.13,vello:.5,grano:.12}),
  Plumon:()=>tallar(base({roughness:.88}),{canal:'r',fr:[7,5],hondo:.004,tinta:.16,vello:.4}),
  Plumas:()=>tira({roughness:.74}),
  Crin:()=>tira({roughness:.55}),
  Pico:()=>tallar(base({roughness:.32}),{canal:'b',fr:[3,5],hondo:.0016,tinta:.2}),
  Casco:()=>tallar(base({roughness:.5}),{canal:'r',fr:[4,9],hondo:.002,tinta:.3}),
  Garra:()=>tallar(base({roughness:.5}),{canal:'g',fr:[7,7],hondo:.005,tinta:.45}),
  Escamas:()=>tallar(base({roughness:.58,metalness:.05}),{canal:'g',fr:[1.5,1.5],hondo:.017,tinta:.40,grano:.35,vello:.12}),
  Cuerno:()=>tallar(base({roughness:.48}),{canal:'r',fr:[.8,3.2],hondo:.012,tinta:.4,grano:.2}),
  Membrana:()=>{
    // La orilla de la vela se recorta con ruido para que se vea rasgada, no serruchada.
    const m=tallar(base({roughness:.6,side:T.DoubleSide}),{canal:'b',fr:[.42,.42],hondo:.03,tinta:.5,luzSol:.75,extra:`
  {float a=texture2D(relieve,vec2(vUv.x*2.3,.31)).a,b=texture2D(relieve,vec2(vUv.x*.9,.7)).b;
  float corte=1.-.03-.3*b*b*b-.05*a;
  float hoyo=texture2D(relieve,vForma.xz*.23+.17).b*.75+texture2D(relieve,vForma.xz*.9).b*.25;
  if(vUv.y>corte||(hoyo<.055&&vUv.y>.55))discard;
  diffuseColor.rgb*=mix(1.,.35,smoothstep(corte-.05,corte,vUv.y));}`});
    m.defines={...m.defines,USE_UV:''};return m;},
  Quitina:()=>tallar(base({roughness:.52}),{canal:'b',fr:[2.4,2.4],hondo:.011,tinta:.5,grano:.3,vello:.6}),
  Vello:()=>tira({roughness:.6,alphaTest:.3}),
  Raiz:()=>tallar(base({roughness:.85}),{canal:'b',fr:[5.5,3.4],hondo:.009,tinta:.55,grano:.35,vello:.15}),
  Hojas:()=>base({roughness:.55,side:T.DoubleSide}),
  Cuero:()=>tallar(base({roughness:.6}),{canal:'a',fr:[6,6],hondo:.0018,tinta:.3}),
  Metal:()=>base({roughness:.34,metalness:.75}),
  Madera:()=>tallar(base({roughness:.6}),{canal:'r',fr:[9,2],hondo:.002,tinta:.35}),
  Ojos:()=>mirada(base({roughness:.12})),
  Rasgados:()=>mirada(base({roughness:.12}),true,1.9),
  Gotas:()=>gota(base({roughness:.1})),
  Brasa:()=>{const m=base({roughness:.4,toneMapped:false});m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','  outgoingLight=vColor.rgb*1.35;\n#include <opaque_fragment>');};m.customProgramCacheKey=()=>'brasa';return m;}
};
const hechos={};
export function acabado(nombre,tinte){
  const llave=nombre+(tinte??'');
  if(!hechos[llave]&&RECETAS[nombre]){hechos[llave]=RECETAS[nombre]();hechos[llave].name=nombre;if(tinte)hechos[llave].color.set(tinte);}
  return hechos[llave];
}
// Piel, ojos y cejas del centauro usan las fotos del protagonista.
async function humano(nombre){
  if(hechos[nombre])return hechos[nombre];
  const o={vertexColors:true,metalness:0};
  if(nombre==='Piel'){const map=await textura('piel');hechos.Piel=carne(sinQuemar(new T.MeshStandardMaterial({...o,map,bumpMap:map,bumpScale:1.6,roughness:.55})),{value:0});}
  if(nombre==='Iris')hechos.Iris=new T.MeshStandardMaterial({...o,map:await textura('ojos'),roughness:.1});
  if(nombre==='Cejas')hechos.Cejas=new T.MeshStandardMaterial({...o,map:await textura('cejas'),transparent:true,depthWrite:false,roughness:.8});
  return hechos[nombre];
}
export async function vestir(modelo){
  const mallas=[];modelo.traverse(o=>{if(o.isMesh)mallas.push(o);});
  await Promise.all(mallas.map(async o=>{
    const n=o.material.name;
    o.material=acabado(n)??await humano(n)??o.material;o.material.name=n;
  }));
  return modelo;
}
