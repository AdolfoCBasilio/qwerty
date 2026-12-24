import test from 'node:test';
import assert from 'node:assert/strict';
import { crearPiloto } from '../src/central/piloto.js';

function preparar(){
  const piloto=crearPiloto(), p={x:0,y:0,z:0}, rot={y:0};
  function pasos(n){
    let velocidad;
    for(let i=0;i<n;i++) velocidad=piloto.actualizar(1/60,p,rot);
    return velocidad;
  }
  return {piloto,p,rot,pasos};
}

test('las diagonales respetan la velocidad, acelera y frena',()=>{
  const {piloto,pasos}=preparar();
  Object.assign(piloto.teclas,{KeyW:true,KeyA:true});
  assert.ok(pasos(1)<1);
  assert.ok(Math.abs(pasos(60)-3.2)<.01);
  piloto.teclas.ControlLeft=true;
  assert.ok(Math.abs(pasos(60)-6.4)<.01);
  Object.keys(piloto.teclas).forEach(k=>piloto.teclas[k]=false);
  assert.equal(pasos(20),0);
});

test('solo hay un impulso adicional hasta aterrizar',()=>{
  const {piloto,p,pasos}=preparar();
  piloto.saltar();pasos(24);
  const cima=p.y;
  piloto.saltar();pasos(21);
  assert.ok(p.y>cima+.6);
  const segunda=p.y;
  piloto.saltar();pasos(4);
  assert.ok(p.y<segunda);
  pasos(60);assert.equal(p.y,0);
  piloto.saltar();pasos(2);assert.ok(p.y>0);
});

test('centrar la cámara alinea el avance y restaura el zoom',()=>{
  const {piloto,p,pasos}=preparar();
  piloto.zoom(.4);piloto.mirar(400,100);
  pasos(60);piloto.centrar(0);pasos(60);
  assert.ok(Math.abs(piloto.vista.zoom-1.18)<.001);
  piloto.teclas.KeyW=true;pasos(60);
  assert.ok(p.z>2.8 && Math.abs(p.x)<.001);
});

test('la palanca permite caminar, correr y detenerse al perder foco',()=>{
  const {piloto,pasos}=preparar();
  Object.assign(piloto.joy,{activo:true,x:.5,y:0});
  assert.ok(Math.abs(pasos(60)-1.6)<.01);
  piloto.joy.x=1;
  assert.ok(pasos(60)>6);
  piloto.limpiar();
  assert.equal(pasos(1),0);
});

test('soltar el primer salto permite saltos cortos incluso entre dos cuadros',()=>{
  const {piloto,p,pasos}=preparar();
  piloto.saltar();piloto.soltarSalto();pasos(14);
  assert.ok(p.y>.4 && p.y<.5);
  pasos(20);
  piloto.saltar();pasos(20);
  assert.ok(p.y>1.1);
});

test('la distancia al correr durante un segundo es estable a 30 y 120 FPS',()=>{
  function distancia(fps){
    const {piloto,p,rot}=preparar();
    piloto.teclas.KeyW=piloto.teclas.ControlLeft=true;
    for(let i=0;i<fps;i++) piloto.actualizar(1/fps,p,rot);
    return Math.hypot(p.x,p.z);
  }
  assert.ok(Math.abs(distancia(30)-distancia(120))<.001);
});

test('Las flechas y WASD siguen la cámara y se detienen al soltar',()=>{
  for(const [letra,flecha,x,z] of [['W','Up',0,1],['S','Down',0,-1],['A','Left',-1,0],['D','Right',1,0]]){
    const caminar=tecla=>{
      const {piloto,p,pasos}=preparar();
      piloto.mirar(156,0);
      pasos(90);
      piloto.teclas[tecla]=true;
      pasos(60);
      const a=piloto.vista.giro;
      assert.ok(Math.abs(p.x-3*(x*Math.cos(a)-z*Math.sin(a)))<.04);
      assert.ok(Math.abs(p.z+3*(z*Math.cos(a)+x*Math.sin(a)))<.04);
      piloto.teclas[tecla]=false;
      assert.equal(pasos(30),0);
      return p;
    };
    assert.deepEqual(caminar('Key'+letra),caminar('Arrow'+flecha));
  }
});

test('doble W corre hasta soltar y Shift agacha',()=>{
  const {piloto,pasos}=preparar();
  piloto.pulsarW(100);piloto.pulsarW(290);
  piloto.teclas.KeyW=true;
  assert.ok(pasos(60)>6);
  piloto.teclas.KeyW=false;pasos(30);
  piloto.teclas.KeyW=true;
  assert.ok(pasos(60)<4);
  piloto.teclas.ShiftLeft=true;
  assert.ok(pasos(30)<2);
  assert.ok(piloto.estado.agachado);
});

test('doble espacio permite subir, mantener altura, bajar y salir del vuelo',()=>{
  const {piloto,p,pasos}=preparar();
  piloto.saltoCreativo(10);pasos(5);piloto.saltoCreativo(130);
  piloto.teclas.Space=true;pasos(60);
  assert.ok(piloto.estado.vuelo&&p.y>4);
  piloto.teclas.Space=false;pasos(60);
  const altura=p.y;pasos(30);
  assert.ok(Math.abs(p.y-altura)<.01);
  piloto.teclas.ShiftLeft=true;pasos(30);assert.ok(p.y<altura-1);
  piloto.saltoCreativo(3000);piloto.saltoCreativo(3200);pasos(60);
  assert.equal(piloto.estado.vuelo,false);assert.equal(p.y,0);
});

test('la vista orientada conserva rumbo al retroceder y permite mirar arriba y abajo',()=>{
  const {piloto,rot,pasos}=preparar();
  piloto.estado.orientado=true;piloto.teclas.KeyS=true;
  piloto.mirar(100,-2000);pasos(60);
  assert.ok(piloto.vista.elevacion<-1.5);
  assert.equal(rot.y,piloto.vista.giro+Math.PI);
  piloto.mirar(0,2000);pasos(60);
  assert.ok(piloto.vista.elevacion>1.5);
});

test('un toque rápido de espacio supera un cubo y mantenerlo repite al tocar suelo',()=>{
  const {piloto,p,pasos}=preparar();
  piloto.saltoCreativo(0);piloto.soltarSalto();pasos(22);
  assert.ok(p.y>1);
  pasos(40);assert.equal(p.y,0);
  piloto.teclas.Space=true;piloto.saltoCreativo(1200);pasos(68);
  assert.ok(p.y>1);
});

test('la mira responde en el primer cuadro y se detiene con el mouse',()=>{
  const {piloto,pasos}=preparar();
  piloto.estado.orientado=true;
  const inicial={...piloto.vista};
  piloto.config.sensibilidad=piloto.config.vertical=100;
  piloto.mirar(600,-150);
  pasos(1);
  assert.ok(Math.abs(piloto.vista.giro-inicial.giro+Math.PI/2)<1e-8);
  assert.ok(Math.abs(piloto.vista.elevacion-inicial.elevacion+Math.PI/8)<1e-8);
  const quieta={...piloto.vista};
  pasos(12);
  assert.deepEqual(piloto.vista,quieta);
});

test('en creativo, al soltar los controles frena en menos de diez centímetros',()=>{
  for(const vuelo of [false,true]){
    const piloto=crearPiloto(true),p={x:0,y:0,z:0},rot={y:0};
    if(vuelo){
      piloto.saltoCreativo(0);piloto.saltoCreativo(150);
      piloto.teclas.Space=true;
    }
    piloto.teclas.KeyW=true;
    const avanzar=()=>{for(let i=0;i<60;i++)piloto.actualizar(1/60,p,rot)};
    avanzar();
    const antes={...p};
    assert.ok(Math.hypot(p.x,p.z)>3);
    if(vuelo)assert.ok(p.y>4);
    piloto.teclas.KeyW=piloto.teclas.Space=false;
    avanzar();
    assert.ok(Math.hypot(p.x-antes.x,p.z-antes.z)<.1);
    assert.ok(Math.abs(p.y-antes.y)<.1);
  }
});

test('mantener C reduce el giro sin cambiar la sensibilidad guardada',()=>{
  const {piloto,pasos}=preparar();
  piloto.estado.orientado=true;
  piloto.config.sensibilidad=80;
  function girar(){
    const antes=piloto.vista.giro;
    piloto.mirar(100,0);pasos(1);
    return antes-piloto.vista.giro;
  }
  const normal=girar();
  piloto.teclas.KeyC=true;
  assert.ok(Math.abs(girar()/normal-.35)<1e-8);
  piloto.teclas.KeyC=false;
  assert.ok(Math.abs(girar()-normal)<1e-8);
  assert.equal(piloto.config.sensibilidad,80);
});

test('la cámara admite varias vueltas completas sin material y sin cambiar de altura',()=>{
  const {piloto,pasos}=preparar();
  piloto.estado.orientado=true;
  piloto.config.sensibilidad=piloto.config.vertical=100;
  const {giro,elevacion}=piloto.vista;
  for(let i=0;i<60;i++){
    piloto.mirar(100,0);
    pasos(1);
  }
  assert.ok(Math.abs(piloto.vista.giro-giro+5*Math.PI)<1e-8);
  assert.equal(piloto.vista.elevacion,elevacion);
});

test('el ajuste vertical no altera el giro horizontal',()=>{
  const {piloto,pasos}=preparar();
  piloto.estado.orientado=true;
  Object.assign(piloto.config,{sensibilidad:100,vertical:50});
  const {giro,elevacion}=piloto.vista;
  piloto.mirar(150,150);pasos(1);
  assert.ok(Math.abs(giro-piloto.vista.giro-Math.PI/8)<1e-8);
  assert.ok(Math.abs(piloto.vista.elevacion-elevacion-Math.PI/16)<1e-8);
});

test('el vuelo al 250% frena en menos de 10 cm por eje a 30, 60 y 120 FPS',()=>{
  for(const fps of [30,60,120]){
    const piloto=crearPiloto(true),p={x:0,y:0,z:0},rot={y:0};
    piloto.config.velocidad=250;
    piloto.saltoCreativo(0);piloto.saltoCreativo(100);
    Object.assign(piloto.teclas,{Space:true,KeyW:true,ControlLeft:true});
    const segundo=()=>{for(let i=0;i<fps;i++)piloto.actualizar(1/fps,p,rot)};
    segundo();
    assert.ok(p.y>11&&Math.hypot(p.x,p.z)>15);
    const antes={...p};
    piloto.teclas.Space=piloto.teclas.KeyW=false;
    segundo();
    assert.ok(Math.abs(Math.hypot(p.x-antes.x,p.z-antes.z)-16/240)<.001);
    assert.ok(Math.abs(p.y-antes.y-12.5/150)<.001);
  }
});

test('ver al robot de frente conserva los ejes de movimiento y la sensibilidad de la mira',()=>{
  for(const tecla of ['KeyW','KeyA','KeyS','KeyD']){
    const recorrido=frontal=>{
      const {piloto,p,rot,pasos}=preparar();
      Object.assign(piloto.estado,{orientado:true,frontal});
      piloto.teclas[tecla]=true;
      piloto.mirar(350,-30);
      pasos(60);
      return {p,giro:piloto.vista.giro,elevacion:piloto.vista.elevacion,angulo:rot.y};
    };
    const normal=recorrido(false),frente=recorrido(true);
    assert.deepEqual(frente.p,normal.p);
    assert.equal(frente.giro,normal.giro);
    assert.equal(frente.elevacion,normal.elevacion);
    assert.ok(Math.abs(normal.angulo-frente.angulo-Math.PI)<1e-8);
  }
});
