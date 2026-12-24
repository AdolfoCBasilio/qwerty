// El navegador puede enviar gestos de escala aunque el viewport limite el zoom.
export function bloquearZoom(doc){
  const opciones={capture:true,passive:false};
  const cancelar=e=>{if(e.cancelable)e.preventDefault();};
  for(const nombre of ['gesturestart','gesturechange','gestureend','dblclick']){
    doc.addEventListener(nombre,cancelar,opciones);
  }
  doc.addEventListener('touchmove',e=>{
    // Con un dedo debe seguir siendo posible recorrer los destinos del atlas.
    if(e.touches.length>1)cancelar(e);
  },opciones);
  doc.addEventListener('wheel',e=>{
    if(e.ctrlKey)cancelar(e);
  },opciones);
}

// Solo cuentan los dedos que empezaron sobre el paisaje. Los mandos tienen
// sus propios punteros y pueden mantenerse pulsados mientras se mira.
export function instalarMira(canvas,activo,mirar){
  const dedos=new Set();
  let x,y,arrastrando=false;
  canvas.addEventListener('pointerdown',e=>{
    if(!activo())return;
    e.preventDefault();
    dedos.add(e.pointerId);
    canvas.setPointerCapture(e.pointerId);
    x=e.clientX;y=e.clientY;
    arrastrando=false;
  });
  canvas.addEventListener('pointermove',e=>{
    if(!activo()||dedos.size!==1||!dedos.has(e.pointerId))return;
    const dx=e.clientX-x,dy=e.clientY-y;
    if(!arrastrando&&dx*dx+dy*dy<16)return;
    arrastrando=true;
    x=e.clientX;y=e.clientY;
    mirar(dx,dy,true);
  });
  function soltar(e){
    // Tras una pinza se espera un nuevo contacto para evitar saltos de cámara.
    if(dedos.delete(e.pointerId))dedos.clear();
  }
  for(const tipo of ['pointerup','pointercancel','lostpointercapture']){
    canvas.addEventListener(tipo,soltar);
  }
  return ()=>dedos.clear();
}
