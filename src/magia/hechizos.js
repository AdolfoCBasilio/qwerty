import * as T from 'three';
import {crearParticulas,mota,estrella,bruma,pluma} from './particulas.js';
import {resplandor,cintas,frente,sello} from './luces.js';
import {suelo,agua} from './terreno.js';

const V=T.Vector3,azar=(a,b)=>a+Math.random()*(b-a),{sin,cos,max,min,PI}=Math;
const sube=(x,a,b)=>T.MathUtils.smoothstep(x,a,b);
const oro=[1,.72,.3],miel=[1,.88,.6],turquesa=[.35,.95,.95],lila=[.74,.6,1],cielo=[.45,.85,1],nieve=[.86,.96,1];

export function crearHechizos({escena,mago,movil}){
  const polvo=crearParticulas(escena,movil),n=polvo.cuantas;
  const punta=new V(),q=new V(),frenteMago=new V(),pendientes=[];
  // Una sola luz real atiende a todos los hechizos: el resto brilla por sí mismo.
  const lampara=new T.PointLight('#ffe2ad',0,34,1.05);escena.add(lampara);
  const foco={pos:new V(),color:new T.Color(),fuerza:0};
  const llama=resplandor('#ffc76b');
  const trenza=cintas(5,'#62efff',.045,movil),rayo=cintas(4,'#ffbf52',.04,movil);
  const ola=frente('#63c8ff');
  const sellos=[null,sello('#ffb84d','llave'),sello('#7fe9ff','pluma'),null,sello('#74b8ff','ojo')];
  escena.add(llama.m,trenza.m,rayo.m,ola.m,...sellos.filter(Boolean).map(s=>s.m));
  const luego=(s,f)=>pendientes.push([polvo.ahora+s,f]);

  // --- Lumos: la luz nace en la punta, respira y suelta motas doradas.
  let prendida=0,encendida=false,inicio=-9,goteo=0;
  function lumos(si){
    if(si===encendida)return;
    encendida=si;mago.alumbrar(si);
    if(si)luego(.32,()=>{
      inicio=polvo.ahora;
      polvo.esfera(n(70),punta,3.4,[miel,oro,nieve],1.1,.075,mota,{freno:3.6,peso:.7,remolino:.12});
      polvo.esfera(n(16),punta,1.7,miel,1.5,.26,estrella,{freno:3,remolino:.1});
    });
    else polvo.esfera(n(26),punta,.5,[oro,[.9,.45,.2]],1.3,.06,mota,{freno:1.5,peso:-.35,remolino:.14});
  }
  // --- Alohomora, Wingardium y Revelio: un sello se traza frente a la varita y de él sale el hechizo.
  let marca=null,nace=-9,destino=null,cual=0,ondaEn=-9;
  const centroOnda=new V(),lejos=new V();
  function lanzar(i,p,giro,meta){
    frenteMago.set(-sin(giro),0,-cos(giro));
    if(i!==1&&i!==2&&i!==4)return;
    if(marca)marca.m.visible=false;
    marca=sellos[i];cual=i;nace=polvo.ahora+.14;
    marca.m.position.copy(p).addScaledVector(frenteMago,1.75);
    marca.m.position.y+=1.72;marca.m.rotation.set(0,giro,0);
    if(i===4){marca.m.position.copy(p);marca.m.position.y=max(agua,suelo(p.x,p.z,p.y))+.07;marca.m.rotation.order='YXZ';marca.m.rotation.set(-PI/2,giro,0);}
    destino=meta||null;
    lejos.copy(p).addScaledVector(frenteMago,i===1?10:3.6);lejos.y+=i===1?1.5:1.7;
    if(i===4){
      centroOnda.copy(p);centroOnda.y=max(agua,suelo(p.x,p.z,p.y));
      luego(.5,()=>{
        ondaEn=polvo.ahora;
        foco.pos.copy(centroOnda);foco.pos.y+=1.6;foco.color.set('#8fcfff');foco.fuerza=16;
        for(let k=0;k<n(90);k++){const a=azar(0,6.283),r=azar(.4,1.6);polvo.soltar(p.x+cos(a)*r,centroOnda.y+.1,p.z+sin(a)*r,cos(a)*.4,azar(1,3.4),sin(a)*.4,k%3?cielo:nieve,azar(.7,1.6),azar(.04,.1),k%5?mota:estrella,{freno:1.2,remolino:.2});}
      });
    }else luego(.42,()=>{
      const c=marca.m.position;
      foco.pos.copy(c);foco.color.set(i===1?'#ffc46a':'#8df1ff');foco.fuerza=9;
      polvo.esfera(n(50),c,3.2,i===1?[oro,miel]:[turquesa,lila,nieve],.9,.07,mota,{freno:3.4,remolino:.1});
    });
    if(i===1)luego(.8,()=>{
      const c=destino||lejos;
      foco.pos.copy(c);foco.color.set('#ffc46a');foco.fuerza=11;
      polvo.esfera(n(90),c,4.2,[oro,miel,nieve],1.3,.085,mota,{freno:3,peso:1.6,remolino:.1});
      polvo.esfera(n(18),c,1.8,miel,1.5,.32,estrella,{freno:3});
    });
    if(i===2)luego(.62,()=>{
      const c=destino||lejos;
      for(let k=0;k<n(26);k++)polvo.soltar(c.x+azar(-.5,.5),c.y+azar(-.4,.5),c.z+azar(-.5,.5),azar(-.7,.7),azar(.2,1.1),azar(-.7,.7),k%2?nieve:lila,azar(1.6,2.8),azar(.16,.3),pluma,{freno:1.2,peso:.16,remolino:.35});
    });
  }
  // Impacto de los rayos contra criaturas.
  function impacto(donde,color){
    const c=color.toArray?.()??color;
    polvo.esfera(n(60),donde,4.6,[c,nieve],.8,.09,mota,{freno:3.6,peso:1.5});
    polvo.esfera(n(10),donde,1.6,nieve,.9,.3,estrella,{freno:3});
    foco.pos.copy(donde);foco.color.setRGB(...c);foco.fuerza=9;
  }
  function rastro(donde,color){
    const c=color.toArray?.()??color;
    for(let k=0;k<n(3);k++)polvo.soltar(donde.x,donde.y,donde.z,azar(-.7,.7),azar(-.7,.7),azar(-.7,.7),k?c:nieve,azar(.3,.7),azar(.05,.12),k===1?estrella:mota,{freno:2.5,peso:.6});
  }
  function actualizar(dt,{p,iluminado,sujeto,vuelo,antes}){
    if(vuelo&&dt)polvo.arrastre.add(q.subVectors(p,antes));
    mago.punta.getWorldPosition(punta);
    const t=polvo.ahora;
    for(let k=pendientes.length-1;k>=0;k--)if(t>=pendientes[k][0])pendientes.splice(k,1)[0][1]();
    lumos(iluminado);
    const lista=encendida&&inicio>0;
    prendida=T.MathUtils.damp(prendida,lista?1:0,encendida?7:9,dt);
    if(!encendida&&prendida<.01)inicio=-9;
    const golpe=lista?Math.exp(-(t-inicio)*4.5):0;
    const respira=1+.05*sin(t*2.6)+.03*sin(t*7.1);
    llama.poner(punta,(1.35+1.7*golpe)*respira*(.35+.65*prendida),prendida*(.95+.8*golpe),t);
    if(prendida>.4&&dt){
      goteo+=dt*(movil?9:18);
      for(;goteo>1;goteo--){
        const a=azar(0,6.283),r=azar(.05,.42);
        polvo.soltar(punta.x+cos(a)*r,punta.y+azar(-.25,.3),punta.z+sin(a)*r,cos(a+1.6)*.35,azar(.05,.35),sin(a+1.6)*.35,Math.random()<.3?nieve:miel,azar(1,2.2),azar(.03,.07),Math.random()<.16?estrella:mota,{freno:.9,remolino:.13,sigue:vuelo});
      }
    }
    // La luz real va adelante y arriba de la mano: alumbra el camino sin quemar la cara.
    foco.fuerza*=Math.exp(-dt*3.4);
    if(foco.fuerza>.25){lampara.position.copy(foco.pos);lampara.color.copy(foco.color);lampara.intensity=foco.fuerza;}
    else{
      const g=mago.raiz.rotation.y;
      lampara.position.set(punta.x+sin(g)*1.15,punta.y+.55,punta.z+cos(g)*1.15);
      lampara.color.set('#ffdca2');lampara.intensity=prendida*(13+8*golpe)*respira;
    }
    // Sello activo y sus listones.
    const e=t-nace;
    if(marca){
      const fin=cual===4?2:1.25,u=marca.u;
      marca.m.visible=e>0&&e<fin;
      u.t.value=t;u.traza.value=min(1,max(0,e/.3));u.fuerza.value=sube(e,0,.12)*(1-sube(e,fin-.55,fin))*1.15;
      marca.m.scale.setScalar(cual===4?1.5+1.1*sube(e,.3,1.2):(.62+.1*sube(e,.2,.34))*(1+.5*sube(e,fin-.5,fin)));
      if(e>=fin)marca=null;
    }
    const meta=destino||lejos;
    rayo.m.visible=cual===1&&e>.26&&e<1.3;
    if(rayo.m.visible){
      const u=rayo.u,k=(e-.26)/.42;
      u.a.value.copy(punta);u.b.value.copy(meta);u.t.value=t*2;u.cabeza.value=k*1.1;u.cola.value=.75;u.radio.value=.34;u.vueltas.value=2.4;u.fuerza.value=1.2*(1-sube(e,.8,1.3));
    }
    const lleva=sujeto?.position;
    trenza.m.visible=!!lleva||cual===2&&e>.2&&e<1.5;
    if(trenza.m.visible){
      const u=trenza.u;
      u.a.value.copy(punta);u.b.value.copy(lleva||meta);u.t.value=t*1.4;u.vueltas.value=1.5;
      u.radio.value=lleva?.24:.42;u.cola.value=lleva?1.25:.8;
      u.cabeza.value=lleva?min(1.12,max(0,e-.2)*2.6):max(0,e-.2)*1.6;u.fuerza.value=lleva?.62+.15*sin(t*3):1.1*(1-sube(e,.9,1.5));
      if(lleva&&dt&&Math.random()<dt*(movil?14:34)){
        const a=t*5+azar(0,.8),r=.72;
        polvo.soltar(lleva.x+cos(a)*r,lleva.y-.45,lleva.z+sin(a)*r,-sin(a)*1.1,azar(.5,1.1),cos(a)*1.1,Math.random()<.5?turquesa:lila,1.3,azar(.04,.09),Math.random()<.2?estrella:mota,{freno:1,remolino:.08});
        if(Math.random()<.12)polvo.soltar(lleva.x+azar(-.5,.5),lleva.y+.3,lleva.z+azar(-.5,.5),azar(-.3,.3),.5,azar(-.3,.3),nieve,2.2,.2,pluma,{freno:1,peso:.2,remolino:.3});
      }
    }
    // Revelio: el frente recorre el terreno y levanta destellos a su paso.
    const o=(t-ondaEn)/1.9;
    ola.m.visible=o>=0&&o<1;
    if(ola.m.visible){
      const r=.6+23*(1-(1-o)**2);
      ola.m.position.copy(centroOnda);ola.m.scale.set(r,1,r);
      ola.cortina.scale.y=1.1+1.5*o;ola.u.fuerza.value=(1-o)**1.2*1.1;ola.u.t.value=t;
      for(let k=0;k<n(dt?9:0);k++){
        const a=azar(0,6.283),x=centroOnda.x+cos(a)*r,z=centroOnda.z+sin(a)*r;
        polvo.soltar(x,max(agua,suelo(x,z,centroOnda.y))+.1,z,0,azar(.6,2),0,k%3?cielo:nieve,azar(.6,1.5),azar(.05,.12),k%4?mota:estrella,{freno:1.3,remolino:.16});
      }
    }
    polvo.actualizar(dt);
  }
  return {polvo,punta,foco,lanzar,impacto,rastro,actualizar};
}
