const opciones=[
  ['Pinza','KeyE','E'],['Crear','KeyN','N'],['Unir','KeyK','K'],['Bisagra','Bisagra','J'],
  ['Analizar','KeyB','B'],['Reciclar','Reciclar','⌫'],['Portal','KeyP','P'],['Auto','Enter','↵']
];
export function crearRueda(accion,banco){
  const fondo=document.createElement('div');
  fondo.id='rueda03'; fondo.hidden=true;
  const centro=document.createElement('strong');
  fondo.append(centro);
  document.body.append(fondo);
  let indice=-1,x=0,y=0;
  const botones=opciones.map(([nombre,,icono],i)=>{
    const b=document.createElement('button'),a=i*Math.PI/4;
    b.style.setProperty('--x',Math.sin(a));
    b.style.setProperty('--y',-Math.cos(a));
    b.innerHTML='<b>'+icono+'</b>'+nombre;
    b.onpointerdown=e=>{e.stopPropagation();e.preventDefault();cerrar(i);};
    fondo.append(b);return b;
  });
  function elegir(i){
    if(i>=0&&botones[i].disabled)i=-1;
    indice=i;
    centro.textContent=i<0?'Herramientas':opciones[i][0];
    botones.forEach((b,k)=>b.classList.toggle('elegido',i===k));
  }
  function abrir(){
    if(banco.agarre)return;
    const mano=!!banco.mano, disponible=mano||!!banco.cerca;
    const activos=[disponible,!mano&&banco.stock>0,mano&&banco.encajable,mano&&banco.encajable,disponible,disponible,true,!mano];
    botones.forEach((b,i)=>{b.disabled=!activos[i];});
    x=y=0;elegir(-1);fondo.hidden=false;
  }
  function cerrar(i=-1){
    fondo.hidden=true;
    if(i>=0&&!botones[i].disabled) accion(opciones[i][1]);
  }
  function mover(e){
    if(document.pointerLockElement){x+=e.movementX;y+=e.movementY;}
    else{x=e.clientX-innerWidth/2;y=e.clientY-innerHeight/2;}
    elegir(Math.hypot(x,y)<35?-1:(Math.round(Math.atan2(x,-y)*4/Math.PI)+8)%8);
  }
  fondo.onpointermove=mover;
  fondo.onpointerdown=()=>cerrar();
  addEventListener('blur',()=>cerrar());
  return {abrir,cerrar,mover,confirmar:()=>cerrar(indice),get abierta(){return !fondo.hidden;}};
}
