import {planos} from './materiales.js';
const clave='qwerty-laboratorio-v1';
export function validar(d){
  const numero=v=>Number.isFinite(v)&&Math.abs(v)<10000;
  const vector=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(numero);
  const auto=d?.auto;
  return d?.version===1 && Number.isInteger(auto?.n)&&(auto.enObra===undefined||typeof auto.enObra==="boolean")&&auto.n>=0&&auto.n<=8 &&
    [auto.x,auto.z,auto.angulo].every(numero)&&vector(d.origen,3)&&
    Number.isInteger(d.stock)&&d.stock>=0&&d.stock<=100&&Number.isInteger(d.aciertos)&&
    Array.isArray(d.piezas)&&d.piezas.length<=50000&&d.piezas.every(a=>
      Number.isInteger(a.tipo)&&a.tipo>=0&&a.tipo<planos.length&&vector(a.pos,3)&&vector(a.rot,4)&&
      Math.abs(Math.hypot(...a.rot)-1)<.01&&['fija','libre','bisagra'].includes(a.modo));
}
export function historial(capturar,restaurar){
  const atras=[],adelante=[];
  function registrar(d){
    atras.push(d);
    if(atras.length>48) atras.shift();
    adelante.length=0;
  }
  function retroceder(origen,destino){
    if(!origen.length) return false;
    destino.push(capturar());
    restaurar(origen.pop());
    return true;
  }
  function guardar(){
    localStorage.setItem(clave,JSON.stringify(capturar()));
  }
  function cargar(){
    const datos=JSON.parse(localStorage.getItem(clave)||'null');
    if(!validar(datos)) return false;
    registrar(capturar());restaurar(datos,true);
    return true;
  }
  return {limpiar(){atras.length=adelante.length=0;},registrar,guardar,cargar,deshacer:()=>retroceder(atras,adelante),rehacer:()=>retroceder(adelante,atras)};
}
