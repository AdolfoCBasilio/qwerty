// Movimiento de cada especie a partir de sus huesos (todos en reposo miran al frente).
import {Vector3,Quaternion,Matrix4,Euler} from 'three';
const palma=new Vector3(),guia=new Vector3(),abajo=new Vector3(0,-1,0);
// Tensar el arco: hacia dónde van el brazo y el antebrazo derechos vistos desde el pecho.
const giro1=new Quaternion().setFromUnitVectors(new Vector3(-.26,-.964,-.048).normalize(),new Vector3(.19,.436,-.88).normalize());
const giro2=new Quaternion().setFromUnitVectors(new Vector3(-.165,-.978,.127).normalize(),new Vector3(.263,.082,.961).normalize().applyQuaternion(giro1.clone().invert()));
const L=[['I',1],['D',-1]],{sin,cos,max,abs,PI}=Math;
const g=(h,n,x=0,y=0,z=0)=>h[n].rotation.set(x,y,z);

function trote(h,paso,amp,dobla=1){
  for(const [l,s] of L){
    const a=paso+(s>0?0:PI),b=a+PI*.86;
    g(h,'pd'+l+'1',sin(a)*.5*amp);
    g(h,'pd'+l+'2',max(0,cos(a))*1.05*amp*dobla);
    g(h,'pd'+l+'3',-max(0,cos(a))*.3*amp);
    g(h,'pt'+l+'1',sin(b)*.45*amp);
    g(h,'pt'+l+'2',-max(0,cos(b))*.75*amp);
    g(h,'pt'+l+'3',max(0,cos(b))*.8*amp);
  }
}
// abre: 0 plegadas sobre el costado, 1 extendidas.
export function alas(h,abre,fase,fuerza,caida=1.42,baja=-.1){
  const c=1-abre;
  for(const [l,s] of L){
    const golpe=sin(fase)*fuerza*abre;
    h['ala'+l+'1'].rotation.order='YXZ';
    // En reposo el ala se dobla en zeta: brazo atrás, antebrazo adelante y mano atrás.
    g(h,'ala'+l+'1',-caida*c-.12*cos(fase)*fuerza*abre,s*1.75*c,s*(golpe+.12*abre-baja*c));
    g(h,'ala'+l+'2',0,-s*.42*c,s*sin(fase-.65)*fuerza*.55*abre);
    g(h,'ala'+l+'3',0,s*.62*c,s*sin(fase-1.25)*fuerza*.6*abre);
    h['ala'+l+'2'].scale.setScalar(1-.18*c);
    h['ala'+l+'3'].scale.setScalar(1-.34*c);
  }
}
// Alas del hipogrifo: cada pluma de vuelo gira sola. c: 0 abiertas, 1 plegadas al costado como un ave.
const eje=new Vector3(),arriba=new Vector3(0,1,0);
function alasReales(h,t,{abre,fase,fuerza,planeo,picado}){
  // Recogida se ve el escudo de plumas; al abrir, el ala verdadera sale de él y lo releva.
  const sale=Math.min(1,max(0,(abre-.06)/.3)),relevo=sale*sale*(3-2*sale);
  const c=1-abre,a=fase+.38*sin(fase),baja=max(0,-cos(a))*fuerza,sube=max(0,cos(a))*fuerza,quieta=.018*sin(t*2.3);
  for(const [l,s] of L){
    // Al subir el ala se encoge un poco y al bajar empuja con toda su superficie.
    const d=Math.min(1,c+.17*sube*abre+.36*picado*abre),plano=c;
    const golpe=(sin(a)*fuerza*.82+.16+.13*planeo+quieta)*abre;
    const uno=h['ala'+l+'1'],dos=h['ala'+l+'2'],tres=h['ala'+l+'3'];
    uno.rotation.order='ZYX';
    uno.rotation.set((.24*baja-.2*sube)*abre,s*1.20*d,s*(golpe-(1.52-.30*Math.min(1,abre*3))*plano));
    dos.rotation.set(0,-s*2.04*d,s*(sin(a-.75)*fuerza*.5-.05)*abre);
    tres.rotation.set(0,s*1.98*d,s*(sin(a-1.35)*fuerza*.55-.04)*abre);
    uno.userData.x??=uno.position.x;uno.position.x=uno.userData.x-s*.05*c;
    uno.scale.setScalar(max(.001,relevo));
    h['pleg'+l].scale.setScalar(max(.001,1-relevo));
    tres.userData.y??=tres.position.y;tres.position.y=tres.userData.y-.07*c;
    for(let i=0;i<6;i++)h['ter'+l+i].rotation.y=-s*(1.22-.02*i)*d;
    for(let i=0;i<12;i++){
      h['sec'+l+i].rotation.y=s*(.86+.016*i)*d;
      doblar(h['finsec'+l+i],.22*baja-.16*sube+.03*sin(t*7+i*.8)*abre);
    }
    for(let i=0;i<10;i++){
      const r=h['rem'+l+i],f=h['finrem'+l+i],reposo=r.userData.reposo??=Math.atan2(-f.position.z,s*f.position.x);
      r.rotation.y=s*((.34-reposo)*d+(.012*i-.05)*(1-d)*(baja-.5*sube-.4*picado)+d*.012*i);
      // Las puntas se curvan hacia arriba cuando cargan el peso.
      doblar(f,(.5*baja-.28*sube+(.16+.04*sin(t*9+i*1.1))*planeo)*(.45+.06*i)*abre);
    }
  }
}
function doblar(f,x){f.quaternion.setFromAxisAngle(eje.copy(f.position).setY(0).cross(arriba).normalize(),x);}
export const vaiven=(fase,fuerza,vuela)=>-.13*sin(fase+.38*sin(fase)-.5)*fuerza*vuela;
export function hipogrifo(h,t,{paso=0,marcha=0,abre=0,aleteo=0,fuerza=.6,venia=0,encabrita=0,vuela=0,mirar=0,planeo=0,picado=0,galope=1}){
  trote(h,paso,marcha*(1-vuela));
  const tierra=1-vuela,golpe=sin(aleteo+.38*sin(aleteo)),z=t*4.1;
  h.torso.position.y=1.25+(.035*Math.abs(sin(paso))*marcha+.012*sin(t*1.6)*(1-marcha))*tierra-.2*venia+vaiven(aleteo,fuerza,vuela);
  // En vuelo el lomo ondula: el pecho sube con cada aletazo y la grupa lo sigue.
  g(h,'torso',.2*venia-.42*encabrita+.03*sin(paso*2)*marcha*tierra+vuela*(.07*golpe*fuerza+.25*picado),0,.025*sin(z*.5)*vuela);
  g(h,'pecho',.1*venia-.02*sin(t*1.6)*tierra-vuela*.09*golpe*fuerza);
  g(h,'cuello',.75*venia-.1*encabrita+vuela*(.52+.1*golpe*fuerza)+.04*sin(t*1.3)*tierra,mirar*.5+.05*sin(t*.8)*vuela);
  // La cabeza compensa el movimiento y se queda fija en la presa.
  g(h,'cabeza',.4*venia-vuela*(.46+.08*golpe*fuerza+.2*picado)+.05*sin(t*.9)*tierra,mirar*.5+.12*sin(t*.7)*tierra+.1*sin(t*.55)*vuela);
  g(h,'pico',max(0,encabrita)*.35);
  for(const [l,s] of L){
    const d1=h['pd'+l+'1'].rotation,d2=h['pd'+l+'2'].rotation,d3=h['pd'+l+'3'].rotation;
    const t1=h['pt'+l+'1'].rotation,t2=h['pt'+l+'2'].rotation,t3=h['pt'+l+'3'].rotation;
    if(venia>.01){d1.x+=(s>0?-1.05:-.45)*venia;d2.x+=(s>0?1.5:.35)*venia;}
    if(encabrita>.01){d1.x-=(1+.3*sin(t*9+s))*encabrita;d2.x+=1.2*encabrita;t1.x+=.42*encabrita;}
    if(vuela>.01){
      // Galopa en el aire: brazadas con las garras y patadas largas de los cuartos traseros.
      const a=z+(s>0?0:.95),b=z+PI*.8+(s>0?0:.8),k=vuela*(.35+.65*galope);
      d1.x+=vuela*-.55+k*.62*sin(a);
      d2.x+=vuela*.95-k*.6*cos(a);
      d3.x+=vuela*.35+k*.4*sin(a-1);
      t1.x+=vuela*.5+k*.62*sin(b);
      t2.x+=vuela*-.42-k*.5*max(0,cos(b));
      t3.x+=vuela*.4+k*.45*max(0,cos(b-.4));
    }
  }
  g(h,'cola1',-.55*vuela-.12*marcha+.1*sin(z*.5)*vuela,.16*sin(t*1.7));
  g(h,'cola2',-.3*vuela+.2*sin(z*.5-1)*vuela,.24*sin(t*1.7-.8));
  alasReales(h,t,{abre,fase:aleteo,fuerza,planeo,picado});
}
// Ciervo de luz: trote suspendido, encabritado al nacer y galope al cargar.
export function ciervo(h,t,{paso=0,marcha=0,encabrita=0,mirar=0}){
  trote(h,paso,marcha*1.15);
  h.torso.position.y=1.12+.09*sin(paso*2)*marcha;
  g(h,'torso',-.55*encabrita+.07*sin(paso*2+.6)*marcha);
  g(h,'pecho',-.08*encabrita);
  g(h,'cuello',.3*marcha+.12*encabrita-.07*sin(paso*2)*marcha+.03*sin(t*1.4),mirar*.4);
  g(h,'cabeza',-.12*marcha+.32*encabrita+.03*sin(t*1.1),mirar*.4);
  for(const [l,s] of L)if(encabrita>.01){
    h['pd'+l+'1'].rotation.x-=(1.05+.35*sin(t*8+s*1.4))*encabrita;h['pd'+l+'2'].rotation.x+=(1.35+.3*sin(t*8+s))*encabrita;
    h['pt'+l+'1'].rotation.x+=.5*encabrita;
  }
  g(h,'cola1',-.3*marcha,.15*sin(t*3));g(h,'cola2',-.2*marcha,.2*sin(t*3-.8));
}
// apunta: el arco sube, la mano derecha jala la cuerda hasta la mejilla y aparece la flecha.
export function centauro(h,t,{paso=0,marcha=0,carga=0,saludo=0,mirar=0}){
  trote(h,paso,marcha);
  h.lomo.position.y=1.25+.05*Math.abs(sin(paso))*marcha;
  g(h,'lomo',.025*sin(paso*2)*marcha);
  const r=sin(t*1.5),q=1-carga;
  g(h,'torso',.08*carga+.015*r+.2*saludo,mirar*.35+.25*carga);
  g(h,'pecho',.04*carga+.018*r,mirar*.3+.3*carga);
  g(h,'cabeza',-.06*carga+.18*saludo-.03*r,mirar*.45+.1*sin(t*.6)*q-.5*carga);
  // Los giros del tronco se descuentan en el brazo del arco para que siempre apunte al frente.
  h.brazoI.rotation.order=h.brazoD.rotation.order='YXZ';
  g(h,'brazoI',-.12*q-.2*marcha*sin(paso)*q-1.62*carga,-.45*carga,.1*q);
  g(h,'codoI',-.28*q-.04*carga);g(h,'manoI',.1*q,0,0);
  g(h,'brazoD',(-.1+.22*marcha*sin(paso))*q-.38*saludo,0,-.1*q);
  g(h,'codoD',(-.25-.3*marcha)*q-.85*saludo,0,1.2*saludo);g(h,'manoD',-.1*q);
  h.brazoD.quaternion.slerp(giro1,carga);h.codoD.quaternion.slerp(giro2,carga);
  const c=h.cuerda;c.userData.reposo??=c.position.clone();
  c.position.copy(c.userData.reposo);h.flecha.scale.setScalar(carga>.35?1:.0001);
  if(carga>.35){
    h.lomo.updateWorldMatrix(true,true);
    c.position.lerp(h.manoI.worldToLocal(h.manoD.localToWorld(palma.set(.02,-.09,0))),(carga-.35)/.65);
    // La flecha descansa siempre sobre la empuñadura.
    h.flecha.quaternion.setFromUnitVectors(abajo,guia.copy(c.userData.reposo).setY(c.userData.reposo.y-.178).sub(c.position).normalize());
  }
  g(h,'cola1',-.25*marcha,.2*sin(t*1.9));g(h,'cola2',-.2*marcha,.3*sin(t*1.9-.8));
}
export function arana(h,t,{paso=0,marcha=0,amenaza=0,encoge=0}){
  h.torso.position.y=.62+.03*sin(t*2)-.28*encoge+.12*amenaza;
  g(h,'torso',-.32*amenaza);g(h,'abdomen',.05*sin(t*1.4)+.3*amenaza);
  g(h,'cabeza',.1*sin(t*1.1));
  for(const [l,s] of L){
    g(h,'quijada'+l,-.35*amenaza*(.6+.4*sin(t*13)),0,s*.2*amenaza);
    for(let i=0;i<4;i++){
      const a=paso+((i+(s>0?0:1))%2)*PI+i*.35,alza=max(0,cos(a))*marcha,delante=i===0?amenaza:0;
      h['p'+l+i+'a'].rotation.order='YXZ';
      g(h,'p'+l+i+'a',-.75*delante,-s*sin(a)*.3*marcha,s*(alza*.32+.35*encoge+.45*delante+.03*sin(t*2+i)));
      g(h,'p'+l+i+'b',0,0,-s*(alza*.2+.75*encoge-.25*delante));
      g(h,'p'+l+i+'c',0,0,-s*.5*encoge);
    }
  }
}
export function lechuza(h,t,{abre=0,aleteo=0,mirar=0,carta=false}){
  alas(h,abre,aleteo,.95,1.4);
  g(h,'torso',abre*.85);g(h,'cabeza',-abre*.8,mirar,.12*sin(t*.8)*(1-abre));
  g(h,'cola',-.35*abre+.05*sin(t*2));
  h.carta.scale.setScalar(carta?1:.0001);
}
// Los fantasmas no pisan: se mecen, dejan caer las piernas hacia atrás y extienden los brazos.
export function flotar(h,t,{habla=0,avance=0}){
  h.cadera.position.y+=.12*sin(t*1.25);
  h.cadera.rotation.x+=.3*avance;h.pecho.rotation.x-=.06*avance;h.cuello.rotation.x-=.18*avance;
  for(const [l,s] of L){
    g(h,'muslo'+l,.1+.42*avance+.05*sin(t*1.3+s),0,s*.03);g(h,'rodilla'+l,.25+.4*avance+.08*sin(t*1.1+s*2));g(h,'pie'+l,.7);
    h['brazo'+l].rotation.x-=.22+.12*sin(t*1.1+s)+.25*habla;h['brazo'+l].rotation.z+=s*(.2+.07*sin(t*.9+s));
    h['codo'+l].rotation.x-=.35;
  }
}
export function fogoncillo(h,t,{paso=0,marcha=0,saluda=0,susto=0}){
  h.torso.position.y=.22+.03*Math.abs(sin(paso))*marcha-.07*susto;
  g(h,'torso',.08*marcha+.25*susto,0,.09*sin(paso)*marcha);
  g(h,'cabeza',.05*sin(t*1.7)+.2*susto,.22*sin(t*.8)*(1-susto),.08*sin(t*1.2)-.07*sin(paso)*marcha);
  for(const [l,s] of L){
    const alza=s<0?saluda:0;
    g(h,'pierna'+l,s*sin(paso)*.75*marcha);
    g(h,'brazo'+l,-s*sin(paso)*.7*marcha-1.5*susto,0,s*(.18+alza*(2.1+.35*sin(t*10))));
    g(h,'mano'+l,-.3-1.3*susto,0,s*.2*alza);
  }
}
// --- Dragón: vuela, corre a cuatro patas sobre los nudillos de las alas y duerme enroscado.
const marco=(a,b)=>{const x=a.clone().normalize(),z=x.clone().cross(b).normalize();return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x,z.clone().cross(x),z));};
const lleva=(a,b,c,d)=>marco(c,d).multiply(marco(a,b).invert());
// Hueso por hueso, hacia dónde apunta el ala plegada; en reposo el modelo la tiene extendida.
function plegar(s,{brazo,antebrazo,garra,dedos,abanico}){
  const v=(x,y,z)=>new Vector3(x*s,y,z),arriba=v(0,1,0);
  const w1=lleva(v(2.55,.7,-.7),arriba,v(...brazo),arriba),w2=lleva(v(3,.2,1.75),arriba,v(...antebrazo),v(1,.2,0));
  const w3=lleva(v(0,0,1),arriba,v(...garra),arriba),i=q=>q.clone().invert();
  const d=[[9,-.6,-.6],[7.4,-.9,-5.4],[3.8,-1.05,-7.8],[-.5,-1.2,-8]].map((r,k)=>i(w3).multiply(lleva(v(...r),arriba,v(dedos[0]+.03*k,dedos[1]-abanico*k,dedos[2]),v(1,.15,0))));
  return {w1,w2,ala1:w1,ala2:i(w1).multiply(w2),ala3:i(w2).multiply(w3),d};
}
const ALA=Object.fromEntries(L.map(([l,s])=>[l,{
  corre:plegar(s,{brazo:[1.7,-.35,-1.45],antebrazo:[.35,-3.3,1.1],garra:[.1,-.12,1],dedos:[.12,.62,-1],abanico:.07}),
  duerme:plegar(s,{brazo:[1.75,-.42,-1.7],antebrazo:[.75,-1.15,2.9],garra:[.25,-.05,1],dedos:[.1,.20,-1],abanico:.05})
}]));
const paso1=new Quaternion(),paso2=new Quaternion(),ejeX=new Vector3(1,0,0),vira=new Quaternion();
const enMundo=(w,a,q)=>q.copy(w).invert().multiply(vira.setFromAxisAngle(ejeX,a)).multiply(w);
const nidal=new Quaternion().setFromEuler(new Euler(.10,1.75,0,'YXZ'));
export const alturaDragon={corre:3.42,duerme:1.42};
export function dragon(h,t,{fase=0,fuerza=.5,boca=0,mirarX=0,mirarY=0,frena=0,tierra=0,duerme=0,paso=0,marcha=0}){
  const V=1-tierra,D=tierra*duerme,C=tierra-D,m=(a,b,c)=>a*V+b*C+c*D;
  const respira=sin(t*1.05);
  for(const [l,s] of L){
    g(h,'ala'+l+'1',-.1*cos(fase)-.25*frena,0,s*(sin(fase)*fuerza+.12));
    g(h,'ala'+l+'2',0,0,s*(sin(fase-.6)*fuerza*.62-.05));
    g(h,'ala'+l+'3',0,-s*.1*max(0,cos(fase))*fuerza,s*sin(fase-1.15)*fuerza*.7);
    for(let i=1;i<=4;i++)g(h,'dedo'+l+i);
    if(tierra>.001){
      const {corre,duerme:nido}=ALA[l],a=paso+(s>0?0:PI),sw=.42*sin(a)*marcha*(1-duerme),alza=.55*max(0,cos(a))*marcha*(1-duerme);
      const mezcla=(n,q,extra)=>{paso1.copy(q(corre));if(extra)paso1.premultiply(extra);paso1.slerp(q(nido),duerme);h[n].quaternion.slerp(paso1,tierra);};
      mezcla('ala'+l+'1',p=>p.ala1,vira.setFromAxisAngle(ejeX,-sw).clone());
      mezcla('ala'+l+'2',p=>p.ala2,enMundo(corre.w1,-alza,paso2));
      mezcla('ala'+l+'3',p=>p.ala3,enMundo(corre.w2,sw+alza*.8,paso2));
      for(let i=1;i<=4;i++)mezcla('dedo'+l+i,p=>p.d[i-1]);
    }
    const b=paso+(s>0?PI:0)+.5;
    g(h,'pt'+l+'1',m(.95-.8*frena+.06*sin(t*1.1+s),-.5*sin(b)*marcha,-1.15),0,s*.28*D);
    g(h,'pt'+l+'2',m(.3,.6*max(0,cos(b))*marcha,.95));
  }
  h.raiz.position.y=-sin(fase)*fuerza*.45*V+.1*abs(sin(paso))*marcha*C+.018*respira*D;
  g(h,'raiz',-.45*frena*V,.05*sin(paso)*marcha*C,.045*sin(paso)*marcha*C);
  h.pecho.scale.setScalar(1+.012*respira*D);
  const lado=[.42,.46,.46],baja=[.70,.16,-.30],corre=[.34,.05,-.12];
  for(let i=1;i<=3;i++)g(h,'cuello'+i,m(.02*sin(fase-i*.5)+mirarX*.27+.12*frena,corre[i-1]+mirarX*.27+.035*sin(paso*2-i*.6)*marcha,baja[i-1]+.006*respira),
    m(mirarY*.27+.05*sin(t*.6-i*.5),mirarY*.3+.04*sin(paso-i*.5)*marcha,lado[i-1]));
  g(h,'cabeza',m(mirarX*.2+.25*frena-.12*boca,mirarX*.2-.2-.16*boca,-.30),m(mirarY*.2+.06*sin(t*.5),mirarY*.25,.32),.12*D);
  if(D>.001){
    // Dormido apoya la quijada recta en el suelo, sin importar la curva del cuello.
    paso1.copy(h.cuello1.quaternion).multiply(h.cuello2.quaternion).multiply(h.cuello3.quaternion).invert().multiply(nidal);
    h.cabeza.quaternion.slerp(paso1,D);
  }
  g(h,'mandibula',(.035+.68*boca+.02*sin(t*1.3)*(1-boca))*(1-D));
  h.garganta.scale.setScalar(max(.001,(boca-.25)/.75*(1+.12*sin(t*31))));
  const cola=[-.10,-.05,.05,.06,.05];
  for(let i=1;i<=5;i++)g(h,'cola'+i,m(.045*sin(fase-i*.7)+.09*frena,cola[i-1]*1.6+.02*sin(paso*2-i),cola[i-1]),m(.12*sin(t*1.1-i*.75),.10*sin(paso-i*.8)*(.4+marcha),-.46));
}
// Plantada solo asoma la frente; al arrancarla patalea, manotea y grita.
export function mandragora(h,t,{grito=0,plantada=0}){
  const k=.25+.75*grito,q=1-plantada;
  h.raiz.position.y=-.34*plantada+.012*sin(t*(3+20*grito))*q;
  g(h,'torso',.14*sin(t*(1.7+7*grito))*k*q,.25*sin(t*(1.1+6*grito))*k*q,.2*sin(t*(1.4+8*grito)+1)*k*q);
  g(h,'cabeza',-.22*grito+.06*sin(t*2.1),.2*sin(t*(.9+7*grito))*(q+.4*plantada),.1*sin(t*(1.3+9*grito)));
  g(h,'boca',.35*grito*(.7+.3*sin(t*31)));
  g(h,'hojas',.07*sin(t*1.3)+.2*grito*sin(t*13),0,.08*sin(t*1.7)+.2*grito*sin(t*11+1));
  for(const [l,s] of L){
    g(h,'brazo'+l,.5*sin(t*(1.6+10*grito)+s)*k*q,0,s*(-1.15*plantada+q*(.25+.9*grito*(.5+.5*sin(t*12+s*2)))));
    g(h,'codo'+l,.4*sin(t*(2+11*grito)+s*2)*k*q,0,s*.3*k*q);
    g(h,'pierna'+l,.65*sin(t*(1.5+12*grito)+s*1.57)*k*q,0,s*.12*q);
    g(h,'rodilla'+l,(.35+.45*sin(t*(1.5+12*grito)+s*1.57+1))*k*q);
  }
}
