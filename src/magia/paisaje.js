import * as T from 'three';
import {terreno} from './terreno.js';

const malla=(n,semilla)=>{
  const m=Float32Array.from({length:n*n},()=>(semilla=semilla*16807%2147483647)/2147483647);
  return (x,z)=>{
    const a=Math.floor(x),b=Math.floor(z),u=x-a,v=z-b,s=u*u*(3-2*u),t=v*v*(3-2*v);
    const g=(i,j)=>m[(((b+j)%n+n)%n)*n+((a+i)%n+n)%n];
    return (g(0,0)*(1-s)+g(1,0)*s)*(1-t)+(g(0,1)*(1-s)+g(1,1)*s)*t;
  };
};
const azarMonte=malla(128,731);
function rugoso(x,z,octavas=5){
  let r=0,a=.5,f=1;
  for(let i=0;i<octavas;i++){r+=a*(1-Math.abs(2*azarMonte(x*f+i*17,z*f-i*9)-1));a*=.47;f*=2.07;}
  return r;
}
export const borde=104;
// Tierras altas alrededor del mapa: lomas de hierba, riscos y un lago que se abre al oeste.
export function serrania(x,z){
  const s=Math.max(Math.abs(x),Math.abs(z)),k=borde/s;
  const orilla=terreno(x*Math.min(1,k),z*Math.min(1,k));
  const f=T.MathUtils.smoothstep(s,borde,borde+46);
  const r=Math.hypot(x,z),a=Math.atan2(z,-x);
  // El lago ocupa el oeste y serpentea entre las montañas.
  const lago=T.MathUtils.smoothstep(Math.abs(a+.1*Math.sin(r*.013))-.2-34/Math.max(60,r),0,.34);
  const sube=T.MathUtils.smoothstep(r,115,370);
  const cresta=rugoso(x*.0062+3,z*.0062)*1.05-.38,detalle=rugoso(x*.026,z*.026+5,4)-.55;
  let y=6+sube*(34+215*Math.max(0,cresta))+detalle*(7+18*sube)+9*(azarMonte(x*.03,z*.03)-.5);
  y=-13+(y+13)*lago;
  return orilla+(y-orilla)*f;
}

export function cordillera(scene,ruido,movil){
  const lados=movil?384:560,anillos=movil?46:66,pos=[],ind=[];
  for(let j=0;j<=anillos;j++){
    const s=borde-1+Math.pow(j/anillos,1.55)*470;
    for(let i=0;i<lados;i++){
      const q=i/lados*4,c=Math.floor(q),u=(q-c)*2-1;
      let [x,z]=[[u,-1],[1,u],[-u,1],[-1,-u]][c];
      // El cuadrado interior se vuelve círculo conforme se aleja.
      const redondo=T.MathUtils.smoothstep(j/anillos,0,.55),h=Math.hypot(x,z);
      x*=s*(1+(1.12/h-1)*redondo);z*=s*(1+(1.12/h-1)*redondo);
      pos.push(x,j?serrania(x,z)-.045:terreno(x,z)-.12,z);
      if(j<anillos){const a=j*lados+i,b=j*lados+(i+1)%lados;ind.push(a,b,a+lados,b,b+lados,a+lados);}
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setIndex(ind);geo.computeVertexNormals();
  if(geo.attributes.normal.getY(lados*4)<0){
    for(let i=0;i<ind.length;i+=3)[ind[i],ind[i+1]]=[ind[i+1],ind[i]];
    geo.setIndex(ind);geo.computeVertexNormals();
  }
  const m=new T.MeshStandardMaterial({roughness:1,envMapIntensity:.6});
  m.onBeforeCompile=s=>{
    s.uniforms.ruidoP={value:ruido};
    s.vertexShader='varying vec3 vMonte,vCara;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvMonte=position;vCara=normal;');
    s.fragmentShader='uniform sampler2D ruidoP;varying vec3 vMonte,vCara;\n'+tierras+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      diffuseColor.rgb=ladera(ruidoP,vMonte,normalize(vCara),1.);`);
  };
  const montes=new T.Mesh(geo,m);
  scene.add(montes);
}

// Colores del terreno compartidos por el prado cercano y las montañas.
export const tierras=`
  vec3 roca(sampler2D r,vec3 p){
    float a=texture2D(r,vec2(p.x+p.z,p.y*1.5)*.027).r,b=texture2D(r,vec2(p.x-p.z,p.y*1.7)*.083).r;
    float veta=texture2D(r,vec2((p.x+p.z)*.006,p.y*.11)).r;
    return mix(vec3(.03,.028,.024),vec3(.135,.122,.1),smoothstep(.24,.78,a*.45+b*.3+veta*.25));
  }
  vec3 hierba(sampler2D r,vec2 w){
    float a=texture2D(r,w*.0071).r,b=texture2D(r,w*.031+.31).r,c=texture2D(r,w*.13).r;
    vec3 t=mix(vec3(.058,.078,.025),vec3(.165,.138,.046),smoothstep(.34,.68,a*.65+b*.35));
    t=mix(t,vec3(.15,.082,.03),smoothstep(.6,.76,b)*.5);
    return t*(.62+.76*c);
  }
  vec3 ladera(sampler2D r,vec3 p,vec3 n,float monte){
    float q=texture2D(r,p.xz*.047).r-.5;
    float piedra=max(smoothstep(mix(.76,.84,monte),mix(.58,.64,monte),n.y+q*.24),smoothstep(-.8,-2.2,p.y+q*2.)*(1.-monte));
    float alta=smoothstep(62.,120.,p.y+q*60.)*monte;
    vec3 h=mix(hierba(r,p.xz),vec3(.13,.098,.062),alta*.7);
    vec3 c=mix(h,roca(r,p),max(piedra,alta*.35));
    float arena=smoothstep(-4.2,-5.7,p.y+q*2.);
    return mix(c,vec3(.17,.15,.115)*(.7+q),arena);
  }
`;

export function firmamento(ruido){
  return new T.Mesh(new T.SphereGeometry(900,40,24),new T.ShaderMaterial({
    uniforms:{dia:{value:1},tiempo:{value:0},ruido:{value:ruido},direccion:{value:new T.Vector3()},bruma:{value:new T.Color()}},
    side:T.BackSide,depthWrite:false,fog:false,
    vertexShader:`varying vec3 v;
      void main(){v=position;gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);}`,
    fragmentShader:`varying vec3 v;
      uniform sampler2D ruido;
      uniform float dia,tiempo;
      uniform vec3 direccion,bruma;
      float masa(vec2 p){
        return texture2D(ruido,p).r*.56+texture2D(ruido,p*2.3+.17).r*.27+texture2D(ruido,p*6.1-.3).r*.12+texture2D(ruido,p*15.).r*.05;
      }
      void main(){
        vec3 d=normalize(v);
        float h=max(0.,d.y),sol=max(0.,dot(d,direccion));
        float tarde=1.-smoothstep(.3,.9,dia);
        vec3 bajo=bruma*mix(vec3(.95,1.,1.06),vec3(1.6,1.24,.84),pow(sol,5.));
        vec3 alto=mix(vec3(.13,.24,.38),vec3(.12,.12,.25),tarde);
        vec3 cielo=mix(bajo,alto,smoothstep(-.02,.62,h));
        // Techo de nubes con volumen: más denso lejos del sol y con el filo encendido.
        vec2 uv=d.xz/(.2+h)*.17+vec2(tiempo*.0012,tiempo*.0004);
        float m=masa(uv),m2=masa(uv+direccion.xz*.022);
        float nube=smoothstep(.4,.62,m)*smoothstep(-.01,.13,h);
        float espesor=smoothstep(.46,.74,m2);
        vec3 panza=mix(vec3(.115,.125,.145),bruma*.75,.2);
        vec3 filo=mix(vec3(.66,.65,.63),vec3(1.7,1.22,.72),pow(sol,3.)*.8+tarde*.5);
        vec3 color=mix(filo,panza,espesor*.93);
        cielo=mix(cielo,color,nube*.94);
        cielo+=vec3(1.,.72,.4)*(.3*pow(sol,10.)+.9*pow(sol,260.))*(1.-nube*.55);
        vec3 noche=mix(vec3(.05,.06,.12),vec3(.006,.011,.045),smoothstep(0.,.6,h));
        vec3 st=floor(d*190.);
        float astro=step(.9965,fract(sin(dot(st,vec3(12.98,78.23,37.7)))*43758.5))*smoothstep(.06,.3,h);
        noche+=astro*(1.-nube)*.8+nube*vec3(.02,.024,.04);
        gl_FragColor=vec4(mix(noche,cielo,smoothstep(.02,.52,dia)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
}

// Halos y luz de suelo compartidos por los faroles del patio.
export function faroles(scene){
  const n=64,datos=new Uint8Array(n*n*4);
  for(let i=0;i<n*n;i++){
    const r=Math.hypot(i%n-31.5,Math.floor(i/n)-31.5)/32;
    datos.fill(255,i*4,i*4+3);
    datos[i*4+3]=255*Math.max(0,1-r)**2;
  }
  const mapa=new T.DataTexture(datos,n,n);
  mapa.magFilter=T.LinearFilter;mapa.needsUpdate=true;
  const opciones={map:mapa,color:0xffa148,transparent:true,depthWrite:false,blending:T.AdditiveBlending};
  const halo=new T.SpriteMaterial(opciones);
  const suelo=new T.MeshBasicMaterial(opciones);
  const plano=new T.PlaneGeometry(10,10).rotateX(-Math.PI/2);
  for(const x of [-6,6])for(const z of [4,17,23]){
    const luz=new T.Sprite(halo);
    luz.position.set(x,2.43,z);luz.scale.setScalar(3.2);
    const mancha=new T.Mesh(plano,suelo);
    mancha.position.set(x,.021,z);
    scene.add(luz,mancha);
  }
  return dia=>{halo.opacity=.85-.42*dia;suelo.opacity=.74-.51*dia;};
}
