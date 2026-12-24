import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// El frente del modelo apunta a +Z. Los pivotes están en los ejes de cada articulación.
export function crearAutomata() {
  const raiz = new T.Group();
  raiz.name = 'QWERTY · Autómata 03';
  const acabado = (color, metalness, roughness) => new T.MeshStandardMaterial({ color, metalness, roughness });
  const marfil = acabado(0xffebca,.18,.39), borde = acabado(0xc3b7a5,.4,.44);
  const grafito = acabado(0x262934,.48,.43), goma = acabado(0x131722,.1,.6);
  const titanio = acabado(0x707781,.74,.29), oro = acabado(0xffa506,.28,.33);
  const cristal = acabado(0x06101b,.28,.23);
  cristal.envMapIntensity=.24;
  const neon = new T.MeshBasicMaterial({color:0x64ffdb});
  const azul = new T.MeshBasicMaterial({color:0x17e3ff});
  function montar(padre, objeto, x,y,z) {
    objeto.position.set(x,y,z);
    padre.add(objeto);
    return objeto;
  }
  const grupo = (p,x,y,z) => montar(p,new T.Group(),x,y,z);
  const pieza = (p,geo,mat,x,y,z) => montar(p,new T.Mesh(geo,mat),x,y,z);
  function caja(p,m,x,y,z,w,h,d,r=.018) {
    return pieza(p,new RoundedBoxGeometry(w,h,d,2,r),m,x,y,z);
  }
  function disco(p,m,x,y,z,r,h,eje='y',rBase=r) {
    const o=pieza(p,new T.CylinderGeometry(r,rBase,h,24),m,x,y,z);
    if(eje==='x') o.rotation.z=Math.PI/2;
    if(eje==='z') o.rotation.x=Math.PI/2;
    return o;
  }
  function eje(p,s,r,l) {
    disco(p,goma,0,0,0,r,l,'x');
    disco(p,titanio,s*l*.5,0,0,r*.73,.025,'x');
    disco(p,grafito,s*(l*.5+.015),0,0,r*.45,.016,'x');
  }
  const pelvis=grupo(raiz,0,1.61,0);
  caja(pelvis,marfil,0,0,0,.61,.29,.38,.095);
  caja(pelvis,grafito,0,.07,.16,.4,.11,.09,.035);
  const torso=grupo(pelvis,0,.11,0);
  disco(torso,grafito,0,.16,0,.15,.37);
  for(const y of [.07,.16,.25]) disco(torso,titanio,0,y,0,.16,.032);
  caja(torso,grafito,0,.5,0,.7,.49,.52,.13);
  const coraza=caja(torso,marfil,0,.615,0,.96,.61,.62,.16);
  const verts=coraza.geometry.attributes.position;
  for(let i=0;i<verts.count;i++) verts.setX(i,verts.getX(i)*(.93+verts.getY(i)*.32));
  coraza.geometry.computeVertexNormals();
  caja(torso,grafito,0,.32,.239,.38,.11,.105,.04);
  caja(torso,azul,0,.32,.296,.235,.045,.02);
  // Las medidas incluyen los márgenes transparentes de cada PNG original.
  let emblema;
  const texturas=new T.TextureLoader();
  function insignia(archivo,ancho,lado){
    const mapa=texturas.load(new URL('../../assets/'+archivo,import.meta.url).href);
    mapa.colorSpace=T.SRGBColorSpace;
    mapa.anisotropy=4;
    const tinta=new T.MeshStandardMaterial({map:mapa,transparent:true,depthWrite:false,roughness:.92});
    const marca=pieza(torso,new T.PlaneGeometry(ancho,ancho),tinta,0,.615,lado*.313);
    if(lado>0){emblema=tinta;tinta.emissiveMap=mapa;}
    if(lado<0) marca.rotation.y=Math.PI;
  }
  insignia('qwerty-icono-negro.png',.69,1);
  insignia('icono-ib-negro-sin-fondo.png',.226,-1);
  caja(torso,oro,-.285,.49,.303,.056,.116,.024).rotation.z=.28;
  disco(torso,goma,0,.982,0,.127,.23);
  disco(torso,titanio,0,.965,0,.14,.035);
  const cabeza=grupo(torso,0,1.064,0);
  caja(cabeza,marfil,0,.331,0,1.13,.71,.72,.27);
  caja(cabeza,borde,0,.325,.206,1.052,.617,.348,.174);
  caja(cabeza,cristal,0,.327,.235,1.006,.57,.337,.165);
  caja(cabeza,oro,0,.681,.052,.133,.025,.18,.012);
  caja(cabeza,grafito,0,.29,-.35,.46,.14,.035);
  for(let i=-2;i<=2;i++) caja(cabeza,titanio,i*.073,.29,-.372,.032,.085,.012);
  const ojos=[], extremidades=[], dedos=[], garras=[], chorros=[];
  const modulos={bateria:grupo(torso,0,.33,-.31),motor:grupo(torso,0,0,0)};
  modulos.blindaje=grupo(torso,0,0,0);
  modulos.refuerzo=grupo(torso,0,0,0);
  caja(modulos.bateria,grafito,0,0,0,.51,.17,.22,.04);
  for(let i=-2;i<=2;i++) caja(modulos.bateria,neon,i*.08,0,-.115,.053,.089,.01);
  const puntas=[];
  for(const s of [-1,1]){
    const ojo=grupo(cabeza,s*.205,.34,.41);
    caja(ojo,neon,0,0,0,.105,.245,.05,.05);
    ojos.push(ojo);
    disco(cabeza,borde,s*.548,.31,0,.194,.098,'x');
    disco(cabeza,grafito,s*.6,.31,0,.155,.053,'x');
    disco(cabeza,azul,s*.63,.31,0,.103,.022,'x');
    disco(cabeza,titanio,s*.646,.31,0,.066,.019,'x');
    const motor=grupo(torso,s*.426,.73,-.34);
    motor.rotation.z=-s*.34;
    disco(motor,grafito,0,0,0,.142,.661);
    disco(motor,marfil,0,.025,0,.162,.347);
    disco(motor,azul,0,.22,0,.145,.075);
    disco(motor,titanio,0,-.26,0,.14,.093,'y',.173);
    const jet=disco(motor,azul,0,-.48,0,.105,.36,'y',.012);
    const estela=new T.Points(new T.BufferGeometry(),new T.PointsMaterial({
      color:0x14cdea,size:.043,transparent:true,depthWrite:false
    }));
    estela.geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(54),3));
    estela.frustumCulled=false;motor.add(estela);
    chorros.push({jet,estela});
    const extra=disco(modulos.motor,oro,s*.515,.97,-.34,.162,.095);
    extra.rotation.z=-s*.34;

    caja(modulos.refuerzo,titanio,s*.47,.55,-.18,.16,.47,.33,.05);
    caja(modulos.blindaje,titanio,s*.56,.91,0,.41,.2,.52,.065);
    caja(modulos.blindaje,neon,s*.56,.93,-.26,.28,.045,.026,.01);
    const hombro=grupo(torso,s*.568,.72,0);
    eje(hombro,s,.156,.24);
    caja(hombro,marfil,s*.046,.022,0,.255,.294,.345,.109);
    disco(hombro,grafito,0,-.29,0,.072,.4);
    disco(hombro,titanio,0,-.328,0,.079,.112);
    const codo=grupo(hombro,0,-.52,0);
    eje(codo,s,.111,.203);
    disco(codo,grafito,0,-.267,0,.069,.42);
    caja(codo,marfil,0,-.258,0,.219,.314,.227,.047);
    disco(codo,titanio,0,-.457,0,.078,.12);
    const muneca=grupo(codo,0,-.536,0);
    puntas.push(grupo(muneca,0,-.24,0));
    if(s===-1){
      modulos.brazo=grupo(codo,0,-.25,0);
      caja(modulos.brazo,oro,0,0,0,.258,.245,.259,.05);
      caja(modulos.brazo,grafito,0,0,.134,.12,.05,.016);
      caja(muneca,oro,0,0,0,.364,.22,.252,.048);
      caja(muneca,grafito,0,-.084,0,.32,.077,.27);
      for(let j=-1;j<=1;j++) caja(muneca,grafito,j*.089,.024,.128,.035,.104,.009).rotation.z=-.45;
      for(const lado of [-1,1]){
        const garra=grupo(muneca,lado*.114,-.09,0);
        disco(garra,grafito,0,0,0,.058,.19,'z');
        caja(garra,oro,0,-.103,0,.095,.224,.139,.024);
        caja(garra,oro,-lado*.031,-.237,0,.083,.14,.126).rotation.z=-lado*.62;
        caja(garra,goma,-lado*.081,-.276,0,.04,.079,.118);
        garras.push({garra,lado});
      }
    } else {
      caja(muneca,grafito,0,-.055,0,.211,.18,.13,.04);
      caja(muneca,marfil,0,-.042,.057,.164,.125,.048);
      for(let j=-1;j<=1;j++){
        const dedo=grupo(muneca,j*.069,-.135,0);
        caja(dedo,titanio,0,-.052,0,.053,.104,.064);
        caja(dedo,grafito,0,-.138,.016,.056,.087,.065).rotation.x=-.38;
        dedos.push(dedo);
      }
      caja(muneca,titanio,-.126,-.096,.031,.07,.15,.078).rotation.z=-.48;
    }

    const cadera=grupo(pelvis,s*.273,0,0);
    eje(cadera,s,.155,.212);
    disco(cadera,grafito,0,-.29,0,.082,.49);
    caja(cadera,marfil,0,-.338,0,.23,.337,.242,.048);
    caja(cadera,oro,0,-.418,.122,.079,.086,.018);
    const rodilla=grupo(cadera,0,-.61,0);
    eje(rodilla,s,.123,.245);
    disco(rodilla,grafito,0,-.35,0,.088,.59);
    caja(rodilla,marfil,0,-.283,0,.264,.38,.292,.054);
    for(let i=0;i<3;i++) caja(rodilla,i===1?grafito:oro,0,-.289-i*.046,.15,.128,.04,.012).rotation.z=.25;
    disco(rodilla,titanio,0,-.542,0,.068,.135);
    const pie=grupo(rodilla,0,-.69,0);
    eje(pie,s,.097,.21);
    caja(pie,goma,0,-.249,.09,.41,.12,.606,.05);
    caja(pie,marfil,0,-.14,.078,.383,.206,.551,.071);
    caja(pie,grafito,0,-.174,.34,.321,.124,.082,.039);
    caja(pie,azul,0,-.17,.383,.175,.04,.016);
    const refuerzo=grupo(rodilla,0,-.21,0);
    caja(refuerzo,grafito,0,0,0,.32,.205,.345,.055);
    caja(refuerzo,azul,0,0,.176,.18,.038,.014);
    const extension=disco(codo,titanio,0,-.53,0,.052,1);
    extremidades.push({muneca,extension,s,refuerzo,cadera,rodilla,pie,hombro,codo});
  }
  const local=new T.Vector3(),abajo=new T.Vector3(0,-1,0),direccion=new T.Quaternion();
  let esfuerzo=0,mirarX=0,mirarY=0;
  let fase=0, marcha=0, cierre=0, pausa=0, golpe=0, antes=0, flex=0, frenada=0;
  let enAire=false, gesto=0;
  function animar(t,dt,vel,aire,pinza,estado={}){
    const {carga,zoom,energia,mejoras={},agachado,esquiva,empuje=0,proyector}=estado;
    for(const [id,g] of Object.entries(modulos)) g.visible=!!mejoras[id];
    pausa=estado.conduce||vel>.12||aire||carga||agachado||pinza||proyector?0:pausa+dt;
    const ciclo=pausa%16;
    const gestoIdle=(inicio,duracion)=>Math.sin(Math.PI*T.MathUtils.clamp((ciclo-inicio)/duracion,0,1));
    const examina=gestoIdle(4,3.8), estira=gestoIdle(10,3.6);
    if(enAire&&!aire) golpe=1;
    if(!enAire&&aire) golpe=.28;
    if(estado.prepara) golpe=.9;
    enAire=aire;
    golpe=Math.max(0,golpe-3.6*dt);
    frenada=Math.max(0,frenada-3*dt,Math.min(1,(antes-vel)*.52));
    antes=vel;
    flex=T.MathUtils.damp(flex,agachado?1:0,14,dt);
    gesto=T.MathUtils.damp(gesto,esquiva?1:0,17,dt);
    marcha=T.MathUtils.damp(marcha,Math.min(1,vel/3),13,dt);
    cierre=T.MathUtils.damp(cierre,pinza||carga?1:0,17,dt);
    fase+=vel*dt*2.56;
    const balance=Math.sin(fase)*marcha;
    const doblar=Math.min(1,flex+golpe*.53+gesto*.45+frenada*.3);
    esfuerzo=T.MathUtils.damp(esfuerzo,Math.min(1,(estado.peso||0)/1.2),9,dt);
    pelvis.position.y=1.61-.09*esfuerzo-.052*marcha*Math.cos(fase)**2-.48*doblar;
    if(estado.conduce) pelvis.position.y=.17;
    torso.rotation.set(-.13*esfuerzo+vel*.026+.28*flex-.22*frenada,balance*.12,.017*Math.sin(t*1.7)+.19*gesto);
    cabeza.rotation.set(.035*Math.sin(t*1.7)-vel*.016+.32*examina-.19*estira-.18*flex,
      .26*Math.sin(t*.83)*(1-marcha)-.52*examina,.067*Math.sin(t*1.32)+.23*examina);
    let yaw=0,pitch=0;
    if(estado.mirada){
      torso.worldToLocal(local.copy(estado.mirada));
      yaw=T.MathUtils.clamp(Math.atan2(local.x,local.z),-.84,.84);
      pitch=T.MathUtils.clamp(Math.atan2(1.39-local.y,Math.hypot(local.x,local.z)),-.48,.66);
    }
    mirarX=T.MathUtils.damp(mirarX,pitch,10,dt);mirarY=T.MathUtils.damp(mirarY,yaw,10,dt);
    cabeza.rotation.x+=mirarX;cabeza.rotation.y+=mirarY;
    emblema.emissive.setHex(energia<21?0xff4800:0xffffff);
    emblema.emissiveIntensity=energia<21?.6+.4*Math.sin(8*t):.08+.45*empuje+.28*esfuerzo;
    const cerca=zoom<.79, alarma=energia<21;
    neon.color.setHex(alarma?0xff9349:0x64ffdb);
    for(const ojo of ojos){
      const lado=Math.sign(ojo.position.x);
      ojo.rotation.z=lado*(alarma?-.41:carga?.24:examina*.18);
      ojo.scale.set(cerca?1.36:1,(1-.94*Math.exp(-((t%4.3-3.4)**2)/.004))*
        (aire||cerca?1.26:carga?.52:1-estira*.73+lado*examina*.27),1);
    }
    for(const {s,cadera,rodilla,pie,hombro,codo,refuerzo,extension,muneca} of extremidades){
      refuerzo.visible=!!mejoras.piernas;
      const flexion=aire?.69:Math.max(0,s*Math.cos(fase))*.91*marcha;
      cadera.rotation.x=(aire?-.38+s*.28:-s*balance*.51-flexion*.45)-doblar*.87;
      rodilla.rotation.x=flexion+doblar*1.74;
      if(!aire&&!estado.conduce&&estado.alturaPie){
        pie.getWorldPosition(local);
        const alto=estado.alturaPie(local.x,local.z);
        const ajuste=T.MathUtils.clamp(alto+.309-local.y,0,.29);
        const flexionExtra=Math.acos(1-ajuste/1.3);
        cadera.rotation.x-=flexionExtra;
        rodilla.rotation.x+=2*flexionExtra;
      }
      pie.rotation.x=-(cadera.rotation.x+rodilla.rotation.x)*.93;
      const construir=estado.construye?.42+.48*Math.sin((estado.impulsoBrazo||0)*Math.PI):0;
      const trabajo=s<0?Math.max(cierre,examina,construir):proyector?1:0;
      hombro.rotation.y=0;
      hombro.rotation.z=s*(.165+.032*Math.sin(t*2)+(aire?.53:0)*(1-trabajo)+estira*1.6);
      hombro.rotation.x=s*balance*.45*(1-trabajo)-.89*trabajo-.31*examina;
      codo.rotation.x=-.16-.35*marcha*(1-trabajo)-.98*trabajo-.59*examina;
      extension.visible=false;muneca.position.y=-.536;
      if(estado.peso&&estado.mirada&&s<0){
        torso.worldToLocal(local.copy(estado.mirada)).sub(hombro.position);
        const alcance=T.MathUtils.clamp(local.length()-estado.radioCarga,.52,3.02);
        const largo=Math.max(0,alcance-1.42);
        const a=.52,b=.90+largo;
        const flexion=Math.acos(T.MathUtils.clamp((alcance**2-a*a-b*b)/(2*a*b),-1,1));
        direccion.setFromUnitVectors(abajo,local.normalize());
        hombro.quaternion.copy(direccion);
        hombro.rotateX(Math.atan2(b*Math.sin(flexion),a+b*Math.cos(flexion)));
        codo.rotation.x=-flexion;
        extension.visible=largo>.005;
        extension.position.y=-.5-largo/2;extension.scale.y=largo+.07;
        muneca.position.y-=largo;
      }
      if(estado.conduce){
        cadera.rotation.x=-1.51;rodilla.rotation.x=1.25;pie.rotation.x=.24;
        hombro.rotation.set(-.93,0,-.18*s);codo.rotation.x=-.87;
      }
    }
    for(const {garra,lado} of garras) garra.rotation.z=lado*(.39-.48*cierre-.18*examina*Math.sin(t*6));
    for(const dedo of dedos) dedo.rotation.x=-.23-.62*cierre-.09*Math.sin(t*2);
    for(const {jet,estela} of chorros) {
      estela.visible=empuje>.05;
      if(estela.visible){
        const puntos=estela.geometry.attributes.position;
        estela.material.opacity=.78*empuje;
        for(let i=0;i<puntos.count;i++){
          const u=(t*2.4+i*.618)%1,r=.035+u*.14;
          puntos.setXYZ(i,r*Math.cos(4*i),-.36-u*empuje*1.26,r*Math.sin(4*i));
        }
        puntos.needsUpdate=true;
      }
      jet.visible=empuje>.05;
      jet.scale.y=empuje*(1.36+.1*Math.sin(t*51));
      jet.position.y=-.31-.18*jet.scale.y;
    }
  }
  return {raiz,animar,puntas,pintar(color,brillo){
    marfil.color.setHex(color);
    marfil.roughness=brillo?.2:.54;
    marfil.metalness=brillo?.46:.16;
  }};
}
