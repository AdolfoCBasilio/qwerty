import {crearAsistencia} from './asistencia.js';
import {controlesVista} from './preferencias.js';
import {crearGuia} from './guia.js';
import {planos} from './banco.js';

const iconos={
  construir:'M12 2 2 7v10l10 5 10-5V7L12 2Zm0 20V12L2 7m20 0-10 5M7 4.5l10 5',
  auto:'M3 17v-6l3-6h12l3 6v6H3Zm0-6h18M6 14h2m8 0h2M5 17v3m14-3v3',
  menu:'M3 6h18M3 12h18M3 18h18',
  ayuda:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 2.8q-1 .4-1 2.2m0 3v.1',
  saltar:'M12 17V3m-6 6 6-6 6 6M4 21h16',
  cerrar:'M5 5l14 14M19 5 5 19',
  fijar:'M3 12l6 6L21 5',
  girar:'M20 10a8 8 0 1 0-1 7M20 4v6h-6',
  camara:'M2 7h5l2-3h6l2 3h5v13H2ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0'
};
const svg=id=>id?'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+iconos[id]+'"/></svg>':'';
const texto=(n,s)=>{if(n.textContent!==s)n.textContent=s;};

function miniatura(i){
  const {color,medidas:[w,h,d]}=planos[i];
  const punto=(x,y,z)=>[10*(x-z),5*(x+z)-12*y];
  const a=punto(0,0,0),b=punto(w,0,0),c=punto(w,0,d),f=punto(0,0,d);
  const arriba=([x,y])=>[x,y-12*h];
  const cara=(pts,relleno,opacidad)=>'<polygon fill="'+relleno+'" fill-opacity="'+opacidad+'" points="'+pts.join(' ')+'"/>';
  return '<svg class="bloque" aria-hidden="true" viewBox="'+[-10*d-2,-12*h-2,10*(w+d)+4,5*(w+d)+12*h+4].join(' ')+'"><g stroke="#0b1d2d" stroke-width=".35">'+
    cara([f,c,b,arriba(b),arriba(a),arriba(f)],'#'+color.toString(16),1)+
    cara([a,b,c,f].map(arriba),'white',.33)+cara([b,c,arriba(c),arriba(b)],'black',.24)+'</g></svg>';
}
export function crearPanel(accion,continuo,piloto){
  const css=document.createElement('link');
  css.rel='stylesheet';css.href=new URL('./panel.css',import.meta.url);
  document.head.append(css);
  const ui=document.createElement('div');ui.id='banco03';
  ui.innerHTML=`<header><span>QWERTY</span><div><i></i></div><small></small></header>
    <nav></nav><aside hidden><div class="cabecera"><strong>Menú</strong></div></aside>
    <div class="centro"><section></section><footer></footer></div><article></article>
    <div class="marca" hidden></div>`;
  document.body.append(ui);
  const estiloPrueba=document.createElement('link');
  estiloPrueba.rel='stylesheet';estiloPrueba.href=new URL('./despertar.css',import.meta.url);
  document.head.append(estiloPrueba);
  const el=s=>ui.querySelector(s);
  const tactil=matchMedia('(pointer:coarse), (max-width:540px)');
  const guia=crearGuia(ui,continuo),menu=el('aside'),botones={};
  let retomar=false;
  function cerrar(reanudar=true){
    menu.hidden=true;
    if(reanudar&&retomar&&!document.pointerLockElement)accion('Retomar');
    retomar=false;
  }
  let pagina='',banco;
  const paginas={planos:'Elige una pieza',juego:'Partida',robot:'Autómata',taller:'Herramientas',vista:'Cámara y audio',ajustes:'Ajustar pieza'};
  function abrir(id){
    if(!menu.hidden&&pagina===id)return cerrar();
    if(menu.hidden){retomar=!!document.pointerLockElement;piloto.limpiar();}
    if(document.pointerLockElement)document.exitPointerLock();
    pagina=id;menu.hidden=false;menu.scrollTop=0;
    texto(el('.cabecera strong'),paginas[id]);
    for(const grupo of menu.querySelectorAll('[data-pagina]'))grupo.hidden=grupo.dataset.pagina!==id;
    el('.categorias').hidden=['planos','ajustes'].includes(id);
    for(const b of el('.categorias').children)b.classList.toggle('elegido',b.dataset.id===id);
  }
  function catalogo(){
    abrir('planos');
    if(!menu.hidden){
      piloto.limpiar();
      buscar.value="";filtrar();
      const i=planos.findIndex(p=>p.nombre===banco.plano);
      opciones[i].focus({preventScroll:true});
    }
  }
  function elegirConTeclado(e){
    if(menu.hidden||pagina!=='planos'||e.ctrlKey||e.metaKey||e.altKey)return false;
    e.preventDefault();
    const visibles=opciones.filter(b=>!b.hidden);
    const i=visibles.indexOf(document.activeElement);
    if(e.code==='Slash'){buscar.focus();return;}
    const paso={ArrowUp:-1,ArrowLeft:-1,ArrowDown:1,ArrowRight:1}[e.code];
    if(paso&&visibles.length)visibles[(Math.max(0,i)+paso+visibles.length)%visibles.length].focus();
    else if(!e.repeat){
      if(['Escape','KeyN','Tab','KeyG'].includes(e.code))cerrar();
      else if(['Enter','NumpadEnter','Space'].includes(e.code))visibles[Math.max(0,i)]?.click();
      else if(/^(Digit|Numpad)[1-9]$/.test(e.code))opciones[Number(e.code.slice(-1))-1].click();
    }
    return true;
  }
  function boton(zona,key,nombre,tecla='',icono='',hold=false){
    const b=document.createElement('button');
    b.type='button';b.innerHTML=svg(icono)+'<span></span><kbd></kbd>';
    b.querySelector('span').textContent=nombre;b.querySelector('kbd').textContent=tecla;
    b.dataset.accion=key;
    el(zona).append(b);botones[key]=b;
    if(hold){
      b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);continuo(key,true);};
      b.onlostpointercapture=()=>continuo(key,false);
    }else b.onclick=()=>{
      b.blur();
      if(key==='Cerrar')return cerrar();
      if(key==='Despertar'){cerrar(false);return accion(key);}
      if(key==='KeyU'&&banco.obra.activa)return accion('Orientar');
      if(['VolverPlanos','Planos','KeyN'].includes(key))return catalogo();
      if(key==='Ajustes')return abrir('ajustes');
      if(key==='Mundo0'&&!confirm('¿Vaciar el mundo actual? Puedes deshacer antes de cambiar de mundo.'))return;
      if(key==='Escape'&&!confirm('¿Volver al menú principal? Los cambios sin guardar se perderán.'))return;
      if(key!=='KeyG'&&!/^(Digit|KeyM|KeyCam|KeyY|KeyHacer|KeyU|KeyI|KeyDorso|Equal|Minus|Bracket)/.test(key))cerrar();
      accion(key);
    };
    return b;
  }
  boton('nav','KeyH','Ayuda','H','ayuda');
  boton('nav','KeyG','Menú','G','menu');
  boton('.cabecera','Cerrar','Volver','','cerrar');
  menu.insertAdjacentHTML('beforeend','<div class="categorias"></div>');
  for(const [id,nombre] of Object.entries(paginas)){
    menu.insertAdjacentHTML('beforeend','<div data-pagina="'+id+'" class="'+id+'"></div>');
    if(['planos','ajustes'].includes(id))continue;
    const b=document.createElement('button');b.dataset.id=id;b.textContent=nombre;b.onclick=()=>abrir(id);
    el('.categorias').append(b);
  }
  el('.planos').innerHTML='<p></p><input type="search" placeholder="Buscar pieza o uso  /" aria-label="Buscar pieza o uso"><small class="sinResultados" hidden>Sin resultados</small>';
  const buscar=el('.planos input');
  const normalizar=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  function filtrar(){
    const filtro=normalizar(buscar.value);
    opciones.forEach((b,i)=>{
      const p=planos[i];
      b.hidden=!normalizar([p.nombre,p.grupo,p.uso].join(' ')).includes(filtro);
    });
    for(const h of el('.planos').querySelectorAll('strong'))h.hidden=!opciones.some((b,i)=>!b.hidden&&planos[i].grupo===h.textContent);
    el('.sinResultados').hidden=opciones.some(b=>!b.hidden);
  }
  buscar.oninput=filtrar;
  buscar.onkeydown=e=>{
    if(e.code==='Enter'||e.code==='ArrowDown'){
      e.preventDefault();e.stopPropagation();
      const primero=opciones.find(b=>!b.hidden);
      if(e.code==='Enter')primero?.click();else primero?.focus();
    }
  };
  planos.forEach(({nombre,medidas,uso,grupo},i)=>{
    if(planos[i-1]?.grupo!==grupo)el('.planos').insertAdjacentHTML('beforeend','<strong>'+grupo+'</strong>');
    const b=document.createElement('button');

    b.innerHTML=miniatura(i)+'<span>'+nombre+'<small>'+uso+' · '+medidas.join(' × ')+' m</small></span>';
    b.insertAdjacentHTML('beforeend','<kbd>'+(i+1)+'</kbd>');
    b.onclick=()=>{retomar=false;cerrar();accion('Equipar',i);};
    el('.planos').append(b);
  });
  const opciones=[...el('.planos').querySelectorAll('button')];
  el('.planos').insertAdjacentHTML('beforeend','<small class="atajos">↑ ↓ para recorrer · Enter para elegir<br>1 a 9 para elegir directamente · Esc para cerrar</small>');
  const rapidas=document.createElement('div');
  rapidas.className='rapidas';rapidas.hidden=true;
  el('.centro').prepend(rapidas);
  planos.forEach(({nombre},i)=>{
    const b=document.createElement('button');
    b.innerHTML=miniatura(i)+'<kbd>'+(i+1)+'</kbd><span>'+nombre+'</span>';
    b.title=nombre;b.setAttribute('aria-label',nombre);
    b.onclick=()=>{b.blur();cerrar();accion('Equipar',i);};
    rapidas.append(b);
  });
  const atajos=document.createElement('div');
  atajos.className='atajosJuego';atajos.hidden=true;
  atajos.innerHTML=`
    <div class="pasos">
      <div><kbd>W A S D</kbd> Moverse</div>
      <div><kbd>W ×2</kbd> Correr</div>
      <div><kbd>Espacio</kbd> <span class="salto"></span></div>
      <div><kbd>Shift</kbd> <span class="bajar"></span></div>
      <div><kbd>Espacio ×2</kbd> <span class="volar"></span></div>
    </div>
    <div class="acciones">
      <div class="sinPieza"><kbd>1–9</kbd> Equipar pieza</div>
      <div class="sinPieza"><kbd>Tab</kbd> Inventario</div>
      <div class="conPieza"><kbd>Clic</kbd> Construir</div>
      <div class="conPieza"><kbd>Clic derecho</kbd> o 2 dedos · Desmontar</div>
      <div class="conPieza"><kbd>1–9</kbd> o rueda · Cambiar pieza</div>
      <div class="conPieza"><kbd>Tab</kbd> Inventario <kbd>P</kbd> Precisión</div>
      <div class="conPieza"><kbd>B</kbd> <span class="forma"></span></div>
      <div class="conPieza orientar"><kbd>R</kbd> Girar pieza</div>
      <div class="conPieza medidasGuia"></div>
      <div class="conPieza"><kbd>0</kbd> Manos libres</div>
      <div><kbd>F</kbd> Liberar cursor</div>
      <div class="sinPieza"><kbd>F5</kbd> Cambiar vista</div>
    </div>
    <div class="punteria">
      <div>Desliza un dedo para mirar</div>
      <div><kbd>C</kbd> <span class="fina"></span></div>
      <div><kbd>,</kbd> Más lento <kbd>.</kbd> Más rápido · <span class="velocidad"></span></div>
    </div>`;
  ui.append(atajos);
  const etiquetas=Object.fromEntries(['salto','bajar','volar','fina','velocidad','forma','medidasGuia'].map(k=>[k,atajos.querySelector('.'+k)]));
  controlesVista(el('.vista'),piloto.config);
  boton('.juego','Despertar','Protocolo Despertar · Combate');
  const mundos=document.createElement('div');
  mundos.className='mundos';el('.juego').append(mundos);
  for(let i=1;i<=3;i++)boton('.mundos','Mundo'+i,'Mundo '+i);
  boton('.juego','Mundo0','Vaciar mundo actual');
  const mod= navigator.platform.includes('Mac')?'⌘ ':'Ctrl ';
  for(const [k,n,t] of [['Guardar','Guardar diseño','S'],['Cargar','Cargar diseño','O'],['Deshacer','Deshacer','Z'],['Rehacer','Rehacer','Y'],['Duplicar','Duplicar selección','D']])boton('.juego',k,n,mod+t);
  boton('.juego','DuplicarTodo','Duplicar estructura completa');
  boton('.juego','KeyZ','Volver al origen','Z');
  boton('.juego','Escape','Salir al menú principal');
  boton('.vista','Perspectiva','Cambiar perspectiva','F5','camara');
  boton('.vista','KeyCam','Vista de construcción','Shift V','camara');
  boton('.vista','KeyC','Centrar cámara','C');
  boton('.vista','KeyT','Vista blanca','Shift T');
  boton('.vista','KeyM','Audio','M');
  const mods=['brazo','piernas','bateria','motor'];
  ['Pintura','Acabado','Pinza de alcance','Piernas veloces','Batería ampliada','Motores eficientes'].forEach((n,i)=>boton('.robot','Digit'+(i+1),n));
  boton('.robot','KeyQ','Esquivar','Q');
  boton('.robot','KeyX','Mantén para agacharte','X','',true);
  boton('.robot','KeyV','Mantén para volar','V','',true);
  for(const [k,n,t] of [['Herramientas','Rueda de herramientas','T'],['KeyY','Plano','Y'],['KeyN','Crear','N'],['KeyJ','Sujetarse','J'],['KeyDoble','Copiar pieza','O'],['KeyP','Colocar portal','P'],['KeyB','Escanear','B'],['Reciclar','Reciclar','⌫'],['KeyL','Lanzar','L'],['Bisagra','Instalar bisagra','J']])boton('.taller',k,n,t);
  el('.ajustes').innerHTML='<p></p>';
  for(const [k,n,t] of [['KeyI','Inclinar','I'],['KeyDorso','Girar de lado','O'],['KeyHacer','Ángulo','.'],['Equal','Subir','='],['Minus','Bajar','−'],['BracketLeft','Acercar','['],['BracketRight','Alejar',']']])boton('.ajustes',k,n,t);
  boton('footer','KeyK','Fijar','K','fijar');
  boton('footer','KeyE','Tomar','E');
  boton('footer','Planos','Inventario','Tab','construir');
  boton('footer','Enter','Auto','↵','auto');
  boton('footer','KeyU','Girar','U','girar');
  boton('footer','Ajustes','Ajustar');
  boton('footer','Cancelar','Cancelar','Esc','cerrar');
  boton('footer','Inclinar','Inclinar','I');
  boton('footer','Bajar','↓ Bajar','−');
  boton('footer','Subir','↑ Subir','+');
  boton('footer','Precision','Precisión','P');
  boton('footer','Superficie','Pieza','B');
  boton('footer','Retirar','Desmontar','');
  boton('footer','Mira','Mira','F');
  boton('footer','VolverPlanos','Cambiar pieza','N');
  boton('footer','Montar','Montar','K','fijar');
  boton('footer','SalirAuto','Pausar','Esc');
  boton('article','Space','Saltar','Espacio','saltar',true);
  const asistencia=crearAsistencia(ui,piloto);
  const titulo=(k,s)=>texto(botones[k].querySelector('span'),s);
  const ver=(k,on)=>{if(botones[k].hidden===!!on)botones[k].hidden=!on;};
  el('header').title='Energía del autómata';
  const mira=document.createElement('div');
  mira.className='mira';mira.hidden=true;ui.append(mira);
  const material=document.createElement('strong');
  material.className='stock';rapidas.append(material);
  const marca=el('.marca'),seccion=el('section');
  let objetivo=null;
  function mostrarObra(obra){
    objetivo=null;
    guia.actualizar(banco.garaje,piloto.teclas,true);
    ver('KeyG',true);ver('Space',false);
    const ok=!obra.motivo&&banco.stock>0;
    const fino=obra.precision,touch=tactil.matches,lock=!!document.pointerLockElement;
    mira.hidden=!lock||!menu.hidden||fino;
    mira.classList.toggle('bloqueada',!ok);
    for(const b of el('footer').children)b.hidden=true;
    ver('Cancelar',true);ver('Precision',!lock);ver('Mira',!touch&&!fino&&!lock);
    ver('Superficie',!fino&&!lock&&!touch);titulo('Superficie',obra.modo);
    texto(etiquetas.forma,obra.modo==='Pieza'?'Pieza → Pared':obra.modo==='Pared'?'Pared → Piso / techo':'Piso / techo → Pieza');
    ver('Retirar',touch);ver('KeyK',touch||fino);
    ver('KeyU',obra.tipo>=1&&obra.tipo<=3);ver('Inclinar',fino&&obra.tipo!==0);
    ver('Bajar',fino);ver('Subir',fino);
    texto(botones.KeyU.querySelector('kbd'),'R');
    texto(botones.KeyK.querySelector('kbd'),'Enter');
    titulo('Precision',fino?'Volver a apuntar':'Precisión');
    titulo('Mira',lock?'Soltar mouse':'Mira central');
    titulo('Cancelar','Guardar pieza');texto(botones.Cancelar.querySelector('kbd'),'0');titulo('KeyK','Colocar');
    botones.KeyK.disabled=!ok;
    const instruccion=fino?'Flechas para mover · − baja · + sube · Enter coloca':
      touch?'Toca una cara y pulsa Colocar':lock?'Clic coloca · Dos dedos desmontan · Tab piezas · P precisión': 'Clic o arrastra para construir · Clic derecho desmonta · Rueda cambia pieza';
    texto(seccion,obra.trazando?(banco.stock?'Suelta para terminar · Shift + arrastre para trazo libre':'Sin material · Suelta para terminar'):!banco.stock?'Sin material · '+(touch?'Selecciona una pieza y pulsa Desmontar':'Dos dedos o clic derecho para recuperar material'):
      obra.motivo?obra.motivo+' · '+(fino?'Mueve con las flechas':'Apunta a otra cara'):instruccion);
    const superficie=!fino&&obra.modo!=='Pieza'&&!piloto.estado.esperaMira;
    seccion.classList.toggle('area',superficie);
    if(superficie)texto(seccion,obra.modo+' · '+(obra.resumen||obra.motivo||'Arrastra entre dos esquinas'));
    if(piloto.estado.esperaMira)texto(seccion,'Clic o WASD para volver a la cámara 360°');
    seccion.classList.toggle('invalida',!ok&&!piloto.estado.esperaMira);
  }
  return {
    asistencia,ayuda:guia.ayuda,catalogo,elegirConTeclado,
    ajustarMira(paso){
      for(const k of ['sensibilidad','vertical']){
        const entrada=el('.vista input[data-opcion="'+k+'"]');
        entrada.value=piloto.config[k]+paso;
        entrada.dispatchEvent(new Event('input'));
      }
    },
    get abierto(){return !menu.hidden;},
    pausar(volver){
      if(!menu.hidden)return;
      abrir('juego');retomar=volver;
    },
    cerrar,equipo(){if(menu.hidden)abrir('juego');else cerrar();},
    audio(on){titulo('KeyM',on?'Silenciar':'Activar sonido');},
    situar(camara){
      if(!objetivo||!menu.hidden){marca.hidden=true;return;}
      const v=objetivo.centro.clone();v.y+=objetivo.mitad.y+.14;v.project(camara);
      if(Math.abs(v.x)>.82||Math.abs(v.y)>.68||Math.abs(v.z)>1){marca.hidden=true;return;}
      if(marca.hidden)marca.hidden=false;
      marca.style.left=(50+50*v.x)+'%';marca.style.top=(50-50*v.y)+'%';
    },
    actualizar(b,estado,pinza){
      banco=b;
      ui.classList.toggle('copiando',b.copia.activa);
      if(b.copia.activa){
        texto(seccion,(b.copia.valida?'Copia · '+b.copia.cantidad:'Espacio ocupado')+' · Flechas mueven · + / − altura · Enter fija · Esc cancela');
        seccion.classList.toggle('invalida',!b.copia.valida);
        return;
      }
      const libreConstruir=b.grupo.visible&&!b.garaje.conduce&&!b.garaje.enObra&&!b.mano&&!b.agarre&&!b.seleccion.elegidas.size;
      rapidas.hidden=!libreConstruir||!menu.hidden;
      const lock=!!document.pointerLockElement;
      asistencia.actualizar(b,estado,!menu.hidden||guia.ayuda.open,lock);
      ui.classList.toggle('inmersivo',lock&&menu.hidden&&!b.garaje.conduce&&!b.seleccion.elegidas.size);
      atajos.hidden=!lock||!menu.hidden||!libreConstruir||(b.obra.activa&&b.obra.precision)||guia.ayuda.open;
      atajos.classList.toggle('equipado',b.obra.activa);
      if(!atajos.hidden){
        atajos.querySelector('.orientar').hidden=b.obra.tipo<1||b.obra.tipo>3;
        texto(etiquetas.medidasGuia,b.obra.medidas);
        texto(etiquetas.salto,estado.vuelo?'Subir':'Saltar');
        texto(etiquetas.bajar,estado.vuelo?'Bajar':'Agacharse');
        texto(etiquetas.volar,estado.vuelo?'Dejar de volar':'Volar');
        texto(etiquetas.fina,piloto.teclas.KeyC?'Mira lenta activa':'Mantén para apuntar despacio');
        texto(etiquetas.velocidad,piloto.config.sensibilidad===piloto.config.vertical?piloto.config.sensibilidad+'%':'↔ '+piloto.config.sensibilidad+'% · ↕ '+piloto.config.vertical+'%');
        mira.classList.toggle('fina',!!piloto.teclas.KeyC);
      }
      for(let i=0;i<=3;i++){
        botones['Mundo'+i].disabled=!!b.mano||!!b.agarre||b.garaje.conduce||b.garaje.enObra||i===b.mundos.actual;
        botones['Mundo'+i].classList.toggle('elegido',i===b.mundos.actual);
      }
      material.hidden=true;
      material.title='Material disponible';
      for(const [i,btn] of [...rapidas.querySelectorAll('button')].entries()){
        btn.classList.toggle('elegido',b.obra.activa&&b.obra.tipo===i);

      }
      if(b.obra.activa&&menu.hidden)return mostrarObra(b.obra);
      mira.classList.remove("bloqueada","fina");
      mira.hidden=!document.pointerLockElement||!menu.hidden||b.garaje.conduce||b.garaje.enObra;
      seccion.classList.remove('area');
      for(const k of ['Superficie','Inclinar','Precision','Retirar','Mira'])ver(k,false);
      texto(botones.KeyK.querySelector('kbd'),'K');
      texto(botones.KeyU.querySelector('kbd'),'R');
      seccion.classList.remove('invalida');
      ver('KeyG',true);ver('VolverPlanos',false);titulo('KeyK','Fijar');
      const activo=b.grupo.visible,mano=activo&&b.mano,g=b.garaje,edita=g.conduce||g.enObra;
      const libre=activo&&!edita&&!mano&&!b.agarre,sel=b.seleccion.elegidas.size;
      ver('Subir',sel||mano);ver('Bajar',sel||mano);
      objetivo=libre&&!sel?b.cerca:null;
      if(objetivo)texto(marca,planos[objetivo.tipo].nombre);
      if(!menu.hidden&&((pagina==='ajustes'&&!mano)||(pagina==='planos'&&!libre)))cerrar();
      guia.actualizar(g,piloto.teclas,b.seleccion.activa);
      ver('Space',!g.enObra);titulo('Space',g.conduce?'Frenar':b.agarre?'Trepar':'Saltar');
      ver('Enter',libre&&!sel);titulo('Enter',g.completo?'Conducir':g.pasoActual?'Continuar auto':'Auto');
      ver('Planos',libre&&!sel);
      ver('Montar',g.enObra);titulo('Montar','Montar '+g.siguiente);
      ver('SalirAuto',edita);titulo('SalirAuto',g.conduce?'Bajar':'Pausar');
      ver('KeyE',!edita&&!b.agarre&&!sel&&(mano||objetivo||!activo));
      titulo('KeyE',mano?'Soltar':objetivo?'Tomar '+planos[objetivo.tipo].nombre.toLowerCase():pinza?'Abrir pinza':'Cerrar pinza');
      texto(botones.Cancelar.querySelector('kbd'),'Esc');
      ver('Cancelar',mano||sel||b.agarre);titulo('Cancelar',sel?'Quitar selección':b.agarre?'Soltar agarre':'Cancelar');
      for(const k of ['KeyK','KeyU','Ajustes','KeyL','Bisagra'])ver(k,mano);
      botones.KeyK.disabled=!b.encajable;
      titulo('KeyHacer','Ángulo · '+(b.angulo?b.angulo+'°':'Libre'));
      const energia=Math.round(estado.energia/(estado.mejoras.bateria?150:100)*100);
      el('i').style.width=energia+'%';texto(el('header small'),'∞');

      titulo('KeyT',activo?'Vista blanca':'Volver al taller');ver('KeyT',!mano&&!edita&&!b.agarre);
      titulo('KeyY','Cambiar plano · '+b.plano);titulo('KeyN','Elegir pieza');
      texto(el('.planos p'),'Creativo · Materiales ilimitados');
      if(!menu.hidden&&pagina==='ajustes')texto(el('.ajustes p'),b.medidas);

      if(!b.stock)texto(el('.planos p'),'Sin material. Entra en construcción para desmontar una pieza.');
      for(const k of ['KeyY','KeyN','KeyP'])ver(k,libre);
      ver('KeyJ',b.agarre||objetivo?.fija);titulo('KeyJ',b.agarre?'Soltar agarre':'Sujetarse');
      ver('KeyDoble',objetivo&&b.aciertos>=2);
      for(const k of ['KeyB','Reciclar'])ver(k,mano||objetivo);
      ver('Herramientas',activo&&!edita&&!b.agarre);
      for(const k of ['Guardar','Cargar','Deshacer','Rehacer'])botones[k].disabled=!activo||g.conduce||!!mano||!!b.agarre;
      ver('DuplicarTodo',libre);ver('Duplicar',libre);titulo('Duplicar',sel?'Duplicar selección':'Duplicar pieza señalada');
      ver('KeyZ',!g.enObra);titulo('KeyZ',g.conduce?'Enderezar auto':'Volver al origen');
      for(const btn of el('.categorias').children)btn.hidden=(edita&&['robot','taller'].includes(btn.dataset.id))||(!activo&&btn.dataset.id==='taller');
      const mirar=document.pointerLockElement?'Mouse para mirar · F5 cambia la vista':estado.primera?'Clic para mirar con el mouse · F5 cambia la vista':'Arrastra el fondo para mirar';
      texto(seccion,!menu.hidden&&pagina==='planos'?'Elige una pieza para empezar a construir':g.conduce?Math.round(g.velocidad*3.6)+' km/h · Usa las flechas para conducir':
        g.enObra?'Montaje del auto · '+g.pasoActual+' de 8':
        sel?sel+(sel===1?' pieza':' piezas')+' · '+b.masa.toFixed(2)+' kg · Altura '+b.seleccion.altura().toFixed(2)+' m · ±25 cm':
        mano?b.encajable?'Pulsa Fijar para colocar la pieza en la guía azul':'Sin espacio · Muévete o ajusta la altura':
        b.agarre?'Salta para trepar':estado.esperaMira?'Clic o WASD para girar 360° sin equipar una pieza':estado.vuelo?'Vuelo · Espacio sube · Shift baja · Doble espacio para aterrizar':tactil.matches?'Camina con las flechas · Mira con el pulgar derecho':'WASD o flechas para caminar · '+mirar);
      mods.forEach((id,i)=>botones['Digit'+(i+3)].setAttribute('aria-pressed',!!estado.mejoras[id]));
    }
  };
}
