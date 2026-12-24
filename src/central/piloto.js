import {preferencias} from './preferencias.js';
import { ejes } from '../controles.js';

export function crearPiloto(creativo=false){
  const config=preferencias();
  const teclas={}, joy={activo:false,x:0,y:0};
  const vista={giro:-.39, elevacion:.46, zoom:1};
  const meta={...vista};
  let vx=0,vz=0,vy=0,impulso=true,espera=0,corto=false;
  const estado={energia:100,aire:false,agachado:false,esquiva:false,empuje:0,vuelo:false,mejoras:{}};
  let saltoCompleto=false;
  let ultimoW=-Infinity,ultimoSalto=-Infinity,carrera=false,flotar=false;
  function pulsarW(ahora){
    carrera=ahora-ultimoW<290;
    ultimoW=ahora;
  }
  function saltoCreativo(ahora){
    saltoCompleto=true;
    if(ahora-ultimoSalto<300){
      flotar=!flotar;ultimoSalto=-Infinity;
      vy=espera=0;
      return;
    }
    ultimoSalto=ahora;
    if(!flotar&&!estado.aire){espera=.12;corto=false;}
  }
  let recarga=0,esquiva=0,lado=1,agotado=false;
  function esquivar(){
    if(recarga>0 || estado.energia<15) return;
    const {ix}=ejes(teclas,joy,true);
    lado=Math.sign(ix)||1;
    if(!creativo)estado.energia-=15;
    esquiva=.21;
    recarga=.65;
  }
  const limitar=(n,min,max)=>Math.max(min,Math.min(max,n));
  function orientar(giro,elevacion){
    vista.giro=meta.giro=giro;
    vista.elevacion=meta.elevacion=limitar(elevacion,-1.54,1.54);
  }
  function mirar(x,y,tactil=false){
    x*=config.sensibilidad/100;y*=config.vertical/100;
    const escala=tactil ? .007 : Math.PI/1200*(teclas.KeyC ? .35 : 1);
    meta.giro-=x*escala;
    meta.elevacion=limitar(meta.elevacion+y*escala,-1.54,1.54);
  }
  function zoom(factor){meta.zoom=limitar(meta.zoom*factor,.55,2);}
  function centrar(rumbo){
    const d=rumbo+Math.PI-vista.giro;
    meta.giro=vista.giro+Math.atan2(Math.sin(d),Math.cos(d));
    meta.elevacion=.24;
    meta.zoom=1.18;
  }
  function montar(rumbo){
    const d=rumbo-1.94-vista.giro;
    meta.giro=vista.giro+Math.atan2(Math.sin(d),Math.cos(d));
    meta.elevacion=.42;
    meta.zoom=1.06;
  }
  function limpiar(){
    for(const k in teclas) teclas[k]=false;
    joy.activo=false;
    vx=vz=vy=espera=0;
    corto=false; esquiva=0;
    carrera=false;ultimoSalto=ultimoW=-Infinity;
  }
  function dejarVuelo(){
    flotar=false;estado.vuelo=false;vy=0;
  }
  function actualizar(dt,p,rotacion,suelo=0,suavizarVista=false){
    recarga=Math.max(0,recarga-dt);
    estado.esquiva=esquiva>0;
    const bajar=!!(teclas.ShiftLeft||teclas.ShiftRight||teclas.KeyX);
    estado.agachado=bajar&&!flotar&&p.y<=suelo+.01&&!estado.esquiva;
    for(const k of Object.keys(vista)){
      // Filtrar antes de calcular el avance mantiene la cámara y el rumbo sincronizados.
      const directo=estado.orientado&&k!=='zoom'&&!suavizarVista;
      vista[k]+= (meta[k]-vista[k])*(directo?1:1-Math.exp(-19*dt));
    }
    const {ix,iz}=ejes(teclas,joy,true);
    const m=Math.hypot(ix,iz);
    if(!teclas.KeyW||bajar)carrera=false;
    const correr=carrera||teclas.ControlLeft||teclas.ControlRight||(joy.activo&&Math.hypot(joy.x,joy.y)>.87);
    estado.corriendo=!!(correr&&!bajar&&m);
    const factorVuelo=(flotar||teclas.KeyV)?config.velocidad/100:1;
    const escala=factorVuelo*(estado.agachado?1.65:correr?(estado.mejoras.piernas?8:6.4):3.2)/Math.max(1,m);
    const sen=Math.sin(vista.giro),cos=Math.cos(vista.giro);
    let dx=(ix*cos-iz*sen)*escala,dz=(-iz*cos-ix*sen)*escala;
    if(estado.esquiva){
      dx=lado*cos*12; dz=-lado*sen*12;
      esquiva=Math.max(0,esquiva-dt);
    }
    const invierte=vx*dx+vz*dz<0;
    const volando=flotar||teclas.KeyV;
    let respuesta=invierte?34:m?18:28;
    if(creativo)respuesta=invierte?52:m?30:48;
    if(p.y>suelo&&!volando)respuesta=9;
    if(volando)respuesta=m?24:Math.max(48,96*factorVuelo);
    if(estado.esquiva)respuesta=44;
    const k=1-Math.exp(-respuesta*dt);
    // Integra la aceleración también en la distancia para mantener el tacto a distintas tasas de cuadros.
    p.x+=dx*dt+(vx-dx)*k/respuesta;
    p.z+=dz*dt+(vz-dz)*k/respuesta;
    vx+=(dx-vx)*k; vz+=(dz-vz)*k;
    if(estado.orientado)rotacion.y=vista.giro+(estado.frontal?0:Math.PI);
    else if(m && !estado.esquiva){
      const d=Math.atan2(dx,dz)-rotacion.y;
      rotacion.y+=limitar(Math.atan2(Math.sin(d),Math.cos(d)),-dt*15,dt*15);
    }
    if(!m && Math.hypot(vx,vz)<.01) vx=vz=0;

    if(saltoCompleto&&teclas.Space&&!flotar&&!teclas.KeyV&&p.y<=suelo+.001)espera=.06;
    estado.prepara=!saltoCompleto&&teclas.Space && !teclas.KeyV && espera>.07 && p.y<=suelo+.001;
    if(espera>0 && !estado.prepara && (p.y<=suelo+.001 || impulso)){
      impulso=p.y<=suelo+.001;
      vy=impulso ? (corto ? 4 : 6.4) : 5.4;
      espera=0;
    }
    espera=Math.max(0,espera-dt);
    const capacidad=estado.mejoras.bateria?150:100;
    if(creativo)estado.energia=capacidad;
    if(!teclas.KeyV) agotado=false;
    estado.vuelo=flotar||!!teclas.KeyV && !agotado && estado.energia>0;
    if(estado.vuelo){
      if(!creativo&&!flotar)estado.energia=Math.max(0,estado.energia-dt*(estado.mejoras.motor?12:21));
      if(!estado.energia) agotado=true;
      const ascenso=bajar?-4:teclas.Space?5:flotar?0:Math.max(0,Math.min(4,(suelo+1.6-p.y)*5));
      const metaY=ascenso*factorVuelo;
      const freno=ascenso===0?Math.max(60,60*factorVuelo):24;
      const cambio=1-Math.exp(-freno*dt);
      p.y=Math.max(suelo,p.y+metaY*dt+(vy-metaY)*cambio/freno);
      vy+=(metaY-vy)*cambio;
      if(bajar&&p.y<=suelo)flotar=false;
    }else{
      p.y=Math.max(suelo,p.y+vy*dt-8.5*dt*dt);
      vy-=17*dt;
    }
    if(p.y<=suelo){
      vy=0;impulso=true;
      if(!estado.esquiva&&!estado.vuelo) estado.energia=Math.min(capacidad,estado.energia+dt*26);
    }
    estado.aire=p.y>suelo+.001;
    const metaMotor=estado.vuelo||estado.esquiva?1:estado.aire?.65:Math.max(0,(Math.hypot(vx,vz)-3.5)/8);
    estado.empuje+=(metaMotor-estado.empuje)*(1-Math.exp(-12*dt));
    return Math.hypot(vx,vz);
  }
  return {config,estado,activarVuelo(){flotar=true;vy=espera=0;},frenarAscenso(){vy=Math.min(0,vy);},pulsarW,saltoCreativo,dejarVuelo,montar,esquivar,teclas,joy,vista,orientar,mirar,zoom,centrar,limpiar,actualizar,saltar(){saltoCompleto=false;espera=.12;corto=false;},
    soltarSalto(){
      if(saltoCompleto)return;
      corto=true;
      if(impulso && vy>4) vy=4;
    }};
}
