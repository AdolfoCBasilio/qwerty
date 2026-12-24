import * as T from 'three';

export function castillo(scene){
  scene.background=new T.Color('#866ba0');
  scene.fog=new T.FogExp2('#a4809c',.013);
  const sol=new T.DirectionalLight('#ffd2a0',2.25);
  sol.position.set(-22,26,9);
  scene.add(sol,new T.HemisphereLight('#d6d5ff','#836777',1.6));
  const cielo=new T.Mesh(new T.SphereGeometry(145,40,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:'varying float h;void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying float h;void main(){gl_FragColor=vec4(mix(vec3(1.,.62,.45),mix(vec3(.47,.34,.62),vec3(.05,.09,.26),smoothstep(.13,.7,h)),smoothstep(-.04,.17,h)),1.);}'
  }));
  scene.add(cielo);
  let seed=93;
  const azar=()=>((seed=seed*16807%2147483647)/2147483647);
  const muros=[],lotes=new Map(),cubo=new T.BoxGeometry(),cono=new T.ConeGeometry(1,1,12),
    cilindro=new T.CylinderGeometry(1,1,1,16),bola=new T.SphereGeometry(1,12,8);
  const mate=color=>new T.MeshStandardMaterial({color,roughness:.86});
  const luz=color=>new T.MeshBasicMaterial({color});
  const oro=luz('#ffd58c'),piedra=mate('#87788a'),borde=mate('#b7a397'),pizarra=mate('#283053'),
    laton=mate('#bc8346'),madera=mate('#542d36'),vino=mate('#792048'),verde=mate('#143f49');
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
  caja(verde,0,-.6,0,70,1,70);
  caja(mate('#28426a'),0,-1.5,0,230,.3,230);
  const losas=['#6d6275','#74677a','#807181','#736981'].map(mate);
  for(let x=-14;x<=14;x++)for(let z=-13;z<=17;z++)
    caja(losas[Math.floor(azar()*4)],x*1.5,-.05,z*1.5,1.48,.1,1.48);
  for(const x of [-2,2])caja(laton,x,.012,5,.09,.02,39);
  caja(vino,0,.015,-8,3.8,.025,16);
  for(let i=0;i<95;i++){
    const a=azar()*6.28,r=54+azar()*39;
    pieza(cono,pizarra,Math.sin(a)*r,-5,Math.cos(a)*r,13,17+azar()*48,14);
  }
  for(let i=0;i<230;i++){
    const a=azar()*6.28,r=39+azar()*16,h=3+azar()*8;
    for(let j=0;j<3;j++)pieza(cono,verde,Math.cos(a)*r,h*(.14+j*.27),Math.sin(a)*r,2-j*.4,h*.78,2-j*.4);
  }
  pieza(bola,luz('#fff6ce'),26,32,-66,4,4,4);
  function torre(x,z,r,h,base=0){
    pieza(cilindro,piedra,x,(h+base)/2,z,r,h-base,r);
    muros.push({x,z,w:r,d:r,base,alto:h+r*3});
    for(const y of [base+1,(base+h)/2,h-.85,h])pieza(cilindro,borde,x,y,z,r*1.09,.32,r*1.09);
    pieza(cono,pizarra,x,h+r*1.48,z,r*1.27,r*3,r*1.27);
    pieza(cilindro,laton,x,h+r*3,z,.055,2,.055);
    pieza(bola,oro,x,h+r*3+.9,z,.15,.15,.15);
    for(let j=0;j<12;j++){
      const a=j*Math.PI/6;
      for(let y=base+3;y<h-1;y+=4){
        const u=x+Math.sin(a)*r,v=z+Math.cos(a)*r;
        caja(pizarra,u,y,v,.78,2,.15,0,a);
        caja(oro,u+.09*Math.sin(a),y,v+.09*Math.cos(a),.39,1.55,.13,0,a);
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
    torre(s*13,-15,3.6,21);
    for(const y of [1,6,11.8])caja(borde,12*s,y,0,18,.28,1.4);
    for(let j=0;j<9;j++)caja(piedra,(4+j*2)*s,12.5,0,1.1,1.1,1);
    for(const x of [4.4,5.7,13,14.6,16])for(const y of [3.4,8.7]){
      caja(pizarra,x*s,y,.54,1,3.65,.2);
      caja(oro,x*s,y,.66,.63,3.16,.12);
      caja(laton,x*s,y,.74,.08,3.24,.08);
      caja(laton,x*s,y+.4,.74,.75,.09,.08);
    }
    caja(borde,s*3.04,2.3,.63,.48,4.6,.54);
    for(let j=0;j<6;j++){
      const z=3+j*4;
      muro(piedra,16*s,3,z,1,6,1);
      caja(borde,16*s,5.7,z,1.4,.4,1.4);
      pieza(cono,pizarra,16*s,7,z,1.05,2,1.05);
      if(j<5)muro(piedra,16*s,5.45,z+2,.9,1.1,3);
    }
    for(const z of [5,12,19]){
      const x=6*s;
      muro(pizarra,x,1,z,.55,2,.55);
      caja(laton,x,2,z,.9,.18,.9);
      pieza(bola,oro,x,2.4,z,.32,.52,.32);
      pieza(cono,pizarra,x,3,z,.55,.46,.55);
      for(let j=0;j<4;j++)pieza(cono,verde,11*s,1.4+j*1.2,z,2-j*.35,4,2-j*.35);
      muros.push({x:11*s,z,w:1.15,d:1.15,base:0,alto:7});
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
  muro(piedra,0,9.8,0,6,4.4,1);
  muro(piedra,0,6,-20,17,12,1);
  muro(pizarra,0,12,-10,17,.65,20);
  torre(0,-15,4.7,25,12);
  // La torre nace sobre la bóveda, con el salón libre por debajo.
  arco(0,4.6,.72,3);
  for(let i=0;i<3;i++)caja(oro,(i-1)*1.04,9.85,.53,.5,2.4,.14);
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
  for(const {g,m,lista} of lotes.values()){
    const grupo=new T.InstancedMesh(g,m,lista.length);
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
  return {muros,actualizar(f,t){
    puerta.visible=f<2;
    cristal.rotation.y=t;
    cristal.position.y=(f===3?6:1.3)+.2*Math.sin(t*2);
    faro.position.copy(cristal.position);
    halo.visible=f===3;
    halo.position.y=26+Math.sin(t);
  }};
}
