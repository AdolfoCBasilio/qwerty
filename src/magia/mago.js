import * as T from 'three';
import {cargarEspecie,ejemplar,amortiguar} from './esqueletos.js';
import {crearVarita,desechar,largo} from './varitas.js';
import {opciones} from './aspecto.js';
import {gestos,porHechizo,mezclarPose,expresiones} from './poses.js';

// La capa se deforma desde los hombros. El reverso comparte el mismo tejido.
function crearCapa(padre){
  const tela=new T.PlaneGeometry(1,1,36,24);
  const pos=tela.attributes.position,uv=tela.attributes.uv;
  pos.setUsage(T.DynamicDrawUsage);
  const lienzo=document.createElement('canvas');
  lienzo.width=512;lienzo.height=768;
  const c=lienzo.getContext('2d');
  function pintar(fondo,ribete,metal){
  c.setTransform(1,0,0,1,0,0);
  c.fillStyle=fondo;c.fillRect(0,0,512,768);
  c.strokeStyle=ribete;c.lineWidth=30;c.strokeRect(0,0,512,768);
  c.strokeStyle=metal;c.lineWidth=4;c.strokeRect(19,0,474,744);
  c.strokeRect(28,0,456,730);
  // Emblema de la torre: una estrella dentro de una órbita.
  c.translate(256,313);
  c.beginPath();c.arc(0,0,64,0,Math.PI*2);c.stroke();
  c.fillStyle=metal;
  for(const [y,r] of [[0,87],[126,13],[-126,13]]){
    c.beginPath();
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8,k=i%2?17:i%4?40:r;
      const d=r<20?(i%2?4:r):k;
      c.lineTo(.76*d*Math.cos(a),y+d*Math.sin(a));
    }
    c.fill();
  }
  }
  const map=new T.CanvasTexture(lienzo);map.colorSpace=T.SRGBColorSpace;
  const frente=sinQuemar(new T.MeshStandardMaterial({map,side:T.FrontSide,roughness:.86})),
    reverso=sinQuemar(new T.MeshStandardMaterial({side:T.BackSide,roughness:.8}));
  for(const material of [frente,reverso]){
    const m=new T.Mesh(tela,material);m.frustumCulled=false;padre.add(m);
  }
  return {tenir(tela,ribete,capa){pintar(capa,tela,ribete);map.needsUpdate=true;reverso.color.set(tela);},mover(t,marcha,vuelo,viento){
    for(let i=0;i<pos.count;i++){
      const u=uv.getX(i)*2-1,v=1-uv.getY(i);
      const pliegue=Math.cos(14*u+v*.45*Math.sin(t*3))*.035;
      const onda=Math.sin(t*(3+4*marcha)-v*5+u*3)*v*(.02+marcha*.05+vuelo*.03+viento*.12)+.05*viento*v*Math.sin(15*t-v*9+u);
      const x=-u*(.17+.29*v)+onda*.38;
      const y=1.33-v*(1.11-.28*vuelo-.32*viento-.1*marcha)+v*v*(onda+.11*u*u);
      const z=-.142-.23*v+u*u*(.09+.16*v)+pliegue*(.35+v)
        -v*v*(.46*marcha+.48*vuelo+.68*viento)+onda;
      pos.setXYZ(i,x,y,z);
    }
    pos.needsUpdate=true;tela.computeVertexNormals();
  }};
}

const mezcla=(nodo,x=0,y=0,z=0)=>nodo.rotation.set(x,y,z);

// El modelo sale de arte/heroe.py (Blender). Aquí se viste, se anima y se le da gesto.
// La luz de la varita queda a un palmo del rostro: se limita para que no lo queme.
function sinQuemar(m){
  m.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
  vec3 tope=diffuseColor.rgb*.62;
  reflectedLight.directDiffuse=tope*(1.-exp(-reflectedLight.directDiffuse/max(tope,vec3(.0001))));
  reflectedLight.directSpecular=min(reflectedLight.directSpecular,vec3(.35));`);
  };
  return m;
}
export async function crearMago(){
  const modelo=await cargarEspecie('heroe');
  const {raiz:cuerpo,h,mallas}=ejemplar(modelo,2.4,1);
  const raiz=new T.Group();raiz.add(cuerpo);
  const material={};
  for(const o of Object.values(mallas)){
    material[o.material.name]??=sinQuemar(o.material.clone());
    o.material=material[o.material.name];
  }
  const colgada=new T.Group();
  colgada.position.set(0,-1.2,0);h.pecho.add(colgada);
  const capa=crearCapa(colgada);
  // La varita descansa en la palma y sale por encima del pulgar.
  const puno=new T.Group();
  puno.position.set(.018,-.062,.022);puno.rotation.x=-.62;h.manoD.add(puno);
  const punta=new T.Object3D();
  punta.position.y=-largo-.02;puno.add(punta);
  let varita,modeloVarita=-1;
  const aspecto={};
  function vestir(nuevo){
    Object.assign(aspecto,nuevo);
    const color=k=>opciones[k].colores[aspecto[k]];
    for(const n of ['Piel','Parpado'])material[n].color.set(color('piel'));
    // Los labios toman parte del tono de piel para verse naturales en todos.
    material.Boca.color.set(color('piel')).lerp(new T.Color('#ffffff'),.4);
    material.Iris.color.set(color('ojos'));
    material.Pelo.color.set(color('pelo'));
    ['revuelto','largo','rizado'].forEach((n,i)=>{mallas['Pelo_'+n].visible=aspecto.peinado===i;});
    mallas.Pecas.visible=aspecto.pecas===0;
    const [tela,ribete,manto]=opciones.tunica.trajes[aspecto.tunica];
    for(const n of ['Tela','TelaDoble'])material[n].color.set(tela);
    for(const n of ['RibeteDoble','Metal'])material[n].color.set(ribete);
    material.Capa.color.set(manto);
    for(const n of ['Cuero','CueroDoble'])material[n].color.set('#6a4630');
    material.Pantalon.color.set(manto).lerp(new T.Color('#4a4550'),.6);
    capa.tenir(tela,ribete,manto);
    const forma=mallas.Cabeza.morphTargetDictionary,peso=mallas.Cabeza.morphTargetInfluences;
    peso[forma.redonda]=Number(aspecto.rostro===1);
    peso[forma.afilada]=Number(aspecto.rostro===2);
    if(modeloVarita!==aspecto.varita){
      if(varita){puno.remove(varita);desechar(varita);}
      modeloVarita=aspecto.varita;
      varita=crearVarita(modeloVarita);puno.add(varita);
    }
  }
  let paso=0,ritmo=0,montado=0,gesto=null,avance=0,alerta=0,enGuardia=false,lado=1;
  let animo='calma',hasta=0,tiempo=0,parpadeo=2.4,miradaX=0,miradaY=0,cambio=0,asiento=0;
  const cara={sonrisa:0,asombro:0,esfuerzo:0,serio:0,mejillas:0,ceja:0,frunce:0,parpado:0};
  const boca=mallas.Boca,rostro=mallas.Cabeza;
  const base={};
  for(const k of ['ojoI','cejaI','cejaD'])base[k]=h[k].position.y;
  const cadera=h.cadera.position.y;
  function hacer(nombre,humor,sentido=1){
    gesto=gestos[nombre];avance=0;lado=sentido;
    if(humor)expresar(humor,gesto.dura+.35);
  }
  function expresar(nombre,dura=1.6){animo=nombre;hasta=tiempo+dura;}
  function gesticular(dt){
    tiempo+=dt;
    const e=expresiones[tiempo<hasta?animo:enGuardia?'serio':'calma'];
    for(const k in cara)cara[k]=amortiguar(cara[k],e[k]??0,14,dt);
    for(const k of ['sonrisa','asombro','esfuerzo','serio'])boca.morphTargetInfluences[boca.morphTargetDictionary[k]]=cara[k];
    rostro.morphTargetInfluences[rostro.morphTargetDictionary.sonrisa]=cara.mejillas;
    for(const [n,s] of [['cejaI',1],['cejaD',-1]]){
      h[n].position.y=base[n]+cara.ceja;
      h[n].rotation.z=s*cara.frunce;
    }
    parpadeo-=dt;
    if(parpadeo<-.16)parpadeo=1.6+Math.random()*3.4;
    const cierre=parpadeo<0?Math.sin(Math.PI*Math.min(1,-parpadeo/.16)):0;
    const caida=cara.parpado*(1-cierre)+cierre*.98;
    cambio-=dt;
    if(cambio<0){
      cambio=.7+Math.random()*2.2;
      miradaX=(Math.random()-.5)*.42;miradaY=(Math.random()-.5)*.16;
    }
    for(const n of ['ojoI','ojoD']){
      h[n].rotation.y=amortiguar(h[n].rotation.y,miradaX,26,dt);
      h[n].rotation.x=amortiguar(h[n].rotation.x,miradaY,26,dt);
    }
    h.parpadoI.rotation.x=h.parpadoD.rotation.x=caida;
  }
  function animar(t,dt,vel,aire,vuelo,{velocidad,freno,impacto}){
    ritmo=T.MathUtils.damp(ritmo,aire?0:Math.min(1,vel/3),13,dt);
    montado=T.MathUtils.damp(montado,Number(vuelo),10,dt);
    alerta=T.MathUtils.damp(alerta,Number(enGuardia&&!vuelo),8,dt);
    paso+=dt*(5+vel*1.76);
    const carrera=T.MathUtils.clamp((vel-3.4)/3,0,1),onda=Math.sin(paso),salto=aire&&!vuelo?1:0,quieto=1-ritmo;
    let p={
      bDx:-.12*quieto+onda*(.42+.35*carrera)*ritmo-.5*alerta-.62*montado,bDy:0,bDz:-.05-.07*ritmo-.25*salto,
      cDx:-.34-.55*carrera*ritmo-.75*alerta-.42*montado-.3*salto,mDx:0,mDy:0,
      bIx:-onda*(.42+.35*carrera)*ritmo-.25*alerta-.72*montado,bIz:.05+.07*ritmo+.3*alerta+.25*salto,
      cIx:-.2-.65*carrera*ritmo-.6*alerta-.4*montado-.3*salto,
      torsoX:.05*ritmo+.12*carrera*ritmo+.07*alerta+.13*montado,torsoY:.09*onda*ritmo-.22*alerta,torsoZ:0,
      cabezaX:0,baja:.045*alerta+.012*carrera
    };
    if(gesto){
      avance+=dt/gesto.dura;
      if(avance>=1)gesto=null;else p=mezclarPose(p,gesto,avance);
    }
    const resp=Math.sin(t*1.9);
    p.baja+=.14*impacto;
    h.cadera.position.y=cadera-p.baja+ritmo*.03*Math.abs(Math.cos(paso))-.012+asiento;
    mezcla(h.cadera,.12*velocidad-.18*freno+.1*impacto+.05*ritmo,-.07*onda*ritmo,.025*onda*ritmo);
    mezcla(h.torso,p.torsoX*.5+.006*resp,p.torsoY*.5,p.torsoZ*lado*.5);
    mezcla(h.pecho,p.torsoX*.5+.05*velocidad+.012*resp,p.torsoY*.5,p.torsoZ*lado*.5);
    mezcla(h.cuello,-.06*montado-.12*velocidad+p.cabezaX*.4,0,0);
    mezcla(h.cabeza,p.cabezaX*.6-p.torsoX*.35-.1*velocidad+.01*resp,-p.torsoY*.6+.09*Math.sin(t*.55)*quieto,.025*Math.sin(t*.8)*quieto-p.torsoZ*lado*.4);
    const dobla=Math.acos(Math.max(.6,1-p.baja/.9));
    for(const [l,s] of [['I',1],['D',-1]]){
      const andar=s*onda*ritmo,eleva=Math.max(0,s*Math.cos(paso))*ritmo;
      mezcla(h['muslo'+l],andar*(.5+.28*carrera)-montado*1.05-salto*(s>0?.62:.1)-dobla-.12*alerta*s,0,s*(.02+.24*montado+.06*alerta));
      mezcla(h['rodilla'+l],eleva*(.75+.75*carrera)+montado*1.42+salto*(s>0?.95:.45)+dobla*2+.08*ritmo);
      mezcla(h['pie'+l],-andar*.28-dobla+.3*montado+.35*salto);
      mezcla(h['dedos'+l],0,0,l==='D'?1.15:-.18-.9*montado);
    }
    mezcla(h.brazoD,p.bDx,p.bDy,p.bDz);mezcla(h.codoD,p.cDx,0,0);mezcla(h.manoD,p.mDx,p.mDy,0);
    mezcla(h.brazoI,p.bIx,0,p.bIz);mezcla(h.codoI,p.cIx,0,0);
    capa.mover(t,ritmo,montado,velocidad);
    gesticular(dt);
  }
  return {raiz,punta,animar,vestir,expresar,aspecto,
    lanzar(i=0){hacer(porHechizo[i],i===3?'serio':'esfuerzo');},
    herir(){hacer('golpe','miedo');},
    esquivar(sentido){hacer('esquivar','esfuerzo',sentido);},
    saludar(){hacer('saludo','calma');},
    acariciar(){hacer('caricia','alegria');},
    guardia(si){enGuardia=si;},
    sentar(y){asiento=y;},
    get brillo(){return opciones.varita.brillos[aspecto.varita];}
  };
}
