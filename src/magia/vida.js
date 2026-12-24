import {destello} from './guardian.js';
import * as T from 'three';
import {horario,maestros} from './academia.js';

export function vida(escena){
  // Una sola malla instanciada para los cuerpos y accesorios de todos los residentes.
  const geo=new T.SphereGeometry(1,10,8);
  const figuras=new T.InstancedMesh(geo,new T.MeshStandardMaterial({roughness:.8}),600);
  figuras.frustumCulled=false;
  escena.add(figuras);
  const o=new T.Object3D(),color=new T.Color();
  let n=0;
  function parte(c,x,y,z,w,h,d,angulo=0){
    o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.y=angulo;o.updateMatrix();
    figuras.setMatrixAt(n,o.matrix);figuras.setColorAt(n++,color.set(c));
  }
  function persona(x,z,a,c,adulto,paso,altura=0,accion=false){
    const h=adulto?1.1:.93,dx=Math.cos(a),dz=-Math.sin(a);
    const piel=adulto?'#d59776':'#b77551';
    const lado=(u,v)=>[x+u*dx-v*dz,z+u*dz+v*dx];
    function forma(m,u,y,v,w,l,d){
      const [xx,zz]=lado(u,v);
      parte(m,xx,altura+y*h,zz,w,l*h,d,a);
    }
    for(const s of [-1,1]){
      forma('#392538',s*.108,.22,s*paso,.08,.22,.105);
      if(accion&&s===1){
        forma(c,.23,1.12,.23,.09,.1,.31);
        forma('#ffd573',.23,1.15,.68,.045,.045,.23);
        continue;
      }
      forma(c,s*.22,1,-s*paso*.42,.085,.31,.09);
      forma(piel,s*.22,.74,-s*paso,.065,.086,.07);
    }
    if(altura>0){
      forma('#985434',0,.55,0,.048,.048,1.35);
      forma('#d59338',0,.55,-1.03,.16,.16,.58);
    }
    forma(c,0,.72,0,.265,.51,.205);
    forma(c,0,1.09,0,.24,.29,.18);
    forma('#efb65c',0,1.31,0,.185,.073,.178);
    forma(piel,0,1.51,0,.177,.205,.177);
    forma(adulto?'#dad1c1':'#352234',0,1.61,-.035,.2,.146,.204);
    for(const s of [-1,1])forma('#281c29',s*.069,1.53,.16,.014,.022,.014);
  }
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
  const oro=new T.Mesh(new T.SphereGeometry(.19,14,10),new T.MeshBasicMaterial({color:0xffb500}));
  oro.add(destello(0xffb000,1.85));escena.add(oro);
  const alas=[-1,1].map(s=>{
    const ala=new T.Mesh(new T.SphereGeometry(1,10,6),new T.MeshBasicMaterial({color:0xffefaf}));
    ala.scale.set(.29,.049,.09);ala.position.x=s*.35;oro.add(ala);return ala;
  });
  const pista=t=>[48+12*Math.sin(t*.65),7+2.8*Math.cos(t*1.35),57+15*Math.sin(t*1.3)];
  return (hora,t,p,deporte)=>{
    n=0;
    maestros.forEach(({x,z},i)=>{
      const a=Math.hypot(x-p.x,z-p.z)<5?Math.atan2(p.x-x,p.z-z):-.8;
      // Dejar espacio al alumno que llega de frente al puesto.
      const lateral=i?-.52:.77;
      persona(x+lateral,z,a,i?'#286256':'#563477',true,0);
      parte('#ffd171',x+lateral,2.34+.08*Math.sin(t*2),z,.085,.18,.085,t);
    });
    const periodo=horario(hora);
    grupos[periodo].forEach(([x,z],i)=>{
      const paseando=periodo==='Paseo'||periodo==='Noche';
      const u=paseando?1.35*Math.sin(t+i):0;
      const a=paseando?(Math.cos(t+i)>0?0:Math.PI):Math.atan2(4-x,10-z);
      persona(x,z+u,a,i%2?'#273959':'#77283b',false,paseando?.145*Math.sin(t*6+i):0);
    });
    rutas.forEach(([x,z],i)=>{
      const u=Math.sin(t*.29+i*1.57);
      persona(x+u*2.5,z+i*.46,Math.cos(t*.29+i*1.57)>0?1.57:-1.57,'#24364c',false,.12*Math.sin(t*6+i));
    });
    caminos.forEach(([x,z,u,v],i)=>{
      const fase=(t*1.65/Math.hypot(u-x,v-z)+i*.37)%2.8;
      const f=Math.min(1,fase,2.8-fase),accion=fase>=1&&fase<=1.8;
      const a=x+(u-x)*f,b=z+(v-z)*f;
      const giro=accion?Math.PI/2:Math.atan2(u-x,v-z)+(fase>1.8?Math.PI:0);
      persona(a,b,giro,['#343869','#922442','#236048','#644488'][i%4],i%5===0,accion?0:.14*Math.sin(t*7+i),0,accion);
      if(accion&&i>=5&&i<=7){
        // El chorro cae desde la varita hasta la jardinera.
        for(let j=0;j<9;j++){
          const f=(j/9+t*1.6)%1;
          parte('#8aeaff',a+.9+.98*f,1.16+.64*f-.84*f*f,b-.22,.033,.061,.033);
        }
      }else if(accion){
        const radio=.08+.045*Math.sin(t*12);
        parte('#88faff',a+1.23,1.25+.32*Math.sin(t*5),b-.22,radio,radio,radio);
      }
    });
    oro.visible=!deporte;
    if(oro.visible){
      oro.position.set(...pista(t));
      alas.forEach((ala,i)=>ala.rotation.z=(i?1:-1)*Math.sin(t*28)*.86);
      for(let i=0;i<4;i++){
        const tiempo=t-.36-i*.28,[x,y,z]=pista(tiempo),[u,,v]=pista(tiempo+.04);
        persona(x+i*.48,z,Math.atan2(u-x,v-z),i%2?'#bc253e':'#204e92',false,.24,y-1+i*.55,true);
      }
    }
    figuras.count=n;
    figuras.instanceMatrix.needsUpdate=true;
    figuras.instanceColor.needsUpdate=true;
  };
}
