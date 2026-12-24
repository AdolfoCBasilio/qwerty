import * as T from 'three';
import {cargarEspecie,ejemplar,amortiguar} from './esqueletos.js';
import {crearVarita,desechar,largo} from './varitas.js';
import {opciones} from './aspecto.js';
import {gestos,porHechizo,mezclarPose,expresiones} from './poses.js';

// Faldones del abrigo. Nacen en la cadera, se abren al frente y el viento los lleva hacia atrás.
function crearAbrigo(padre){
  const tela=new T.PlaneGeometry(1,1,44,18);
  const pos=tela.attributes.position,uv=tela.attributes.uv;
  pos.setUsage(T.DynamicDrawUsage);
  const lienzo=document.createElement('canvas');
  lienzo.width=1024;lienzo.height=512;
  const c=lienzo.getContext('2d');
  function pintar(fondo,ribete){
    c.fillStyle=fondo;c.fillRect(0,0,1024,512);
    // Trama, costuras y desgaste cerca del ruedo.
    for(let i=0;i<9000;i++){
      c.fillStyle=i%2?'#ffffff':'#000000';c.globalAlpha=.022+.03*Math.random();
      c.fillRect(Math.random()*1024,Math.random()*512,1+Math.random()*2,3+Math.random()*16);
    }
    c.globalAlpha=.3;c.strokeStyle='#000';c.lineWidth=3;
    for(const x of [250,512,774]){c.beginPath();c.moveTo(x,0);c.lineTo(x,512);c.stroke();}
    c.globalAlpha=1;
    c.fillStyle=ribete;
    c.fillRect(0,488,1024,24);c.fillRect(0,0,13,512);c.fillRect(1011,0,13,512);
    c.globalAlpha=.75;c.fillRect(0,474,1024,5);
    c.globalAlpha=.25;c.fillStyle='#000';
    for(let x=0;x<1024;x+=9)c.fillRect(x,488,3,24);
    c.globalAlpha=1;
  }
  const map=new T.CanvasTexture(lienzo);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const frente=sinQuemar(new T.MeshStandardMaterial({map,side:T.FrontSide,roughness:.9})),
    reverso=sinQuemar(new T.MeshStandardMaterial({side:T.BackSide,roughness:.9}));
  for(const material of [frente,reverso]){
    const m=new T.Mesh(tela,material);m.frustumCulled=false;padre.add(m);
  }
  return {tenir(fondo,ribete){pintar(fondo,ribete);map.needsUpdate=true;reverso.color.set(fondo).multiplyScalar(.55);},mover(t,marcha,vuelo,viento){
    const abre=2.72-.95*vuelo;
    for(let i=0;i<pos.count;i++){
      const u=uv.getX(i)*2-1,v=1-uv.getY(i),a=Math.PI+u*abre;
      const pliegue=Math.cos(u*17+.6*Math.sin(t*1.7+v))*.02*v;
      const onda=Math.sin(t*(2.4+3*marcha+7*viento)-v*(4+5*viento)+u*2.6)*v*(.008+.02*marcha+.022*vuelo+.045*viento);
      const aleteo=Math.sin(t*(9+7*viento)-v*8+u*5)*v*v*.035*viento;
      // Corte recto con abertura trasera: al andar cada mitad sigue su lado.
      const r=.166+v*(.062+.06*marcha+.1*vuelo)+pliegue*1.3;
      const raja=Math.exp(-((u/.05)**2))*Math.max(0,v-.35);
      let x=Math.sin(a)*r*1.06,z=Math.cos(a)*r*.86+raja*.1,y=.055;
      // De colgar recto a tenderse hacia atrás.
      const caida=Math.min(1.42,.05+.16*marcha+.42*vuelo+.86*viento)*(.35+.65*Math.max(0,-Math.cos(a)));
      const largo=.65*v,curva=caida*(.45+.55*v);
      y-=largo*Math.cos(curva);z-=largo*Math.sin(curva);
      y+=onda+aleteo;x+=onda*.7;z+=onda*.5;
      // En vuelo descansa sobre las cerdas y cae a los lados.
      if(vuelo>.02){
        const lomo=-.045-Math.max(0,Math.abs(x)-.09)*2.6;
        if(z<-.12&&y<lomo)y+=(lomo-y)*vuelo*Math.max(0,1-Math.max(0,Math.abs(x)-.1)*6);
        x+=Math.sign(u)*.05*v*vuelo*(1-viento*.5);
      }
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
  const abrigo=crearAbrigo(h.cadera);
  // El abrigo largo sustituye al faldón corto del modelo.
  mallas.Faldon.visible=mallas.FaldonBorde.visible=false;
  // Proporción adulta: cabeza y ojos más pequeños que en el modelo de caricatura.
  h.cabeza.scale.setScalar(.84);
  for(const n of ['ojoI','ojoD','parpadoI','parpadoD'])h[n].scale.setScalar(.82);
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
    for(const n of ['Piel','Parpado'])material[n].color.set(color('piel')).multiplyScalar(.84);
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
    abrigo.tenir('#'+new T.Color(tela).multiplyScalar(.62).getHexString(),ribete);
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
  const cadera=h.cadera.position.y,suelto=cuerpo.position.y;
  let viento=0,inclina=0;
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
    // En la escoba ambas manos buscan el palo, sea cual sea la inclinación del cuerpo.
    viento=T.MathUtils.damp(viento,velocidad*montado,3.5,dt);
    inclina=T.MathUtils.damp(inclina,montado*(.34+.62*velocidad-.3*freno),5,dt);
    if(montado>.01){
      const espalda=inclina*.62+.2*montado,hy=.43*Math.cos(espalda+inclina*.38),hz=.43*Math.sin(espalda+inclina*.38);
      const ty=-.155-.05*velocidad-hy,tz=.5+.12*velocidad-hz,d=Math.min(.485,Math.hypot(ty,tz,.13)),A=.256,B=.235;
      const codo=Math.PI-Math.acos(T.MathUtils.clamp((A*A+B*B-d*d)/(2*A*B),-1,1));
      const hombro=Math.atan2(tz,-ty)-Math.acos(T.MathUtils.clamp((A*A+d*d-B*B)/(2*A*d),-1,1));
      const x=-hombro-(espalda+inclina*.38),k=montado;
      p.bDx+=(x-p.bDx)*k;p.bIx+=(x-p.bIx)*k;p.cDx+=(-codo-p.cDx)*k;p.cIx+=(-codo-p.cIx)*k;
      p.bDz+=(.3-p.bDz)*k;p.bIz+=(-.3-p.bIz)*k;p.mDx+=(.5-p.mDx)*k;
      p.torsoX+=(espalda-p.torsoX)*k;
    }
    if(gesto){
      avance+=dt/gesto.dura;
      if(avance>=1)gesto=null;else p=mezclarPose(p,gesto,avance);
    }
    const resp=Math.sin(t*1.9);
    p.baja+=.14*impacto;
    h.cadera.position.y=cadera-p.baja+ritmo*.03*Math.abs(Math.cos(paso))-.012+asiento;
    cuerpo.position.y=suelto+.035*montado*Math.sin(t*1.5);
    mezcla(h.cadera,inclina*.38+.1*impacto+.05*ritmo,-.07*onda*ritmo,.025*onda*ritmo);
    mezcla(h.torso,p.torsoX*.5+.006*resp,p.torsoY*.5,p.torsoZ*lado*.5);
    mezcla(h.pecho,p.torsoX*.5+.012*resp,p.torsoY*.5,p.torsoZ*lado*.5);
    mezcla(h.cuello,-.42*inclina+p.cabezaX*.4,0,0);
    mezcla(h.cabeza,p.cabezaX*.6-p.torsoX*.35-.35*inclina+.01*resp,-p.torsoY*.6+.09*Math.sin(t*.55)*quieto,.025*Math.sin(t*.8)*quieto-p.torsoZ*lado*.4);
    const dobla=Math.acos(Math.max(.6,1-p.baja/.9));
    for(const [l,s] of [['I',1],['D',-1]]){
      const andar=s*onda*ritmo,eleva=Math.max(0,s*Math.cos(paso))*ritmo;
      mezcla(h['muslo'+l],andar*(.5+.28*carrera)-montado*(1.02-.3*velocidad+inclina*.38)-salto*(s>0?.62:.1)-dobla-.12*alerta*s,0,s*(.02+(.2-.06*velocidad)*montado+.06*alerta));
      mezcla(h['rodilla'+l],eleva*(.75+.75*carrera)+montado*(1.32+.28*velocidad)+salto*(s>0?.95:.45)+dobla*2+.08*ritmo);
      mezcla(h['pie'+l],-andar*.28-dobla+.75*montado+.35*salto);
      mezcla(h['dedos'+l],0,0,l==='D'?1.15:-.18-.9*montado);
    }
    mezcla(h.brazoD,p.bDx,p.bDy,p.bDz);mezcla(h.codoD,p.cDx,0,0);mezcla(h.manoD,p.mDx,p.mDy,0);
    mezcla(h.brazoI,p.bIx,0,p.bIz);mezcla(h.codoI,p.cIx,0,0);
    abrigo.mover(t,ritmo,montado,viento);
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
