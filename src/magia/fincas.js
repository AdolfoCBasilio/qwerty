import * as T from 'three';
import {terreno,agua} from './terreno.js';

export function fincas(scene,{pieza,caja,muro,muros,cilindro,cono,bola,mate,luz,oro,verde,madera,piedra,laton,borde,pizarra,vino,azar}){
  const tierra=new T.PlaneGeometry(212,212,212,212);
  tierra.rotateX(-Math.PI/2);
  const pos=tierra.attributes.position,colores=[];
  const rutas=[[0,50,0,60],[0,60,24,60],[24,60,24,48],[24,48,45,16],[45,16,45,5],
    [45,16,25,16],[45,5,56,-31],[56,-31,62,-62],[56,-31,30,-48],[30,-48,4,-68],
    [0,-21,4,-68],[-23,12,-39,12],[-23,12,-23,-26],[-23,-26,25,-26],[25,-26,45,-16],[25,-26,25,16]];
  function camino(x,z){
    return rutas.some(([a,b,c,d])=>{
      const u=c-a,v=d-b,f=Math.min(1,Math.max(0,((x-a)*u+(z-b)*v)/(u*u+v*v)));
      return (x-a-u*f)**2+(z-b-v*f)**2<3.6;
    });
  }
  const color=new T.Color();
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i),y=terreno(x,z);
    pos.setY(i,y-.045);
    const campo=((x-48)/21)**2+((z-57)/26)**2;
    color.set(camino(x,z)?'#a08867':campo<1?(Math.floor(x/4)%2?'#4d874a':'#598c51'):y<-1?'#685e59':'#466846');
    color.multiplyScalar(.78+azar()*.3+.12*Math.sin(x*.52+z*.17));
    colores.push(color.r,color.g,color.b);
  }
  tierra.setAttribute('color',new T.Float32BufferAttribute(colores,3));
  tierra.computeVertexNormals();
  scene.add(new T.Mesh(tierra,new T.MeshStandardMaterial({vertexColors:true,flatShading:true})));
  const aguaM=new T.MeshStandardMaterial({color:'#295574',roughness:.22,metalness:.35});
  caja(aguaM,0,agua-.11,0,275,.22,275);
  const ola=mate('#8aa5ae');
  for(let i=0;i<360;i++){
    const x=-100+azar()*112,z=azar()*184-92;
    if(terreno(x,z)<agua-.2)caja(ola,x,agua+.016,z,.3+azar()*2,.018,.045);
  }
  const roca=new T.DodecahedronGeometry(1);
  const granito=mate('#59535a');
  for(let i=0;i<290;i++){
    const x=-47+azar()*85,z=-70+azar()*140,h=terreno(x,z);
    if(h>-.6||camino(x,z)||Math.abs(x)<4||Math.abs(z-16)<3)continue;
    pieza(roca,granito,x,h-.65,z,1+azar(),.8+azar()*1.3,1.4,azar(),azar());
  }
  // Viaducto elevado, arcos abiertos sobre el cauce.
  caja(piedra,0,-.35,38,6.2,.7,26);
  for(let i=0;i<5;i++)caja(piedra,0,-4,26+i*6,6,7.6,1);
  for(const s of [-1,1]){
    muro(borde,s*3,.42,38,.32,.84,25);
    for(let j=0;j<4;j++)for(let k=0;k<13;k++){
      const a=(k+.5)*Math.PI/13;
      caja(borde,s*2.96,-3.5+2.75*Math.sin(a),29+6*j+2.75*Math.cos(a),.65,.64,.48,a,-Math.PI/2);
    }
    for(let i=0;i<5;i++){
      caja(piedra,s*3,.6,26+i*6,.74,1.4,.74);
      pieza(bola,oro,s*3,1.45,26+i*6,.22,.32,.22);
    }
  }
  for(let i=0;i<36;i++)caja(madera,24.25+i*.5,-.13,16,.47,.26,4.2);
  for(const s of [-1,1]){
    muro(madera,33,.78,16+s*2,18,.18,.18);
    for(let i=0;i<=6;i++)caja(madera,24+i*3,-3,16+s*2,.3,8,.3);
  }
  for(let i=0;i<28;i++)caja(madera,-37-i*.5,-5.43,12,.47,.24,4.8);
  for(const z of [9.8,14.2])for(let x=-40;x>=-51;x-=3)caja(madera,x,-6.3,z,.3,4,.3);
  // Dos botes amarrados a los costados del muelle.
  for(const s of [-1,1]){
    const z=12+s*3.8;
    pieza(bola,madera,-46,-6,z,2.55,.56,.91);
    pieza(bola,pizarra,-46,-5.77,z,2.21,.39,.74);
    for(const x of [-47,-46,-45])caja(madera,x,-5.33,z,.36,.1,1.46);
  }
  // Invernaderos abovedados, con los dos extremos abiertos.
  const vidrio=new T.MeshStandardMaterial({color:'#8ecaba',transparent:true,opacity:.32,side:T.DoubleSide,depthWrite:false});
  const arco=new T.CylinderGeometry(3,3,16,14,1,true,Math.PI/2,Math.PI);
  arco.rotateX(Math.PI/2);
  const costilla=new T.TorusGeometry(3,.075,6,18,Math.PI);
  for(const x of [35,43,51]){
    pieza(arco,vidrio,x,2,-8,1,1,1);
    for(let z=-16;z<=0;z+=2)pieza(costilla,laton,x,2,z,1,1,1);
    for(const s of [-1,1]){
      muro(vidrio,x+s*3,1,-8,.1,2,16);
      caja(laton,x+s*3,2,-8,.14,.14,16);
      muro(madera,x+s*2,.42,-8,.86,.85,14);
      for(let i=0;i<25;i++){
        pieza(bola,verde,x+s*2,1,-15+i*.57,.38,.55,.36);
        pieza(bola,i%2?vino:oro,x+s*2,1.55,-15+i*.57,.13,.13,.13);
      }
    }
    muros.push({x,z:-8,w:3,d:8,base:4.4,alto:5.1});
  }
  // Gradas ovaladas con dos accesos y seis aros.
  const linea=luz('#f0d69c');
  for(let i=0;i<96;i++){
    const a=i*Math.PI/48,x=48+21*Math.cos(a),z=57+26*Math.sin(a);
    const ang=Math.atan2(-21*Math.sin(a),26*Math.cos(a));
    caja(linea,48+17*Math.cos(a),.025,57+22*Math.sin(a),.12,.04,1.55,0,ang);
    if(Math.abs(z-57)<3)continue;
    for(let j=0;j<3;j++)
      caja(j===2?madera:borde,x+j*Math.cos(a),.38+j*.55,z+j*Math.sin(a),1.1,.79+j*1.1,1.95,0,ang);
    muros.push({x:x+Math.cos(a),z:z+Math.sin(a),w:1.35,d:1.35,base:-2,alto:3});
    if(i%12===6){
      caja(vino,x,4,z,2.2,8,2.2);
      caja(oro,x,7.4,z,2.3,.35,2.3);
      pieza(cono,pizarra,x,9.3,z,2.3,3.5,2.3);
    }
  }
  caja(linea,48,.021,57,34,.03,.12);
  const aro=new T.TorusGeometry(1,.09,6,24);
  pieza(new T.TorusGeometry(4,.08,6,40).rotateX(Math.PI/2),linea,48,.03,57,1,1,1);
  for(const s of [-1,1])for(const i of [-1,0,1]){
    const h=i?5:7;
    pieza(cilindro,laton,48+i*4,h/2,57+s*18,.09,h,.09);
    pieza(aro,oro,48+i*4,h+1,57+s*18,1,1,1);
  }
  function casa(x,z,h){
    for(const s of [-1,1]){
      muro(madera,x+s*3,h/2,z,.35,h,6);
      muro(piedra,x+s*2,h/2,z+3,2,h,.32);
      caja(oro,x+s*2,1.8,z+3.19,.82,1.25,.08);
      caja(pizarra,x+s*1.64,h+1.12,z,4.4,.28,7,-s*.61);
    }
    muro(piedra,x,h/2,z-3,6,h,.4);
    muro(madera,x,h,z,6,.25,6);
    caja(piedra,x+2,h+2,z-1,.85,3,.85);
    pieza(bola,oro,x,h-.55,z,.2,.28,.2);
  }
  const mateCalabaza=mate('#d26a16');
  casa(61,-36,4);
  for(let i=0;i<9;i++)pieza(bola,mateCalabaza,55+azar()*4,.34,-35+azar()*5,.46,.38,.44);
  for(const x of [-9,0,9,18])casa(x,-77,4+azar()*3);
  for(const x of [-10,16])casa(x,-64,5);
  // Sauce de la ribera.
  pieza(cilindro,madera,53,3,19,1.12,6,1.1,.09);
  muros.push({x:53,z:19,w:1.36,d:1.36,base:0,alto:8});
  for(let i=0;i<14;i++){
    const a=i*Math.PI/7,u=Math.sin(a),v=Math.cos(a);
    pieza(cilindro,madera,53+u*1.6,6,19+v*1.6,.31,5,.31,1.04,a+Math.PI/2);
    pieza(roca,verde,53+u*3,7.5+.4*Math.sin(a*3),19+v*3,2.5,1.8,2.5);
    pieza(roca,verde,53+u*4.5,5.3,19+v*4.5,.69,2.5,.69);
  }
  const agujas=[mate('#1c4842'),verde,mate('#344f3a')];
  for(let i=0;i<940;i++){
    const x=azar()*192-96,z=azar()*192-96,y=terreno(x,z);
    if(y<-.2||camino(x,z)||!(x>73||z<-82||z>86||x>35&&z<-26||x<-14&&z<-35))continue;
    if(Math.hypot(x-61,z+36)<10||Math.hypot(x-69,z+66)<4)continue;
    const h=5+azar()*11;
    pieza(cilindro,madera,x,y+h*.24,z,.28,h*.5,.28);
    for(let j=0;j<3;j++)pieza(cono,agujas[j],x,y+h*(.4+j*.21),z,h*(.22-j*.04),h*.54,h*(.22-j*.04));
    muros.push({x,z,w:.32,d:.32,base:y-1,alto:y+h});
  }
}
