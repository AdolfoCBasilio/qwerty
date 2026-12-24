import {progresoValido} from './distrito.js';
import {depositos,recursos,saldo} from './recursos.js';
export const cristales=[[-2,9],[2,8],[0,5]];
export const nodos=[[-3,-14],[3,-14]];
export const inicio=()=>({ciudad:0,recogidos:0,botin:0,equipo:0,tramos:0,circuitos:0,fin:false});
export const cantidad=mask=>mask.toString(2).split('1').length-1;
export const silicio=s=>cantidad(s.recogidos)-s.tramos;
export function cargar(datos){
  const s=inicio();
  if(!datos)return s;
  for(const [k,max] of Object.entries({recogidos:7,tramos:3,circuitos:3})){
    if(!Number.isInteger(datos[k])||datos[k]<0||datos[k]>max)return inicio();
    s[k]=datos[k];
  }
  if(silicio(s)<0||s.circuitos&&s.tramos<3)return inicio();
  s.ciudad=progresoValido(datos.ciudad);
  s.fin=s.circuitos===3&&datos.fin===true;
  if(Number.isInteger(datos.botin)&&datos.botin>=0&&datos.botin<1<<depositos.length){
    s.botin=datos.botin;
    if(Number.isInteger(datos.equipo)&&datos.equipo>=0&&datos.equipo<16){
      s.equipo=datos.equipo;
      if(saldo(s).some(n=>n<0))s.equipo=0;
    }
  }
  return s;
}
export function piso(s,x,z){
  return z>=2||z<=-10||(Math.abs(x)<=1.8&&z>=2-4*s.tramos);
}
export function accion(s,{x,z},seleccion=0){
  if(s.fin)return null;
  const cerca=([a,b],r=2.6)=>Math.hypot(a-x,b-z)<=r;
  if(s.tramos<3&&s.recogidos===7&&cerca([0,2-4*s.tramos],3.4))
    return {texto:'Construir tramo',clic:true,cambio:{tramos:s.tramos+1}};
  if(s.tramos===3){
    const j=nodos.findIndex((p,i)=>!(s.circuitos&1<<i)&&cerca(p));
    if(j>=0)return {texto:'Conectar circuito',cambio:{circuitos:s.circuitos|1<<j}};
    if(s.circuitos===3&&cerca([0,-20]))return {texto:'Entrar al portal',cambio:{fin:true}};
  }
  const opciones=[];
  const examinar=([a,b,tipo=0],i)=>{
    const campo=tipo?'botin':'recogidos';
    const d=Math.hypot(a-x,b-z);
    if(!(s[campo]&1<<i)&&d<=(s.equipo&2?4:2.6)){
      opciones.push({d,tipo,texto:'Recoger '+recursos[tipo][0].toLowerCase(),cambio:{[campo]:s[campo]|1<<i}});
    }
  };
  cristales.forEach(examinar);
  depositos.forEach(examinar);
  const prioridad=o=>o.tipo===seleccion?-10:o.tipo?0:-5;
  return opciones.sort((a,b)=>prioridad(a)-prioridad(b)||a.d-b.d)[0]??null;
}

export function puedeRetirar(s,{x,z}){
  const borde=6-4*s.tramos;
  return s.tramos>0&&!s.circuitos&&Math.abs(x)<1.8&&z>=borde&&z<borde+3;
}
export function refugio(s){
  return s.tramos===3?-11:s.tramos?3.2-s.tramos*4:13;
}
