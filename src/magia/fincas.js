import {superficie} from './materiales.js';
import * as T from 'three';
import {terreno,agua,senda,enGuarida} from './terreno.js';
import {vestirPrado} from './pasto.js';

export function fincas(scene,{pino,ruido,pieza,caja,muro,muros,cilindro,cono,bola,mate,luz,oro,verde,madera,piedra,laton,borde,pizarra,vino,azar}){
  const tierra=new T.PlaneGeometry(212,212,212,212);
  tierra.rotateX(-Math.PI/2);
  const pos=tierra.attributes.position,colores=[];
  const camino=(x,z)=>senda(x,z)**2<3.6;
  const color=new T.Color();
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i),y=terreno(x,z);
    pos.setY(i,y-.045);
    const campo=((x-48)/21)**2+((z-57)/26)**2;
    color.set(camino(x,z)?'#a08867':campo<1?(Math.floor(x/4)%2?'#416b43':'#4d774a'):y<-1?'#685e59':'#466846');
    color.multiplyScalar(.78+azar()*.3+.12*Math.sin(x*.52+z*.17));
    colores.push(color.r,color.g,color.b);
  }
  tierra.setAttribute('color',new T.Float32BufferAttribute(colores,3));
  tierra.computeVertexNormals();
  const prado=new T.Mesh(tierra,vestirPrado(tierra,new T.MeshStandardMaterial({
    vertexColors:true,map:superficie(ruido,'prado',42),roughness:1
  }),ruido));
  prado.receiveShadow=true;
  scene.add(prado);
  const aguaM=new T.MeshStandardMaterial({color:'#1d2c31',roughness:.3,metalness:.5,envMapIntensity:.55});
  aguaM.userData.agua=true;
  caja(aguaM,0,agua-.11,0,1500,.22,1500);
  const ola=mate('#56656a');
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
    const z=16+s*2;
    for(let i=0;i<=6;i++){
      const x=24+i*3;
      caja(madera,x,-3,z,.3,8,.3);
      caja(laton,x,.94,z,.36,.1,.36);
      if(i%3===0){
        caja(madera,x,1.32,z,.14,.72,.14);
        caja(laton,x,1.69,z,.47,.08,.47);
        pieza(cilindro,oro,x,1.96,z,.16,.48,.16);
        pieza(cono,pizarra,x,2.32,z,.37,.29,.37);
      }
      if(i<6)for(const signo of [-1,1])caja(madera,x+1.5,.39,z,3,.072,.09,signo*.22);
    }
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
      // Armazón de madera, travesaños y estandartes.
      for(const u of [-1.12,1.12])for(const w of [-1.12,1.12])caja(madera,x+u,4,z+w,.2,8.2,.2);
      for(const y of [.4,3.2,5.6,7.9])caja(madera,x,y,z,2.46,.17,2.46);
      for(const s of [-1,1]){caja(borde,x+s*1.13,4.4,z,.04,2,.8);caja(borde,x,4.4,z+s*1.13,.8,2,.04);}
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
  for(let i=0;i<940;i++){
    const x=azar()*192-96,z=azar()*192-96,y=terreno(x,z);
    if(y<-.2||camino(x,z)||!(x>73||z<-82||z>86||x>35&&z<-26||x<-14&&z<-35))continue;
    if(Math.hypot(x-61,z+36)<10||Math.hypot(x-69,z+66)<4)continue;
    // Los árboles detallados de la ribera ocupan el corredor del bosque.
    if(x>47&&x<79&&z<-43&&z>-78)continue;
    const h=5+azar()*11;
    if(enGuarida(x,z))continue;
    pieza(cilindro,madera,x,y+h*.42,z,.14,h*.84,.14);
    pino(pieza,x,y,z,h,i);
    muros.push({x,z,w:.32,d:.32,base:y-1,alto:y+h});
  }
}
