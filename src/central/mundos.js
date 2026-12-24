import {validar} from './disenos.js';

export function crearMundos(capturar,restaurar,avisar,almacen){
  let guardado='',listo=false,actual=1,ultimo='',error=false;
  const clave=i=>'qwerty-creativo-v1-'+i;
  const vacio=()=>({version:1,origen:[0,0,0],stock:96,aciertos:0,piezas:[],auto:{n:0,x:0,z:0,angulo:0}});
  function guardar(){
    if(!listo)return false;
    try{
      const datos=capturar();
      if(!validar(datos))throw Error();
      const json=JSON.stringify(datos);
      if(json!==ultimo){
        almacen.setItem(clave(actual),json);
        guardado=new Date().toLocaleTimeString('es-MX');
      }
      ultimo=json;error=false;
      return true;
    }catch{
      if(!error)avisar('No se pudo guardar el mundo en este navegador',5000);
      error=true;return false;
    }
  }
  function abrir(i,inicio=false){
    if(![1,2,3].includes(i)||(!inicio&&!guardar()))return false;
    try{
      const json=almacen.getItem(clave(i));
      const datos=json!==null?JSON.parse(json):vacio();
      if(!validar(datos))throw Error();
      if(almacen.getItem('qwerty-mundo-activo')!==String(i))almacen.setItem('qwerty-mundo-activo',String(i));
      if(json||!inicio||i!==1)restaurar(datos,true);
      listo=true;
      actual=i;guardado='';ultimo=json||'';return true;
    }catch{avisar('No se pudo abrir el mundo',4000);return false;}
  }
  function iniciar(){
    try{
      almacen??=localStorage;
      const i=Number(almacen.getItem('qwerty-mundo-activo'));
      if(!abrir([1,2,3].includes(i)?i:1,true))return false;
      return true;
    }catch{avisar('Guardado local no disponible',4000);return false;}
  }
  return {get guardado(){return guardado;},guardar,abrir,iniciar,vacio,get actual(){return actual;},get error(){return error;}};
}
