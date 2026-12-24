import * as T from 'three';
import {opciones} from './aspecto.js';

// Seis varitas con silueta propia. Miden 0.42 m, nacen en el puño y apuntan a -y.
export const largo=.42;
const mate=(color,roughness=.6,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
function curva(puntos,radio,material,lados=8,punta=.35){
  const c=new T.CatmullRomCurve3(puntos.map(p=>new T.Vector3(...p))),pasos=28;
  const g=new T.TubeGeometry(c,pasos,radio,lados),pos=g.attributes.position,v=new T.Vector3(),eje=new T.Vector3();
  for(let i=0;i<pos.count;i++){
    const f=Math.floor(i/(lados+1))/pasos;
    c.getPointAt(f,eje);
    v.fromBufferAttribute(pos,i).sub(eje).multiplyScalar(1-(1-punta)*f).add(eje);
    pos.setXYZ(i,v.x,v.y,v.z);
  }
  g.computeVertexNormals();
  return new T.Mesh(g,material);
}
const anillo=(y,r,g,m)=>{
  const o=new T.Mesh(new T.TorusGeometry(r,g,6,20),m);
  o.rotation.x=Math.PI/2;o.position.y=y;return o;
};
const gema=(y,r,color)=>{
  const o=new T.Mesh(new T.OctahedronGeometry(r),new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.8,roughness:.15}));
  o.position.y=y;return o;
};
export function crearVarita(i){
  const g=new T.Group(),luz=opciones.varita.brillos[i];
  const oro=mate('#e0b256',.3,.8),recta=[[0,.07,0],[0,-.1,0],[0,-.25,0],[0,-largo,0]];
  if(i===0){
    g.add(curva(recta,.011,mate('#6d4426')));
    for(const fase of [0,Math.PI])g.add(curva(Array.from({length:14},(_,k)=>{
      const f=k/13,a=f*9+fase,r=.014*(1-f*.5);
      return [Math.cos(a)*r,.07-f*.36,Math.sin(a)*r];
    }),.0062,mate('#a8713f')));
    g.add(anillo(-.02,.016,.004,oro));
  }else if(i===1){
    g.add(curva(recta,.012,mate('#dfe6ee',.3,.35)));
    for(const [y,r] of [[.08,.024],[-.05,.017],[-.4,.014]])g.add(gema(y,r,luz));
    g.add(anillo(.05,.018,.0035,mate('#b9c4d6',.25,.8)));
  }else if(i===2){
    g.add(curva([[0,.08,0],[.014,-.05,.006],[-.013,-.18,-.008],[.012,-.31,.007],[0,-largo,0]],.0135,mate('#6f5a34')));
    const hoja=new T.SphereGeometry(1,8,5).scale(.011,.026,.004);
    for(let k=0;k<6;k++){
      const o=new T.Mesh(hoja,mate(k%2?'#6fa04a':'#93c25e'));
      o.position.set((k%2?1:-1)*.021,-.09-k*.048,0);o.rotation.z=(k%2?1:-1)*.8;g.add(o);
    }
  }else if(i===3){
    g.add(curva(recta,.0105,mate('#b8843a',.28,.85)));
    for(const y of [.06,.03,-.02,-.1,-.2])g.add(anillo(y,.016,.0032,oro));
    const orbita=anillo(-.36,.03,.0028,oro);orbita.rotation.x=.5;g.add(orbita,gema(-.36,.012,luz));
  }else if(i===4){
    g.add(curva([[0,.08,0],[0,-.08,.004],[.007,-.24,0],[0,-largo,0]],.0145,mate('#8d2f33',.45)));
    for(let k=0;k<5;k++){
      const s=k%2?1:-1,y=-.05-k*.06;
      g.add(curva([[0,y,0],[s*.018,y-.022,.006],[s*.022,y-.055,.01]],.005,mate('#e0684a',.45),6));
    }
    g.add(gema(.09,.017,luz));
  }else{
    g.add(curva(recta,.0115,mate('#2a2350',.25,.4)));
    for(let k=0;k<9;k++){
      const a=k*2.4,o=gema(-.02-k*.043,.0055+(k%3)*.002,k%2?luz:'#fff3c0');
      o.position.x=Math.cos(a)*.014;o.position.z=Math.sin(a)*.014;g.add(o);
    }
    for(const giro of [0,Math.PI/2,Math.PI/4,-Math.PI/4]){
      const o=gema(-largo,.011,luz);o.scale.set(.3,giro%(Math.PI/2)?1.5:2.6,.3);o.rotation.z=giro;g.add(o);
    }
  }
  return g;
}
export function desechar(objeto){
  objeto.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
}
