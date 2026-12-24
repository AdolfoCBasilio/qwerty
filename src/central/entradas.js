// Atajos compartidos por la exploración y la construcción.
export function atajoJugador(e){
  if(e.ctrlKey||e.metaKey||e.altKey)return null;
  if(e.code==='Tab'||e.code==='KeyN')return 'KeyN';
  if(e.code==='KeyG'||e.code==='Escape')return 'KeyG';
  if(e.code==='KeyF')return 'Mira';
  if(e.code==='KeyE')return 'KeyE';
  return null;
}

export function crearCaptura(lienzo,alCambiar,avisar){
  let pendiente=false;
  const activa=()=>document.pointerLockElement===lienzo;
  const fallo=()=>{
    pendiente=false;
    avisar('Haz clic en el juego para activar la cámara 360°',3000);
  };
  async function solicitar(){
    if(activa()||pendiente)return;
    if(!lienzo.requestPointerLock)return fallo();
    pendiente=true;
    try{await lienzo.requestPointerLock();}catch{fallo();}
  }
  document.addEventListener('pointerlockerror',fallo);
  document.addEventListener('pointerlockchange',()=>{
    pendiente=false;
    alCambiar(activa());
  });
  return {activa,solicitar,alternar(){if(activa())document.exitPointerLock();else solicitar();}};
}
