import {crearAprendizaje} from './aprendizaje.js';

export function crearAsistencia(ui,piloto){
  const curso=crearAprendizaje(),panel=ui.querySelector('.juego');
  const controles=document.createElement('div');
  controles.className='asistencia';
  controles.innerHTML=`<label>Ayudas en pantalla
    <select><option value="inicio">Principiante</option><option value="normal">Normal</option><option value="experto">Experto</option></select>
    </label><button type="button">Aprender a jugar</button><small></small>`;
  panel.prepend(controles);
  const selector=controles.querySelector('select'),iniciar=controles.querySelector('button'),guardado=controles.querySelector('small');
  try{selector.value=localStorage.getItem('qwerty-ayudas')||'inicio';}catch{}
  ui.dataset.ayuda=selector.value;
  selector.onchange=()=>{
    ui.dataset.ayuda=selector.value;
    try{localStorage.setItem('qwerty-ayudas',selector.value);}catch{}
  };
  const pista=document.createElement('div'),accion=document.createElement('div');
  pista.className='tutorial';accion.className='interaccion';
  pista.hidden=accion.hidden=true;
  ui.append(pista,accion);
  const escribir=(el,t)=>{if(el.textContent!==t)el.textContent=t;};
  const salir=()=>{curso.omitir();pista.hidden=true;iniciar.textContent='Aprender a jugar';};
  iniciar.onclick=()=>{
    if(curso.activo)return salir();
    curso.iniciar();iniciar.textContent='Omitir tutorial';
    ui.querySelector('.cabecera button').click();
  };
  let area='',finHasta=0;
  return {
    area(modo,n){if(n>=2)area=modo;},
    actualizar(b,estado,menu,lock){
      const libre=!menu&&!b.garaje.conduce&&!b.garaje.enObra;
      const objetivo=b.obra.activa?b.obra.objetivo:b.cerca;
      const mano=b.mano;
      accion.hidden=!libre||!lock||(!mano&&!objetivo)||ui.dataset.ayuda==='experto'||b.obra.trazando;
      if(!accion.hidden){
        escribir(accion,mano?'E Soltar  ·  R Girar  ·  K Fijar  ·  + / − Altura':
          objetivo!==b.cerca?'Acércate para tomar la pieza':b.obra.activa?'E Tomar  ·  Clic derecho desmonta':'E Tomar  ·  R Girar  ·  Clic derecho desmonta');
      }
      escribir(guardado,b.mundos.error?'No se pudo guardar en este navegador':
        b.mundos.guardado?'Mundo '+b.mundos.actual+' · Guardado local '+b.mundos.guardado:'Mundo '+b.mundos.actual+' · Autoguardado local');
      pista.hidden=(!curso.activo&&performance.now()>=finHasta)||!libre;
      if(!pista.hidden&&curso.activo){
        const p=b.posicion;
        const paso=curso.avanzar({giro:piloto.vista.giro,x:p.x,z:p.z,aire:estado.aire,vuelo:estado.vuelo,
          equipado:b.obra.activa,total:b.total,pared:area==='Pared',piso:area==='Piso / techo'});
        if(paso.fin){
          salir();pista.hidden=false;escribir(pista,'¡Listo! Ya sabes construir en el Laboratorio.');
          finHasta=performance.now()+3500;
        }else escribir(pista,paso.numero+'/'+paso.total+' · '+paso.titulo+' — '+paso.pista+' · G para omitir');
      }
      area='';
    }
  };
}
