import * as T from 'three';

export function alas({vitral,pinaculo,caja,pieza,muro,arco,torre,cilindro,bola,oro,borde,pizarra,piedra,madera,laton,verde,vino,azar}){
  const aguja=new T.ConeGeometry(.99,2,4);
  const reloj=new T.TorusGeometry(1.48,.1,6,36);
  torre(-19,-17,5.6,32,0,true);
  torre(-22,-10,1.7,26);
  torre(13,-15,3.8,29);
  torre(17,-14,1.5,25);
  torre(10,-18,1.5,31);
  pieza(reloj,oro,13,21,-11.1,1,1,1);
  caja(oro,13,21.54,-11.05,.11,1.1,.12);
  caja(oro,13.45,21,-11.05,.94,.11,.12);
  // Dos naves con cubierta a dos aguas y portal hacia el patio.
  for(const s of [-1,1]){
    const x=16*s,h=s<0?13:10;
    for(const lado of [-1,1]){
      const u=x+lado*5;
      if(lado===s&&s<0)muro(piedra,u,h/2,11,.6,h,22);
      else{
        for(const z of [4,18])muro(piedra,u,h/2,z,.6,h,8);
        muro(piedra,u,(h+5)/2,11,.6,h-5,6);
      }
      caja(pizarra,x+lado*2.65,h+2.7,11,8.05,.46,23,-lado*.81);
      for(const z of [2,5.5,9,13,16.5,20]){
        pinaculo(u,h,z,.5,3);
        caja(borde,u,h*.51,z,.91,h+.35,.48);
        if((lado!==s||s>0)&&Math.abs(z-11)<3)continue;
        for(const cara of [-1,1]){
          caja(pizarra,u+.32*cara,h*.56,z+1,.15,h*.58,1.26);
          caja(vitral,u+.41*cara,h*.56,z+1,.1,h*.52,.84);
          caja(laton,u+.49*cara,h*.56,z+1,.09,h*.53,.07);
        }
      }
    }
    muro(piedra,x,h/2,22,10,h,.55);
    muro(madera,x,h,11,10,.28,22);
    // Frontón escalonado y ventanal con parteluces.
    for(let k=0;k<22;k++){
      for(const z of [.1,22])caja(piedra,x,h+k*.25,z,10-k*.45,.26,.52);
    }
    arco(x,h-3,22.35,3);
    for(let k=-3;k<=3;k++){
      const alto=h-4-Math.abs(k)*.47;
      caja(pizarra,x+k*.78,h*.52,22.33,.76,alto+.5,.14);
      caja(vitral,x+k*.78,h*.52,22.43,.5,alto,.07);
    }
    for(const u of [x-4.7,x+4.7]){
      torre(u,22,1,h+1);
      caja(borde,u,h*.53,22,.58,h,.8);
    }
    caja(laton,x,h+5.6,11,.28,.28,23);
    for(const lado of [-1,1])for(let j=0;j<8;j++){
      const z=1.3+2.7*j;
      caja(pizarra,x+lado*3.7,h+1.68,z,1.75,2.7,1.02);
      pieza(aguja,pizarra,x+lado*3.7,h+4,z,1,1,1,0,.785);
      caja(vitral,x+lado*4.59,h+2.16,z,.06,1,.44);
    }
    for(const z of [2,6,10,14,18,21]){
      caja(madera,x,h-.65,z,10,.32,.32);
      for(const k of [-1,1])caja(madera,x+3.66*k,h-1.77,z,3.65,.27,.26,k*.72);
    }
    if(s<0){
      for(const k of [-1,1]){
        for(const z of [5,16]){
          muro(madera,x+k*2,.45,z,1.2,.9,7);
          for(let i=0;i<6;i++)pieza(cilindro,borde,x+k*2,.93,z-2.5+i,.19,.05,.19);
        }
        caja(vino,x+k*2.4,7.3,20.6,1.44,3.8,.12);
        caja(laton,x+k*2.4,5.52,20.6,1.45,.17,.15);
      }
      for(let i=0;i<56;i++){
        const a=x+azar()*7-3.5,z=1+azar()*19,y=4+azar()*4;
        pieza(cilindro,borde,a,y,z,.048,.46,.048);
        pieza(bola,oro,a,y+.32,z,.064,.13,.064);
      }
    }else{
      for(const z of [3,7,15,19]){
        muro(madera,x+1,2,z,6,4,.56);
        for(let k=0;k<6;k++){
          caja(laton,x+1,.16+k*.62,z,6,.08,.78);
          for(let i=0;i<20;i++)
            caja([vino,madera,verde,pizarra][Math.floor(azar()*4)],x-1.8+i*.29,.47+k*.62,z,.254,.4+azar()*.2,.68);
        }
      }
    }
  }
}
