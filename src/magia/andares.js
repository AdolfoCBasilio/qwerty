// Movimiento de cada especie a partir de sus huesos (todos en reposo miran al frente).
const L=[['I',1],['D',-1]],{sin,cos,max,PI}=Math;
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
export function alas(h,abre,fase,fuerza,caida=1.42){
  const c=1-abre;
  for(const [l,s] of L){
    const golpe=sin(fase)*fuerza*abre;
    h['ala'+l+'1'].rotation.order='YXZ';
    // En reposo el ala se dobla en zeta: brazo atrás, antebrazo adelante y mano atrás.
    g(h,'ala'+l+'1',-caida*c-.12*cos(fase)*fuerza*abre,s*1.75*c,s*(golpe+.12*abre+.1*c));
    g(h,'ala'+l+'2',0,-s*.42*c,s*sin(fase-.65)*fuerza*.55*abre);
    g(h,'ala'+l+'3',0,s*.62*c,s*sin(fase-1.25)*fuerza*.6*abre);
    h['ala'+l+'2'].scale.setScalar(1-.18*c);
    h['ala'+l+'3'].scale.setScalar(1-.34*c);
  }
}
export function hipogrifo(h,t,{paso=0,marcha=0,abre=0,aleteo=0,fuerza=.6,venia=0,encabrita=0,vuela=0,mirar=0}){
  trote(h,paso,marcha*(1-vuela));
  h.torso.position.y=1.25+.035*Math.abs(sin(paso))*marcha-.2*venia+.02*sin(t*1.6)*(1-marcha);
  g(h,'torso',.2*venia-.42*encabrita+.03*sin(paso*2)*marcha);
  g(h,'pecho',.1*venia);
  g(h,'cuello',.75*venia-.1*encabrita+.35*vuela+.05*sin(t*1.3),mirar*.5);
  g(h,'cabeza',.4*venia-.25*vuela+.05*sin(t*.9),mirar*.5+.12*sin(t*.7)*(1-vuela),0);
  g(h,'pico',max(0,encabrita)*.35);
  for(const [l,s] of L){
    if(venia>.01){
      h['pd'+l+'1'].rotation.x+=(s>0?-1.05:-.45)*venia;
      h['pd'+l+'2'].rotation.x+=(s>0?1.5:.35)*venia;
    }
    if(encabrita>.01){
      h['pd'+l+'1'].rotation.x-=(1+.3*sin(t*9+s))*encabrita;h['pd'+l+'2'].rotation.x+=1.2*encabrita;
      h['pt'+l+'1'].rotation.x+=.42*encabrita;
    }
    if(vuela>.01){
      h['pd'+l+'1'].rotation.x-=.75*vuela;h['pd'+l+'2'].rotation.x+=1.5*vuela;
      h['pt'+l+'1'].rotation.x+=.85*vuela;h['pt'+l+'2'].rotation.x-=.35*vuela;
    }
  }
  g(h,'cola1',-.3*vuela-.12*marcha,.16*sin(t*1.7));g(h,'cola2',-.25*vuela,.22*sin(t*1.7-.8));
  alas(h,abre,aleteo,fuerza);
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
export function centauro(h,t,{paso=0,marcha=0,carga=0,saludo=0,mirar=0}){
  trote(h,paso,marcha);
  h.lomo.position.y=1.25+.05*Math.abs(sin(paso))*marcha;
  g(h,'lomo',.025*sin(paso*2)*marcha);
  g(h,'torso',.22*carga+.02*sin(t*1.5)+.3*saludo,mirar*.35);
  g(h,'pecho',.1*carga+.02*sin(t*1.5),mirar*.3);
  g(h,'cabeza',-.2*carga+.15*saludo,mirar*.45+.1*sin(t*.6)*(1-carga));
  // La lanza va firme al frente al cargar.
  g(h,'brazoD',-.35-.5*carga,0,-.12);g(h,'codoD',-.75+.35*carga);g(h,'manoD',1.1+.75*carga);
  g(h,'brazoI',-.1-.25*marcha*sin(paso)-1.1*saludo,0,.12-.35*saludo);g(h,'codoI',-.4-1.2*saludo);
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
export function dragon(h,t,{fase=0,fuerza=.5,boca=0,mirarX=0,mirarY=0,frena=0}){
  for(const [l,s] of L){
    g(h,'ala'+l+'1',-.1*cos(fase)-.25*frena,0,s*(sin(fase)*fuerza+.12));
    g(h,'ala'+l+'2',0,0,s*(sin(fase-.6)*fuerza*.62-.05));
    g(h,'ala'+l+'3',0,-s*.1*max(0,cos(fase))*fuerza,s*sin(fase-1.15)*fuerza*.7);
    g(h,'pd'+l+'1',.75-.9*frena+.06*sin(t+s));g(h,'pd'+l+'2',.35);
    g(h,'pt'+l+'1',.95-.8*frena+.06*sin(t*1.1+s));g(h,'pt'+l+'2',.3);
  }
  h.raiz.position.y=-sin(fase)*fuerza*.45;
  g(h,'raiz',-.45*frena);
  for(let i=1;i<=3;i++)g(h,'cuello'+i,.02*sin(fase-i*.5)+mirarX*.27+.12*frena,mirarY*.27+.05*sin(t*.6-i*.5));
  g(h,'cabeza',mirarX*.2+.25*frena-.12*boca,mirarY*.2+.06*sin(t*.5));
  g(h,'mandibula',.62*boca);
  for(let i=1;i<=5;i++)g(h,'cola'+i,.045*sin(fase-i*.7)+.09*frena,.12*sin(t*1.1-i*.75));
}
