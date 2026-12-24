const pasos=[
  ['Mira alrededor','Haz clic en el juego y desliza un dedo',s=>s.giro>.13],
  ['Camina dos metros','W A S D para moverte',s=>s.distancia>=2],
  ['Salta','Pulsa Espacio una vez',s=>s.aire&&!s.vuelo],
  ['Activa los propulsores','Pulsa Espacio dos veces',s=>s.vuelo],
  ['Elige un material','Pulsa 1 para cubo o Tab para ver las piezas',s=>s.equipado],
  ['Coloca una pieza','Apunta al suelo y haz clic en la guía verde',s=>s.colocadas>0],
  ['Construye una pared','Pulsa B hasta Pared y arrastra en diagonal',s=>s.pared],
  ['Añade un piso o techo','Pulsa B hasta Piso / techo y arrastra',s=>s.piso]
];
export function crearAprendizaje(){
  let paso=-1,base;
  return {
    get activo(){return paso>=0;},
    iniciar(){paso=0;base=null;},
    omitir(){paso=-1;},
    avanzar(datos){
      if(paso<0)return null;
      base??=datos;
      const actual=pasos[paso];
      const estado={...datos,giro:Math.abs(datos.giro-base.giro),
        distancia:Math.hypot(datos.x-base.x,datos.z-base.z),
        colocadas:datos.total-base.total};
      if(actual[2](estado)){
        paso++;base=datos;
        if(paso===pasos.length){paso=-1;return {fin:true};}
      }
      return {numero:paso+1,total:pasos.length,titulo:pasos[paso][0],pista:pasos[paso][1]};
    }
  };
}
