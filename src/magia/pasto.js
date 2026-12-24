import * as T from 'three';
import {terreno,senda,agua} from './terreno.js';
import {tierras} from './paisaje.js';

const lado=212,celda=.5,n=lado/celda;
const suave=(a,b,x)=>T.MathUtils.smoothstep(x,a,b);
const enCampo=(x,z)=>((x-48)/21)**2+((z-57)/26)**2;
const casas=[[61,-36],[-9,-77],[0,-77],[9,-77],[18,-77],[-10,-64],[16,-64]];

// Cuánto pasto crece en cada punto: nada sobre piedra, madera, agua o tierra pisada.
export function densidad(x,z){
  const y=terreno(x,z);
  if(y<-1.6||y<agua+1)return 0;
  if(x>-22.2&&x<24&&z>-25&&z<25.6||Math.hypot(x+19,z+17)<7.8)return 0;
  if(Math.abs(x)<3.4&&z>24&&z<51.4)return 0;
  if(x>20&&x<43.6&&(Math.abs(z-11)<2.8||Math.abs(z-16)<2.4))return 0;
  if(x>31.6&&x<54.4&&z>-16.4&&z<.4)return 0;
  if(x>41.5&&x<54&&Math.abs(z-16-.26*(x-42))<1.5)return 0;
  if(casas.some(([a,b])=>Math.abs(x-a)<3.4&&Math.abs(z-b)<3.4))return 0;
  return suave(1.45,2.5,senda(x,z))*suave(-1.6,-.5,y);
}

function hojas(){
  let semilla=411;
  const azar=()=> (semilla=semilla*16807%2147483647)/2147483647;
  const l=512,lienzo=document.createElement('canvas');lienzo.width=lienzo.height=l;
  const c=lienzo.getContext('2d');
  c.fillStyle='#5a5f50';c.fillRect(0,0,l,l);
  c.lineCap='round';
  for(let i=0;i<9000;i++){
    const f=i/9000,x=azar()*l,y=azar()*l,a=azar()*Math.PI*2,r=7+azar()*17,k=70+f*110+azar()*55;
    c.strokeStyle=`rgb(${k*.98|0},${k|0},${k*.8|0})`;c.lineWidth=.8+azar()*1.6;
    // Repetir en los bordes evita costuras.
    for(const dx of [-l,0,l])for(const dy of [-l,0,l]){
      if(x+dx<-30||x+dx>l+30||y+dy<-30||y+dy>l+30)continue;
      c.beginPath();c.moveTo(x+dx,y+dy);
      c.quadraticCurveTo(x+dx+Math.cos(a)*r*.6,y+dy+Math.sin(a)*r*.6,x+dx+Math.cos(a+.5)*r,y+dy+Math.sin(a+.5)*r);c.stroke();
    }
  }
  const t=new T.CanvasTexture(lienzo);
  t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;
  return t;
}

export function vestirPrado(geo,material,ruido){
  const pos=geo.attributes.position,verde=new Float32Array(pos.count);
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i);
    verde[i]=suave(1.5,2.3,senda(x,z))*suave(-1.7,-.6,terreno(x,z));
  }
  geo.setAttribute('verde',new T.BufferAttribute(verde,1));
  const textura=hojas();
  material.onBeforeCompile=s=>{
    s.uniforms.cesped={value:textura};s.uniforms.ruidoP={value:ruido};
    s.vertexShader='attribute float verde;varying float vVerde;varying vec3 vSitio,vCara;\n'
      +s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvVerde=verde;vSitio=position;vCara=normal;');
    s.fragmentShader='uniform sampler2D cesped,ruidoP;varying float vVerde;varying vec3 vSitio,vCara;\n'+tierras
      +s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      // Dos escalas giradas esconden la repetición.
      vec3 fino=texture2D(cesped,vSitio.xz*.37).rgb;
      vec3 grueso=texture2D(cesped,mat2(.8,.6,-.6,.8)*vSitio.xz*.113).rgb;
      vec3 cara=normalize(vCara);
      vec3 suelto=ladera(ruidoP,vSitio,cara,0.);
      float cancha=smoothstep(1.02,.98,length((vSitio.xz-vec2(48.,57.))/vec2(21.,26.)));
      suelto=mix(suelto,suelto*vec3(.72,1.12,.8)*(mod(floor(vSitio.x/4.),2.)>.5?.92:1.14),cancha);
      suelto*=mix(vec3(1.),(fino*.62+grueso*.38)*2.7,smoothstep(.6,.85,cara.y));
      vec3 barro=diffuseColor.rgb*vec3(.62,.6,.6);
      diffuseColor.rgb=mix(barro,suelto,max(vVerde,smoothstep(-.9,-1.8,vSitio.y)));`);
  };
  return material;
}

// Matas alrededor de la cámara. Cada una se recoloca sola al avanzar, sin crear objetos nuevos.
function mata(cuantas,ancho,radio,azar){
  const v=[],alto=[],ind=[];
  for(let i=0;i<cuantas;i++){
    const a=azar()*6.28,r=Math.sqrt(azar())*radio,x=Math.cos(a)*r,z=Math.sin(a)*r;
    const g=azar()*6.28,cx=Math.cos(g)*ancho,cz=Math.sin(g)*ancho;
    const h=.55+azar()*.45,cae=.1+azar()*.32,dx=-Math.sin(g)*cae,dz=Math.cos(g)*cae,b=v.length/3;
    v.push(x-cx,0,z-cz,x+cx,0,z+cz,
      x-cx*.74+dx*.3,h*.55,z-cz*.74+dz*.3,x+cx*.74+dx*.3,h*.55,z+cz*.74+dz*.3,
      x+dx,h,z+dz);
    alto.push(0,0,.55,.55,1);
    ind.push(b,b+1,b+2,b+2,b+1,b+3,b+2,b+3,b+4);
  }
  return {v,alto,ind};
}

export function crearPasto(escena,muros,ruido,movil){
  // Relieve y densidad en texturas, para que la tarjeta gráfica coloque cada hoja.
  const m=lado+1,alturas=new Uint16Array(m*m);
  for(let j=0;j<m;j++)for(let i=0;i<m;i++)
    alturas[j*m+i]=T.DataUtils.toHalfFloat(terreno(i-lado/2,j-lado/2)-.045);
  const relieve=new T.DataTexture(alturas,m,m,T.RedFormat,T.HalfFloatType);
  const datos=new Uint8Array(n*n*4);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=(i+.5)*celda-lado/2,z=(j+.5)*celda-lado/2,k=(j*n+i)*4,campo=enCampo(x,z);
    datos[k]=255*densidad(x,z);
    // Corto en el campo de juego y más alto lejos de los senderos.
    datos[k+1]=campo<1.05?46:255*Math.min(1,.42+.3*suave(2,6,senda(x,z))+(z<-41&&x>47?.22:0));
    datos[k+2]=campo<1?Math.floor(x/4)%2?205:255:0;
  }
  for(const q of muros){
    if(q.base>1.2||q.alto<0)continue;
    const a=Math.floor((q.x-q.w+lado/2)/celda),b=Math.ceil((q.x+q.w+lado/2)/celda);
    const c=Math.floor((q.z-q.d+lado/2)/celda),d=Math.ceil((q.z+q.d+lado/2)/celda);
    if(q.w<.5&&q.d<.5)continue;
    for(let j=Math.max(0,c);j<Math.min(n,d);j++)for(let i=Math.max(0,a);i<Math.min(n,b);i++)datos[(j*n+i)*4]=0;
  }
  const mapa=new T.DataTexture(datos,n,n);
  for(const t of [relieve,mapa]){t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;}

  const comun={relieve:{value:relieve},mapa:{value:mapa},ruidoP:{value:ruido},brisa:{value:0},
    ojo:{value:new T.Vector3()},jugador:{value:new T.Vector3()}};
  let semilla=97;
  const azar=()=> (semilla=semilla*16807%2147483647)/2147483647;
  const capas=(movil?[[3600,9,5,.011,.17,.37],[4200,21,4,.026,.34,.4],[420,22,11,.03,.42,.62]]
    :[[11000,12,6,.0095,.16,.4],[15000,36,5,.026,.36,.43],[1500,40,14,.026,.45,.66]]).map(([total,alcance,cuantas,ancho,radio,altura],cual)=>{
    const {v,alto,ind}=mata(cuantas,ancho,radio,azar),geo=new T.InstancedBufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(v,3));
    geo.setAttribute('normal',new T.Float32BufferAttribute(v.map((_,i)=>i%3===1?1:0),3));
    geo.setAttribute('punta',new T.Float32BufferAttribute(alto,1));
    geo.setIndex(ind);
    const L=alcance*2,sitio=new Float32Array(total*2),suerte=new Float32Array(total*3);
    for(let i=0;i<total;i++){sitio.set([azar()*L,azar()*L],i*2);suerte.set([azar()*6.28,azar(),azar()],i*3);}
    geo.setAttribute('sitio',new T.InstancedBufferAttribute(sitio,2));
    geo.setAttribute('suerte',new T.InstancedBufferAttribute(suerte,3));
    geo.instanceCount=total;
    const centro={value:new T.Vector2()};
    const material=new T.MeshStandardMaterial({roughness:.95,side:T.DoubleSide,envMapIntensity:.8});
    material.customProgramCacheKey=()=>'pasto'+cual;
    material.onBeforeCompile=s=>{
      Object.assign(s.uniforms,comun,{centro});
      s.vertexShader=`
        uniform sampler2D relieve,mapa,ruidoP;uniform float brisa;uniform vec2 centro;uniform vec3 ojo,jugador;
        attribute vec2 sitio;attribute vec3 suerte;attribute float punta;varying vec3 vTono;`+tierras
        +s.vertexShader.replace('#include <begin_vertex>',`
        const float L=${L.toFixed(1)};
        vec2 q=sitio+floor((centro-sitio)/L+.5)*L;
        vec4 dato=texture2D(mapa,(q+${(lado/2).toFixed(1)})/${lado.toFixed(1)});
        float piso=texture2D(relieve,(q+${(lado/2+.5).toFixed(1)})/${(lado+1).toFixed(1)}).r;
        float lejos=length(vec3(q.x,piso,q.y)-ojo);
        // Al borde del alcance las matas se encogen hasta desaparecer: no se nota dónde acaban.
        float borde=max(abs(q.x-centro.x),abs(q.y-centro.y))/(L*.5);
        float vive=step(suerte.y,dato.r)*(1.-smoothstep(.62,.98,borde))*(1.-smoothstep(L*.7,L*1.1,lejos));
        ${cual===2?`float brote=texture2D(ruidoP,q*.021+.37).r;
        vive*=smoothstep(.55,.6,brote)*step(dato.b,.5)*step(.3,dato.g);`:''}
        float largo=${altura.toFixed(2)}*(.55+.6*suerte.z+.5*texture2D(ruidoP,q*.043).r)*dato.g*1.35*vive;
        float cs=cos(suerte.x),sn=sin(suerte.x);
        vec2 hoja=mat2(cs,sn,-sn,cs)*position.xz*(.25+.75*vive);
        float dobla=punta*punta*largo;
        float fase=brisa*1.6+dot(q,vec2(.31,.17));
        float rafaga=.35+.65*texture2D(ruidoP,q*.011-vec2(brisa*.021,brisa*.008)).r;
        vec2 soplo=vec2(.62,.24)*(.45+.55*sin(fase)+.2*sin(fase*2.7+suerte.x))*rafaga;
        vec2 aparta=q-jugador.xz;float d=length(aparta);
        float pisa=(1.-smoothstep(.2,.85,d))*step(abs(jugador.y-piso),1.);
        hoja+=soplo*dobla+aparta/max(d,.05)*pisa*punta*.2;
        vec3 transformed=vec3(q.x+hoja.x,piso+position.y*largo*(1.-.6*pisa)-.01,q.y+hoja.y);
        if(vive<.02)transformed=vec3(0.,-60.,0.);
        vec3 raiz=hierba(ruidoP,q);
        raiz*=dato.b>.5?vec3(.72,1.12,.8)*(dato.b>.9?1.14:.92):vec3(1.);
        vTono=raiz*mix(mix(.7,2.1+.6*suerte.z,punta),1.3,smoothstep(L*.18,L*.52,lejos));
        vTono=mix(vTono,vTono*vec3(1.3,1.12,.62),step(.86,suerte.z)*punta*.7);
        ${cual===2?`float clase=texture2D(ruidoP,q*.013+.8).r;
        vec3 mata=clase>.53?vec3(.2,.085,.19):clase>.46?vec3(.34,.12,.03):vec3(.3,.23,.05);
        vTono=mix(vec3(.045,.055,.02),mata*(.7+.8*suerte.z),smoothstep(.25,.8,punta));`:''}`);
      s.fragmentShader='varying vec3 vTono;\n'+s.fragmentShader
        .replace('#include <color_fragment>','diffuseColor.rgb=vTono;')
        .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);nonPerturbedNormal=normal;');
    };
    const malla=new T.Mesh(geo,material);
    malla.frustumCulled=false;malla.receiveShadow=true;escena.add(malla);
    return {malla,centro,alcance};
  });
  const frente=new T.Vector3();
  return (t,cam,p)=>{
    comun.brisa.value=t;comun.ojo.value.copy(cam.position);comun.jugador.value.copy(p);
    cam.getWorldDirection(frente);
    frente.y=0;frente.normalize();
    const altura=cam.position.y-terreno(cam.position.x,cam.position.z);
    for(const {malla,centro,alcance} of capas){
      malla.visible=altura<alcance*1.3;
      // El centro va delante de la cámara para no gastar en lo que queda a la espalda.
      centro.value.set(cam.position.x+frente.x*alcance*.6,cam.position.z+frente.z*alcance*.6);
    }
  };
}
