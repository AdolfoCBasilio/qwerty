import {conjuros} from './reglas.js';
import {mezclar,receta,horario} from './academia.js';

export function panelAcademia({hud,piloto,pausar,jugar,elegir,progreso,guardar,seleccion}){
  const ajuste=document.createElement('label');
  ajuste.innerHTML='Sensibilidad <input aria-label="Sensibilidad de cámara" type="range" min="20" max="150" step="5"> <b></b>';
  ajuste.style.cssText='display:block;pointer-events:auto;margin:5px auto';
  const control=ajuste.querySelector('input');
  control.style.cssText='vertical-align:middle;touch-action:none';
  const clave='qwerty-magia-sensibilidad-v1';
  control.value=piloto.config.sensibilidad;
  try{
    const previa=Number(localStorage.getItem(clave));
    if(previa>=20&&previa<=150)control.value=previa;
  }catch{}
  function sensibilidad(){
    piloto.config.sensibilidad=piloto.config.vertical=Number(control.value);
    ajuste.querySelector('b').textContent=control.value+'%';
  }
  sensibilidad();
  control.oninput=()=>{
    sensibilidad();
    try{localStorage.setItem(clave,control.value);}catch{}
  };
  hud.querySelector('nav').append(ajuste);
  const dialogo=document.createElement('dialog');
  dialogo.id='clase';
  const boton=document.createElement('button');
  boton.id='hechizos';
  boton.setAttribute('aria-haspopup','dialog');
  boton.innerHTML='<small></small><strong></strong>';
  boton.firstElementChild.textContent=hud.classList.contains('movil')?'Hechizos ▾':'Q · Hechizos ▾';
  const reloj=document.createElement('div');
  reloj.id='horaMagica';
  const estilo=document.createElement('style');
  estilo.textContent=`
  #magia #hechizos,#horaMagica{position:absolute;top:max(10px,env(safe-area-inset-top));right:max(12px,env(safe-area-inset-right))}
  #magia #hechizos{border-radius:14px;background:#19152bed;padding:6px 12px;line-height:1.15}
  #hechizos small,#hechizos strong{display:block}
  #hechizos small{font-size:11px;letter-spacing:.3px}
  #hechizos strong{color:#ffda94;font-size:13px;margin-top:3px}
  #magia.movil #hechizos{top:calc(var(--alto) + 53px);right:var(--der)}
  #horaMagica{top:65px;font-size:12px;background:#20162bdd;padding:5px 10px;border-radius:9px}
  #magia.movil #horaMagica{left:var(--izq);right:auto;top:calc(var(--alto) + 53px)}
  #magia #clase{pointer-events:auto;margin:auto;box-sizing:border-box;max-width:94vw;max-height:95dvh;overflow:auto;touch-action:pan-y;text-align:center;border:1px solid #b8975f;border-radius:22px;background:#191328;color:#fff3d4;width:430px;padding:18px}
  #clase::backdrop{background:#100d22a8;backdrop-filter:blur(4px)}
  #clase h2{font:normal 23px Georgia;color:#ffda94;margin:4px}
  #clase p{margin:10px auto;max-width:36ch}
  #magia #clase button{min-height:44px}
  #magia #clase button:disabled{opacity:.58}
  #magia #clase.rueda{width:min(420px,95vw);height:min(354px,94dvh);border-radius:45%;background:radial-gradient(#372950,#18132af5 70%);padding:0}
  #clase.rueda button{position:absolute;transform:translate(-50%,-50%);left:50%;top:50%;width:30%;line-height:1.2;margin:0;padding:6px 2px}
  #clase.rueda button:nth-child(1){top:17%}
  #clase.rueda button:nth-child(2){left:82%;top:39%}
  #clase.rueda button:nth-child(3){top:76%;left:68%}
  #clase.rueda button:nth-child(4){left:18%;top:39%}
  #clase.rueda button:nth-child(5){left:32%;top:76%}
  #clase.rueda button:last-child{background:none;border-radius:50%;width:23%;color:#ffda94}
  @media(max-width:400px){#magia.movil section{max-width:54vw}}
  `;
  hud.append(estilo,dialogo,boton,reloj);
  function abrir(rueda=false){
    if(dialogo.open)return;
    pausar();
    dialogo.classList.toggle('rueda',rueda);
    dialogo.replaceChildren();dialogo.showModal();
  }
  function cerrar(){dialogo.close();jugar();}
  dialogo.oncancel=e=>{e.preventDefault();cerrar();};
  function accion(texto,fn){
    const b=document.createElement('button');
    b.textContent=texto;b.onclick=fn;dialogo.append(b);return b;
  }
  function rueda(){
    abrir(true);
    dialogo.setAttribute('aria-label','Elegir hechizo');
    conjuros.forEach((c,i)=>{
      const cerrado=i===4&&!progreso();
      const texto=cerrado?'Revelio · Iria':c;
      const b=accion(hud.classList.contains('movil')?texto:(i+1)+' · '+texto,()=>{elegir(i);cerrar();});
      b.disabled=cerrado;b.setAttribute('aria-pressed',String(seleccion()===i));
    });
    accion('Volver',cerrar);
  }
  boton.onclick=rueda;
  function clase(i){
    abrir();
    dialogo.setAttribute('aria-label','Clase de magia');
    const etapa=progreso();
    if(i===0){
      dialogo.innerHTML='<h2>Iria · Encantamientos</h2><p>Revelio descubre lo que esconde la piedra. Lánzalo junto a mí y después busca el aro de la estantería al fondo de la biblioteca.</p>';
      accion(etapa?'Equipar Revelio':'Aprender Revelio',()=>{
        if(!etapa)guardar(1);
        elegir(4);cerrar();
      });
    }else if(etapa<3){
      dialogo.innerHTML='<h2>Elio · Pociones</h2><p>Descubre el pasadizo de la biblioteca con Revelio. Iria te enseñará en el patio.</p>';
    }else if(etapa===3){
      dialogo.innerHTML='<h2>Elio · Poción de brisa</h2><p>Primero llena el caldero con agua. Añade los pétalos y termina con luz. La poción hará que corras más rápido.</p><p aria-live="polite">Elige el primer ingrediente.</p>';
      const pista=dialogo.lastElementChild;
      let paso=0;
      for(const entrada of ['Pétalos','Luz','Agua'])accion(entrada,()=>{
        paso=mezclar(paso,entrada);
        if(paso===receta.length){
          guardar(4);cerrar();
        }else pista.textContent=paso?receta.slice(0,paso).join(' · ')+' ✓':'La mezcla se evaporó. Empieza de nuevo.';
      }).dataset.ingrediente=entrada;
    }else{
      dialogo.innerHTML='<h2>Elio · Poción de brisa</h2><p>Tu mejora de carrera ya está activa.</p>';
    }
    accion('Volver',cerrar);
  }
  // Cartas y conversaciones de las criaturas usan el mismo cuadro.
  function mostrar(titulo,texto,opciones=[],pie=''){
    abrir();
    dialogo.setAttribute('aria-label',titulo);
    for(const [etiqueta,valor] of [['h2',titulo],['p',texto],['small',pie]]){
      if(!valor)continue;
      const o=document.createElement(etiqueta);o.textContent=valor;dialogo.append(o);
    }
    if(pie)dialogo.append(document.createElement('br'));
    for(const [nombre,fn] of opciones)accion(nombre,()=>{fn();cerrar();});
    accion(opciones.length?'Volver':'Entendido',cerrar);
  }
  let minuto=-1,actual=-1;
  function actualizar(hora,activa){
    if(actual!==seleccion()){
      actual=seleccion();
      boton.lastElementChild.textContent=actual===2?'Wingardium':conjuros[actual];
      boton.setAttribute('aria-label','Cambiar hechizo. Activo '+conjuros[actual]);
    }
    boton.hidden=!activa;
    reloj.hidden=!activa;
    const m=Math.floor(hora*60);
    if(m===minuto)return;
    minuto=m;
    reloj.textContent=[Math.floor(m/60),m%60].map(v=>String(v).padStart(2,'0')).join(':')+' · '+horario(hora);
  }
  return {clase,rueda,mostrar,actualizar};
}
