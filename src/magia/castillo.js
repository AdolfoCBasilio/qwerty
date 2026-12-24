import {direccionSol} from './atmosfera.js';
import {crearPinos} from './follaje.js';
import {ribera} from './ribera.js';
import {crearSauce} from './sauce.js';
import {galeria} from './galeria.js';
import {cordillera,firmamento,faroles} from './paisaje.js';
import {crearPasto} from './pasto.js';
import {mamposteria,ruidoNatural,superficie,tapiz} from './materiales.js';
import {rocas,bosqueLejano} from './bosque.js';
import {fincas} from './fincas.js';
import {alas} from './alas.js';
import * as T from 'three';

export function castillo(scene,movil=false){
  scene.background=new T.Color('#866ba0');
  scene.fog=new T.FogExp2('#8f9391',.6);
  const sol=new T.DirectionalLight('#ffd2a0',2.25);
  sol.position.set(-22,26,9);
  const ambiente=new T.HemisphereLight('#b9c8dc','#5b5140',1.6);
  scene.add(sol,ambiente);
  const ruido=ruidoNatural(),cielo=firmamento(ruido);
  cordillera(scene,ruido,movil);
  cielo.frustumCulled=false;cielo.renderOrder=-10;
  // Sólo arquitectura y vegetación fijas proyectan sombras en este mapa.
  sol.castShadow=true;
  sol.shadow.mapSize.setScalar(movil?1024:2048);
  Object.assign(sol.shadow.camera,{left:-105,right:105,top:105,bottom:-105,near:1,far:380});
  sol.shadow.camera.updateProjectionMatrix();
  sol.shadow.normalBias=.11;
  sol.shadow.bias=-.00028;
  sol.shadow.autoUpdate=false;
  let ultimaSombra=-1;
  scene.add(cielo);
  const iluminar=faroles(scene);
  let seed=93;
  const azar=()=>((seed=seed*16807%2147483647)/2147483647);
  const muros=[],lotes=new Map(),cubo=new T.BoxGeometry(),cono=new T.ConeGeometry(1,1,12),
    cilindro=new T.CylinderGeometry(1,1,1,16),bola=new T.SphereGeometry(1,8,6);
  const mate=color=>new T.MeshStandardMaterial({color,roughness:.86});
  const luz=color=>new T.MeshBasicMaterial({color});
  const oro=luz('#ffd58c'),vitral=new T.MeshStandardMaterial({color:'#2c3438',roughness:.18,metalness:.5,emissive:'#ff9f45'}),piedra=mamposteria('#77705f'),borde=mamposteria('#8d8571'),pizarra=mamposteria('#33363a',true),
    laton=mate('#8f6a3c'),madera=mate('#542d36'),vino=mate('#5c2228'),verde=mate('#143f49');
  madera.map=superficie(ruido,'madera');
  madera.color.set('#6b4a34');madera.bumpMap=madera.map;madera.bumpScale=.045;
  laton.metalness=.67;laton.roughness=.36;
  function pieza(g,m,x,y,z,w,h,d,rz=0,ry=0){
    const k=g.id+'-'+m.id;
    if(!lotes.has(k))lotes.set(k,{g,m,lista:[]});
    const o=new T.Object3D();
    o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(0,ry,rz,'YXZ');
    o.updateMatrix();lotes.get(k).lista.push(o.matrix);
  }
  const caja=(...a)=>pieza(cubo,...a);
  function muro(m,x,y,z,w,h,d){
    caja(m,x,y,z,w,h,d);
    muros.push({x,z,w:w/2,d:d/2,base:y-h/2,alto:y+h/2});
  }
  // Suelo de losas y explanada sobre el lago.
  const pino=crearPinos();
  fincas(scene,{pino,ruido,pieza,caja,muro,muros,cilindro,cono,bola,mate,luz,oro,verde,madera,piedra,laton,borde,pizarra,vino,azar});
  const actualizarRibera=ribera(scene,muros,sol,movil);
  const moverSauce=crearSauce(scene,muros,madera);
  const mapaLosa=superficie(ruido,'losa');
  const losas=['#7f7668','#8a8172','#938a78','#857c70'].map(color=>
    new T.MeshStandardMaterial({color,map:mapaLosa,bumpMap:mapaLosa,bumpScale:.04,roughness:.64}));
  for(let x=-14;x<=14;x++)for(let z=-13;z<=17;z++)
    caja(losas[Math.floor(azar()*4)],x*1.5,-.05,z*1.5,1.48,.1,1.48);
  for(const x of [-2,2])caja(laton,x,.012,5,.09,.02,39);
  const alfombra=new T.Mesh(new T.PlaneGeometry(3.66,24.5).rotateX(-Math.PI/2),tapiz());
  alfombra.position.set(0,.026,12.45);
  alfombra.receiveShadow=true;alfombra.material.color.set('#8f7a72');
  scene.add(alfombra);
  caja(vino,0,.015,-8,3.8,.025,16);
  for(let i=0;i<140;i++){
    const a=azar()*6.28,r=101+azar()*16,h=3+azar()*8;
    pino(pieza,Math.cos(a)*r,-1,Math.sin(a)*r,h,i);
  }

  const pico=new T.ConeGeometry(1,1,4,1).rotateY(Math.PI/4),aguja=new T.ConeGeometry(1,1,16,6),falda=new T.CylinderGeometry(.72,1,1,16);
  // Remate gótico: fuste, collarín y punta.
  function pinaculo(x,y,z,w,h){
    caja(borde,x,y+h*.2,z,w,h*.4,w);
    caja(piedra,x,y+h*.41,z,w*1.35,h*.05,w*1.35);
    pieza(pico,piedra,x,y+h*.72,z,w*.78,h*.6,w*.78);
  }
  function torre(x,z,r,h,base=0,mirador=false){
    pieza(cilindro,piedra,x,(h+base)/2,z,r,h-base,r);
    muros.push({x,z,w:r,d:r,base,alto:mirador?h:h+r*4});
    const techo=h+(mirador?5:0);
    if(mirador){
      pieza(cilindro,borde,x,h-.22,z,7.1,.44,7.1);
      muros.push({x,z,w:r,d:r,base:techo,alto:techo+r*4});
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6,dx=x+5.5*Math.sin(a),dz=z+5.5*Math.cos(a);
        pieza(cilindro,piedra,dx,h+2.5,dz,.2,5,.2);
        pieza(cilindro,laton,dx,h+4.78,dz,.39,.45,.39);
        muros.push({x:dx,z:dz,w:.2,d:.2,base:h,alto:techo});
      }
      pieza(cilindro,pizarra,x,h+5,z,6.1,.22,6.1);
      for(const y of [h-1.1,h-2.3])pieza(cilindro,borde,x,y,z,6.2,.3,6.2);
    }
    for(const y of [base+1,(base+h)/2,h-.85,h])pieza(cilindro,borde,x,y,z,r*1.09,.32,r*1.09);
    // Aguja en dos tramos: alero abierto y punta muy alta.
    const punta=r*(r<2?5.6:4.9);
    pieza(falda,pizarra,x,techo+r*.42,z,r*1.3,r*.84,r*1.3);
    pieza(aguja,pizarra,x,techo+r*.8+punta/2,z,r*.95,punta,r*.95);
    pieza(cilindro,laton,x,techo+r*.8+punta+.6,z,.05,2,.05);
    const remates=r>2.4?8:r>1.4?6:4;
    for(let j=0;j<remates;j++){
      const a=(j+.5)*Math.PI*2/remates,q=r*1.13;
      pinaculo(x+Math.sin(a)*q,techo-.5,z+Math.cos(a)*q,r*.17,r*1.5+.7);
      // Contrafuertes delgados que alargan la torre.
      if(h-base>6)caja(borde,x+Math.sin(a)*r*1.01,(h+base)/2,z+Math.cos(a)*r*1.01,r*.16,h-base,r*.16,0,a);
    }
    // Buhardillas en la base de la aguja.
    if(r>1.6)for(let j=0;j<4;j++){
      const a=j*Math.PI/2,q=r*.93;
      caja(borde,x+Math.sin(a)*q,techo+r*.62,z+Math.cos(a)*q,r*.36,r*.62,r*.36,0,a);
      caja(vitral,x+Math.sin(a)*(q+r*.19),techo+r*.6,z+Math.cos(a)*(q+r*.19),r*.17,r*.4,.05,0,a);
      pieza(pico,pizarra,x+Math.sin(a)*q,techo+r*1.28,z+Math.cos(a)*q,r*.3,r*.8,r*.3,0,a);
    }
    for(let j=0;j<12;j+=r<1.35?3:r<2.6?2:1){
      const a=j*Math.PI/6;
      for(let y=base+3;y<h-1;y+=4){
        const u=x+Math.sin(a)*r,v=z+Math.cos(a)*r;
        caja(pizarra,u,y,v,.78,2,.15,0,a);
        caja(vitral,u+.09*Math.sin(a),y,v+.09*Math.cos(a),.39,1.55,.13,0,a);
      }
    }
  }
  function arco(x,y,z,r){
    for(let j=0;j<21;j++){
      const a=Math.PI*(j+.5)/21;
      caja(borde,x+Math.cos(a)*r,y+Math.sin(a)*r,z,.46,r*.15,.46,a);
    }
  }
  for(const s of [-1,1]){
    muro(piedra,s*12,6,0,18,12,1);
    muro(piedra,s*8,6,-10,1,12,19);
    torre(s*9,0,2.7,16);
    torre(s*19,0,3.1,12);

    for(const y of [1,6,11.8])caja(borde,12*s,y,0,18,.28,1.4);
    for(let j=0;j<9;j++)caja(piedra,(4+j*2)*s,12.5,0,1.1,1.1,1);
    for(const x of [4.4,5.7,13,14.6,16])for(const y of [3.4,8.7]){
      caja(pizarra,x*s,y,.54,1,3.65,.2);
      caja(vitral,x*s,y,.66,.63,3.16,.12);
      caja(laton,x*s,y,.74,.08,3.24,.08);
      caja(laton,x*s,y+.4,.74,.75,.09,.08);
    }
    caja(borde,s*3.04,2.3,.63,.48,4.6,.54);
    for(const z of [4,17,23]){
      const x=6*s;
      muro(pizarra,x,1,z,.55,2,.55);
      for(const y of [.12,.39,1.79,2.8])caja(laton,x,y,z,.71,.08,.71);
      for(const dx of [-.27,.27])for(const dz of [-.27,.27])
        caja(laton,x+dx,2.44,z+dz,.05,.74,.05);
      caja(laton,x,2,z,.9,.18,.9);
      pieza(bola,oro,x,2.4,z,.32,.52,.32);
      pieza(cono,pizarra,x,3,z,.55,.46,.55);
    }
    for(let j=0;j<4;j++){
      const z=-3-j*4;
      muro(madera,s*6.9,3,z,1,6,3.8);
      for(let k=1;k<8;k++){
        caja(laton,s*6.34,k*.75,z,.16,.1,3.8);
        for(let l=0;l<12;l++)caja([vino,verde,pizarra,laton][Math.floor(azar()*4)],s*6.37,k*.75+.34,z-1.65+l*.29,.17,.42+azar()*.22,.22);
      }
    }
  }
  alas({vitral,pinaculo,caja,pieza,muro,arco,torre,cilindro,bola,oro,borde,pizarra,piedra,madera,laton,verde,vino,azar});
  muro(piedra,0,9.8,0,6,4.4,1);
  muro(piedra,0,6,-20,17,12,1);
  for(let i=0;i<6;i++){
    const x=-7.5+i*3;
    caja(borde,x,6,-20.7,.7,12,.7);pinaculo(x,12,-20.7,.55,2.6);
    if(i<5){caja(pizarra,x+1.5,6,-20.52,1.5,7.2,.12);caja(vitral,x+1.5,6,-20.6,1.05,6.7,.1);caja(borde,x+1.5,6,-20.66,.09,6.7,.09);}
  }
  muro(pizarra,0,12,-10,17,.65,20);
  torre(0,-15,4.7,30,12);
  // Torrecillas adosadas que escalonan la silueta sobre los tejados.
  for(const [x,z,r,h] of [[-5.4,-18.4,1.5,29],[5.6,-17.8,1.3,26],[-6.6,-12.4,1.1,20],[6.8,-10.6,1.2,22],[-3.6,-6.4,.9,18],[3.6,-6.4,.9,18]])torre(x,z,r,h,12);
  for(const s of [-1,1])for(let i=0;i<5;i++)pinaculo((3.6+i*3.6)*s,12.6,.1,.42,2.6);
  for(const s of [-1,1])for(let i=0;i<6;i++)pinaculo(8.4*s,12.2,-2-i*3.4,.42,2.6);
  // La torre nace sobre la bóveda, con el salón libre por debajo.
  arco(0,4.6,.72,3);
  for(let i=0;i<3;i++)caja(vitral,(i-1)*1.04,9.85,.53,.5,2.4,.14);
  const puerta=new T.Mesh(new T.BoxGeometry(6,7.6,.4),madera);
  puerta.position.set(0,3.8,0);scene.add(puerta);
  for(const lado of [-1,1]){
    for(let i=0;i<6;i++)caja(madera,lado*(.25+i*.5),7.57,.24,.46,.14,.2);
    const pomo=new T.Mesh(new T.TorusGeometry(.21,.05,8,20),oro);
    pomo.position.set(lado*.42,-2,.34);puerta.add(pomo);
    for(const y of [-3,-1,1]){
      const herraje=new T.Mesh(new T.BoxGeometry(2.85,.14,.13),laton);
      herraje.position.set(1.5*lado,y,.24);puerta.add(herraje);
    }
  }
  for(let i=0;i<70;i++){
    const x=azar()*11-5.5,y=4+azar()*5,z=-2-azar()*16;
    pieza(cilindro,borde,x,y,z,.055,.41,.055);
    pieza(bola,oro,x,y+.3,z,.065,.12,.065);
  }
  const anillo=new T.TorusGeometry(1.24,.062,6,42).rotateX(Math.PI/2);
  for(const [x,y,z] of [[-19,.055,-9],[-19,32.05,-17]]){
    pieza(anillo,oro,x,y,z,1,1,1);
    pieza(anillo,oro,x,y,z,.65,1,.65);
    for(let i=0;i<8;i++)caja(oro,x,y,z,.055,.018,2.7,0,i*Math.PI/4);
  }
  const astro=new T.TorusGeometry(.92,.047,6,40);
  for(const rot of [0,.9,1.7])pieza(astro,laton,-19,34.9,-17,1,1,1,0,rot);
  pieza(bola,oro,-19,34.9,-17,.32,.32,.32);
  rocas(scene,muros,ruido,azar);bosqueLejano(scene,pino,movil,azar);
  const abrirGaleria=galeria(scene,{pieza,caja,muro,muros,madera,oro,piedra,borde,pizarra,laton,verde,vino,bola,cilindro});
  const luna=new T.Color('#8fa8e0'),brasa=new T.Color('#ffc978'),apagado=new T.Color('#c89a56'),noche=new T.Color('#1c2438'),dia=new T.Color('#a09883'),calido=new T.Color('#ffc58a'),neutro=new T.Color('#ffd9a0');
  for(const {g,m,lista} of lotes.values()){
    const grupo=new T.InstancedMesh(g,m,lista.length);
    grupo.receiveShadow=!m.isMeshBasicMaterial;
    grupo.castShadow=grupo.receiveShadow&&!losas.includes(m)&&!m.userData.agua;
    lista.forEach((mat,i)=>grupo.setMatrixAt(i,mat));scene.add(grupo);
  }
  const cristal=new T.Mesh(new T.OctahedronGeometry(.8),luz('#74fbff'));
  cristal.position.set(0,1.3,-11);scene.add(cristal);
  const faro=new T.PointLight('#77eaff',45,18);
  scene.add(faro);
  const halo=new T.Mesh(new T.TorusGeometry(5.4,.12,8,70),oro);
  halo.rotation.x=Math.PI/2;halo.position.set(0,26,-15);scene.add(halo);
  const salon=new T.PointLight('#ffa75b',135,22);
  salon.position.set(0,6,-7);scene.add(salon);
  return {muros,pasto:crearPasto(scene,muros,ruido,movil),actualizar(f,t,hora,abierta,dt,jugador){
    actualizarRibera(jugador,t);
    moverSauce(dt,jugador);
    const ang=(hora-6)*Math.PI/12;
    const intensidad=T.MathUtils.smoothstep(Math.sin(ang),-.38,.78);
    iluminar(intensidad);
    sol.intensity=.45+intensidad*4.8;
    sol.color.copy(luna).lerp(calido,T.MathUtils.smoothstep(intensidad,.03,.25)).lerp(neutro,T.MathUtils.smoothstep(Math.sin(ang),.2,.9));
    direccionSol(ang,sol.position).multiplyScalar(181);
    const intervalo=Math.floor(hora*4);
    if(intervalo!==ultimaSombra){
      ultimaSombra=intervalo;
      sol.shadow.needsUpdate=true;
    }
    cielo.material.uniforms.tiempo.value=t;
    cielo.material.uniforms.direccion.value.copy(sol.position).normalize();
    ambiente.intensity=.85+intensidad*.19;
    scene.environmentIntensity=.16+.2*intensidad;
    scene.fog.color.copy(noche).lerp(dia,intensidad);
    scene.fog.density=ang;
    vitral.emissiveIntensity=.015+1.6*(1-T.MathUtils.smoothstep(intensidad,.3,.85));
    oro.color.copy(brasa).lerp(apagado,intensidad);
    cielo.material.uniforms.bruma.value.copy(scene.fog.color);
    cielo.material.uniforms.dia.value=intensidad;
    abrirGaleria(abierta,dt);

    puerta.visible=f<2;
    cristal.rotation.y=t;
    cristal.position.y=(f===3?6:1.3)+.2*Math.sin(t*2);
    faro.position.copy(cristal.position);
    halo.visible=f===3;
    halo.position.y=26+Math.sin(t);
  }};
}
