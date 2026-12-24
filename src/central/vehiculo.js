import R from './vendor/rapier.js';

export const partes=['Chasis','Rueda delantera izquierda','Rueda delantera derecha','Rueda trasera izquierda','Rueda trasera derecha','Motor','Batería','Asiento'];
export const ejesRuedas=[[-1.13,1.4],[1.13,1.4],[-1.13,-1.4],[1.13,-1.4]];

export function crearVehiculo(mundo,pos,rumbo){
  const cuerpo=mundo.createRigidBody(R.RigidBodyDesc.dynamic()
    .setTranslation(pos.x,.91,pos.z).setRotation({x:0,y:Math.sin(rumbo/2),z:0,w:Math.cos(rumbo/2)})
    .setLinearDamping(.2).setAngularDamping(2).setCcdEnabled(true));
  mundo.createCollider(R.ColliderDesc.cuboid(1,.24,2.1).setMass(280),cuerpo);
  const motor=mundo.createVehicleController(cuerpo);
  motor.indexUpAxis=1;
  motor.setIndexForwardAxis=2;
  for(const [x,z] of ejesRuedas){
    motor.addWheel({x,y:.02,z},{x:0,y:-1,z:0},{x:-1,y:0,z:0},.42,.51);
    const i=motor.numWheels()-1;
    motor.setWheelSuspensionStiffness(i,42);
    motor.setWheelSuspensionCompression(i,4.5);
    motor.setWheelSuspensionRelaxation(i,5);
    motor.setWheelMaxSuspensionTravel(i,.33);
    motor.setWheelFrictionSlip(i,3);
  }
  let giro=0;
  function paso(dt,gas,direccion,freno){
    const v=cuerpo.linvel(), rapidez=Math.hypot(v.x,v.z);
    giro+=(direccion*.49/(1+rapidez*.055)-giro)*(1-Math.exp(-9*dt));
    for(let i=0;i<4;i++){
      motor.setWheelSteering(i,i<2?giro:0);
      motor.setWheelEngineForce(i,freno?0:gas*860);
      motor.setWheelBrake(i,freno?60:gas?0:1.8);
    }
    if(gas||direccion||freno) cuerpo.wakeUp();
    motor.updateVehicle(dt);
  }
  return {cuerpo,motor,paso,quitar(){
    mundo.removeVehicleController(motor);
    mundo.removeRigidBody(cuerpo);
  }};
}
