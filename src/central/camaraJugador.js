import * as T from 'three';
import {ojos,ojosAgachado} from './escala.js';

export function crearCamaraJugador(camara,piloto,robot,banco,seguimiento,desplazamiento){
  const destinoCam=new T.Vector3(),objetivo=new T.Vector3(),mira=new T.Vector3();
  const g=banco.garaje,p=robot.raiz.position,estado=piloto.estado;
  let anterior,alturaVista=ojos,apertura=0,fasePaso=0,aterrizaje=0,volaba=false;
  return function actualizar(dt,vel,vista,capturado,foco){
    const {giro,elevacion,zoom}=piloto.vista;
    const directa=vista!==2&&capturado&&!g.enObra&&!g.conduce;
    if(directa)seguimiento.copy(p);else seguimiento.lerp(p,1-Math.exp(-12*dt));
    apertura=T.MathUtils.damp(apertura,vel*.018,7,dt);
    const radio=zoom*Math.max(banco.grupo.visible?6.5:4.9,4.7/camara.aspect)*(1+apertura);
    const alto=1+p.y;
    objetivo.set(seguimiento.x,alto,seguimiento.z);
    let ang=giro,el=elevacion,r=radio;
    const primera=vista===1&&!g.enObra;
    const baseFov=piloto.config.fov;
    const fov=primera?T.MathUtils.damp(camara.fov<50?baseFov:camara.fov,baseFov+(estado.corriendo?2:0),8,dt):36;
    if(camara.fov!==fov){camara.fov=fov;camara.updateProjectionMatrix();}
    robot.raiz.visible=!primera;
    // La vista frontal cambia la orientación del robot y conserva los ejes de la cámara.
    if(g.enObra){
      objetivo.copy(g.raiz.position);objetivo.y=1;
      r=Math.max(10,8/camara.aspect);
      ang=-.82;el=.51;
    }else if(g.conduce){
      objetivo.set(p.x,p.y+1,p.z);
      r=Math.max(12,8/camara.aspect);
      ang=g.rumbo()+Math.PI;el=.3;
    }else if(vista===2){
      const t=piloto.teclas;
      const x=(+!!t.panArrowRight-!!t.panArrowLeft)*dt*6;
      const z=(+!!t.panArrowDown-!!t.panArrowUp)*dt*6;
      desplazamiento.x+=x*Math.cos(giro)+z*Math.sin(giro);
      desplazamiento.z+=z*Math.cos(giro)-x*Math.sin(giro);
      objetivo.add(desplazamiento.clampLength(0,16));
      objetivo.y+=1;el=Math.max(.38,el);r*=1.55;
    }
    if(foco&&(!foco.mesh.parent||foco===banco.mano||g.enObra||g.conduce||primera||directa||foco.centro.distanceTo(p)>16)) foco=null;
    if(foco) objetivo.copy(foco.centro);
    else if(vista!==2&&!primera&&!g.conduce&&!g.enObra){
      // Eleva la mira en el eje vertical de la pantalla sin desviar el rumbo.
      r*=1.31;
      const margen=Math.min(1.04,r*.16);
      objetivo.x-=Math.sin(ang)*Math.sin(el)*margen;
      objetivo.z-=Math.cos(ang)*Math.sin(el)*margen;
      objetivo.y+=Math.cos(el)*margen;
    }
    if(volaba&&!estado.aire)aterrizaje=.09;
    volaba=estado.aire;aterrizaje*=Math.exp(-10*dt);
    fasePaso+=vel*dt*2.56;
    if(primera){
      const balance=piloto.config.balance/100;
      const oscilacion=estado.aire||g.conduce?0:Math.sin(fasePaso*2)*Math.min(1,vel/3)*.047;
      alturaVista=T.MathUtils.damp(alturaVista,estado.agachado?ojosAgachado:ojos,22,dt);
      const y=p.y+(g.conduce?1.4:alturaVista)+balance*(oscilacion-aterrizaje);
      const dir=g.conduce?g.rumbo()+Math.PI:giro;
      destinoCam.set(p.x,y,p.z);
      objetivo.set(p.x-Math.sin(dir),y-Math.tan(g.conduce?.09:elevacion),p.z-Math.cos(dir));
    }else{
      if(directa&&el<0)r=Math.min(r,(objetivo.y-.25)/-Math.sin(el));
      destinoCam.set(objetivo.x+r*Math.sin(ang)*Math.cos(el),Math.max(.25,objetivo.y+r*Math.sin(el)),objetivo.z+r*Math.cos(ang)*Math.cos(el));
    }
    const transicion=primera||directa||anterior!==vista?1:1-Math.exp(-dt*(g.conduce?7:13));
    camara.position.lerp(destinoCam,transicion);
    mira.lerp(objetivo,transicion);
    anterior=vista;
    if(!primera&&vista!==2&&!g.enObra&&banco.grupo.visible)banco.limitarCamara(mira,camara.position);
    camara.lookAt(mira);
    camara.updateMatrixWorld();
    return {primera,foco};
  };
}
