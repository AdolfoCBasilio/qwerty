export function crearGuia(ui,continuo){
  const zona=document.createElement('div');
  zona.className='movimiento';
  zona.innerHTML='<strong>Caminar</strong><div class="cruz"></div>';
  ui.append(zona);
  const direcciones=[
    ['W','↑','Avanzar','ArrowUp'],['A','←','Izquierda','ArrowLeft'],
    ['S','↓','Retroceder','ArrowDown'],['D','→','Derecha','ArrowRight']
  ];
  const teclas=direcciones.map(([letra,flecha,nombre,alternativa])=>{
    const b=document.createElement('button'),codigo='Key'+letra;
    b.type='button';b.title=nombre;b.setAttribute('aria-label',nombre);
    b.innerHTML='<span>'+flecha+'</span>'+letra;
    b.onpointerdown=e=>{
      if(e.button!==0)return;
      e.preventDefault();b.setPointerCapture(e.pointerId);continuo(codigo,true);
    };
    b.onlostpointercapture=()=>continuo(codigo,false);
    zona.querySelector('.cruz').append(b);
    return {b,codigo,alternativa};
  });
  const ayuda=document.createElement('dialog');
  ayuda.className='guia';
  ayuda.innerHTML=`<h2>Cómo jugar</h2>
    <h3>Primeros pasos</h3>
    <p>En <b>G → Partida</b> elige <b>Aprender a jugar</b> para practicar en ocho pasos. Puedes omitirlos y elegir cuánta ayuda aparece en pantalla.</p>
    <p><b>Clic o WASD</b> activa la cámara. Desliza un dedo para mirar. <b>F5</b> cambia de perspectiva. <b>F</b> libera el cursor. <b>Esc o G</b> abre la pausa y conserva lo que estabas construyendo.</p>
    <p>Camina con <b>WASD</b>. Corre con doble W o Ctrl. <b>Shift</b> te agacha. <b>Espacio</b> salta y doble Espacio activa o desactiva el vuelo. En vuelo, Espacio sube y Shift baja.</p>
    <h3>Construir</h3>
    <p><b>Tab</b> abre el inventario. Pulsa <b>/</b> para buscar y Enter para elegir. <b>1–9</b> equipan materiales, <b>0</b> deja las manos libres.</p>
    <p><b>Clic</b> coloca. Mantén para repetir o arrastra para una fila. <b>Clic derecho o dos dedos</b> desmontan. El botón central copia el tipo de pieza. <b>R</b> gira, <b>I</b> inclina y mantener <b>C</b> afina la mira al construir.</p>
    <p><b>B</b> cambia entre pieza, pared y piso o techo. Arrastra en diagonal. Se colocan las celdas verdes, hasta 256 a la vez. <b>Ctrl o Cmd + Z</b> deshace el trazo.</p>
    <p><b>P</b> activa o desactiva precisión. Mueve con flechas, cambia la altura con <b>+ / −</b> o <b>Re Pág / Av Pág</b> y coloca con Enter.</p>
    <h3>Manipular</h3>
    <p>Apunta a la pieza y pulsa <b>E</b> para tomar o soltar. <b>K</b> fija, <b>R</b> gira, <b>Esc</b> cancela. Con las manos libres, mantén <b>T</b> para abrir las herramientas.</p>
    <p>Libera el cursor con <b>F</b>. Usa Shift + clic para seleccionar varias piezas, arrastra para moverlas y usa la rueda para ajustar la altura.</p>
    <p><b>Ctrl o Cmd + D</b> previsualiza una copia. Flechas y + / − la desplazan, Enter confirma y Esc cancela. Para copiar todo el montaje usa <b>G → Partida</b>.</p>
    <h3>Auto</h3>
    <p><b>Enter</b> inicia el montaje. Instala cada pieza con <b>K</b>. Vuelve a pulsar <b>Enter</b> para subir o bajar. Conduce con las flechas y frena con <b>Espacio</b>.</p>
    <button type="button">Volver al juego</button>`;
  ui.append(ayuda);
  ayuda.querySelector('button').onclick=()=>ayuda.close();
  const titulo=zona.querySelector('strong');
  function actualizar(g,k,ocultar){
    zona.hidden=g.enObra||ocultar;
    const nombre=g.conduce?'Conducir':'Caminar';
    if(titulo.textContent!==nombre)titulo.textContent=nombre;
    for(const {b,codigo,alternativa} of teclas)b.classList.toggle('pulsada',!!(k[codigo]||k[alternativa]));
  }
  return {ayuda,actualizar};
}
