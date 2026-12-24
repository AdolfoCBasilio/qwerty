import * as T from 'three';
import { crearAgua } from './agua.js';

export function superficie(base, rugosidad) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = base;
  ctx.fillRect(0,0,256,256);
  for (let i=0; i<22000; i++) {
    ctx.fillStyle = i%2 ? '#ffffff17' : '#16202a22';
    ctx.fillRect(Math.random()*256,Math.random()*256,1+Math.random()*2,1);
  }
  ctx.strokeStyle = '#101e3050';
  ctx.lineWidth = 3;
  ctx.strokeRect(0,0,256,256);
  for (const x of [10,246]) for (const y of [10,246]) {
    ctx.beginPath(); ctx.arc(x,y,2,0,Math.PI*2); ctx.fillStyle='#465462'; ctx.fill();
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshStandardMaterial({map, bumpMap:map, bumpScale:.06, roughness:rugosidad});
}

export function central(scene) {
  const concreto = superficie('#acb2b4',.9), piso = superficie('#88959e',.75);
  const metal = superficie('#657583',.47);
  const rojo = 0xc7442a, oro = 0xffb410, gris = 0x354556;
  const cache = new Map();
  const cubo = new T.BoxGeometry(), tubo = new T.CylinderGeometry(1,1,1,24);
  const roca = new T.DodecahedronGeometry(1);
  function pieza(geo, color, x,y,z, padre=scene) {
    if (!color.isMaterial && !cache.has(color)) cache.set(color,new T.MeshStandardMaterial({color,flatShading:geo===roca}));
    const o = new T.Mesh(geo,color.isMaterial ? color : cache.get(color));
    o.position.set(x,y,z);
    o.castShadow = o.receiveShadow = !o.material.transparent;
    padre.add(o);
    return o;
  }
  function caja(c,x,y,z,w,h,d,g) {
    const o=pieza(cubo,c,x,y,z,g);
    o.scale.set(w,h,d);
    return o;
  }
  function cilindro(c,x,y,z,r,h,g) {
    const o=pieza(tubo,c,x,y,z,g);
    o.scale.set(r,h,r);
    return o;
  }
  const detalle = new T.Group();
  scene.add(detalle);
  const cielo = new T.Mesh(new T.SphereGeometry(112,32,16),new T.ShaderMaterial({
    side:T.BackSide, depthWrite:false,
    vertexShader:`
      varying float altura;
      void main(){
        altura=normalize(position).y;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying float altura;
      void main(){
        gl_FragColor=vec4(mix(vec3(.74,.9,1.),vec3(.065,.33,.92),smoothstep(-.06,.38,altura)),1.);
        #include <colorspace_fragment>
      }`
  }));
  scene.add(cielo);
  scene.fog = new T.Fog(0xc6e7f5,24,94);
  scene.add(new T.HemisphereLight(0xe4f5ff,0xe1c9a4,1.8));
  const sol=new T.DirectionalLight(0xfff2d6,2.25);
  sol.position.set(-14,23,10);
  sol.target.position.z=-5;
  scene.add(sol,sol.target);
  sol.castShadow=true;
  Object.assign(sol.shadow.camera,{left:-22,right:22,top:22,bottom:-22,near:1,far:70});
  sol.shadow.mapSize.set(1536,1536);
  sol.shadow.normalBias=.025;

  // Las dos orillas y la senda que continúa detrás de la central.
  for (const z of [10,-18]) {
    caja(0x657379,0,-1.7,z,100,3,16);
    for(let i=-6;i<=6;i++) for(let j=0;j<4;j++)
      caja(piso,i*4,-.11,z-6+4*j,4,.22,4);
  }
  caja(0x76994a,0,-.32,-46,100,.6,40);
  caja(piso,0,-.08,-38,4,.16,25);
  for(let i=0;i<28;i++) {
    const h=5+Math.sin(i*34)*4;
    pieza(roca,i%2?0x517c75:0x447587,(i-14)*6,h-10,-53-12*Math.cos(i)).scale.set(14,13,14);
  }
  for(let i=-3;i<=3;i++){
    const x=i*1.8;
    caja(gris,x,-.04,-29,1.75,.1,5);
  }
  for(const s of [-1,1]) {
    for(let j=0;j<4;j++) {
      const x=s*(2.2+j*.87);
      cilindro(gris,x,1.5,-23,.13,3);
      cilindro(oro,x,2.7,-23,.14,.22);
    }
    for(let i=0;i<12;i++){
      const x=s*(8+i%4*4+Math.cos(i)*2), z=-12-i*2.7;
      cilindro(0x704b36,x,1.45,z,.25,3);
      pieza(roca,0x528435,x,3.6,z).scale.setScalar(1.75);
      for(const k of [-1,1]) pieza(roca,k===1?0x83ae37:0x336741,x+k,3.3+Math.sin(i+k),z+.3,detalle).scale.setScalar(1.24);
    }
    for(let i=0;i<85;i++) {
      const x=s*(2.5+Math.random()*16);
      pieza(roca,i%2?0x89b438:0x4b7b32,x,-.03,i%3?-10.25:2.24,detalle).scale.set(.24,.1+Math.random()*.4,.18);
    }
    for(let i=0;i<5;i++){
      caja(concreto,s*(3.85+i*2.1),2.7,-15,2.1,5.4,2);
      caja(concreto,s*(3.85+i*2.1),-.76,-10.1,2.1,1.45,.2);
    }
    for(let i=0;i<3;i++) caja(concreto,s*5.6,1+i*2,-15.1,4.5,2,2);
    caja(gris,s*4.4,5.08,-13.92,1.45,.58,.25);
    for(let i=0;i<4;i++) caja(0x87969d,s*4.4,4.9+i*.12,-13.76,1.35,.04,.08,detalle);
    cilindro(rojo,s*6,1.4,-12.4,.46,2.8);
    for(const y of [.22,.42,2.4]) cilindro(gris,s*6,y,-12.4,.56,.16);
    const curva=new T.CatmullRomCurve3([new T.Vector3(s*6,2.8,-12.4),new T.Vector3(s*6,3.3,-12.6),new T.Vector3(s*6,3.5,-13.1),new T.Vector3(s*6,3.5,-14.2)]);
    pieza(new T.TubeGeometry(curva,12,.46,16),rojo,0,0,0);
    for(let i=0;i<6;i++) caja(oro,s*(2.3+i*1.9),.5,2.1,.09,1,.09);
    for(const y of [.5,1]) caja(oro,s*7.05,y,2.1,9.6,.08,.09);
  }
  caja(concreto,0,5.5,-15,6,1.2,2);
  caja(gris,0,6.12,-15,13,.22,2.4);
  for(let i=-4;i<=4;i++) caja(oro,i*1.45,6.62,-14,.07,.9,.07);
  caja(oro,0,7,-14,11.7,.08,.08);
  // Fachada perforada y puerta circular que se eleva.
  const muro = new T.Shape();
  muro.moveTo(-3,-3); muro.lineTo(3,-3); muro.lineTo(3,3); muro.lineTo(-3,3); muro.closePath();
  const hueco = new T.Path();
  hueco.absarc(0,0,2.67,0,Math.PI*2,true);
  muro.holes.push(hueco);
  pieza(new T.ShapeGeometry(muro),0x8c989f,0,2,-13.97);
  pieza(new T.TorusGeometry(2.66,.24,10,48),gris,0,2,-13.8);
  const puerta = new T.Group();
  scene.add(puerta);
  puerta.position.set(0,2,-14.42);
  cilindro(gris,0,0,0,2.77,.25,puerta).rotation.x=Math.PI/2;
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    caja(0x1f2d39,Math.cos(a)*1.32,Math.sin(a)*1.32,.14,2.62,.045,.06,puerta).rotation.z=a;
    cilindro(0xc0cad2,Math.cos(a)*2.67,2+Math.sin(a)*2.67,-13.56,.055,.08,detalle).rotation.x=Math.PI/2;
  }
  cilindro(0x647481,0,0,.15,.45,.2,puerta).rotation.x=Math.PI/2;
  cilindro(gris,0,5.42,-13.8,.39,.4).rotation.x=Math.PI/2;
  const foco = new T.MeshBasicMaterial({color:0xff3021});
  cilindro(foco,0,5.42,-13.55,.27,.18).rotation.x=Math.PI/2;
  const tanque = new T.Group();
  scene.add(tanque);
  tanque.position.set(-3.6,0,5);
  for(let i=0;i<3;i++){
    cilindro(0x869da9,0,.67+i*.76,0,1.05,.75,tanque);
    cilindro(gris,0,.3+i*.76,0,1.1,.09,tanque);
  }
  cilindro(oro,0,2.58,0,1.12,.15,tanque);
  cilindro(gris,0,2.8,0,.38,.35,tanque);
  for(const pieza of tanque.children) pieza.userData.altura=pieza.position.y;
  const linea = new T.MeshBasicMaterial({color:0x44eeff});
  const plano = new T.MeshBasicMaterial({color:0x00daff,transparent:true,opacity:.42,depthWrite:false});
  const tramos=[];
  for(let i=0;i<3;i++){
    const real=new T.Group(), guia=new T.Group();
    scene.add(real,guia);
    real.position.z=guia.position.z=-4*i;
    caja(metal,0,-.14,0,3.8,.28,4,real);
    caja(plano,0,-.06,0,3.8,.12,4,guia);
    for(let k=-2;k<=2;k++) caja(linea,0,.01,k,3.8,.02,.032,guia);
    for(const s of [-1,1]){
      for(const g of [real,guia]){
        const color=g===real?oro:linea;
        for(const z of [-1.96,0,1.96]) caja(color,s*1.84,.5,z,.08,1,.08,g);
        for(const y of [.54,1]) caja(color,s*1.84,y,0,.09,.09,4,g);
        caja(linea,s*1.72,.01,0,.042,.02,4,g);
      }
    }
    tramos.push({real,guia});
  }
  const agua=crearAgua(scene);
  return {sol, detalle, agua, tramos, tanque, puerta, foco};
}
