import {limite} from './terreno.js';
export const clave='qwerty-magia-v1';
export const conjuros=['Lumos','Alohomora','Wingardium Leviosa','Patronus','Revelio'];
export const tareas=['Enciende tu varita','Abre la puerta de la academia','Eleva el cristal del salón','Torre restaurada · B para volar'];
export const validar=f=>Number.isInteger(f)&&f>=0&&f<=3?f:0;
export function lanzar(f,i,p){
  if(i===0)return {fase:Math.max(f,1),luz:true};
  if(i===1&&f>=1&&p.y<4&&Math.abs(p.x)<4&&Math.abs(p.z)<6)
    return {fase:Math.max(f,2),mensaje:'Puerta abierta · Entra al salón'};
  if(i===2&&f>=2&&p.y<4&&Math.hypot(p.x,p.z+11)<6)
    return {fase:3,mensaje:'La torre despierta · Escoba desbloqueada'};
  return {fase:f,mensaje:i>f?tareas[f]:i===1?'Acércate al portón':'Acércate al cristal del salón'};
}
export function ocupado(p,muros){
  return Math.abs(p.x)>limite||Math.abs(p.z)>limite||muros.some(b=>
    Math.abs(p.x-b.x)<b.w+.32&&Math.abs(p.z-b.z)<b.d+.32&&p.y<b.alto&&p.y+1.8>b.base);
}

export function ritmoEscoba(ritmo,dt,avance,corriendo,deporte,impulso){
  // El piloto ya duplica la velocidad al llevar la palanca al máximo.
  const rapido=!deporte&&avance>.68;
  const meta=deporte&&impulso>2?2.55:rapido?(corriendo?2.35:4.7):1.45;
  return ritmo+(meta-ritmo)*(1-Math.exp(-(rapido?1.9:7)*dt));
}
