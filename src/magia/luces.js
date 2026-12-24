import * as T from 'three';

// Piezas de luz dibujadas con sombreadores. Todas se mezclan igual: suman luz y
// tapan un poco el fondo, así también se distinguen a pleno sol.
const mezcla={transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,
  blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor};
const plano=new T.PlaneGeometry(2,2);
function pieza(geo,uniforms,vertexShader,fragmentShader,orden=5){
  const m=new T.Mesh(geo,new T.ShaderMaterial({...mezcla,uniforms,vertexShader,fragmentShader}));
  m.frustumCulled=false;m.visible=false;m.renderOrder=orden;
  return m;
}
const paso='varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';

// Estrella de luz siempre de frente: núcleo blanco, halo en capas y rayos finos que respiran.
export function resplandor(color,rayos=1){
  const u={color:{value:new T.Color(color)},t:{value:0},fuerza:{value:0},tam:{value:1},rayos:{value:rayos},cerca:{value:.12}};
  const m=pieza(plano,u,`uniform float tam,cerca;varying vec2 vUv;
    void main(){vUv=position.xy;vec4 v=modelViewMatrix*vec4(0.,0.,0.,1.);v.xy+=position.xy*tam;v.xyz*=1.-cerca/max(.5,-v.z);gl_Position=projectionMatrix*v;}`,
  `uniform vec3 color;uniform float t,fuerza,rayos;varying vec2 vUv;
    void main(){
      float r=length(vUv);if(r>1.)discard;
      float a=atan(vUv.y,vUv.x),borde=1.-smoothstep(.55,1.,r);
      float nucleo=exp(-r*r*340.),anillo=exp(-pow((r-.2-.012*sin(t*2.))*34.,2.))*.1;
      float halo=(exp(-r*15.)*.75*step(.01,rayos)+exp(-r*4.6)*.24)*borde;
      float n=.5+.5*sin(a*5.+t*.35)*sin(a*3.-t*.27+1.),m=.5+.5*sin(a*13.-t*.5)*sin(a*7.+t*.4);
      float haz=(pow(n,7.)*.75+pow(m,9.)*.5)*exp(-r*3.3)*smoothstep(.015,.1,r)*borde;
      float cruz=(exp(-abs(vUv.y)*120.)+exp(-abs(vUv.x)*120.))*exp(-r*6.5)*.55*borde;
      float luz=halo+rayos*(haz+cruz+anillo);
      nucleo*=step(.01,rayos);
      vec3 c=mix(color,vec3(1.),clamp(nucleo+exp(-r*22.)*.8*step(.01,rayos),0.,1.));
      float s=(luz+nucleo)*fuerza;
      gl_FragColor=vec4(c*s,min(1.,s)*.35);
    }`,7);
  return {m,u,poner(q,tam,fuerza,t){m.position.copy(q);u.tam.value=tam;u.fuerza.value=fuerza;u.t.value=t;m.visible=fuerza>.004;}};
}

// Listones que nacen en un punto y se trenzan hasta otro.
export function cintas(cuantas,color,ancho=.05,movil=false){
  const pasos=movil?26:44,pos=[],idx=[];
  for(let c=0;c<cuantas;c++)for(let i=0;i<=pasos;i++)for(const l of [-1,1]){
    pos.push(i/pasos,l,c/cuantas);
    if(i<pasos&&l<0){const b=(c*(pasos+1)+i)*2;idx.push(b,b+1,b+2,b+2,b+1,b+3);}
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);
  const u={a:{value:new T.Vector3()},b:{value:new T.Vector3()},color:{value:new T.Color(color)},t:{value:0},
    cabeza:{value:0},cola:{value:1},radio:{value:1},vueltas:{value:1.4},ancho:{value:ancho},fuerza:{value:1},abre:{value:0}};
  const m=pieza(geo,u,`uniform vec3 a,b;uniform float t,radio,vueltas,ancho,abre;varying vec3 vC;
    vec3 punto(float s,float id){
      vec3 d=b-a,w=normalize(d+vec3(0.,0.,1e-4)),l=normalize(cross(w,vec3(0.,1.,.01))),h=cross(l,w);
      float g=6.2832*(id+s*vueltas*(.8+.4*fract(id*5.3)))+t*1.6;
      float r=radio*(.55+.75*fract(id*7.7))*(sin(3.1416*min(1.,s*1.02))*(1.-abre)+abre*s*(1.2-.4*s));
      return a+d*s+(l*cos(g)+h*sin(g))*r;
    }
    void main(){
      vC=position;
      vec4 p=viewMatrix*vec4(punto(position.x,position.z),1.),q=viewMatrix*vec4(punto(position.x+.012,position.z),1.);
      vec2 d=normalize(q.xy-p.xy+1e-5);
      p.xy+=vec2(-d.y,d.x)*position.y*ancho*(.35+sin(3.1416*position.x));
      gl_Position=projectionMatrix*p;
    }`,`uniform vec3 color;uniform float cabeza,cola,fuerza,t;varying vec3 vC;
    void main(){
      float s=cabeza-vC.x-.12*fract(vC.z*3.7);
      if(s<0.||s>cola)discard;
      float l=1.-abs(vC.y),a=pow(l,1.5)*pow(1.-s/cola,1.3)*smoothstep(0.,.03,vC.x)*fuerza;
      a*=.75+.25*sin(vC.x*40.-t*9.+vC.z*20.);
      vec3 c=mix(color,vec3(1.),pow(l,3.)*.85+.6*exp(-s*22.));
      gl_FragColor=vec4(c*a,a*.55);
    }`);
  return {m,u};
}

// Cúpula que se expande: solo se enciende en el borde.
export function cupula(color){
  const u={color:{value:new T.Color(color)},fuerza:{value:0},t:{value:0}};
  const m=pieza(new T.SphereGeometry(1,48,32),u,`varying vec3 vN,vV,vP;
    void main(){vP=position;vec4 v=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=-v.xyz;gl_Position=projectionMatrix*v;}`,
  `uniform vec3 color;uniform float fuerza,t;varying vec3 vN,vV,vP;
    void main(){
      float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),3.2);
      float n=sin(vP.x*9.+t*3.+2.*sin(vP.y*7.))*sin(vP.z*8.-t*2.+2.*sin(vP.x*5.));
      float a=(f*(.8+.35*n)+.12*pow(max(0.,n),6.))*fuerza;
      gl_FragColor=vec4(mix(color,vec3(1.),f*f*.8)*a,a*.35);
    }`);
  return {m,u};
}

// Frente de luz que corre sobre el suelo, con cortina vertical para verse en terreno irregular.
export function frente(color){
  const u={color:{value:new T.Color(color)},fuerza:{value:0},t:{value:0}},g=new T.Group();
  const cortina=pieza(new T.CylinderGeometry(1,1,1,72,1,true).translate(0,.5,0),u,paso,
    `uniform vec3 color;uniform float fuerza,t;varying vec2 vUv;
    void main(){
      float y=vUv.y,v=.6+.4*sin(vUv.x*188.5+3.*sin(vUv.x*62.8+t*2.));
      float a=(pow(1.-y,2.6)*.55*v+exp(-y*26.)*.9)*fuerza;
      gl_FragColor=vec4(mix(color,vec3(1.),exp(-y*18.)*.8)*a,a*.4);
    }`);
  const disco=pieza(plano,u,paso,`uniform vec3 color;uniform float fuerza,t;varying vec2 vUv;
    void main(){
      vec2 q=vUv*2.-1.;float r=length(q);if(r>1.)discard;
      float a=(pow(r,7.)*.5+exp(-pow((r-.86)*46.,2.))*.5+exp(-pow((r-.7)*60.,2.))*.25)*fuerza*(1.-smoothstep(.97,1.,r));
      gl_FragColor=vec4(color*a,a*.3);
    }`,4);
  disco.rotation.x=-Math.PI/2;disco.position.y=.02;
  cortina.visible=disco.visible=true;g.visible=false;g.add(cortina,disco);
  return {m:g,u,cortina};
}

// Sello de runas propias, dibujado a tinta de luz. El emblema dice qué hechizo es.
const emblemas={
  llave(c){c.beginPath();c.arc(256,196,42,0,7);c.moveTo(256,238);c.lineTo(256,356);c.moveTo(256,352);c.lineTo(296,352);c.moveTo(256,318);c.lineTo(284,318);c.stroke();},
  pluma(c){
    c.beginPath();c.moveTo(196,360);c.quadraticCurveTo(250,268,322,152);c.stroke();
    c.beginPath();c.moveTo(216,326);c.bezierCurveTo(186,236,254,168,322,152);c.bezierCurveTo(334,226,302,300,216,326);c.stroke();
    c.lineWidth=3;for(let i=0;i<6;i++){const x=228+i*15,y=306-i*25;c.beginPath();c.moveTo(x,y);c.lineTo(x-20+i*2,y-16);c.moveTo(x,y);c.lineTo(x+30-i*2,y-4);c.stroke();}
  },
  ojo(c){c.beginPath();c.moveTo(150,256);c.quadraticCurveTo(256,156,362,256);c.quadraticCurveTo(256,356,150,256);c.stroke();c.beginPath();c.arc(256,256,40,0,7);c.stroke();c.beginPath();c.arc(256,256,13,0,7);c.fill();},
  astas(c){
    for(const s of [-1,1]){
      const L=(...q)=>{c.beginPath();q.forEach(([x,y],i)=>c[i?'lineTo':'moveTo'](256+s*x,y));c.stroke();};
      c.beginPath();c.moveTo(256+s*8,346);c.bezierCurveTo(256+s*30,280,256+s*112,276,256+s*84,154);c.stroke();
      L([42,290],[38,232]);L([78,258],[122,222]);L([92,212],[60,176]);
    }
    c.beginPath();c.moveTo(232,344);c.lineTo(256,384);c.lineTo(280,344);c.stroke();
  }
};
export function sello(color,emblema){
  const l=document.createElement('canvas');l.width=l.height=512;
  const c=l.getContext('2d');
  c.strokeStyle=c.fillStyle='#fff';c.lineCap=c.lineJoin='round';c.shadowColor='#fff';c.shadowBlur=10;
  for(const [r,w] of [[244,4],[232,2],[176,3],[134,2]]){c.lineWidth=w;c.beginPath();c.arc(256,256,r,0,7);c.stroke();}
  c.lineWidth=3.5;
  for(let i=0;i<18;i++){
    c.save();c.translate(256,256);c.rotate(i*Math.PI/9);c.translate(0,-204);
    // Cada runa combina un asta con trazos elegidos por su número.
    c.beginPath();c.moveTo(0,-15);c.lineTo(0,15);
    if(i&1){c.moveTo(0,-15);c.lineTo(10,-5);}
    if(i&2){c.moveTo(0,0);c.lineTo(-10,9);}
    if(i%3===0){c.moveTo(0,-4);c.lineTo(10,6);}
    if(i%4===0){c.moveTo(-9,-13);c.lineTo(9,-13);}
    if(i%5===2)c.arc(0,6,8,-1.57,1.57);
    c.stroke();c.restore();
  }
  c.lineWidth=2;
  for(const g of [0,Math.PI/4]){c.save();c.translate(256,256);c.rotate(g);c.strokeRect(-124,-124,248,248);c.restore();}
  c.save();c.globalCompositeOperation='destination-out';c.shadowBlur=0;c.beginPath();c.arc(256,256,122,0,7);c.fill();c.restore();
  c.lineWidth=7;c.shadowBlur=14;c.save();c.translate(256,256);c.scale(.82,.82);c.translate(-256,-256);emblemas[emblema](c);c.restore();
  const mapa=new T.CanvasTexture(l);mapa.anisotropy=4;
  const u={color:{value:new T.Color(color)},mapa:{value:mapa},traza:{value:0},fuerza:{value:0},t:{value:0}};
  const m=pieza(plano,u,paso,`uniform sampler2D mapa;uniform vec3 color;uniform float traza,fuerza,t;varying vec2 vUv;
    vec2 gira(vec2 q,float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c)*q;}
    void main(){
      vec2 q=vUv-.5;float r=length(q);if(r>.5)discard;
      float g=r>.335?t*.35:r>.255?-t*.5:0.;
      float d=texture2D(mapa,gira(q,g)+.5).a;
      float ang=fract(atan(q.x,q.y)/6.2832+1.),corte=smoothstep(0.,.05,traza*1.05-ang),punta=exp(-pow((traza*1.05-ang)*26.,2.))*step(traza,.99);
      float a=(d*corte*(1.+2.*punta)+.09*corte*(1.-smoothstep(.0,.5,r)))*fuerza;
      gl_FragColor=vec4(mix(color,vec3(1.),d*d*.75)*a,min(1.,a)*.5);
    }`);
  return {m,u};
}
