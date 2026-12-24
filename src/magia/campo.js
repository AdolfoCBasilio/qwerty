import * as T from 'three';
import {ruta,meta,cruza,aterriza,porteria,guardia,gol,marca} from './deporte.js';

export function crearCampo({escena,hud,p,piloto,audio,movil,pausar}){
  const grupo=new T.Group();
  escena.add(grupo);
  grupo.visible=false;
  function pieza(geo,color){
    const objeto=new T.Mesh(geo,geo.type==="SphereGeometry"||geo.type==="IcosahedronGeometry"?new T.MeshStandardMaterial({color,roughness:.35}):new T.MeshBasicMaterial({color}));
    grupo.add(objeto);
    return objeto;
  }
  const aros=ruta.map(pos=>{
    const aro=pieza(new T.TorusGeometry(2,.09,8,40),0xffcc58);
    aro.position.set(...pos);
    return aro;
  });
  const zona=pieza(new T.RingGeometry(1.95,2.3,40),0x66ffdb);
  zona.rotation.x=-Math.PI/2;
  zona.position.set(...meta);zona.position.y=.08;
  const blanco=pieza(new T.TorusGeometry(1.18,.1,8,32),0x56ffe8);
  const balon=pieza(new T.SphereGeometry(.24,16,12),0xff4242);
  const defensa=pieza(new T.IcosahedronGeometry(.86,1),0x7037c8);
  const borde=pieza(new T.TorusGeometry(.91,.07,6,24),0xff99fa);
  const nucleo=pieza(new T.OctahedronGeometry(.33),0xffdc91);
  nucleo.position.z=.8;
  defensa.add(nucleo);
  const repetir=document.createElement('button'),salir=document.createElement('button');
  repetir.textContent='Repetir';salir.textContent='Salir del campo';
  repetir.hidden=salir.hidden=true;
  hud.querySelector('nav').append(repetir,salir);
  const estilo=document.createElement('style');
  estilo.textContent=`
    #magia.deporte footer>div,#magia.deporte #hechizos,#magia.deporte #verMapa,
    #magia.deporte #horaMagica,#magia.deporte nav>:not(.campo){display:none!important}
    #magia.deporte nav .campo[hidden]{display:none}
    #magia.deporte footer{max-width:92vw;box-sizing:border-box}
    #magia.movil.deporte.jugando footer{pointer-events:none}
    #magia.movil.deporte .montar{width:82px}
    @media(orientation:portrait){
      #magia.movil.deporte .acciones{bottom:calc(var(--pie) + 48px)}
      #magia.movil.deporte .palanca{bottom:calc(var(--pie) + 57px)}
    }
  `;
  hud.append(estilo);
  repetir.className=salir.className='campo';
  let carrera,tiempo,paso,puntos,tiro,espera,fin,evento;
  function iniciar(tipo){
    carrera=tipo==='circuito';
    grupo.visible=true;
    hud.classList.add('deporte');
    salir.hidden=false;repetir.hidden=true;
    tiempo=paso=puntos=espera=0;tiro=null;fin=evento='';
    p.set(48,4,carrera?69:53);
    piloto.limpiar();piloto.activarVuelo();piloto.orientar(0,.14);
    for(const m of [blanco,defensa,borde,balon])m.visible=!carrera;
    zona.visible=carrera;
    dibujar();
  }
  function cerrar(){
    grupo.visible=false;hud.classList.remove('deporte');
    salir.hidden=repetir.hidden=true;
  }
  function lanzar(){
    if(carrera||tiro||espera>0||fin)return;
    tiro={desde:balon.position.clone(),hasta:new T.Vector3(...porteria(p.x)),inicio:tiempo,duracion:(p.z-39)/21};
    audio.encantar(0);
  }
  function terminar(){
    const valor=carrera?tiempo:puntos,mejor=marca(carrera,valor);
    const formato=n=>carrera?n.toFixed(2)+' s':n+' pts';
    fin=formato(valor)+(mejor===null?' · Sin guardar':' · Récord '+formato(mejor));
    repetir.hidden=false;
    pausar();
  }
  function dibujar(){
    aros.forEach((aro,i)=>{
      aro.visible=carrera&&i>=paso;
      aro.material.color.setHex(i===paso?0x52ffde:0xffc667);
    });
    if(carrera)return;
    blanco.position.set(...porteria(p.x));
    const x=guardia(tiempo);
    defensa.position.set(x,8-Math.abs(x-48)*.5,39.7);
    borde.position.copy(defensa.position);
    if(tiro){
      const u=Math.min(1,(tiempo-tiro.inicio)/tiro.duracion);
      balon.position.lerpVectors(tiro.desde,tiro.hasta,u);
      balon.position.y+=4*u*(1-u);
    }else balon.position.set(p.x+.59,p.y+1.15,p.z-.2);
  }
  function actualizar(dt,antes){
    if(fin)return;
    tiempo+=dt;espera=Math.max(0,espera-dt);
    p.x=T.MathUtils.clamp(p.x,38,58);
    p.z=T.MathUtils.clamp(p.z,carrera?37:44,carrera?69:63);
    p.y=T.MathUtils.clamp(p.y,carrera?0:1,11);
    if(carrera){
      if(paso<ruta.length&&cruza(antes,p,ruta[paso])){paso++;audio.encantar(2);}
      if(paso===ruta.length&&aterriza(p))terminar();
    }else{
      if(tiro&&tiempo>=tiro.inicio+tiro.duracion){
        const acierto=gol(tiro.hasta.x,tiro.inicio+tiro.duracion);
        if(acierto)puntos+=10;
        evento=acierto?'¡Gol! +10':'¡Atajada!';
        audio.encantar(acierto?3:1);
        tiro=null;espera=.85;
      }
      if(tiempo>=60&&!tiro)terminar();
    }
    dibujar();
  }
  function indicacion(){
    if(fin)return fin;
    if(!carrera)return 'Quidditch · '+Math.max(0,Math.ceil(60-tiempo))+' s · '+puntos+' pts';
    const [x,y,z]=ruta[paso]||meta;
    const dx=x-p.x,dz=z-p.z,dy=y-p.y-(paso<ruta.length?1:0);
    const giro=piloto.vista.giro;
    const angulo=Math.atan2(dx*Math.cos(giro)-dz*Math.sin(giro),-dz*Math.cos(giro)-dx*Math.sin(giro));
    const flecha='↑↗→↘↓↙←↖'[(Math.round(angulo*4/Math.PI)+8)%8];
    return paso+'/'+ruta.length+' · '+tiempo.toFixed(1)+' s · '+flecha+' '+Math.round(Math.hypot(dx,dz))+' m'+(Math.abs(dy)<.8?'':dy>0?' · Sube':' · Baja');
  }
  function pista(){
    if(carrera)return paso===ruta.length?'Aterriza en el círculo turquesa':'Cruza el aro turquesa';
    return espera?evento:tiro?'En vuelo…':'Muévete de lado para apuntar · '+(movil?'Tirar':'Clic para tirar');
  }
  return {iniciar,cerrar,actualizar,lanzar,indicacion,pista,repetir,salir,get fin(){return fin;}};
}
