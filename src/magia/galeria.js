import * as T from 'three';

export function galeria(scene,{pieza,caja,muro,muros,madera,oro,piedra,borde,pizarra,laton,verde,vino,bola,cilindro}){
  // Estantería de la biblioteca que se eleva al descubrir la galería.
  const cierre={x:21,z:11,w:.44,d:2.9,base:0,alto:5};
  muros.push(cierre);
  const puerta=new T.Group();scene.add(puerta);
  puerta.position.set(21,0,11);
  const cubo=new T.BoxGeometry();
  function tabla(m,y,z,h,d,x=0,w=.25){
    const o=new T.Mesh(cubo,m);o.position.set(x,y,z);o.scale.set(w,h,d);puerta.add(o);
  }
  tabla(madera,2.5,0,5,6);
  for(let j=0;j<7;j++)tabla(laton,j*.72+.24,0,.08,5.9,-.24,.4);
  const libros=new T.InstancedMesh(cubo,vino,96),obj=new T.Object3D(),color=new T.Color();
  for(let j=0;j<96;j++){
    obj.position.set(-.23,.59+Math.floor(j/16)*.72,(j%16-7.5)*.36);
    obj.scale.set(.29,.49+.11*Math.sin(j*13),.32);obj.updateMatrix();
    libros.setMatrixAt(j,obj.matrix);
    libros.setColorAt(j,color.set(['#6f2a42','#b77a46','#31525c','#2c304a'][j%4]));
  }
  puerta.add(libros);
  const runa=new T.Mesh(new T.TorusGeometry(.74,.052,6,36),oro);
  runa.rotation.y=Math.PI/2;runa.position.set(-.5,2.36,0);puerta.add(runa);
  tabla(oro,2.36,0,1.21,.12,-.51,.12);
  tabla(oro,2.36,0,.12,1.21,-.51,.12);
  // Puente cubierto sobre el arroyo. Sus dos extremos son transitables.
  caja(piedra,32,-.33,11,22,.66,5);
  muro(pizarra,32,5.3,11,22,.5,5.5);
  for(const lado of [-1,1]){
    const z=11+lado*2.22;
    muro(borde,32,.57,z,22,1.14,.4);
    caja(laton,32,1.2,z,22,.08,.46);
    for(let i=0;i<6;i++){
      const x=22+i*4;
      caja(piedra,x,-1.6,z,.56,13.4,.56);
      caja(borde,x,4.7,z,1,.52,.89);
      caja(oro,x,2.8,z-lado*.31,.19,1.18,.1);
      if(i<5){
        caja(madera,x+1,4.36,z,2.65,.26,.35,.64);
        caja(madera,x+3,4.36,z,2.65,.26,.35,-.64);
      }
    }
    caja(laton,32,.035,11+lado*1.42,22,.045,.105);
  }
  // Pupitres, alfombra de prácticas y caldero de la clase de pociones.
  caja(vino,4,.038,10,4,.04,4);
  for(const x of [2.2,5.8]){
    muro(madera,x,.42,8.5,1.32,.84,.8);
    caja(borde,x,.875,8.5,.68,.07,.43);
    pieza(cilindro,oro,x+.48,1.06,8.5,.065,.38,.065);
  }
  pieza(bola,pizarra,44,.65,-4.2,.63,.64,.63);
  pieza(cilindro,laton,44,1,-4.2,.61,.13,.61);
  pieza(cilindro,verde,44,1.08,-4.2,.52,.06,.52);
  let avance=0;
  return (abierta,dt)=>{
    avance=abierta?Math.min(1,avance+dt*1.3):0;
    puerta.position.y=avance*5.2;
    cierre.base=puerta.position.y;
    cierre.alto=puerta.position.y+5;
  };
}
