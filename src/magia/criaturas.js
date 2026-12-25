import * as T from 'three';
import {cargarEspecie,ejemplar,amortiguar,girarHacia} from './esqueletos.js';
import {acabado} from './acabados.js';
import * as andar from './andares.js';
import {crearDragon} from './dragon.js';
import {destello} from './guardian.js';
import {encarnar} from './fantasmas.js';
import {posar} from './gente.js';
import {suelo,agua} from './terreno.js';
import {ocupado} from './reglas.js';
import {claveCriaturas,habitantes,secretos,todos,cartas,validarCriaturas,misionActiva,esperaCarta,
  siguienteSecreto,cofreCercano,acercarse,conductaArana} from './bestiario.js';

const V=T.Vector3,azar=(a,b)=>a+Math.random()*(b-a);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

export function crearCriaturas({escena,p,piloto,muros,audio,movil,informar,mostrar,mago,marcarDestino,cambio,magia}){
  let estado;
  try{estado=validarCriaturas(JSON.parse(localStorage.getItem(claveCriaturas)));}catch{estado=validarCriaturas();}
  function guardar(){try{localStorage.setItem(claveCriaturas,JSON.stringify(estado));}catch{}cambio?.();}
  function anotar(cambios){
    const antes=misionActiva(estado);
    Object.assign(estado,cambios);guardar();
    if(antes&&antes.lista(estado)){
      audio.encantar(3);mago.expresar('alegria',2.5);
      setTimeout(()=>informar('✉️ Misión cumplida · '+antes.titulo),1500);
    }
  }

  // --- Piezas compartidas
  const lienzo=document.createElement('canvas');lienzo.width=lienzo.height=64;
  const c=lienzo.getContext('2d'),grad=c.createRadialGradient(32,32,4,32,32,32);
  grad.addColorStop(0,'#0c0818');grad.addColorStop(.55,'#0c0818aa');grad.addColorStop(1,'#0c081800');
  c.fillStyle=grad;c.fillRect(0,0,64,64);
  const manchaMapa=new T.CanvasTexture(lienzo),disco=new T.PlaneGeometry(2,2).rotateX(-Math.PI/2);
  function mancha(r,opacidad=.45){
    const m=new T.Mesh(disco,new T.MeshBasicMaterial({map:manchaMapa,transparent:true,opacity:opacidad,depthWrite:false}));
    m.scale.setScalar(r);escena.add(m);return m;
  }
  const lista=[];
  function criar(especie,nombre,x,z,{escala=1,radio=.8,sombra=true,vista=movil?62:105,altura=1,esfera=3,modelo=especie}={}){
    const o={especie,nombre,pos:new V(x,0,z),giro:azar(0,6),meta:null,espera:azar(0,3),vel:0,paso:azar(0,6),marcha:0,t:azar(0,20),
      marca:[nombre,x,z],vista,escala,modo:'ronda',susto:0,pausa:0,casa:new V(x,0,z)};
    o.pos.y=suelo(x,z);
    if(sombra)o.sombra=mancha(radio);
    lista.push(o);
    cargarEspecie(modelo).then(m=>{
      Object.assign(o,ejemplar(m,esfera,altura));
      o.raiz.scale.setScalar(escala);escena.add(o.raiz);o.alCargar?.();
    }).catch(e=>console.warn('Sin '+especie,e));
    return o;
  }
  // Camina hacia la meta y elige otra si topa con un muro.
  function caminar(o,dt,rapidez,vuelta=4){
    let v=0;
    if(o.meta){
      const d=dist(o.pos,o.meta);
      if(d<.35)o.meta=null;
      else{
        const rumbo=Math.atan2(o.meta.x-o.pos.x,o.meta.z-o.pos.z);
        o.giro=girarHacia(o.giro,rumbo,vuelta*dt);
        v=rapidez*Math.max(.15,Math.cos(rumbo-o.giro));
        const n={x:o.pos.x+Math.sin(o.giro)*v*dt,y:o.pos.y+.15,z:o.pos.z+Math.cos(o.giro)*v*dt};
        const piso=suelo(n.x,n.z);
        if(ocupado(n,muros)||piso<-1){o.meta=null;v=0;o.giro+=dt*2;}
        else{o.pos.x=n.x;o.pos.z=n.z;}
      }
    }
    o.vel=amortiguar(o.vel,v,8,dt);
    o.pos.y=amortiguar(o.pos.y,suelo(o.pos.x,o.pos.z),10,dt);
  }
  function pasear(o,dt,radio,rapidez){
    if(!o.meta){
      o.espera-=dt;
      if(o.espera<0){
        o.espera=azar(2,6);const a=azar(0,6.28),r=azar(1,radio);
        o.meta=new V(o.casa.x+Math.sin(a)*r,0,o.casa.z+Math.cos(a)*r);
      }
    }
    caminar(o,dt,rapidez);
  }
  const mirarA=(o,q,dt,k=3)=>{o.giro=girarHacia(o.giro,Math.atan2(q.x-o.pos.x,q.z-o.pos.z),k*dt);};
  function colocar(o){
    o.raiz.position.copy(o.pos);o.raiz.rotation.y=o.giro;
    o.marca[1]=o.pos.x;o.marca[2]=o.pos.z;
    if(o.sombra)o.sombra.position.set(o.pos.x,Math.max(agua,suelo(o.pos.x,o.pos.z))+.045,o.pos.z);
  }

  // --- Quién vive aquí
  const porte=1.32;
  const cefiro=criar('hipogrifo','Céfiro, el hipogrifo',habitantes.hipogrifo.x,habitantes.hipogrifo.z,{escala:porte,radio:2.3,altura:1.8,esfera:8});
  Object.assign(cefiro,{abre:0,venia:0,encabrita:0,aleteo:0,vuela:0,cargado:false});
  cefiro.alCargar=()=>{cefiro.mallas.Silla.visible=estado.vinculo===2;};
  const aranas=habitantes.aranas.lugares.slice(0,movil?2:3).map(([x,z],i)=>criar('arana','Araña de luna',x,z,{escala:1.15+.18*i,radio:1.7}));
  const centauros=habitantes.centauros.lugares.map(([x,z],i)=>criar('centauro',i?'Sauco, centauro':'Arce, centauro',x,z,{radio:1.2,altura:1.4}));
  // Una sola flecha en vuelo: nace en el arco del guardián y ahuyenta a la araña al llegar.
  const flecha=new T.Mesh(new T.CylinderGeometry(.012,.012,.85,5).rotateX(Math.PI/2),new T.MeshStandardMaterial({color:'#c9b48a',roughness:.6}));
  flecha.visible=false;escena.add(flecha);
  const vuelo={presa:null,de:new T.Vector3(),a:new T.Vector3(),u:0};
  function flechar(o,presa){
    if(vuelo.presa||!o.h)return;
    o.h.flecha.getWorldPosition(vuelo.de);vuelo.presa=presa;vuelo.quien=o.pos;vuelo.u=0;o.tiro=.9;flecha.visible=true;
  }
  function volarFlecha(dt){
    if(!vuelo.presa)return;
    vuelo.a.copy(vuelo.presa.pos);vuelo.a.y+=.7;
    vuelo.u+=dt*28/Math.max(2,vuelo.de.distanceTo(vuelo.a));
    flecha.position.lerpVectors(vuelo.de,vuelo.a,Math.min(1,vuelo.u));flecha.lookAt(vuelo.a);
    if(vuelo.u>=1){vuelo.presa.susto=5;vuelo.presa.meta=null;vuelo.presa.amenazador=vuelo.quien;vuelo.presa=null;flecha.visible=false;}
  }
  centauros[1].alCargar=()=>{
    for(const o of Object.values(centauros[1].mallas)){const tono={Pelaje:'#86705f',Crin:'#8a7466',Piel:'#d9b79d'}[o.material.name];if(tono)o.material=acabado(o.material.name,tono)??o.material;}
  };
  const fogones=habitantes.fogoncillos.lugares.map(([x,z],i)=>criar('fogoncillo',i?'Nuez, fogoncillo':'Tizo, fogoncillo',x,z,{escala:1.15,radio:.38,vista:45,altura:.4}));
  const rutas=[
    [[-16,11],[-9,-2],[0,-13],[9,-2],[16,11],[0,17]],
    [[-19,-14],[-6,-22],[13,-14],[22,2],[8,8],[-12,4]]
  ].map(r=>new T.CatmullRomCurve3(r.map(([x,z])=>new V(x,.35,z)),true));
  const fantasmas=rutas.map((ruta,i)=>Object.assign(criar('fantasma',i?'Don Eco, fantasma':'Nébula, fantasma',...[ruta.points[0].x,ruta.points[0].z],{sombra:false,vista:70,modelo:'gente/'+(i?'caballero':'dama')}),{ruta,u:i*.4,habla:0}));
  fantasmas.forEach((f,i)=>f.alCargar=()=>{f.espectro=encarnar(f,i);});
  const perchas=[[8,13.05,0],[-6,13.05,0]];
  const lechuzas=perchas.map(([x,y,z],i)=>{
    const o=criar('lechuza','Lechuza',x,z,{escala:1.7,sombra:false,vista:62,altura:.3});
    o.pos.y=y;o.percha=new V(x,y,z);o.turno=azar(12,30)+i*9;o.u=0;return o;
  });
  const correo=criar('lechuza','Lechuza mensajera',-20,40,{escala:1.9,radio:.35,vista:130,altura:.3});
  Object.assign(correo,{modo:'lejos',espera:14,abre:1});correo.pos.y=40;
  // --- Cofres
  const madera=new T.MeshStandardMaterial({color:'#6b4328',roughness:.75}),oro=new T.MeshStandardMaterial({color:'#e8b54f',metalness:.6,roughness:.3});
  const cofres=secretos.map(s=>{
    const g=new T.Group(),caja=(w,h,d,x,y,z,m,padre=g)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);padre.add(o);return o;};
    caja(.8,.4,.52,0,.2,0,madera);
    for(const x of [-.34,.34])caja(.07,.43,.55,x,.21,0,oro);
    const tapa=new T.Group();tapa.position.set(0,.4,-.26);g.add(tapa);
    const lomo=new T.Mesh(new T.CylinderGeometry(.26,.26,.8,14,1,false,0,Math.PI).rotateZ(Math.PI/2).rotateX(-Math.PI/2),madera);
    lomo.position.z=.26;tapa.add(lomo);
    caja(.13,.16,.05,0,0,.53,oro,tapa);
    const estrella=new T.Mesh(new T.OctahedronGeometry(.16),new T.MeshBasicMaterial({color:'#fff0b0'}));
    estrella.scale.y=1.5;estrella.position.y=1;g.add(estrella);estrella.add(destello(0xffd56b,1.7));
    g.position.set(s.x,Math.max(suelo(s.x,s.z),agua),s.z);escena.add(g);
    return {g,tapa,estrella};
  });

  // --- Hechizos dirigidos
  const rayos=[],esfera=new T.SphereGeometry(.09,10,8);
  function disparar(destino,alLlegar){
    const color=new T.Color(mago.brillo),m=new T.Mesh(esfera,new T.MeshBasicMaterial({color}));
    m.add(destello(color,1.5));
    const estela=Array.from({length:7},(_,i)=>{const d=destello(color,.62-i*.075);d.material.opacity=.7-i*.09;escena.add(d);return d;});
    mago.punta.getWorldPosition(m.position);
    for(const d of estela)d.position.copy(m.position);
    escena.add(m);rayos.push({m,estela,destino,alLlegar,vida:0});
  }
  function moverRayos(dt){
    for(let i=rayos.length-1;i>=0;i--){
      const r=rayos[i],q=r.destino();
      r.vida+=dt;
      if(dt)magia?.rastro(r.m.position,r.m.material.color);
      for(let j=r.estela.length-1;j>0;j--)r.estela[j].position.lerp(r.estela[j-1].position,1-Math.exp(-34*dt));
      r.estela[0].position.copy(r.m.position);
      const d=q.distanceTo(r.m.position),v=30*dt;
      if(d<=v||r.vida>2){
        if(r.vida<=2){r.alLlegar();magia?.impacto(q,r.m.material.color);}
        for(const o of [r.m,...r.estela]){escena.remove(o);o.material.map?.dispose();o.material.dispose();}
        rayos.splice(i,1);
      }else r.m.position.addScaledVector(q.clone().sub(r.m.position),v/d);
    }
  }
  const dir=new V(),hacia=new V();
  function apuntada(candidatas,alcance){
    dir.set(-Math.sin(piloto.vista.giro),0,-Math.cos(piloto.vista.giro));
    let mejor=null,nota=.8;
    for(const o of candidatas){
      hacia.copy(o.pos).sub(p);
      const d=hacia.length();hacia.y=0;hacia.normalize();
      const n=dir.dot(hacia)+(d<4?.12:0);
      if(o.raiz&&d<alcance&&n>nota){mejor=o;nota=n;}
    }
    return mejor;
  }
  let protegido=0;
  function hechizo(i,fijo=true){
    if(i===3){
      protegido=5;
      for(const a of aranas)if(dist(a.pos,p)<16)a.susto=7;
      return false;
    }
    const a=apuntada(aranas.filter(o=>o.susto<=0),17);
    if(a){
      disparar(()=>a.pos.clone().setY(a.pos.y+.8),()=>{
        a.susto=8;a.meta=null;audio.chillido();
        anotar({aranas:Math.min(999,estado.aranas+1)});
        informar('Araña ahuyentada'+(misionActiva(estado)?.destino==='arana'?' · '+Math.min(3,estado.aranas)+' de 3':''));
      });
      return true;
    }
    const lomo=dragon.apuntado(p,piloto.vista.giro);
    if(lomo){disparar(()=>lomo,()=>dragon.molestar());return true;}
    const amigo=apuntada(centauros,9);
    if(amigo&&fijo){informar(amigo.nombre.split(',')[0]+': «Baja la varita. Aquí somos aliados»');amigo.pausa=3;return true;}
    return false;
  }

  // --- Conversaciones
  function abrirCarta(){
    const n=estado.cartas,carta=cartas[n];
    if(!carta)return;
    anotar({cartas:n+1});
    correo.modo='parte';correo.espera=45;audio.encantar(1);
    const hecha=carta.lista(estado);
    mostrar('✉️ '+carta.titulo,carta.texto,[
      hecha?['Ya lo hice',()=>{}]:['Marcar en el mapa',()=>marcarDestino(meta(carta.destino))]
    ],'De: '+carta.remite);
  }
  function meta(destino){
    if(destino==='hipogrifo')return cefiro.marca;
    if(destino==='centauro')return centauros[0].marca;
    if(destino==='arana')return aranas[0].marca;
    const i=secretos.findIndex((_,k)=>estado.pistas&1<<k&&!(estado.secretos&1<<k));
    return i>=0?[secretos[i].nombre,secretos[i].x,secretos[i].z]:fantasmas[0].marca;
  }
  function escuchar(f){
    f.habla=1;f.pausa=6;audio.susurro();
    const i=siguienteSecreto(estado),nombre=f.nombre.split(',')[0];
    if(i<0){
      const k=secretos.findIndex((_,j)=>!(estado.secretos&1<<j));
      return k<0?mostrar(nombre,'Ya encontraste las tres estrellas. Los muros guardan silencio, por ahora.',[])
        :mostrar(nombre,'«'+secretos[k].pista+'»',[['Marcar en el mapa',()=>marcarDestino([secretos[k].nombre,secretos[k].x,secretos[k].z])]]);
    }
    anotar({pistas:estado.pistas|1<<i});
    mostrar(nombre+' susurra un secreto','«'+secretos[i].pista+'»',[['Marcar en el mapa',()=>marcarDestino([secretos[i].nombre,secretos[i].x,secretos[i].z])]]);
  }
  function abrirCofre(i){
    anotar({secretos:estado.secretos|1<<i});audio.encantar(3);
    const n=secretos.filter((_,k)=>estado.secretos&1<<k).length;
    informar(estado.secretos===todos?'⭐ ¡Tres estrellas! Varita «Estrella fugaz» desbloqueada':'⭐ Estrella '+n+' de 3');
  }
  function hablarCentauro(o){
    o.pausa=6;o.saludo=1;
    anotar({centauro:1});
    mostrar(o.nombre.split(',')[0]+', guardián del bosque',aranas.some(a=>dist(a.pos,o.pos)<24)
      ?'Mantente en el sendero: las arañas de luna cazan entre los árboles. Si se acercan, apunta y lanza cualquier hechizo. Yo cubro tu espalda.'
      :'El bosque está en calma. Umbraz duerme en el prado del sur. No lo toques con tu magia ni vueles por las orillas del mapa. Si despierta, corre al castillo.',[]);
  }
  let guia=null;
  function pedirAyuda(o){
    const m=misionActiva(estado);
    o.saluda=2.2;audio.encantar(0);
    if(!m)return informar(o.nombre.split(',')[0]+': «Espera a la lechuza. Traerá una carta para ti»');
    marcarDestino(meta(m.destino));guia=o;o.sigue=50;
    informar(o.nombre.split(',')[0]+' te acompaña · '+m.objetivo);
  }
  function tratarCefiro(accion){
    if(accion==='saludar'){
      mago.saludar();cefiro.modo='responde';cefiro.pausa=3.4;
      informar('Mantén la calma…');
    }else if(accion==='acariciar'){
      mago.acariciar();cefiro.pausa=2.5;audio.encantar(3);
      anotar({vinculo:2});
      if(cefiro.mallas)cefiro.mallas.Silla.visible=true;
      informar('💙 Céfiro confía en ti · Ya puedes montarlo');
    }
  }

  // --- Cada especie, cuadro a cuadro
  let accion=null,empuje=new V(),enfriar=0,peligro=0,llamado=false;
  const dragon=crearDragon({escena,p,audio,muros,mancha,informar,alFuego(x,z){
    if(enfriar>0)return;
    enfriar=2.2;empuje.set(x*26,-2,z*26);mago.herir();informar('🔥 ¡Te alcanzó el fuego! Refúgiate en el castillo');
  },alMorder(x,z){
    empuje.set(x*30,0,z*30);mago.herir();informar('🐉 ¡Te alcanzó! Corre hacia el castillo');
  }});
  const asiento=.90+1.64*(porte-1);
  function hipogrifo(o,dt,t,ctx){
    let planeo=0,picado=0,galope=1,abre=0,venia=0,encabrita=0,fuerza=.6,ritmo=7,vuela=0,mirar=0;
    if(o.modo==='montado'){
      o.pos.copy(p);o.giro=mago.raiz.rotation.y;
      const v=ctx.rapidez;
      if(dt)o.sube=amortiguar(o.sube??0,(p.y-(o.antesY??p.y))/dt,4,dt);
      o.antesY=p.y;o.crucero=((o.crucero??0)+dt)%6.4;
      abre=1;vuela=1;
      // Aletazos lentos y enormes para subir o arrancar; en crucero alterna con planeos y al bajar recoge las alas.
      picado=Math.max(0,Math.min(1,(-o.sube-3)/7));
      planeo=v>7&&o.sube<1.5&&(o.crucero>3.8||picado>.2)?1:0;
      fuerza=planeo?.07:o.sube>1.5?.95:.8;ritmo=planeo?2.6:o.sube>1.5?6.6:5.4;galope=planeo?.25:1;
      const s=Math.sin(o.aleteo);
      o.raiz.rotation.order='YXZ';
      o.raiz.rotation.z=mago.raiz.rotation.z*1.5;
      o.aleteo+=dt*ritmo;
      if(!planeo&&s>0&&Math.sin(o.aleteo)<=0)audio.aleteo(.5);
    }else if(o.modo==='viene'){
      // Llega volando, frena y pisa junto a quien lo llamó.
      const lado=piloto.vista.giro+1.1,q=new V(p.x-Math.sin(lado)*3.6,0,p.z-Math.cos(lado)*3.6);
      const d=dist(o.pos,q),v=Math.min(24,3+d*1.1)*dt;
      if(d>.4){o.pos.x+=(q.x-o.pos.x)/d*Math.min(d,v);o.pos.z+=(q.z-o.pos.z)/d*Math.min(d,v);mirarA(o,q,dt,4);}
      const alto=Math.max(suelo(o.pos.x,o.pos.z),p.y)+Math.min(17,Math.max(0,d-1)*.8);
      o.pos.y=amortiguar(o.pos.y,alto,3,dt);
      abre=1;vuela=Math.min(1,d/5);fuerza=d<9?.95:.75;o.aleteo+=dt*(d<9?8:5.6);
      if(d<.8&&o.pos.y<Math.max(suelo(o.pos.x,o.pos.z),p.y)+.4){
        o.modo='ronda';o.casa.set(o.pos.x,0,o.pos.z);o.pausa=12;o.regresa=60;informar('Céfiro está aquí');
      }
    }else{
      const d=ctx.vuelo?99:Math.hypot(dist(o.pos,p),(p.y-o.pos.y)*2);
      const trato=acercarse(estado.vinculo,d,ctx.vel);
      if(o.modo==='responde'){
        o.pausa-=dt;mirarA(o,p,dt);caminar(o,dt,0);
        venia=o.pausa<2.6&&o.pausa>.5?1:0;
        if(ctx.vel>4.4){o.modo='ronda';informar('Se distrajo. Inténtalo con calma');}
        else if(o.pausa<=0){o.modo='ronda';anotar({vinculo:Math.max(1,estado.vinculo)});informar('Céfiro te devolvió la reverencia · Acarícialo');}
      }else if(trato==='huye'&&o.susto<=0){
        o.susto=2.2;informar('Se asustó · Acércate caminando');audio.graznido();
        const a=Math.atan2(o.pos.x-p.x,o.pos.z-p.z);
        o.meta=new V(o.pos.x+Math.sin(a)*6,0,o.pos.z+Math.cos(a)*6);
      }else if(o.susto>0){
        o.susto-=dt;abre=1;encabrita=o.susto>1.5?1:0;o.aleteo+=dt*9;caminar(o,dt,encabrita?0:5);
      }else if(ctx.alarma>.35&&trato!=='montar'){
        // Con el dragón encima abre las alas y lo sigue con la vista.
        caminar(o,dt,0);mirarA(o,dragon.pos,dt,2);abre=.9;encabrita=.25+.2*Math.sin(t*2);o.aleteo+=dt*3;fuerza=.2;
      }else if(trato!=='libre'){
        o.meta=null;caminar(o,dt,0);
        const rel=Math.atan2(p.x-o.pos.x,p.z-o.pos.z)-o.giro;
        mirar=Math.max(-.8,Math.min(.8,Math.atan2(Math.sin(rel),Math.cos(rel))));
        if(Math.abs(mirar)>.6&&o.pausa<=0)mirarA(o,p,dt,1.5);
        if(['saludar','acariciar','montar'].includes(trato))ctx.ofrecer(d,{saludar:'Saludar a Céfiro',acariciar:'Acariciar a Céfiro',montar:'Montar a Céfiro'}[trato],()=>trato==='montar'?ctx.montar():tratarCefiro(trato));
      }else{
        pasear(o,dt,6,1.25);
        o.sacude=(o.sacude??9)-dt;
        if(o.sacude<0){abre=1;o.aleteo+=dt*5;fuerza=.55;if(o.sacude<-2.8)o.sacude=azar(9,18);}
        if(o.regresa>0&&(o.regresa-=dt)<=0&&d>30){o.casa.set(habitantes.hipogrifo.x,0,habitantes.hipogrifo.z);o.pos.set(o.casa.x,0,o.casa.z);}
      }
      if(o.pausa>0&&o.modo!=='responde')o.pausa-=dt;
      if(o.raiz)o.raiz.rotation.z=0;
    }
    o.abre=amortiguar(o.abre,abre,5,dt);o.venia=amortiguar(o.venia,venia,4,dt);
    o.encabrita=amortiguar(o.encabrita,encabrita,5,dt);o.vuela=amortiguar(o.vuela,vuela,5,dt);
    o.mira=amortiguar(o.mira??0,mirar,4,dt);
    o.fuerza=amortiguar(o.fuerza??fuerza,fuerza,3.2,dt);o.planeo=amortiguar(o.planeo??0,planeo,3,dt);
    o.picado=amortiguar(o.picado??0,picado,3,dt);o.galope=amortiguar(o.galope??1,galope,2.5,dt);
    o.paso+=dt*(2+o.vel*2.1);
    // El jinete sube y baja con el lomo.
    if(o.modo==='montado')mago.sentar(asiento+porte*andar.vaiven(o.aleteo,o.fuerza,o.vuela));
    return ()=>andar.hipogrifo(o.h,t,{paso:o.paso,marcha:Math.min(1,o.vel/1.4),abre:o.abre,aleteo:o.aleteo,fuerza:o.fuerza,planeo:o.planeo,picado:o.picado,galope:o.galope,venia:o.venia,encabrita:o.encabrita,vuela:o.vuela,mirar:o.mira});
  }
  function arana(o,dt,t,ctx){
    const d=dist(o.pos,p),guardian=centauros.find(q=>q.modo==='carga'&&dist(q.pos,o.pos)<5);
    if(guardian&&o.susto<=0){o.susto=5;o.meta=null;}
    if(ctx.alarma>.5&&o.susto<=0)o.susto=2;
    o.susto=Math.max(0,o.susto-dt);if(!o.susto)o.amenazador=null;o.enfria=Math.max(0,(o.enfria??0)-dt);
    let modo=conductaArana(d,{vuelo:ctx.vuelo,altura:Math.abs(p.y-o.pos.y),susto:o.susto});
    if(!ctx.jugando||dist(o.pos,o.casa)>19&&modo==='caza')modo='ronda';
    let amenaza=0,encoge=0,rapidez=0;
    if(modo==='huida'){
      if(ctx.alarma>.5){o.meta=null;encoge=1;}
      else if(!o.meta){const q=guardian?.pos??o.amenazador??p,a=Math.atan2(o.pos.x-q.x,o.pos.z-q.z)+azar(-.7,.7);o.meta=new V(o.pos.x+Math.sin(a)*8,0,o.pos.z+Math.cos(a)*8);}
      rapidez=encoge?0:5.4;caminar(o,dt,rapidez,9);
    }else if(modo==='caza'||modo==='salto'){
      peligro=Math.max(peligro,modo==='salto'?2:1);
      amenaza=o.enfria>0?.9:.35;
      if(o.enfria<=0){
        o.meta=p;caminar(o,dt,modo==='salto'?6.5:3.1,6);
        if(o.meta===null)o.enfria=.4;
        if(d<1.65&&enfriar<=0&&!piloto.estado.esquiva){
          enfriar=1.6;o.enfria=2.6;
          empuje.set((p.x-o.pos.x)/Math.max(.2,d)*11,0,(p.z-o.pos.z)/Math.max(.2,d)*11);
          mago.herir();audio.chillido();informar('¡Una araña! Apunta y lanza un hechizo');
        }
      }else{o.meta=null;caminar(o,dt,0);mirarA(o,p,dt,5);}
    }else{
      if(o.meta===p)o.meta=null;
      if(!o.meta&&dist(o.pos,o.casa)>12)o.meta=o.casa.clone();
      pasear(o,dt,7,1.3);
    }
    o.amenaza=amortiguar(o.amenaza??0,amenaza,6,dt);o.encoge=amortiguar(o.encoge??0,encoge,6,dt);
    o.paso+=dt*(o.vel*4.4);
    return ()=>andar.arana(o.h,t+o.t,{paso:o.paso,marcha:Math.min(1,o.vel/1.1),amenaza:o.amenaza,encoge:o.encoge});
  }
  function centauro(o,dt,t,ctx){
    const d=dist(o.pos,p);
    o.pausa=Math.max(0,o.pausa-dt);o.saludo=Math.max(0,(o.saludo??0)-dt*.4);o.celo=(o.celo??azar(12,30))-dt;
    let carga=0,mirar=0;
    // Protege a quien juega y, de vez en cuando, despeja el sendero por su cuenta.
    const intrusa=o.pausa>0?null:aranas.find(a=>a.susto<=0&&(peligro&&dist(a.pos,p)<12&&dist(a.pos,o.pos)<34||o.celo<0&&dist(a.pos,o.pos)<17));
    if(intrusa||o.modo==='carga'){
      if(intrusa){o.presa=intrusa;if(o.modo!=='carga'&&d<30)audio.cuerno();}
      o.modo='carga';o.meta=o.presa.pos.clone();o.tiro=Math.max(0,(o.tiro??0)-dt);carga=o.tiro>0?.2:1;
      const cerca=dist(o.pos,o.presa.pos)<10;
      if(cerca){o.meta=null;caminar(o,dt,0);mirarA(o,o.presa.pos,dt,5);if((o.carga??0)>.93)flechar(o,o.presa);}
      else caminar(o,dt,7.5,5);
      o.limite=(o.limite??5)-dt;
      if(o.presa.susto>0||o.limite<0){o.modo='ronda';o.meta=null;o.limite=5;o.celo=azar(22,45);}
    }else if(d<6&&!ctx.vuelo&&Math.abs(p.y-o.pos.y)<3){
      o.meta=null;caminar(o,dt,0);mirarA(o,p,dt,2.2);
      if(d<4.2)ctx.ofrecer(d,'Hablar con '+o.nombre.split(',')[0],()=>hablarCentauro(o));
    }else{
      if(ctx.alarma>.35){o.meta=null;caminar(o,dt,0);mirarA(o,dragon.pos,dt,2);}
      else pasear(o,dt,9,1.7);
    }
    o.carga=amortiguar(o.carga??0,carga,5,dt);
    o.paso+=dt*(1.6+o.vel*1.9);
    return ()=>andar.centauro(o.h,t+o.t,{paso:o.paso,marcha:Math.min(1.25,o.vel/2),carga:o.carga,saludo:Math.min(1,o.saludo*1.6),mirar});
  }
  function fantasma(o,dt,t,ctx){
    const d=Math.hypot(dist(o.pos,p),(p.y-o.pos.y)*1.5);
    o.pausa=Math.max(0,o.pausa-dt);o.habla=amortiguar(o.habla,o.pausa>0?1:0,2,dt);
    const quieto=d<4.4&&!ctx.vuelo||o.pausa>0;
    o.vel=amortiguar(o.vel,quieto?0:1.5,3,dt);
    // Sigue su ruta sin mirar los muros: por eso los atraviesa.
    o.u=(o.u+o.vel*dt/o.ruta.getLength())%1;
    o.ruta.getPointAt(o.u,o.pos);
    o.pos.y=Math.max(0,suelo(o.pos.x,o.pos.z))+.3;
    if(quieto)mirarA(o,p,dt,2.5);
    else{const q=o.ruta.getTangentAt(o.u);o.giro=girarHacia(o.giro,Math.atan2(q.x,q.z),dt*2.5);}
    if(d<3.4&&!ctx.vuelo)ctx.ofrecer(d,'Escuchar a '+o.nombre.split(',')[0],()=>escuchar(o));
    return ()=>{
      const avance=o.vel/1.5,r=t+o.t;
      posar(o.h,o.base??=o.h.cadera.position.y,r,{charla:o.habla,mirar:quieto?.12*Math.sin(r*.6):0});
      andar.flotar(o.h,r,{habla:o.habla,avance});
      o.espectro(r,avance,magia,o.pos,dt);
    };
  }
  function fogon(o,dt,t,ctx){
    const d=dist(o.pos,p);
    o.saluda=Math.max(0,(o.saluda??0)-dt);
    const asustado=ctx.alarma>.45||fantasmas.some(f=>dist(f.pos,o.pos)<2.2);
    if(o.sigue>0){
      o.sigue-=dt;
      if(d>16&&!ctx.vuelo){const a=piloto.vista.giro;o.pos.set(p.x+Math.sin(a+.5)*3,0,p.z+Math.cos(a+.5)*3);o.pos.y=suelo(o.pos.x,o.pos.z);}
      o.meta=d>2.4&&!ctx.vuelo?new V(p.x,0,p.z):null;
      caminar(o,dt,Math.min(6.6,1+d*1.2),9);
      if(o.sigue<=0){o.meta=null;o.pos.copy(o.casa);o.pos.y=suelo(o.pos.x,o.pos.z);if(guia===o)guia=null;}
    }else if(asustado){o.meta=null;caminar(o,dt,0);}
    else if(d<4.5&&!ctx.vuelo&&Math.abs(p.y-o.pos.y)<2){
      o.meta=null;caminar(o,dt,0);mirarA(o,p,dt,4);
      if(!o.vio){o.vio=true;o.saluda=2;}
    }else{pasear(o,dt,4,1);if(d>9)o.vio=false;}
    if(d<2.7&&!ctx.vuelo&&Math.abs(p.y-o.pos.y)<2&&!(o.sigue>0))ctx.ofrecer(d,'Pedir ayuda a '+o.nombre.split(',')[0],()=>pedirAyuda(o));
    o.susto=amortiguar(o.susto,asustado?1:0,6,dt);
    o.paso+=dt*(3+o.vel*5.5);
    return ()=>andar.fogoncillo(o.h,t+o.t,{paso:o.paso,marcha:Math.min(1,o.vel/.9),saluda:Math.min(1,o.saluda*2),susto:o.susto});
  }
  function lechuza(o,dt,t,ctx){
    o.turno-=dt*(ctx.alarma>.3?6:1);
    let abre=0;
    if(o.turno<0){
      // Una vuelta sobre el patio y de regreso a su almena.
      o.u+=dt/15;abre=1;
      const a=o.u*Math.PI*2,k=Math.sin(Math.min(1,o.u)*Math.PI),r=20*k;
      const x=o.percha.x+Math.sin(a)*r,z=o.percha.z+(1-Math.cos(a))*r*.8;
      o.giro=girarHacia(o.giro,Math.atan2(x-o.pos.x,z-o.pos.z),dt*5);
      o.pos.set(x,o.percha.y+7*k,z);
      if(o.u>=1){o.u=0;o.turno=azar(20,45);o.pos.copy(o.percha);if(dist(o.pos,p)<30)audio.ulular();}
    }else o.giro=girarHacia(o.giro,0,dt*3);
    o.abre=amortiguar(o.abre??0,abre,6,dt);
    return ()=>andar.lechuza(o.h,t+o.t,{abre:o.abre,aleteo:t*13,mirar:1.1*Math.sin(t*.5+o.t)*(1-o.abre)});
  }
  function mensajera(o,dt,t,ctx){
    o.espera-=dt;let abre=1;
    const cielo=p.y<4&&!(Math.abs(p.x)<9&&p.z<0&&p.z>-21);
    if(o.modo==='lejos'){
      o.pos.set(p.x-45,46,p.z+30);
      if(o.espera<0&&esperaCarta(estado)&&ctx.jugando&&!ctx.vuelo&&cielo&&!peligro){o.modo='llega';audio.ulular();informar('🦉 Una lechuza te trae una carta');}
    }else if(o.modo==='llega'){
      const a=piloto.vista.giro-.45,q=new V(p.x-Math.sin(a)*2.5,Math.max(suelo(p.x,p.z),p.y)+1.15+.08*Math.sin(t*4),p.z-Math.cos(a)*2.5);
      const d=o.pos.distanceTo(q),v=Math.min(d,dt*Math.min(20,1.5+d*1.5));
      if(d>.05)o.pos.addScaledVector(q.clone().sub(o.pos),v/d);
      o.giro=girarHacia(o.giro,Math.atan2(p.x-o.pos.x,p.z-o.pos.z),dt*5);
      if(d<3&&!ctx.vuelo)ctx.ofrecer(.5,'Abrir la carta',abrirCarta);
    }else{
      o.pos.y+=dt*6;o.pos.x+=dt*7;o.giro=girarHacia(o.giro,Math.PI/2,dt*4);
      if(o.pos.y>46)o.modo='lejos';
    }
    return ()=>andar.lechuza(o.h,t,{abre,aleteo:t*14,carta:o.modo==='llega'});
  }
  const mentes={hipogrifo,arana,centauro,fantasma,fogoncillo:fogon};

  return {
    estado,dragon,empuje,
    get estrella(){return estado.secretos===todos;},
    get pista(){return accion?.texto??'';},
    get peligro(){return peligro;},
    get montado(){return cefiro.modo==='montado';},
    get puedeLlamar(){return estado.vinculo===2&&!!cefiro.raiz&&cefiro.modo==='ronda';},
    usar(){if(!accion)return false;const a=accion;accion=null;a.fn();return true;},
    hechizo,
    montar(){cefiro.modo='montado';cefiro.meta=null;cefiro.antesY=null;mago.sentar(asiento);mago.expresar('alegria',2);},
    desmontar(){
      if(cefiro.modo!=='montado')return;
      mago.sentar(0);cefiro.modo='ronda';cefiro.pausa=5;cefiro.regresa=60;
      cefiro.pos.set(p.x+Math.cos(piloto.vista.giro)*1.7,suelo(p.x,p.z,p.y),p.z-Math.sin(piloto.vista.giro)*1.7);
      cefiro.casa.set(cefiro.pos.x,0,cefiro.pos.z);
    },
    llamar(){
      if(!cefiro.raiz)return informar('Céfiro está por llegar…');
      if(estado.vinculo<2){
        marcarDestino(cefiro.marca);audio.silbido();
        return informar('🦅 Aún no te conoce · Sigue la flecha y acércate caminando');
      }
      if(cefiro.modo!=='ronda')return informar(cefiro.modo==='viene'?'Céfiro ya viene en camino':'Céfiro está contigo');
      if(cefiro.pos.distanceTo(p)>90)cefiro.pos.set(p.x-50,30,p.z-40);
      cefiro.modo='viene';cefiro.susto=0;audio.silbido();informar('Silbas… Céfiro viene en camino');
    },
    mision(){const m=misionActiva(estado);return m?'✉️ '+m.objetivo+(m.destino==='arana'?' · '+estado.aranas+' de 3':''):'';},
    // [nombre, x, z, icono]: los mapas leen la posición viva.
    marcas(){
      const iconos={hipogrifo:'🦅',arana:'🕷️',centauro:'🏹',fantasma:'👻',fogoncillo:'🌰',lechuza:'🦉'};
      const r=lista.filter(o=>o!==correo||o.modo==='llega').filter(o=>!lechuzas.includes(o)).map(o=>[o.marca,iconos[o.especie]]);
      r.push([dragon.marca,'🐉']);
      secretos.forEach((s,i)=>{if(estado.pistas&1<<i&&!(estado.secretos&1<<i))r.push([[s.nombre,s.x,s.z],'⭐']);});
      return r;
    },
    actualizar(dt,t,ctx){
      peligro=0;enfriar=Math.max(0,enfriar-dt);protegido=Math.max(0,protegido-dt);
      let cerca=99;accion=null;
      ctx.ofrecer=(d,texto,fn)=>{if(ctx.jugando&&!ctx.vuelo&&d<cerca){cerca=d;accion={texto,fn};}};
      volarFlecha(dt);
      dragon.actualizar(dt,t,ctx.jugando,ctx.vuelo,protegido>0);
      ctx.alarma=dragon.despierto?dragon.cerca:0;
      for(const o of lista){
        if(!o.raiz)continue;
        const lejos=dist(o.pos,p)>o.vista;
        // Lejos siguen con su vida, pero sin dibujarse.
        const posar=(o===correo?mensajera:o.especie==='lechuza'?lechuza:mentes[o.especie])(o,dt,t,ctx);
        colocar(o);
        const visible=!lejos&&!(o===correo&&o.modo==='lejos')&&!ctx.deporte;
        o.raiz.visible=visible;if(o.sombra)o.sombra.visible=visible;
        if(visible)posar();
      }
      const i=ctx.vuelo?-1:cofreCercano(estado,p);
      if(i>=0)ctx.ofrecer(0,'Abrir cofre',()=>abrirCofre(i));
      cofres.forEach((k,n)=>{
        const abierto=!!(estado.secretos&1<<n);
        k.g.visible=!!(estado.pistas&1<<n);
        k.tapa.rotation.x=amortiguar(k.tapa.rotation.x,abierto?-1.9:0,5,dt);
        k.estrella.rotation.y=t*1.4;k.estrella.position.y=(abierto?1.35:1.05)+.1*Math.sin(t*2);
        k.estrella.visible=!abierto;
      });
      moverRayos(dt);
      empuje.multiplyScalar(Math.exp(-6*dt));
      mago.guardia(peligro>0||dragon.acecha);
    }
  };
}
