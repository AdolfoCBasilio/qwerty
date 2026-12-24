import {destello} from './guardian.js';
import * as T from 'three';
import {horario,maestros} from './academia.js';
import {suelo,agua} from './terreno.js';
import {crearGente} from './gente.js';
import {crearEscoba} from './escoba.js';
import {mota,estrella} from './particulas.js';

// Cada residente conserva siempre su aspecto: rostro, piel, cabello y los colores de su casa.
const casas=[['#1c1d29','#2f4f9a','#aeb6c8'],['#231a1e','#9a2230','#c79a4a'],['#1a211e','#1f6e4a','#aab7b0'],['#221d2b','#6d4a9c','#c4a45a']];
const pieles=['#f3c9a8','#d59a70','#e3aa80','#9a6242','#b9794f','#7c4d34','#f0c39f'],cabellos=['#1b1a26','#5f3823','#2a1c18','#a8482a','#3a2a22','#b98f58','#141318'];
const iris=['#6b4a30','#4a7fc4','#3f9c86','#7a4c2b','#6f8f3a'];
function alumno(i){
  const [tela,forro,ribete]=casas[i%4];
  const tono=(i*5+1)%7,moreno=[3,4,5].includes(tono);
  return {tipo:['alumna','alumno','lia','bruno'][(i*3+(i>>2))%4],tela,forro,ribete,piel:pieles[tono],pelo:moreno?cabellos[[0,2,6][i%3]]:cabellos[(i*3+2)%7],ojos:moreno?iris[i%2*3]:iris[i%5],talla:.9+.035*(i%3)};
}
const docente=(tipo,tela,forro,ribete,piel,pelo,talla)=>({tipo,tela,forro,ribete,piel,pelo,talla});
const elenco=[
  docente('maestra','#38224f','#8a6ac0','#d2ab55','#e3aa80','#4b2a20',1.01),
  docente('maestro','#1c3f35','#8f7a3a','#c79a4a','#f0c39f','#cfcbc4',1.05),
  ...Array.from({length:8},(_,i)=>alumno(i)),
  ...Array.from({length:17},(_,i)=>i%5?alumno(i+3):docente(i%2?'maestra':'maestro',['#2a2f52','#4a1f2a','#3b3a42','#2f4636'][i/5|0],'#7d6a9c','#c79a4a',pieles[(i+2)%7],['#d9d5cc','#6a5a50','#b9b3aa','#3a2a22'][i/5|0],1.03)),
  ...Array.from({length:4},(_,i)=>({...alumno(i*2+1),tela:i%2?'#7d1a26':'#1c3d74',forro:i%2?'#c79a4a':'#aeb6c8',ribete:i%2?'#d8b04e':'#c3cbd8'}))
];
const grupos={
  Noche:[[-4,5],[4,14],[-2,18],[2,22]],
  Desayuno:[[-16,6],[-16,14],[-12,9],[-12,12]],
  Clases:[[1,8],[2,12],[6,11],[43,-6]],
  Paseo:[[-4,22],[5,22],[1,27],[-1,33]],
  Cena:[[-16,13],[-16,5],[-12,10],[-12,14]]
};
const rutas=[[-12,11],[-3,11],[3,11],[8,11]];
const caminos=[
  [-5,6,-5,19],[5,19,5,7],[-3,14,3,14],[0,27,0,49],[25,16,41,16],
  [35,-1,35,-14],[43,-1,43,-14],[51,-1,51,-14],[25,11,41,11],
  [0,-3,0,-14],[-4,-13,-4,-3],[4,-3,4,-13],[45,14,45,3],
  [24,59,4,59],[1,-26,16,-26],[56,-30,61,-57],[-16,4,-16,17]
];
const pista=t=>[48+12*Math.sin(t*.65),7+2.8*Math.cos(t*1.35),57+15*Math.sin(t*1.3)];
const azar=(a,b)=>a+Math.random()*(b-a);

export function vida(escena,movil,polvo){
  let gente=null;
  crearGente(escena,elenco,movil).then(r=>{gente=r;}).catch(e=>console.warn('Sin residentes',e));
  const oro=new T.Mesh(new T.SphereGeometry(.19,14,10),new T.MeshBasicMaterial({color:0xffb500}));
  oro.add(destello(0xffb000,1.85));escena.add(oro);
  const alas=[-1,1].map(s=>{
    const ala=new T.Mesh(new T.SphereGeometry(1,10,6),new T.MeshBasicMaterial({color:0xffefaf}));
    ala.scale.set(.29,.049,.09);ala.position.x=s*.35;oro.add(ala);return ala;
  });
  const modeloEscoba=crearEscoba(),escobas=Array.from({length:4},()=>{const e=modeloEscoba.clone();e.visible=false;escena.add(e);return e;});
  const piso=(x,z)=>Math.max(agua,suelo(x,z));
  let previo=0,goteo=0;
  return (hora,t,p,deporte,cam)=>{
    const dt=Math.min(.05,Math.max(0,t-previo));previo=t;
    oro.visible=!deporte;
    if(!gente)return;
    gente.comenzar(cam);
    goteo+=dt*(movil?10:26);const chispas=Math.floor(goteo);goteo-=chispas;
    const cercano=(x,z)=>Math.hypot(x-p.x,z-p.z)<4.5&&Math.abs(p.y-piso(x,z))<2.5?p:null;
    maestros.forEach(({x,z},i)=>{
      const cerca=Math.hypot(x-p.x,z-p.z)<5;
      // Dejar espacio al alumno que llega de frente al puesto.
      const a=x+(i?-.52:.77);
      gente.poner(i,a,piso(a,z),z,cerca?Math.atan2(p.x-a,p.z-z):-.8,dt,t,{charla:1,mira:cerca?p:null});
      if(polvo&&dt&&Math.random()<dt*7)polvo.soltar(a+azar(-.35,.35),2.35+azar(-.2,.2),z+azar(-.35,.35),0,.12,0,[1,.8,.4],azar(1,2),azar(.05,.11),Math.random()<.4?estrella:mota,{freno:.5,remolino:.12});
    });
    const periodo=horario(hora);
    grupos[periodo].forEach(([x,z],i)=>{
      const paseando=periodo==='Paseo'||periodo==='Noche',u=paseando?1.35*Math.sin(t*.8+i):0;
      const a=paseando?(Math.cos(t*.8+i)>0?0:Math.PI):Math.atan2(4-x,10-z);
      gente.poner(2+i,x,piso(x,z+u),z+u,a,dt,t,{charla:paseando?0:1,mira:cercano(x,z+u)});
    });
    rutas.forEach(([x,z],i)=>{
      const f=t*.29+i*1.57,a=x+Math.sin(f)*2.5,b=z+i*.46;
      gente.poner(6+i,a,piso(a,b),b,Math.cos(f)>0?1.57:-1.57,dt,t,{mira:cercano(a,b)});
    });
    caminos.forEach(([x,z,u,v],i)=>{
      const fase=(t*1.35/Math.hypot(u-x,v-z)+i*.37)%2.8,f=Math.min(1,fase,2.8-fase),accion=fase>=1&&fase<=1.8;
      const a=x+(u-x)*f,b=z+(v-z)*f;
      const giro=accion?Math.PI/2:Math.atan2(u-x,v-z)+(fase>1.8?Math.PI:0);
      const s=gente.poner(10+i,a,piso(a,b),b,giro,dt,t,{accion,mira:accion?null:cercano(a,b)});
      if(!s||!polvo||s.hechizo<.8)return;
      const m=s.mano,riega=i>=5&&i<=7;
      for(let j=0;j<chispas;j++){
        // En los invernaderos riegan las jardineras; los demás practican luces de colores.
        if(riega)polvo.soltar(m.x,m.y,m.z,azar(1.5,1.9),azar(.8,1.2),azar(-.12,.12),[.55,.88,1],.9,azar(.05,.08),mota,{freno:.1,peso:4.6});
        else{
          const w=t*5+j*.4,c=[[.4,.95,1],[1,.75,.35],[.75,.6,1],[.5,1,.65]][i%4];
          polvo.soltar(m.x+.05,m.y,m.z,.5+.5*Math.cos(w),.55*Math.sin(w)+.25,azar(-.15,.15),c,azar(.5,1.1),azar(.05,.11),j%4?mota:estrella,{freno:1.4,remolino:.1});
        }
      }
    });
    if(oro.visible){
      oro.position.set(...pista(t));
      alas.forEach((ala,i)=>ala.rotation.z=(i?1:-1)*Math.sin(t*28)*.86);
    }
    escobas.forEach((escoba,i)=>{
      escoba.visible=!deporte;
      if(deporte)return;
      const tiempo=t-.36-i*.28,[x,y,z]=pista(tiempo),[u,,v]=pista(tiempo+.04),a=x+i*.48,b=y-1+i*.55,giro=Math.atan2(u-x,v-z);
      const s=gente.poner(27+i,a,b,z,giro,dt,t,{monta:true});
      if(!s){escoba.visible=false;return;}
      escoba.position.set(a,b+.8,z);escoba.rotation.set(.06,s.giro,0,'YXZ');
    });
    gente.terminar();
  };
}
