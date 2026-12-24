import {vestirCopa} from './follaje.js';
import * as T from 'three';
import {cargarLotes} from '../graficos/modelos.js';
import {terreno} from './terreno.js';

function camino(azar){
  const lienzo=document.createElement('canvas');
  lienzo.width=1024;lienzo.height=512;
  const ctx=lienzo.getContext('2d');
  for(let i=0;i<38000;i++){
    const x=azar()*1024,y=azar()*512;
    const distancia=Math.abs(y-256-30*Math.sin(x*.009));
    if(distancia>146+azar()*84+12*Math.sin(x*.05))continue;
    const radio=i<12000?6+azar()*12:1+azar()*4;
    ctx.fillStyle=['#624532','#977151','#c29b6d','#806346','#503e2a'][i%5];
    ctx.globalAlpha=distancia>140?.23:.47;
    ctx.beginPath();ctx.ellipse(x,y,radio,radio*.67,azar()*3,0,Math.PI*2);ctx.fill();
  }
  const map=new T.CanvasTexture(lienzo);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const suelo=new T.Mesh(new T.PlaneGeometry(12,6).rotateX(-Math.PI/2),
    new T.MeshStandardMaterial({map,transparent:true,depthWrite:false,roughness:1}));
  suelo.position.set(47.8,.012,17.4);
  suelo.rotation.y=-.25;suelo.receiveShadow=true;
  return suelo;
}

// El viento se calcula por vértice. Las bases permanecen fijas.
function viento(lote,reloj){
  const arbol=lote.name.startsWith('Copa')||['Roble','Abedul'].includes(lote.name);
  if(lote.name.startsWith('Copa'))vestirCopa(lote);
  if(!arbol&&!['Dedalera','Margarita','Helecho','Hierba'].includes(lote.name))return;
  lote.material.customProgramCacheKey=()=>arbol?'copa':'pradera';
  lote.material.onBeforeCompile=shader=>{
    shader.uniforms.brisa=reloj;
    shader.vertexShader='uniform float brisa;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec2 sitio=instanceMatrix[3].xz;
      float fase=brisa*1.8+dot(sitio,vec2(.62,.28));
      float peso=${arbol?'smoothstep(2.5,8.,position.y)*.18':'smoothstep(0.,.7,position.y)*.095'};
      float movimiento=peso*(sin(fase)+.32*sin(fase*2.4+position.y*3.));
      vec3 rafaga=vec3(movimiento,0.,movimiento*.34);
      transformed+=transpose(mat3(instanceMatrix))*rafaga;
    `);
  };
}

export function ribera(scene,muros,sol,movil){
  let semilla=574;
  const azar=()=> (semilla=semilla*16807%2147483647)/2147483647;
  const troncos=[];
  const plantas={Roble:[],Abedul:[],Roca:[],Helecho:[],Hierba:[],Dedalera:[],Margarita:[],Raiz:[],Hojarasca:[]};
  for(const [x,z] of [[23,8],[24,23],[43,9],[48,11],[51,8],[57,13],[59,21],[56,26],[50,25],[45,23],[41,26]]){
    if(Math.hypot(x-53,z-19)<8.5)continue;
    const alto=.81+azar()*.55,y=terreno(x,z);
    plantas[troncos.length%3===1?'Abedul':'Roble'].push([x,y,z,alto,azar()*6.28]);
    troncos.push({x,z,w:.39,d:.39,base:y,alto:y+6*alto});
  }
  for(let i=0;i<(movil?540:860);i++){
    const x=41+azar()*18,z=8+azar()*20;
    const distancia=Math.abs(z-16-.26*(x-42));
    if(distancia<1.45||Math.abs(x-45)<1.6&&z<16||Math.abs(x-45+(z-16)*.66)<1.5&&z>16)continue;
    const nombre=i%19===0?'Roca':i%9===0?'Helecho':i%17===0?'Dedalera':i%7===0?'Margarita':'Hierba';
    plantas[nombre].push([x,terreno(x,z)-.04,z,.46+azar()*.86,azar()*6.28]);
  }
  for(let i=0;i<180;i++){
    const x=42+azar()*11;
    const z=16+.26*(x-42)+(i%2?1:-1)*(.77+azar()*.92);
    plantas.Roca.push([x,-.035,z,.07+azar()*.19,azar()*6.28]);
  }
  scene.add(camino(azar));
  for(let i=0;i<94;i++){
    const x=42.4+azar()*10,z=16+.26*(x-42)+(azar()-.5)*3.6;
    plantas.Hojarasca.push([x,.023,z,.5+azar(),azar()*6.28]);
  }
  for(const lado of [-1,1]){
    for(let i=0;i<6;i++){
      const x=43+i*1.63+azar()*.7;
      plantas.Raiz.push([x,.035,16+.26*(x-42)+lado*1.58,.63+azar()*.49,lado*1.51]);
    }
  }
  const bosque={Hojarasca:[],Raiz:[],Roble:[],Abedul:[],Helecho:[],Hierba:[],Margarita:[],Dedalera:[],Roca:[]};
  const arboles=[];
  for(let i=0;i<700;i++){
    const x=49+azar()*29,z=-46-azar()*30;
    if(Math.abs(x-56+(z+31)*6/31)<2.8||Math.hypot(x-69,z+66)<3.5)continue;
    const y=terreno(x,z);
    if(arboles.length<(movil?18:28)&&arboles.every(a=>Math.hypot(x-a.x,z-a.z)>4.8)
        &&muros.every(m=>Math.abs(m.x-x)>m.w+1.2||Math.abs(m.z-z)>m.d+1.2)){
      const escala=.93+azar()*.62;
      bosque[i%2?'Abedul':'Roble'].push([x,y,z,escala,azar()*6.28]);
      arboles.push({x,z,w:.4,d:.4,base:y,alto:y+7*escala});
    }else{
      const tipo=i%14===0?'Roca':i%11===0?'Helecho':i%23===0?'Dedalera':i%7===0?'Margarita':'Hierba';
      bosque[tipo].push([x,y-.035,z,.52+azar(),azar()*6.28]);
    }
  }
  for(let i=0;i<100;i++){
    const z=-43-azar()*19;
    const x=56-(z+31)*6/31;
    const lado=i%2?1:-1;
    bosque.Hojarasca.push([x+lado*azar()*1.86,0,z,.55+azar(),azar()*6.28]);
    bosque.Roca.push([x+lado*(1.28+azar()*.84),-.04,z,.08+azar()*.23,azar()*6.28]);
    if(i%9===0)bosque.Raiz.push([x+lado*1.96,0,z,1, lado>0?3.14:0]);
  }
  const reloj={value:0};
  function zona(x,z,modelos,colisiones){
    modelos.CopaRoble=modelos.Roble;
    modelos.CopaAbedul=modelos.Abedul;
    let cargando=false,grupo;
    return p=>{
      const distancia=Math.hypot(p.x-x,p.z-z);
      if(!grupo){
        if(cargando||distancia>62)return;
        cargando=true;
        cargarLotes(new URL('../../assets/magia/ribera.glb',import.meta.url),modelos).then(lotes=>{
          grupo=lotes;
          for(const lote of grupo.children)viento(lote,reloj);
          scene.add(grupo);
          muros.push(...colisiones);
          sol.shadow.needsUpdate=true;
        }).catch(error=>console.warn('Zona sin vegetación',error));
        return;
      }
      for(const lote of grupo.children){
        lote.visible=distancia<(lote.castShadow?85:movil?32:49);
      }
    };
  }
  const orilla=zona(46,17,plantas,troncos);
  const arboleda=zona(64,-61,bosque,arboles);
  return (p,t)=>{
    reloj.value=t;
    orilla(p);
    arboleda(p);
  };
}
